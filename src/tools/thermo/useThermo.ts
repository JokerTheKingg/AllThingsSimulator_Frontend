import { useEffect, useMemo, useReducer, useState } from "react";

/** Межі друкованої шкали приладу, °C. */
export const TEMP_MIN = -30;
export const TEMP_MAX = 50;
export const ROOM_TEMP = 22;
export const TICK_MS = 500;
export const SPEEDS = [1, 3, 8] as const;
/** Вікно, за яке рахується зміна температури, у секундах симуляції. */
export const WINDOW_SECONDS = 60;

export type ThermoUnit = "c" | "f";
export type ThermoMode = "auto" | "manual";
export type ThermoScenario = "stable" | "heat" | "cool";
export type ThermoTrend = "rising" | "falling" | "stable" | "manual";
export type ThermoZone = "cold" | "cool" | "comfy" | "warm" | "hot";

export const UNIT_LABEL: Record<ThermoUnit, string> = {
  c: "°C",
  f: "°F",
};

export const UNITS: Array<{ id: ThermoUnit; label: string }> = [
  { id: "c", label: "°C" },
  { id: "f", label: "°F" },
];

export const MODES: Array<{ id: ThermoMode; label: string; note: string }> = [
  { id: "auto", label: "Авто", note: "Браузер сам веде температуру за обраним сценарієм." },
  { id: "manual", label: "Ручний", note: "Ти ставиш значення — прилад лише показує його." },
];

export const SCENARIOS: Array<{
  id: ThermoScenario;
  label: string;
  note: string;
}> = [
  { id: "stable", label: "Стабільно", note: "Температура тримається кімнатної й лише трохи дихає." },
  { id: "heat", label: "Нагрівання", note: "Поступово повзе вгору — до верхньої межі шкали." },
  { id: "cool", label: "Охолодження", note: "Поступово сповзає вниз — до нижньої межі шкали." },
];

const SCENARIO_CONFIG: Record<ThermoScenario, { drift: number; noise: number }> = {
  stable: { drift: 0, noise: 0.03 },
  heat: { drift: 0.22, noise: 0.02 },
  cool: { drift: -0.22, noise: 0.02 },
};

export const MANUAL_PRESETS = [
  { label: "Мороз", value: -15 },
  { label: "Кімната", value: 22 },
  { label: "Спека", value: 38 },
];

/** Побутові зони. max — верхня межа зони, не включно. */
export const ZONES: Array<{
  id: ThermoZone;
  label: string;
  legend: string;
  max: number;
  note: string;
}> = [
  {
    id: "cold",
    label: "Холодно",
    legend: "ХОЛОДНО",
    max: 8,
    note: "Нижче побутової норми: для житла це вже холодно, рідина стоїть низько.",
  },
  {
    id: "cool",
    label: "Прохолодно",
    legend: "ПРОХОЛОДНО",
    max: 18,
    note: "Прохолодно: нижче кімнатної норми, але ще в межах звичного діапазону.",
  },
  {
    id: "comfy",
    label: "Комфортно",
    legend: "КОМФОРТНО",
    max: 26,
    note: "Кімнатна зона: тут термометр показує звичні 20–24 °C.",
  },
  {
    id: "warm",
    label: "Тепло",
    legend: "ТЕПЛО",
    max: 33,
    note: "Тепло: вище кімнатної норми, але до спеки ще є запас.",
  },
  {
    id: "hot",
    label: "Спекотно",
    legend: "СПЕКОТНО",
    max: Number.POSITIVE_INFINITY,
    note: "Спека: ближче до верхньої межі шкали, для приміщення це вже забагато.",
  },
];

export function zoneOf(celsius: number) {
  return ZONES.find((zone) => celsius < zone.max) ?? ZONES[ZONES.length - 1];
}

const TREND_LABEL: Record<ThermoTrend, string> = {
  rising: "ТЕМПЕРАТУРА ЗРОСТАЄ",
  falling: "ТЕМПЕРАТУРА ЗНИЖУЄТЬСЯ",
  stable: "ТЕМПЕРАТУРА СТАБІЛЬНА",
  manual: "РУЧНЕ ЗНАЧЕННЯ",
};

type Sample = { t: number; c: number };

