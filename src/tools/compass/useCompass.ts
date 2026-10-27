import { useCallback, useMemo, useReducer } from "react";

/** Як показувати головне значення: градусами чи назвою сторони світу. */
export type CompassDisplay = "deg" | "card";

export type CompassCardinal = {
  id: string;
  /** Скорочено, українською: Пн, ПнСх, Сх… */
  short: string;
  /** Повна назва: Північ, Північний схід… */
  full: string;
  /** Позначка на циферблаті: N, NE, E… */
  latin: string;
  deg: number;
};

/** Вісім напрямків по 45°, починаючи з півночі. */
export const CARDINALS: CompassCardinal[] = [
  { id: "n", short: "Пн", full: "Північ", latin: "N", deg: 0 },
  { id: "ne", short: "ПнСх", full: "Північний схід", latin: "NE", deg: 45 },
  { id: "e", short: "Сх", full: "Схід", latin: "E", deg: 90 },
  { id: "se", short: "ПдСх", full: "Південний схід", latin: "SE", deg: 135 },
  { id: "s", short: "Пд", full: "Південь", latin: "S", deg: 180 },
  { id: "sw", short: "ПдЗх", full: "Південний захід", latin: "SW", deg: 225 },
  { id: "w", short: "Зх", full: "Захід", latin: "W", deg: 270 },
  { id: "nw", short: "ПнЗх", full: "Північний захід", latin: "NW", deg: 315 },
];

export const DISPLAYS: Array<{ id: CompassDisplay; label: string; note: string }> = [
  { id: "deg", label: "Градуси", note: "Велика цифра — азимут у градусах, від 0 до 359." },
  { id: "card", label: "Сторони", note: "Велика цифра — скорочена назва сторони світу." },
];

/** Приводить будь-який кут до проміжку [0, 360). */
export function normalize(deg: number): number {
  const value = deg % 360;
  return value < 0 ? value + 360 : value;
}

/**
 * Найкоротший кутовий перехід від `from` до `to`, у межах (−180, 180].
 * Саме він рятує анімації на межі 0°/360°: 359° -> 0° — це +1°, а не −359°.
 */
export function shortestDelta(from: number, to: number): number {
  let delta = normalize(to) - normalize(from);
  if (delta > 180) delta -= 360;
  if (delta <= -180) delta += 360;
  return delta;
}

/** Сторона світу для кута: сектори по 45°, центровані на N/E/S/W. */
export function cardinalOf(deg: number): CompassCardinal {
  return CARDINALS[Math.round(normalize(deg) / 45) % 8];
}

/** "007", "090", "359" — рівно три цифри, як на шкалі. */
export function pad3(deg: number): string {
  return String(Math.round(normalize(deg)) % 360).padStart(3, "0");
}

export type CompassState = {
  /** Азимут корпусу, 0..359 — те, що читає показник. */
  heading: number;
  /** Той самий кут, але без обгортання — щоб анімація не крутилась навспак. */
  headingAngle: number;
  /** Азимут мітки безеля, 0..359. */
  marker: number;
  markerAngle: number;
  display: CompassDisplay;
};

const INITIAL: CompassState = {
  heading: 0,
  headingAngle: 0,
  marker: 0,
  markerAngle: 0,
  display: "deg",
};

type Action =
  | { type: "heading"; value: number }
  | { type: "heading-delta"; delta: number }
  | { type: "marker"; value: number }
  | { type: "marker-delta"; delta: number }
  | { type: "display"; value: CompassDisplay }
  | { type: "reset" };

function setHeading(state: CompassState, value: number): CompassState {
  const heading = normalize(value);
  return {
    ...state,
    heading,
    headingAngle: state.headingAngle + shortestDelta(state.heading, heading),
  };
}

function setMarker(state: CompassState, value: number): CompassState {
  const marker = normalize(value);
  return {
    ...state,
    marker,
    markerAngle: state.markerAngle + shortestDelta(state.marker, marker),
  };
}

function reducer(state: CompassState, action: Action): CompassState {
  switch (action.type) {
    case "heading":
      return setHeading(state, action.value);
    case "heading-delta":
      return {
        ...state,
        heading: normalize(state.heading + action.delta),
        headingAngle: state.headingAngle + action.delta,
      };
    case "marker":
      return setMarker(state, action.value);
    case "marker-delta":
      return {
        ...state,
        marker: normalize(state.marker + action.delta),
        markerAngle: state.markerAngle + action.delta,
      };
    case "display":
      return { ...state, display: action.value };
    case "reset":
      return INITIAL;
    default:
      return state;
  }
}

export function useCompass() {
  const [state, dispatch] = useReducer(reducer, INITIAL);

  const setHeading = useCallback((value: number) => {
    dispatch({ type: "heading", value });
  }, []);

  /** Зсув на довільний кут — для перетягування, без стрибків через межу. */
  const nudgeHeading = useCallback((delta: number) => {
    dispatch({ type: "heading-delta", delta });
  }, []);

  const setMarker = useCallback((value: number) => {
    dispatch({ type: "marker", value });
  }, []);

  const nudgeMarker = useCallback((delta: number) => {
    dispatch({ type: "marker-delta", delta });
  }, []);

  const setDisplay = useCallback((value: CompassDisplay) => {
    dispatch({ type: "display", value });
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: "reset" });
  }, []);

  const readout = useMemo(() => {
    const cardinal = cardinalOf(state.heading);
    const markerCardinal = cardinalOf(state.marker);
    const delta = Math.round(shortestDelta(state.heading, state.marker));
    const aligned = Math.abs(delta) <= 2;

    return {
      azimuth: pad3(state.heading),
      degrees: Math.round(normalize(state.heading)) % 360,
      short: cardinal.short,
      full: cardinal.full,
      latin: cardinal.latin,
      markerAzimuth: pad3(state.marker),
      markerDegrees: Math.round(normalize(state.marker)) % 360,
      markerShort: markerCardinal.short,
      markerLatin: markerCardinal.latin,
      delta,
      aligned,
      deltaText: aligned ? "на мітці" : `${delta > 0 ? "+" : "−"}${Math.abs(delta)}°`,
      deltaNote: aligned
        ? "корпус і кільце збігаються"
        : delta > 0
          ? "поверни корпус за годинниковою"
          : "поверни корпус проти годинникової",
      /** Де стрілка стоїть на циферблаті: північ завжди зсунута на −курс. */
      needleDial: Math.round(normalize(-state.heading)) % 360,
      /** Те, що показує велика цифра. */
      value: state.display === "deg" ? pad3(state.heading) : cardinal.short,
    };
  }, [state.heading, state.marker, state.display]);

  return {
    ...state,
    readout,
    setHeading,
    nudgeHeading,
    setMarker,
    nudgeMarker,
    setDisplay,
    reset,
  };
}

export type CompassController = ReturnType<typeof useCompass>;
