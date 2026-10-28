import { useCallback, useEffect, useState } from "react";

import { DEMO_STATIONS } from "@/data/radio.stations.demo";
import { API_BASE } from "@/lib/api";
import {
  fetchRadioStations,
  hasRadioBackend,
  radioDataSource,
  RADIO_ENDPOINTS,
} from "@/lib/radioApi";
import type { RadioDataSource, RadioStation } from "@/lib/radioApi";

/**
 * Каталог станцій для інструмента.
 *
 * Джерело визначає `VITE_RADIO_DATA_SOURCE`:
 *   demo — завжди локальний демо-каталог, жодних запитів;
 *   api  — тільки бекенд, без підміни демо (щоб проблему було видно, а не сховано);
 *   auto — бекенд, якщо заданий `VITE_API_URL`, інакше демо (типово).
 *
 * У режимі `auto` невдалий запит тихо підміняється демо-каталогом, але UI
 * отримує `source: "demo"` і пояснення — користувач бачить, що це не API.
 */

export type RadioStationsSource = "api" | "demo";
export type RadioStationsStatus = "loading" | "ready" | "error";

const MODE: RadioDataSource = radioDataSource();
const SHOULD_FETCH = MODE === "api" || (MODE === "auto" && hasRadioBackend());

const DEMO_NOTE =
  "Демо-каталог: реальні публічні потоки, але це локальний набір, а не відповідь API.";

function initialNote(): string {
  if (MODE === "demo") return `${DEMO_NOTE} Увімкнено через VITE_RADIO_DATA_SOURCE=demo.`;
  if (!SHOULD_FETCH) return `${DEMO_NOTE} VITE_API_URL не заданий.`;
  return "Завантажуємо каталог із бекенда…";
}

function apiErrorMessage(): string {
  const endpoint = API_BASE ? `${API_BASE}${RADIO_ENDPOINTS.stations}` : RADIO_ENDPOINTS.stations;
  return [
    `Бекенд не віддав каталог станцій (${endpoint}).`,
    "Перевір, що ендпоїнт існує, віддає JSON-масив і дозволяє CORS для цього домену.",
    "Також перевір VITE_API_URL. Поки що інструмент без станцій — це режим api без підміни демо.",
  ].join(" ");
}

export function useRadioStations() {
  const [attempt, setAttempt] = useState(0);
  const [stations, setStations] = useState<RadioStation[]>(() =>
    SHOULD_FETCH ? [] : DEMO_STATIONS,
  );
  const [source, setSource] = useState<RadioStationsSource>(SHOULD_FETCH ? "api" : "demo");
  const [status, setStatus] = useState<RadioStationsStatus>(
    SHOULD_FETCH ? "loading" : "ready",
  );
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string>(initialNote);

  useEffect(() => {
    if (!SHOULD_FETCH) return;

    const controller = new AbortController();
    let alive = true;

    setStatus("loading");
    setError(null);
    setNote("Завантажуємо каталог із бекенда…");

    fetchRadioStations({}, controller.signal).then((remote) => {
      if (!alive) return;

      if (remote && remote.length > 0) {
        setStations(remote);
        setSource("api");
        setStatus("ready");
        setNote(
          `Каталог із ${RADIO_ENDPOINTS.stations}: ${remote.length} станцій. Аудіо грає браузер напряму.`,
        );
        return;
      }

      if (MODE === "auto") {
        setStations(DEMO_STATIONS);
        setSource("demo");
        setStatus("ready");
        setNote(`Бекенд не відповів — показуємо демо-каталог. ${DEMO_NOTE}`);
        return;
      }

      setStations([]);
      setSource("api");
      setStatus("error");
      setError(apiErrorMessage());
      setNote("Режим api: підміни демо-каталогом немає навмисно.");
    });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    stations,
    source,
    status,
    error,
    note,
    mode: MODE,
    retry,
  };
}

export type RadioStations = ReturnType<typeof useRadioStations>;