type State = {
  temperature: number;
  simSeconds: number;
  history: Sample[];
  running: boolean;
  mode: ThermoMode;
  scenario: ThermoScenario;
  speed: number;
  seed: number;
};

type Action =
  | { type: "tick" }
  | { type: "run"; running: boolean }
  | { type: "mode"; mode: ThermoMode }
  | { type: "scenario"; scenario: ThermoScenario }
  | { type: "speed"; speed: number }
  | { type: "temperature"; temperature: number }
  | { type: "reset" };

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function toUnit(celsius: number, unit: ThermoUnit) {
  return unit === "f" ? celsius * 1.8 + 32 : celsius;
}

export function fromUnit(value: number, unit: ThermoUnit) {
  return unit === "f" ? (value - 32) / 1.8 : value;
}

export function formatTemp(celsius: number, unit: ThermoUnit) {
  return toUnit(celsius, unit).toFixed(1);
}

export function formatDelta(deltaCelsius: number, unit: ThermoUnit) {
  const value = unit === "f" ? deltaCelsius * 1.8 : deltaCelsius;
  const sign = value > 0.049 ? "+" : value < -0.049 ? "−" : "±";
  return `${sign}${Math.abs(value).toFixed(1)} ${UNIT_LABEL[unit]}`;
}

/** Діапазон повзунка в поточних одиницях. */
export function unitRange(unit: ThermoUnit) {
  return {
    min: Number(toUnit(TEMP_MIN, unit).toFixed(1)),
    max: Number(toUnit(TEMP_MAX, unit).toFixed(1)),
    step: 0.1,
  };
}

/** Детермінований генератор — редюсер лишається чистим. */
function rand(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, seed: t | 0 };
}

function gaussian(seed: number) {
  const a = rand(seed);
  const b = rand(a.seed);
  const value =
    Math.sqrt(-2 * Math.log(Math.max(a.value, 1e-9))) * Math.cos(Math.PI * 2 * b.value);
  return { value, seed: b.seed };
}

function appendSample(history: Sample[], sample: Sample) {
  const cutoff = sample.t - WINDOW_SECONDS * 2;
  const next = history[history.length - 1]?.t === sample.t ? history.slice(0, -1) : history.slice();
  next.push(sample);
  let start = 0;
  while (start < next.length - 2 && next[start].t < cutoff) start += 1;
  return start > 0 ? next.slice(start) : next;
}

function initial(): State {
  return {
    temperature: ROOM_TEMP,
    simSeconds: 0,
    history: [{ t: 0, c: ROOM_TEMP }],
    running: true,
    mode: "auto",
    scenario: "stable",
    speed: 3,
    seed: 20261026,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "tick": {
      if (!state.running || state.mode !== "auto") return state;
      const dt = (TICK_MS / 1000) * state.speed;
      const config = SCENARIO_CONFIG[state.scenario];
      const noise = gaussian(state.seed);
      // У спокійному сценарії температура тягне назад до кімнатної — без стрибків.
      const calmPull =
        state.scenario === "stable"
          ? clamp((ROOM_TEMP - state.temperature) * 0.012, -0.2, 0.2)
          : 0;
      const next = clamp(
        state.temperature +
          (config.drift + calmPull) * dt +
          noise.value * config.noise * Math.sqrt(dt),
        TEMP_MIN,
        TEMP_MAX,
      );
      const simSeconds = state.simSeconds + dt;
      return {
        ...state,
        temperature: next,
        simSeconds,
        seed: noise.seed,
        history: appendSample(state.history, { t: simSeconds, c: next }),
      };
    }
    case "run":
      return { ...state, running: action.running };
    case "mode": {
      if (action.mode === state.mode) return state;
      const baseline = [{ t: state.simSeconds, c: state.temperature }];
      if (action.mode === "manual") {
        return { ...state, mode: "manual", history: baseline };
      }
      return { ...state, mode: "auto", running: true, history: baseline };
    }
    case "scenario": {
      if (action.scenario === state.scenario) return state;
      // Новий сценарій починає власне вікно: тенденція рахується від перемикання.
      return {
        ...state,
        scenario: action.scenario,
        history: [{ t: state.simSeconds, c: state.temperature }],
      };
    }
    case "speed":
      return { ...state, speed: action.speed };
    case "temperature":
      if (state.mode !== "manual") return state;
      return { ...state, temperature: clamp(action.temperature, TEMP_MIN, TEMP_MAX) };
    case "reset":
      return initial();
    default:
      return state;
  }
}

