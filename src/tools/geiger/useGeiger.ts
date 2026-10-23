import { useEffect, useRef, useState } from "react";

import { ClickAudio } from "./audio";

/** Перерахунок: 175 імпульсів за хвилину ≈ 1 µSv/год. */
export const CPM_PER_USVH = 175;
/** Вікно, за яким рахуємо CPM. */
export const RATE_WINDOW_MS = 12_000;
export const DOSE_MIN = 0.05;
export const DOSE_MAX = 9.99;

const TICK_MS = 250;
const WARMUP_MS = 1600;
const PUMP_RESAMPLE_MS = 600;
const HISTORY_LENGTH = 48;

export type GeigerMode = "auto" | "manual" | "decay";
export type GeigerStatus = "off" | "warming" | "on";
export type GeigerLevel = "calm" | "elevated" | "danger";
export type DecayIsotope = "tc99m" | "i131";

export const ISOTOPES: Record<DecayIsotope, { label: string; halfLife: number; start: number }> = {
  tc99m: { label: "Tc-99m", halfLife: 6.01, start: 2.6 },
  i131: { label: "I-131", halfLife: 192.2, start: 1.8 },
};

export type GeigerReadout = {
  cpm: number;
  dose: number;
  peak: number;
  total: number;
  needle: number;
  level: GeigerLevel;
  history: number[];
  seconds: number;
  anomaly: boolean;
  /** Скільки активності лишилось від початкової, 1..0. */
  decayShare: number;
  /** Скільки «годин» минуло на годиннику розпаду (1 с = 1 год). */
  decayHours: number;
};

const EMPTY: GeigerReadout = {
  cpm: 0,
  dose: 0,
  peak: 0,
  total: 0,
  needle: 0,
  level: "calm",
  history: [],
  seconds: 0,
  anomaly: false,
  decayShare: 1,
  decayHours: 0,
};

type Sim = {
  clicks: number[];
  total: number;
  peak: number;
  needle: number;
  history: number[];
  /** Поточна «справжня» доза, до якої плавно тягнеться симуляція. */
  condition: number;
  anomalyUntil: number;
  anomalyPower: number;
  decayStart: number;
  decayDose: number;
  startedAt: number;
  ticks: number;
};

function createSim(): Sim {
  return {
    clicks: [],
    total: 0,
    peak: 0,
    needle: 0,
    history: [],
    condition: 0,
    anomalyUntil: 0,
    anomalyPower: 0,
    decayStart: Date.now(),
    decayDose: ISOTOPES.tc99m.start,
    startedAt: Date.now(),
    ticks: 0,
  };
}

function targetDose(
  mode: GeigerMode,
  manual: number,
  instability: number,
  isotope: DecayIsotope,
  sim: Sim,
  now: number,
) {
  if (mode === "manual") return manual;

  if (mode === "decay") {
    // 1 секунда реального часу = 1 година життя ізотопу.
    const hours = (now - sim.decayStart) / 1000;
    return sim.decayDose * Math.pow(0.5, hours / ISOTOPES[isotope].halfLife);
  }

  const base = 0.07 + (instability / 100) * 0.62;
  if (sim.anomalyUntil > now) {
    const left = (sim.anomalyUntil - now) / 1000;
    return base + sim.anomalyPower * Math.min(1, left / 1.5);
  }
  return base;
}

function levelOf(dose: number): GeigerLevel {
  if (dose >= 1) return "danger";
  if (dose >= 0.3) return "elevated";
  return "calm";
}

