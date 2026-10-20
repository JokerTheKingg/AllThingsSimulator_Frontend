import type { ComponentType } from "react";

import type { Tool } from "@/data/types";
import { CalculatorTool } from "./calculator/CalculatorTool";
import { TimerTool } from "./timer/TimerTool";

export type ToolComponent = ComponentType<{ tool: Tool }>;

/**
 * slug інструмента -> компонент.
 * Новий інструмент: створи src/tools/<slug>/<Name>Tool.tsx і додай рядок сюди.
 */
export const TOOL_COMPONENTS: Record<string, ToolComponent> = {
  timer: TimerTool,
  calculator: CalculatorTool,
};
