import { useEffect, useMemo, useReducer, useState } from "react";

/** Межі друкованої шкали приладу. */
export const HPA_MIN = 960;
export const HPA_MAX = 1060;
/** Реалістичний діапазон симуляції біля рівня моря. */
export const SIM_MIN = 980;
export const SIM_MAX = 1040;
export const NORMAL_HPA = 1013.25;
export const MMHG_PER_HPA = 0.750062;
/** Вікно, за яке рахується зміна тиску, у секундах симуляції. */
export const WINDOW_SECONDS = 180;
export const TICK_MS = 500;
export const SPEEDS = [1, 3, 8] as const;

export type BaroUnit = "hpa" | "mbar" | "mmhg";
export type BaroMode = "auto" | "manual";
export type BaroScenario = "calm" | "rising" | "falling";
export type BaroTrend = "rising" | "falling" | "stable" | "manual";

export const UNIT_LABEL: Record<BaroUnit, string> = {
  hpa: "hPa",
  mbar: "mbar",
  mmhg: "мм рт. ст.",
};

export const UNITS: Array<{ id: BaroUnit; label: string }> = [
  { id: "hpa", label: "hPa" },
  { id: "mbar", label: "mbar" },
  { id: "mmhg", label: "мм рт. ст." },
];

export const MODES: Array<{ id: BaroMode; label: string; note: string }> = [
  { id: "auto", label: "Авто", note: "Браузер веде тиск сам, як справжня погода." },
  { id: "manual", label: "Ручний", note: "Ти ставиш показник — прилад лише показує його." },
];

export const SCENARIOS: Array<{
  id: BaroScenario;
  label: string;
  note: string;
}> = [
  { id: "calm", label: "Стабільно", note: "Тиск тримається близько норми й лише дихає." },
  { id: "rising", label: "Зростання", note: "Поступово повзе вгору — до антициклону." },
  { id: "falling", label: "Падіння", note: "Поступово сповзає вниз — наближається циклон." },
];

const SCENARIO_CONFIG: Record<BaroScenario, { drift: number; noise: number }> = {
  calm: { drift: 0, noise: 0.02 },
  rising: { drift: 0.055, noise: 0.03 },
  falling: { drift: -0.055, noise: 0.03 },
};

export const MANUAL_PRESETS = [
  { label: "Норма", value: NORMAL_HPA },
  { label: "Циклон", value: 995 },
  { label: "Антициклон", value: 1032 },
];

const TREND_LABEL: Record<BaroTrend, string> = {
  rising: "ТИСК ЗРОСТАЄ",
  falling: "ТИСК ЗНИЖУЄТЬСЯ",
  stable: "ТИСК СТАБІЛЬНИЙ",
  manual: "РУЧНЕ ЗАДАННЯ",
};

const TREND_NOTE: Record<BaroTrend, string> = {
  rising:
    "Показник вищий, ніж на початку вікна. Побутова прикмета: ріст тиску схиляє до прояснення.",
  falling:
    "Показник нижчий, ніж на початку вікна. Побутова прикмета: падіння схиляє до хмар і опадів.",
  stable:
    "Зміна менша за кілька десятих гектопаскаля — для приладу це спокійний тиск.",
  manual:
    "Значення задаєш ти. Симуляція не рахує тенденцію і не змінює тиск сама.",
};

type Sample = { t: number; p: number };

type State = {
  pressure: number;
  simSeconds: number;
  history: Sample[];
  running: boolean;
  mode: BaroMode;
  scenario: BaroScenario;
  speed: number;
  manualStart: number;
  seed: number;
};

type Action =
  | { type: "tick" }
  | { type: "run"; running: boolean }
  | { type: "mode"; mode: BaroMode }
  | { type: "scenario"; scenario: BaroScenario }
  | { type: "speed"; speed: number }
  | { type: "pressure"; pressure: number }
  | { type: "reset" };

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function toUnit(hpa: number, unit: BaroUnit) {
  return unit === "mmhg" ? hpa * MMHG_PER_HPA : hpa;
}

export function fromUnit(value: number, unit: BaroUnit) {
  return unit === "mmhg" ? value / MMHG_PER_HPA : value;
}

export function formatPressure(hpa: number, unit: BaroUnit) {
  return toUnit(hpa, unit).toFixed(1);
}

export function formatDelta(deltaHpa: number, unit: BaroUnit) {
  const value = toUnit(deltaHpa, unit);
  const sign = value > 0.049 ? "+" : value < -0.049 ? "−" : "±";
  return `${sign}${Math.abs(value).toFixed(1)} ${UNIT_LABEL[unit]}`;
}