export function useGeiger() {
  const [status, setStatus] = useState<GeigerStatus>("off");
  const [mode, setMode] = useState<GeigerMode>("auto");
  const [manualDose, setManualDoseState] = useState(0.35);
  const [instability, setInstabilityState] = useState(25);
  const [isotope, setIsotopeState] = useState<DecayIsotope>("tc99m");
  const [sound, setSound] = useState(false);
  const [volume, setVolumeState] = useState(0.5);
  const [readout, setReadout] = useState<GeigerReadout>(EMPTY);

  const statusRef = useRef<GeigerStatus>("off");
  const soundRef = useRef(false);
  const modeRef = useRef<GeigerMode>("auto");
  const doseRef = useRef(0.35);
  const instabilityRef = useRef(25);
  const isotopeRef = useRef<DecayIsotope>("tc99m");
  const volumeRef = useRef(0.5);

  const sim = useRef<Sim>(createSim());
  const audioRef = useRef<ClickAudio | null>(null);
  const warmTimer = useRef<number | null>(null);
  const clickTimer = useRef<number | null>(null);
  const reduced = useRef(false);

  const tubeRef = useRef<HTMLSpanElement | null>(null);
  const pulseRef = useRef<HTMLSpanElement | null>(null);

  const getAudio = () => {
    if (!audioRef.current) audioRef.current = new ClickAudio();
    return audioRef.current;
  };

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    return () => {
      if (warmTimer.current !== null) clearTimeout(warmTimer.current);
      if (clickTimer.current !== null) clearTimeout(clickTimer.current);
      audioRef.current?.close();
    };
  }, []);

  const resetSim = () => {
    const now = Date.now();
    const next = createSim();
    next.startedAt = now;
    next.decayStart = now;
    next.decayDose = ISOTOPES[isotopeRef.current].start;
    next.condition = targetDose(
      modeRef.current,
      doseRef.current,
      instabilityRef.current,
      isotopeRef.current,
      next,
      now,
    );
    sim.current = next;
    setReadout(EMPTY);
  };

  const power = () => {
    if (statusRef.current === "off") {
      resetSim();
      statusRef.current = "warming";
      setStatus("warming");
      if (soundRef.current) void getAudio().enable();
      if (warmTimer.current !== null) clearTimeout(warmTimer.current);
      warmTimer.current = window.setTimeout(() => {
        warmTimer.current = null;
        statusRef.current = "on";
        setStatus("on");
      }, WARMUP_MS);
      return;
    }

    statusRef.current = "off";
    setStatus("off");
    if (warmTimer.current !== null) {
      clearTimeout(warmTimer.current);
      warmTimer.current = null;
    }
  };

  const reset = () => {
    resetSim();
  };

  const changeMode = (next: GeigerMode) => {
    if (next === modeRef.current) return;
    modeRef.current = next;
    setMode(next);
    if (next === "decay") {
      sim.current.decayStart = Date.now();
      sim.current.decayDose = ISOTOPES[isotopeRef.current].start;
    }
  };

  const setManualDose = (value: number) => {
    doseRef.current = value;
    setManualDoseState(value);
  };

  const setInstability = (value: number) => {
    instabilityRef.current = value;
    setInstabilityState(value);
  };

  const changeIsotope = (next: DecayIsotope) => {
    if (next === isotopeRef.current) return;
    isotopeRef.current = next;
    setIsotopeState(next);
    sim.current.decayStart = Date.now();
    sim.current.decayDose = ISOTOPES[next].start;
  };

  const restartDecay = () => {
    sim.current.decayStart = Date.now();
    sim.current.decayDose = ISOTOPES[isotopeRef.current].start;
  };

  const triggerAnomaly = () => {
    if (modeRef.current !== "auto") return;
    const now = Date.now();
    sim.current.anomalyUntil = now + 6000 + Math.random() * 4000;
    sim.current.anomalyPower = 1.2 + Math.random() * 2.2;
  };

  const toggleSound = () => {
    const next = !soundRef.current;
    soundRef.current = next;
    setSound(next);
    if (next) {
      const audio = getAudio();
      audio.setLevel(volumeRef.current);
      void audio.enable();
    }
  };

  const setVolume = (value: number) => {
    volumeRef.current = value;
    setVolumeState(value);
    audioRef.current?.setLevel(value);
  };

  /* Основний цикл: імпульси за Пуассоном + оновлення показів 4 рази на секунду. */
  useEffect(() => {
    if (status !== "on") return;

    let alive = true;

    const flash = (dose: number) => {
      if (soundRef.current) audioRef.current?.click(Math.min(1, 0.3 + dose / 2.5));
      if (reduced.current) return;

      const tube = tubeRef.current;
      if (tube) {
        tube.animate([{ opacity: 1 }, { opacity: 0.1 }], {
          duration: 150,
          easing: "ease-out",
        });
      }

      const pulse = pulseRef.current;
      if (pulse) {
        pulse.animate([{ opacity: 1 }, { opacity: 0.12 }], {
          duration: 120,
          easing: "ease-out",
        });
      }
    };

    const pump = () => {
      if (!alive) return;
      const current = sim.current;
      const rate = Math.max(0.15, current.condition * CPM_PER_USVH);
      const delay = Math.max(6, (-Math.log(1 - Math.random()) / rate) * 60_000);

      // Експоненційний розподіл не має пам'яті: якщо чекати довго, краще
      // перекинути жереб за 600 мс — тоді зміна дози впливає одразу.
      if (delay > PUMP_RESAMPLE_MS) {
        clickTimer.current = window.setTimeout(pump, PUMP_RESAMPLE_MS);
        return;
      }

      clickTimer.current = window.setTimeout(() => {
        if (!alive) return;
        const now = Date.now();
        const active = sim.current;
        active.clicks.push(now);
        active.total += 1;
        flash(active.condition);
        pump();
      }, delay);
    };

    const tick = () => {
      const now = Date.now();
      const active = sim.current;

      while (active.clicks.length > 0 && active.clicks[0] < now - RATE_WINDOW_MS) {
        active.clicks.shift();
      }

      const cpm = Math.round(active.clicks.length * (60_000 / RATE_WINDOW_MS));
      const dose = cpm / CPM_PER_USVH;
      active.peak = Math.max(active.peak, dose);
      active.needle += (dose - active.needle) * 0.22;
      active.ticks += 1;

      if (active.ticks % 4 === 0) {
        active.history = [...active.history.slice(-(HISTORY_LENGTH - 1)), cpm];
      }

      const target = targetDose(
        modeRef.current,
        doseRef.current,
        instabilityRef.current,
        isotopeRef.current,
        active,
        now,
      );
      active.condition += (target - active.condition) * 0.25;

      const decayHours = (now - active.decayStart) / 1000;

      setReadout({
        cpm,
        dose,
        peak: active.peak,
        total: active.total,
        needle: active.needle,
        level: levelOf(dose),
        history: active.history,
        seconds: Math.floor((now - active.startedAt) / 1000),
        anomaly: active.anomalyUntil > now,
        decayShare: active.decayDose > 0 ? target / active.decayDose : 0,
        decayHours,
      });
    };

    const interval = window.setInterval(tick, TICK_MS);
    pump();

    return () => {
      alive = false;
      clearInterval(interval);
      if (clickTimer.current !== null) {
        clearTimeout(clickTimer.current);
        clickTimer.current = null;
      }
    };
  }, [status]);

  return {
    status,
    mode,
    manualDose,
    instability,
    isotope,
    sound,
    volume,
    readout,
    alarm: status === "on" && readout.level === "danger",
    tubeRef,
    pulseRef,
    power,
    reset,
    changeMode,
    setManualDose,
    setInstability,
    changeIsotope,
    restartDecay,
    triggerAnomaly,
    toggleSound,
    setVolume,
  };
}

export type GeigerController = ReturnType<typeof useGeiger>;
