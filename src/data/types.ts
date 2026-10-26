export type ToolCategory = "Щоденні інструменти" | "Симулятори" | "Експерименти" | "Випадкове";

export type ToolAccent = "red" | "blue" | "yellow" | "green";

export type ToolStatus = "ready" | "planned";

export type ToolIconName =
  | "ruler"
  | "radar"
  | "gauge"
  | "thermometer"
  | "compass"
  | "radio"
  | "coin"
  | "oscilloscope"
  | "crt"
  | "cellular"
  | "sand";

/**
 * Контракт інструмента. Бекенд має віддавати рівно ці поля —
 * див. AGENTS.md, розділ «Контракт із бекендом».
 */
export type Tool = {
  slug: string;
  name: string;
  category: ToolCategory;
  description: string;
  /** Короткий показник на картці, наприклад "18 CPM". */
  meta: string;
  accent: ToolAccent;
  icon: ToolIconName;
  status: ToolStatus;
};
