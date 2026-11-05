import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type WaveForm = "sine" | "square" | "triangle" | "sawtooth";

export const FORMS: Array<{ id: WaveForm; label: string; note: string }> = [
  {
    id: "sine",
    label: "Синусоїда",
    note: "Плавна хвиля — базова форма змінного струму.",
  },
  {
    id: "square",
    label: "Прямокутний",
    note: "Миттєві переходи між +A і −A. У симуляції фронти ідеальні.",
  },
  {
    id: "triangle",
    label: "Трикутний",
    note: "Лінійне наростання й спад — як у генераторі розгортки.",
  },
  {
    id: "sawtooth",
    label: "Пилкоподібний",
    note: "Поступове наростання і різкий спад до початку.",
  },
];

export const FREQ_MIN = 0.5;
export const FREQ_MAX = 20;
export const AMP_MIN = 0.1;
export const AMP_MAX = 5;
export const OFFSET_MIN = -5;
export const OFFSET_MAX = 5;
/** Мілісекунди на одну горизонтальну поділку. */
export const TIME_DIVS = [1, 2, 5, 10, 20, 50, 100, 200, 500] as const;
export const DIVISIONS_X = 10;
export const DIVISIONS_Y = 8;
/** Вольт на вертикальну поділку — обирається так, щоб сигнал уміщався. */
export const VOLT_SCALES = [0.1, 0.2, 0.5, 1, 2, 5] as const;
/** Як часто оновлюються числа в інфо-панелі (мс). */
export const READOUT_INTERVAL_MS = 100;

export type OscParams = {
  form: WaveForm;
  frequency: number;
  amplitude: number;
  offset: number;
  timeDiv: number;
};

export const DEFAULT_PARAMS: OscParams = {
  form: "sine",
  frequency: 2,
  amplitude: 2,
  offset: 0,
  timeDiv: 50,
};

export type OscLive = {
  /** Миттєва напруга на правому краї екрана, V. */
  voltage: number;
  /** Скільки секунд минуло від старту/скидання. */
  elapsed: number;
};

export type OscReadout = {
  formLabel: string;
  formShort: string;
  frequencyText: string;
  periodText: string;
  amplitudeText: string;
  peakToPeakText: string;
  offsetText: string;
  windowText: string;
  scanText: string;
  voltScaleText: string;
  voltScale: number;
  cyclesText: string;
  cyclesShortText: string;
};

export type OscController = {
  params: OscParams;
  running: boolean;
  live: OscLive;
  readout: OscReadout;
  /** Накопичена фаза в циклах; читає canvas, не React. */
  phase: { current: number };
  /** Час роботи в секундах; читає canvas і статус. */
  elapsed: { current: number };
  setForm: (form: WaveForm) => void;
  setFrequency: (hz: number) => void;
  setAmplitude: (volts: number) => void;
  setOffset: (volts: number) => void;
  setTimeDiv: (ms: number) => void;
  toggleRunning: () => void;
  reset: () => void;
  /** Прилад реєструє свою функцію малювання; цикл кличе її щокадру. */
  bindFrame: (draw: (() => void) | null) => void;
  /**
   * Вузол для миттєвої напруги: значення пишеться щокадру напряму в DOM,
   * щоб не ре-рендерити React 60 разів на секунду.
   */
  bindVoltage: (node: HTMLSpanElement | null) => void;
};

/** Один період будь-якої форми: cycles — довільне число обертів фази. */
export function waveSample(form: WaveForm, cycles: number) {
  let u = cycles % 1;
  if (u < 0) u += 1;

  switch (form) {
    case "sine":
      return Math.sin(u * Math.PI * 2);
    case "square":
      return u < 0.5 ? 1 : -1;
    case "triangle":
      return 1 - 4 * Math.abs(u - 0.5);
    case "sawtooth":
      return u * 2 - 1;
  }
}

export function signalVoltage(params: OscParams, cycles: number) {
  return params.offset + params.amplitude * waveSample(params.form, cycles);
}

/** Найменший масштаб, за якого сигнал із запасом уміщається у 8 поділок. */
export function pickVoltScale(offset: number, amplitude: number) {
  const peak = Math.abs(offset) + amplitude;
  const limit = DIVISIONS_Y / 2 - 0.1;
  return VOLT_SCALES.find((scale) => peak <= scale * limit) ?? VOLT_SCALES[VOLT_SCALES.length - 1];
}