export type ThermoReadout = {
  temperature: number;
  value: string;
  unitLabel: string;
  delta: number;
  deltaText: string;
  trend: ThermoTrend;
  trendLabel: string;
  arrow: string;
  windowText: string;
  status: string;
  statusNote: string;
  zone: ThermoZone;
};

export type ThermoController = {
  temperature: number;
  unit: ThermoUnit;
  mode: ThermoMode;
  scenario: ThermoScenario;
  speed: number;
  running: boolean;
  elapsed: string;
  readout: ThermoReadout;
  changeUnit: (next: ThermoUnit) => void;
  changeMode: (next: ThermoMode) => void;
  changeScenario: (next: ThermoScenario) => void;
  changeSpeed: (next: number) => void;
  toggleRunning: () => void;
  setManualTemperature: (celsius: number) => void;
  reset: () => void;
};

export function useThermo(): ThermoController {
  const [state, dispatch] = useReducer(reducer, undefined, initial);
  const [unit, setUnit] = useState<ThermoUnit>("c");

  useEffect(() => {
    if (!state.running || state.mode !== "auto") return;
    const id = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS);
    return () => window.clearInterval(id);
  }, [state.running, state.mode]);

  const readout = useMemo<ThermoReadout>(() => {
    // Вікно обмежене і хвилиною, і тим, скільки даних реально є
    // після останнього перемикання режиму/сценарію.
    const span = state.simSeconds - (state.history[0]?.t ?? state.simSeconds);
    const windowSeconds = Math.max(0, Math.min(WINDOW_SECONDS, span));
    const windowStart = state.simSeconds - windowSeconds;
    let base = state.history[0] ?? { t: 0, c: state.temperature };
    for (const sample of state.history) {
      if (sample.t <= windowStart) base = sample;
      else break;
    }

    const autoDelta = state.temperature - base.c;
    const delta = state.mode === "manual" ? 0 : autoDelta;
    const threshold = 0.2 + 1.4 * (windowSeconds / WINDOW_SECONDS);
    const trend: ThermoTrend =
      state.mode === "manual"
        ? "manual"
        : windowSeconds < 1
          ? "stable"
          : delta > threshold
            ? "rising"
            : delta < -threshold
              ? "falling"
              : "stable";

    const windowText =
      state.mode === "manual"
        ? "від початку ручного"
        : windowSeconds < 5
          ? "дані накопичуються"
          : windowSeconds < 60
            ? `за ${Math.round(windowSeconds)} с`
            : `за ${(windowSeconds / 60).toFixed(windowSeconds % 60 === 0 ? 0 : 1)} хв`;

    const zone = zoneOf(state.temperature);

    return {
      temperature: state.temperature,
      value: formatTemp(state.temperature, unit),
      unitLabel: UNIT_LABEL[unit],
      delta,
      deltaText: state.mode === "manual" ? "—" : formatDelta(delta, unit),
      trend,
      trendLabel: TREND_LABEL[trend],
      arrow: trend === "rising" ? "↑" : trend === "falling" ? "↓" : trend === "manual" ? "•" : "→",
      windowText,
      status: zone.label,
      statusNote: zone.note,
      zone: zone.id,
    };
  }, [state.temperature, state.simSeconds, state.history, state.mode, unit]);

  const totalSeconds = Math.floor(state.simSeconds);
  const elapsed = `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;

  return {
    temperature: state.temperature,
    unit,
    mode: state.mode,
    scenario: state.scenario,
    speed: state.speed,
    running: state.running,
    elapsed,
    readout,
    changeUnit: setUnit,
    changeMode: (mode) => dispatch({ type: "mode", mode }),
    changeScenario: (scenario) => dispatch({ type: "scenario", scenario }),
    changeSpeed: (speed) => dispatch({ type: "speed", speed }),
    toggleRunning: () => dispatch({ type: "run", running: !state.running }),
    setManualTemperature: (temperature) => dispatch({ type: "temperature", temperature }),
    reset: () => dispatch({ type: "reset" }),
  };
}
