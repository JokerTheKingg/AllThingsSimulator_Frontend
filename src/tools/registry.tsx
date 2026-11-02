import type { ComponentType } from "react";

import type { Tool } from "@/data/types";
import { BarometerTool } from "./barometer/BarometerTool";
import { CoinTool } from "./coin/CoinTool";
import { CompassTool } from "./compass/CompassTool";
import { GeigerTool } from "./geiger/GeigerTool";
import { OscilloscopeTool } from "./oscilloscope/OscilloscopeTool";
import { RadioTool } from "./radio/RadioTool";
import { RulerTool } from "./ruler/RulerTool";
import { ThermoTool } from "./thermo/ThermoTool";

export type ToolComponent = ComponentType<{ tool: Tool }>;

/**
 * slug інструмента -> компонент.
 *
 * Сторінки без запису тут показують стилізований екран «в роботі».
 * Новий інструмент:
 *   1) створи src/tools/<slug>/<Name>Tool.tsx
 *   2) додай рядок у TOOL_COMPONENTS
 *   3) постав status: "ready" у src/data/tools.local.ts (slug має збігатися)
 */
export const TOOL_COMPONENTS: Record<string, ToolComponent> = {
  barometer: BarometerTool,
  coin: CoinTool,
  compass: CompassTool,
  geiger: GeigerTool,
  oscilloscope: OscilloscopeTool,
  radio: RadioTool,
  ruler: RulerTool,
  thermo: ThermoTool,
};