/** Секунди на весь екран. */
export function windowSeconds(timeDivMs: number) {
  return (timeDivMs * DIVISIONS_X) / 1000;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function formatPeriod(ms: number) {
  if (ms >= 100) return `${Math.round(ms)} мс`;
  if (ms >= 10) return `${ms.toFixed(1)} мс`;
  return `${ms.toFixed(2)} мс`;
}

function formatWindow(ms: number) {
  if (ms >= 1000) {
    const seconds = ms / 1000;
    return `${Number.isInteger(seconds) ? seconds : seconds.toFixed(2)} с`;
  }
  return `${Math.round(ms)} мс`;
}

export function formatVoltage(volts: number) {
  // −0.00 виглядає як помилка, тому близькі до нуля значення показуємо як +0.00.
  const value = Math.abs(volts) < 0.005 ? 0 : volts;
  const sign = value < 0 ? "−" : "+";
  return `${sign}${Math.abs(value).toFixed(2)}`;
}

export function formatOffset(volts: number) {
  const value = Math.abs(volts) < 0.05 ? 0 : volts;
  if (value === 0) return "0.0";
  return `${value < 0 ? "−" : "+"}${Math.abs(value).toFixed(1)}`;
}

export function formatElapsed(seconds: number) {
  if (seconds < 60) return `${seconds.toFixed(1)} с`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useOscilloscope(): OscController {
  const [params, setParams] = useState<OscParams>(DEFAULT_PARAMS);
  // Для тих, кому рух заважає, прилад стартує на паузі — статичний кадр.
  const [running, setRunning] = useState(() => !prefersReducedMotion());
  const [live, setLive] = useState<OscLive>({ voltage: DEFAULT_PARAMS.offset, elapsed: 0 });

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const runningRef = useRef(running);
  runningRef.current = running;

  const phase = useRef(0);
  const elapsed = useRef(0);
  const drawRef = useRef<(() => void) | null>(null);
  const lastEmitRef = useRef(0);
  const voltageNodeRef = useRef<HTMLSpanElement | null>(null);

  const bindFrame = useCallback((draw: (() => void) | null) => {
    drawRef.current = draw;
  }, []);

  const writeVoltage = useCallback(() => {
    const node = voltageNodeRef.current;
    if (!node) return;
    node.textContent = formatVoltage(signalVoltage(paramsRef.current, phase.current));
  }, []);

  const bindVoltage = useCallback(
    (node: HTMLSpanElement | null) => {
      voltageNodeRef.current = node;
      if (node) writeVoltage();
    },
    [writeVoltage],
  );

  const computeLive = useCallback((): OscLive => {
    const current = paramsRef.current;
    return {
      voltage: signalVoltage(current, phase.current),
      elapsed: elapsed.current,
    };
  }, []);

  useEffect(() => {
    if (!running) return;

    let raf = 0;
    let last = 0;

    const step = (ts: number) => {
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;

      elapsed.current += dt;
      phase.current += paramsRef.current.frequency * dt;

      drawRef.current?.();
      writeVoltage();

      if (ts - lastEmitRef.current >= READOUT_INTERVAL_MS) {
        lastEmitRef.current = ts;
        setLive(computeLive());
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [running, computeLive, writeVoltage]);

  // Зміна будь-якого параметра на паузі має одразу оновити і кадр, і числа.
  useEffect(() => {
    if (running) return;
    drawRef.current?.();
    writeVoltage();
    setLive(computeLive());
  }, [params, running, computeLive, writeVoltage]);

  const setForm = useCallback((form: WaveForm) => {
    setParams((current) => ({ ...current, form }));
  }, []);

  const setFrequency = useCallback((hz: number) => {
    setParams((current) => ({
      ...current,
      frequency: clamp(Number.isFinite(hz) ? hz : current.frequency, FREQ_MIN, FREQ_MAX),
    }));
  }, []);

  const setAmplitude = useCallback((volts: number) => {
    setParams((current) => ({
      ...current,
      amplitude: clamp(Number.isFinite(volts) ? volts : current.amplitude, AMP_MIN, AMP_MAX),
    }));
  }, []);

  const setOffset = useCallback((volts: number) => {
    setParams((current) => ({
      ...current,
      offset: clamp(Number.isFinite(volts) ? volts : current.offset, OFFSET_MIN, OFFSET_MAX),
    }));
  }, []);

  const setTimeDiv = useCallback((ms: number) => {
    setParams((current) => {
      const nearest = TIME_DIVS.reduce(
        (best, item) => (Math.abs(item - ms) < Math.abs(best - ms) ? item : best),
        TIME_DIVS[0],
      );
      return { ...current, timeDiv: nearest };
    });
  }, []);

  const toggleRunning = useCallback(() => {
    if (runningRef.current) {
      setLive(computeLive());
      drawRef.current?.();
      writeVoltage();
      setRunning(false);
    } else {
      setRunning(true);
    }
  }, [computeLive, writeVoltage]);

  const reset = useCallback(() => {
    phase.current = 0;
    elapsed.current = 0;
    lastEmitRef.current = 0;
    // paramsRef оновлюється на рендері; для кадру одразу після скидання
    // підставляємо типові значення синхронно.
    paramsRef.current = DEFAULT_PARAMS;
    setParams(DEFAULT_PARAMS);
    // Стан розгортки не змінюємо: на паузі скидання лишається на паузі.
    setLive({ voltage: DEFAULT_PARAMS.offset, elapsed: 0 });
    drawRef.current?.();
    writeVoltage();
  }, [writeVoltage]);

  const readout = useMemo<OscReadout>(() => {
    const form = FORMS.find((item) => item.id === params.form) ?? FORMS[0];
    const periodMs = 1000 / params.frequency;
    const windowMs = params.timeDiv * DIVISIONS_X;
    const voltScale = pickVoltScale(params.offset, params.amplitude);

    return {
      formLabel: form.label,
      formShort: form.label.toUpperCase(),
      frequencyText: `${params.frequency.toFixed(1)} Hz`,
      periodText: formatPeriod(periodMs),
      amplitudeText: `${params.amplitude.toFixed(1)} V`,
      peakToPeakText: `${(params.amplitude * 2).toFixed(1)} V`,
      offsetText: `${formatOffset(params.offset)} V`,
      windowText: formatWindow(windowMs),
      scanText: `${params.timeDiv} мс/поділ`,
      voltScaleText: `${voltScale} V/поділ`,
      voltScale,
      cyclesText: `≈ ${(windowMs / periodMs).toFixed(1)} періодів у кадрі`,
      cyclesShortText: `≈ ${(windowMs / periodMs).toFixed(1)}`,
    };
  }, [params]);

  return {
    params,
    running,
    live,
    readout,
    phase,
    elapsed,
    setForm,
    setFrequency,
    setAmplitude,
    setOffset,
    setTimeDiv,
    toggleRunning,
    reset,
    bindFrame,
    bindVoltage,
  };
}
