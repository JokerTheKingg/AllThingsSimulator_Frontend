import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CoinAudio } from "./coinSound";

/** Бік монетки. «heads» — орел, «tails» — решка. */
export type CoinFace = "heads" | "tails";

/** Фаза кидка: лежить, у повітрі, показано результат. */
export type CoinPhase = "idle" | "tossing" | "result";

export type CoinPaceId = "fast" | "standard" | "cinematic";

export type CoinPace = {
  id: CoinPaceId;
  label: string;
  short: string;
  note: string;
  /** Повна тривалість польоту в мс. */
  duration: number;
  /** Скільки повних обертів робить монетка. */
  turns: number;
};

export const PACES: CoinPace[] = [
  {
    id: "fast",
    label: "Швидко",
    short: "Швидко",
    note: "1.5 с · 4 оберти — без зайвих церемоній.",
    duration: 1500,
    turns: 4,
  },
  {
    id: "standard",
    label: "Стандартно",
    short: "Стандарт",
    note: "2.6 с · 6 обертів — помірне напруження.",
    duration: 2600,
    turns: 6,
  },
  {
    id: "cinematic",
    label: "Кінематографічно",
    short: "Кіно",
    note: "4 с · 9 обертів — для рішень, які того варті.",
    duration: 4000,
    turns: 9,
  },
];

export const FACES: { id: CoinFace; label: string; note: string }[] = [
  { id: "heads", label: "Орел", note: "Угорі герб" },
  { id: "tails", label: "Решка", note: "Угорі номінал" },
];

export function faceLabel(face: CoinFace | null): string {
  if (face === "heads") return "Орел";
  if (face === "tails") return "Решка";
  return "—";
}

/**
 * Кут, на якому монетка ляже потрібним боком.
 *
 * Передня грань (орел) стоїть на 0°, тильна (решка) — на 180°. Щоб кидок
 * виглядав кидком, додаємо цілі оберти поверх найближчого повного кола.
 * Кут лишається неперервним, тому наступний кидок не смикається назад.
 */
export function nextAngle(from: number, face: CoinFace, turns: number): number {
  const target = face === "tails" ? 180 : 0;
  const start = Math.ceil(from / 360) * 360;
  return start + turns * 360 + target;
}

export type CoinSpin = {
  id: number;
  from: number;
  to: number;
  face: CoinFace;
  duration: number;
  reduced: boolean;
};

export type CoinToss = {
  id: number;
  face: CoinFace;
  at: number;
};

export type CoinStats = {
  total: number;
  heads: number;
  tails: number;
};

const REDUCED_DURATION = 900;
const REDUCED_TURNS = 2;
/** На цій частці тривалості монетка торкається столу. */
export const IMPACT_AT = 0.86;

/**
 * Чесний кидок: один біт із криптографічного генератора.
 *
 * `Math.random()` теж статистично рівний, але CSPRNG прибирає будь-які
 * сумніви в перекосі: 2^32 парне, тож молодший біт рівноймовірний.
 * Fallback — для середовищ без `crypto` (старий Safari, тести).
 */
function flipFace(): CoinFace {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    return (buffer[0] & 1) === 0 ? "heads" : "tails";
  }
  return Math.random() < 0.5 ? "heads" : "tails";
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useCoin() {
  const [phase, setPhase] = useState<CoinPhase>("idle");
  const [face, setFace] = useState<CoinFace | null>(null);
  const [spin, setSpin] = useState<CoinSpin | null>(null);
  const [history, setHistory] = useState<CoinToss[]>([]);
  const [paceId, setPaceId] = useState<CoinPaceId>("standard");
  const [sound, setSoundState] = useState(false);
  const [volume, setVolumeState] = useState(0.55);

  const busyRef = useRef(false);
  const angleRef = useRef(0);
  const spinIdRef = useRef(0);
  const tossIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const audioRef = useRef<CoinAudio | null>(null);

  const audio = useCallback(() => {
    if (!audioRef.current) audioRef.current = new CoinAudio();
    return audioRef.current;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const toss = useCallback(() => {
    if (busyRef.current) return;
    busyRef.current = true;

    const pace = PACES.find((item) => item.id === paceId) ?? PACES[1];
    const reduced = prefersReducedMotion();
    const duration = reduced ? Math.min(REDUCED_DURATION, pace.duration) : pace.duration;
    const turns = reduced ? REDUCED_TURNS : pace.turns;

    // Результат фіксується до анімації — далі він лише показується.
    const outcome: CoinFace = flipFace();
    const from = angleRef.current;
    const to = nextAngle(from, outcome, turns);
    angleRef.current = to;

    spinIdRef.current += 1;
    setSpin({
      id: spinIdRef.current,
      from,
      to,
      face: outcome,
      duration,
      reduced,
    });
    setFace(outcome);
    setPhase("tossing");

    if (sound) {
      const instance = audio();
      instance.whoosh();
      instance.spin((duration * IMPACT_AT) / 1000);
    }

    clearTimers();
    const impact = window.setTimeout(() => {
      if (sound) audio().ting();
    }, duration * IMPACT_AT);
    const finish = window.setTimeout(() => {
      setPhase("result");
      tossIdRef.current += 1;
      const entry: CoinToss = {
        id: tossIdRef.current,
        face: outcome,
        at: Date.now(),
      };
      setHistory((prev) => [entry, ...prev]);
      busyRef.current = false;
    }, duration);
    const timers = [impact, finish];

    // Відскоки: у звичайному темпі монетка торкається столу ще двічі.
    if (sound && !reduced) {
      timers.push(
        window.setTimeout(() => {
          audio().bounce(1);
        }, duration * 0.945),
        window.setTimeout(() => {
          audio().bounce(0.55);
        }, duration * 0.99),
      );
    }

    timersRef.current = timers;
  }, [audio, clearTimers, paceId, sound]);

  const setPace = useCallback((next: CoinPaceId) => {
    setPaceId(next);
  }, []);

  const setSound = useCallback(
    (next: boolean) => {
      if (next) {
        const instance = audio();
        const ok = instance.enable();
        instance.setLevel(volume);
        setSoundState(ok);
      } else {
        audioRef.current?.disable();
        setSoundState(false);
      }
    },
    [audio, volume],
  );

  const setVolume = useCallback((value: number) => {
    const clamped = Math.min(1, Math.max(0, value));
    setVolumeState(clamped);
    audioRef.current?.setLevel(clamped);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      audioRef.current?.disable();
    };
  }, [clearTimers]);

  const stats = useMemo<CoinStats>(() => {
    const heads = history.reduce((sum, item) => sum + (item.face === "heads" ? 1 : 0), 0);
    return { total: history.length, heads, tails: history.length - heads };
  }, [history]);

  const pace = useMemo(
    () => PACES.find((item) => item.id === paceId) ?? PACES[1],
    [paceId],
  );

  return {
    phase,
    face,
    spin,
    history,
    stats,
    pace,
    paceId,
    sound,
    volume,
    toss,
    setPace,
    setSound,
    setVolume,
    clearHistory,
  };
}

export type CoinController = ReturnType<typeof useCoin>;