/** Діапазон повзунка в поточних одиницях. */
export function unitRange(unit: BaroUnit) {
  return {
    min: Number(toUnit(HPA_MIN, unit).toFixed(1)),
    max: Number(toUnit(HPA_MAX, unit).toFixed(1)),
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
    pressure: NORMAL_HPA,
    simSeconds: 0,
    history: [{ t: 0, p: NORMAL_HPA }],
    running: true,
    mode: "auto",
    scenario: "calm",
    speed: 3,
    manualStart: NORMAL_HPA,
    seed: 20261024,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "tick": {
      if (!state.running || state.mode !== "auto") return state;
      const dt = (TICK_MS / 1000) * state.speed;
      const config = SCENARIO_CONFIG[state.scenario];
      const noise = gaussian(state.seed);
      // У спокійному сценарії тиск тягне назад до норми — без стрибків.
      // Обмежуємо силу повернення, щоб після ручного 1060 hPa прилад не падав за секунди.
      const calmPull =
        state.scenario === "calm"
          ? clamp((NORMAL_HPA - state.pressure) * 0.006, -0.08, 0.08)
          : 0;
      // Після ручного режиму тиск може стояти за межами робочого діапазону.
      // Повертаємо його плавно: стрибок стрілки на пів шкали читається як збій.
      const rangePull =
        state.pressure < SIM_MIN
          ? Math.min((SIM_MIN - state.pressure) * 0.05, 0.35)
          : state.pressure > SIM_MAX
            ? -Math.min((state.pressure - SIM_MAX) * 0.05, 0.35)
            : 0;
      const next = clamp(
        state.pressure +
          (config.drift + calmPull + rangePull) * dt +
          noise.value * config.noise * Math.sqrt(dt),
        HPA_MIN,
        HPA_MAX,
      );
      const simSeconds = state.simSeconds + dt;
      return {
        ...state,
        pressure: next,
        simSeconds,
        seed: noise.seed,
        history: appendSample(state.history, { t: simSeconds, p: next }),
      };
    }
    case "run":
      return { ...state, running: action.running };
    case "mode": {
      if (action.mode === state.mode) return state;
      const baseline = [{ t: state.simSeconds, p: state.pressure }];
      if (action.mode === "manual") {
        return { ...state, mode: "manual", manualStart: state.pressure, history: baseline };
      }
      return { ...state, mode: "auto", running: true, history: baseline };
    }
    case "scenario": {
      if (action.scenario === state.scenario) return state;
      // Новий сценарій починає власне вікно: тенденція рахується від перемикання,
      // інакше попередній рух тиску ще кілька хвилин перекриває новий напрямок.
      return {
        ...state,
        scenario: action.scenario,
        history: [{ t: state.simSeconds, p: state.pressure }],
      };
    }
    case "speed":
      return { ...state, speed: action.speed };
    case "pressure":
      if (state.mode !== "manual") return state;
      return { ...state, pressure: clamp(action.pressure, HPA_MIN, HPA_MAX) };
    case "reset":
      return initial();
    default:
      return state;
  }
}

export type BaroReadout = {
  pressure: number;
  value: string;
  unitLabel: string;
  delta: number;
  deltaText: string;
  trend: BaroTrend;
  trendLabel: string;
  trendNote: string;
  arrow: string;
  windowText: string;
};

export type BaroController = {
  pressure: number;
  unit: BaroUnit;
  mode: BaroMode;
  scenario: BaroScenario;
  speed: number;
  running: boolean;
  elapsed: string;
  readout: BaroReadout;
  changeUnit: (next: BaroUnit) => void;
  changeMode: (next: BaroMode) => void;
  changeScenario: (next: BaroScenario) => void;
  changeSpeed: (next: number) => void;
  toggleRunning: () => void;
  setManualPressure: (hpa: number) => void;
  reset: () => void;
};

export function useBarometer(): BaroController {
  const [state, dispatch] = useReducer(reducer, undefined, initial);
  const [unit, setUnit] = useState<BaroUnit>("hpa");

  useEffect(() => {
    if (!state.running || state.mode !== "auto") return;
    const id = window.setInterval(() => dispatch({ type: "tick" }), TICK_MS);
    return () => window.clearInterval(id);
  }, [state.running, state.mode]);

  const readout = useMemo<BaroReadout>(() => {
    // Вікно обмежене і трьома хвилинами, і тим, скільки даних реально є
    // після останнього перемикання режиму/сценарію.
    const span = state.simSeconds - (state.history[0]?.t ?? state.simSeconds);
    const windowSeconds = Math.max(0, Math.min(WINDOW_SECONDS, span));
    const windowStart = state.simSeconds - windowSeconds;
    let base = state.history[0] ?? { t: 0, p: state.pressure };
    for (const sample of state.history) {
      if (sample.t <= windowStart) base = sample;
      else break;
    }

    const autoDelta = state.pressure - base.p;
    const delta = state.mode === "manual" ? state.pressure - state.manualStart : autoDelta;
    const threshold = 0.15 + 0.55 * (windowSeconds / WINDOW_SECONDS);
    const trend: BaroTrend =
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

    return {
      pressure: state.pressure,
      value: formatPressure(state.pressure, unit),
      unitLabel: UNIT_LABEL[unit],
      delta,
      deltaText: state.mode === "manual" && Math.abs(delta) < 0.05 ? "—" : formatDelta(delta, unit),
      trend,
      trendLabel: TREND_LABEL[trend],
      trendNote: TREND_NOTE[trend],
      arrow: trend === "rising" ? "↑" : trend === "falling" ? "↓" : trend === "manual" ? "•" : "→",
      windowText,
    };
  }, [state.pressure, state.simSeconds, state.history, state.mode, state.manualStart, unit]);

  const totalSeconds = Math.floor(state.simSeconds);
  const elapsed = `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;

  return {
    pressure: state.pressure,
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
    setManualPressure: (pressure) => dispatch({ type: "pressure", pressure }),
    reset: () => dispatch({ type: "reset" }),
  };
}

