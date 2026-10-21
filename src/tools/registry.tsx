import type { ComponentType } from "react";

import type { Tool } from "@/data/types";

export type ToolComponent = ComponentType<{ tool: Tool }>;

/**
 * slug інструмента -> компонент.
 *
 * Поки тут порожньо: інструменти ще не реалізовані, сторінки показують
 * стилізований екран «в роботі». Новий інструмент:
 *   1) створи src/tools/<slug>/<Name>Tool.tsx
 *   2) додай рядок у TOOL_COMPONENTS
 *   3) додай об'єкт у src/data/tools.local.ts (slug має збігатися)
 */
export const TOOL_COMPONENTS: Record<string, ToolComponent> = {};
