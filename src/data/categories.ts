import type { ToolCategory } from "./types";

export const CATEGORIES = [
  "Усі інструменти",
  "Щоденні інструменти",
  "Симулятори",
  "Експерименти",
  "Випадкове",
] as const;

export type CategoryFilter = (typeof CATEGORIES)[number];

export const ALL_CATEGORIES = "Усі інструменти";

export function isToolCategory(value: string): value is ToolCategory {
  return (CATEGORIES as readonly string[]).includes(value);
}
