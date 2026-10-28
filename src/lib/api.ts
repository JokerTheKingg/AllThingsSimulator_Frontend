import type { Tool } from "@/data/types";

/**
 * Базовий URL бекенда. Без VITE_API_URL фронт працює на локальному каталозі.
 */
export const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export function hasBackend(): boolean {
  return API_BASE !== "";
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  if (!API_BASE) return null;
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    // Бек недоступний або мережа впала — не чіпаємо помилку, повертаємо null.
    return null;
  }
}

/** Каталог інструментів з бекенда. null = бек недоступний, бери локальний. */
export async function fetchTools(signal?: AbortSignal): Promise<Tool[] | null> {
  const data = await getJson<unknown>("/api/tools", signal);
  if (!Array.isArray(data)) return null;
  return data as Tool[];
}

/** Один інструмент. null = бек недоступний або такого slug немає. */
export async function fetchTool(slug: string, signal?: AbortSignal): Promise<Tool | null> {
  const data = await getJson<unknown>(`/api/tools/${encodeURIComponent(slug)}`, signal);
  if (!data || typeof data !== "object") return null;
  return data as Tool;
}
