import { API_BASE, hasBackend } from "./api";

/**
 * Клієнт каталогу радіостанцій.
 *
 * UI не робить fetch напряму: усе, що стосується HTTP, шляхів і форми відповіді,
 * живе тут. Поки бекенд не готовий, інструмент може працювати на демо-каталозі
 * (`src/data/radio.stations.demo.ts`) — але це саме демо, а не відповідь API.
 *
 * Контракт, який очікує фронт (пропозиція для бекенду):
 *   GET /api/radio/stations            -> RadioStation[]
 *   GET /api/radio/stations?search=…   -> RadioStation[]
 *   GET /api/radio/stations?genre=…    -> RadioStation[]
 *
 * Адаптер терпимий до camelCase/snake_case, масиву або wrapper-об'єкта
 * (`results`, `stations`, `items`, `data`) — щоб дрібна різниця в DRF-серіалізаторі
 * не ламала інструмент.
 */

export type RadioStation = {
  id: string;
  name: string;
  country: string;
  genre: string;
  streamUrl: string;
  favicon?: string;
};

/** Централізовані шляхи. Міняються в одному місці. */
export const RADIO_ENDPOINTS = {
  stations: "/api/radio/stations",
} as const;

export type RadioDataSource = "api" | "demo" | "auto";

export type RadioQuery = {
  search?: string;
  genre?: string;
};

const RAW_SOURCE = (import.meta.env.VITE_RADIO_DATA_SOURCE ?? "").trim().toLowerCase();

/**
 * Звідки брати каталог:
 *   api  — тільки бекенд, без fallback;
 *   demo — тільки локальний демо-каталог;
 *   auto — бекенд, якщо заданий VITE_API_URL, інакше демо (типово).
 */
export function radioDataSource(): RadioDataSource {
  if (RAW_SOURCE === "api" || RAW_SOURCE === "demo") return RAW_SOURCE;
  return "auto";
}

export function hasRadioBackend(): boolean {
  return hasBackend();
}

function text(value: unknown): string | null {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function field(source: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return null;
}

/** Рядок або об'єкт на кшталт `{ name: "Україна" }` / `{ code: "UA" }`. */
function label(value: unknown): string | null {
  const direct = text(value);
  if (direct) return direct;
  if (value && typeof value === "object") {
    const source = value as Record<string, unknown>;
    return text(field(source, ["name", "title", "label", "code", "iso"]));
  }
  return null;
}

function adaptStation(raw: unknown): RadioStation | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;

  const name = text(field(source, ["name", "title", "station", "label"]));
  const streamUrl = text(
    field(source, ["streamUrl", "stream_url", "stream", "url", "audio_url", "audioUrl"]),
  );
  if (!name || !streamUrl) return null;

  const favicon = text(
    field(source, ["favicon", "faviconUrl", "favicon_url", "logo", "icon"]),
  );

  return {
    id: text(field(source, ["id", "uuid", "slug", "key"])) ?? streamUrl,
    name,
    country: label(field(source, ["country", "country_name", "countryName"])) ?? "—",
    genre: label(field(source, ["genre", "category", "tag", "style"])) ?? "Інше",
    streamUrl,
    ...(favicon ? { favicon } : {}),
  };
}

function listFrom(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const source = data as Record<string, unknown>;
    for (const key of ["results", "stations", "items", "data"]) {
      const value = source[key];
      if (Array.isArray(value)) return value;
    }
  }
  return [];
}

/** Сира відповідь API -> внутрішній формат. Невалідні записи відкидаються. */
export function adaptRadioStations(data: unknown): RadioStation[] {
  const seen = new Set<string>();
  const stations: RadioStation[] = [];

  for (const item of listFrom(data)) {
    const station = adaptStation(item);
    if (!station) continue;
    const key = `${station.id}|${station.streamUrl}`;
    if (seen.has(key)) continue;
    seen.add(key);
    stations.push(station);
  }

  return stations;
}

/**
 * Список станцій із бекенда.
 * `null` — бекенд не налаштований, недоступний або віддав некоректну відповідь.
 * Параметри search/genre вже передаються в запит: коли бекенд навчиться
 * фільтрувати на сервері, UI зможе перейти на це без зміни клієнта.
 */
export async function fetchRadioStations(
  query: RadioQuery = {},
  signal?: AbortSignal,
): Promise<RadioStation[] | null> {
  if (!API_BASE) return null;

  const params = new URLSearchParams();
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.genre?.trim()) params.set("genre", query.genre.trim());
  const suffix = params.size > 0 ? `?${params.toString()}` : "";

  try {
    const response = await fetch(`${API_BASE}${RADIO_ENDPOINTS.stations}${suffix}`, {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    return adaptRadioStations(await response.json());
  } catch {
    // Мережа впала або запит скасовано — не кидаємо далі, хук вирішить, що робити.
    return null;
  }
}
