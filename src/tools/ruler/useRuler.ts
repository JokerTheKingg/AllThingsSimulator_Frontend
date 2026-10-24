import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";

/** 96 CSS px на дюйм — стартова оцінка, поки лінійку не відкалібрували. */
export const BASE_PX_PER_MM = 96 / 25.4;
export const MIN_LENGTH_PX = 120;
export const DEFAULT_LENGTH_PX = 600;
export const DEFAULT_REFERENCE_MM = 85.6;
export const MIN_DPI = 48;
export const MAX_DPI = 400;
export const MIN_REFERENCE_PX = 36;
export const MAX_REFERENCE_PX = 1400;
/** Поля сцени, у яких лінійка не розтягується на всю ширину. */
export const EDGE_PAD = 14;
export const RULER_THICKNESS = 88;
export const RULER_THICKNESS_VERTICAL = 84;
const MAX_TICKS = 1400;

export type RulerUnit = "px" | "mm" | "cm";
export type RulerOrientation = "horizontal" | "vertical";
export type RulerMarker = "a" | "b";
export type RulerTickKind = "minor" | "medium" | "major";

export type RulerTick = {
  at: number;
  kind: RulerTickKind;
  label: string | null;
};

export type RulerMarkers = {
  a: number | null;
  b: number | null;
};

export type RulerReadout = {
  a: string | null;
  b: string | null;
  distance: string | null;
  distancePx: number | null;
  approx: boolean;
};

export const UNIT_LABEL: Record<RulerUnit, string> = {
  px: "пкс",
  mm: "мм",
  cm: "см",
};

export const REFERENCE_PRESETS = [
  { id: "card", label: "Картка", mm: 85.6 },
  { id: "coin", label: "Монета", mm: 25 },
  { id: "matches", label: "Сірники", mm: 50 },
] as const;

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Пікселі в обрані одиниці. Калібрування впливає лише на мм і см. */
export function toUnit(px: number, unit: RulerUnit, pxPerMm: number) {
  if (unit === "px") return px;
  if (unit === "mm") return px / pxPerMm;
  return px / (pxPerMm * 10);
}

export function formatValue(value: number, unit: RulerUnit) {
  if (unit === "px") return String(Math.round(value));
  if (unit === "mm") return value >= 100 ? value.toFixed(0) : value.toFixed(1);
  return value >= 10 ? value.toFixed(1) : value.toFixed(2);
}

function formatTickLabel(mm: number, unit: Exclude<RulerUnit, "px">) {
  if (unit === "mm") return String(mm);
  const cm = mm / 10;
  return Number.isInteger(cm) ? String(cm) : cm.toFixed(1);
}

type TickPlan = { minor: number; medium: number; major: number };

function tickPlan(unit: RulerUnit, pxPerMm: number, lengthPx: number): TickPlan {
  if (unit === "px") {
    return { minor: 10, medium: 0, major: lengthPx > 900 ? 100 : 50 };
  }
  const minor = pxPerMm < 4 ? 5 : 1;
  return {
    minor,
    medium: minor === 1 ? 5 : 0,
    major: pxPerMm * 10 < 30 ? 50 : 10,
  };
}

export function buildTicks(
  lengthPx: number,
  unit: RulerUnit,
  pxPerMm: number,
  showMinor: boolean,
): RulerTick[] {
  const ticks: RulerTick[] = [];
  if (!Number.isFinite(lengthPx) || lengthPx <= 0) return ticks;
  const plan = tickPlan(unit, pxPerMm, lengthPx);

  if (unit === "px") {
    const count = Math.floor(lengthPx / plan.minor);
    for (let index = 0; index <= count; index += 1) {
      const at = index * plan.minor;
      const major = at % plan.major === 0;
      if (!major && !showMinor) continue;
      ticks.push({
        at,
        kind: major ? "major" : "minor",
        label: major ? String(at) : null,
      });
      if (ticks.length >= MAX_TICKS) break;
    }
    return ticks;
  }

  const stepPx = plan.minor * pxPerMm;
  const count = Math.floor(lengthPx / stepPx);
  for (let index = 0; index <= count; index += 1) {
    const mm = index * plan.minor;
    const at = mm * pxPerMm;
    if (at > lengthPx + 0.01) break;
    const major = mm % plan.major === 0;
    const medium = plan.medium > 0 && mm % plan.medium === 0;
    if (!major && !medium && !showMinor) continue;
    ticks.push({
      at,
      kind: major ? "major" : medium ? "medium" : "minor",
      label: major ? formatTickLabel(mm, unit) : null,
    });
    if (ticks.length >= MAX_TICKS) break;
  }
  return ticks;
}

export type RulerLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
  length: number;
  thickness: number;
  maxLength: number;
};

export function useRuler(): RulerController {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [orientation, setOrientation] = useState<RulerOrientation>("horizontal");
  const [unit, setUnit] = useState<RulerUnit>("px");
  const [lengthPx, setLengthPx] = useState(DEFAULT_LENGTH_PX);
  const [showMinor, setShowMinor] = useState(true);
  const [pxPerMm, setPxPerMm] = useState(BASE_PX_PER_MM);
  const [calibrated, setCalibrated] = useState(false);
  const [referenceMm, setReferenceMm] = useState(DEFAULT_REFERENCE_MM);
  const [referencePx, setReferencePx] = useState(BASE_PX_PER_MM * DEFAULT_REFERENCE_MM);
  const [markers, setMarkers] = useState<RulerMarkers>({ a: 0, b: 160 });
  const [offset, setOffset] = useState<number | null>(null);
  const [cross, setCross] = useState<number | null>(null);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;

    const measure = () => {
      const rect = node.getBoundingClientRect();
      setStage({ width: Math.round(rect.width), height: Math.round(rect.height) });
    };

    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const axisSize = orientation === "horizontal" ? stage.width : stage.height;
  const crossSize = orientation === "horizontal" ? stage.height : stage.width;
  const fallbackAxis = DEFAULT_LENGTH_PX + EDGE_PAD * 2;
  const maxLength = Math.max(
    MIN_LENGTH_PX,
    Math.round((axisSize || fallbackAxis) - EDGE_PAD * 2),
  );
  const effectiveLength = clamp(Math.round(lengthPx), MIN_LENGTH_PX, maxLength);
  const thickness = orientation === "horizontal" ? RULER_THICKNESS : RULER_THICKNESS_VERTICAL;

  const defaultAlong = Math.max(0, (axisSize - effectiveLength) / 2);
  const defaultAcross = Math.max(0, (crossSize - thickness) / 2);
  const along = clamp(offset ?? defaultAlong, 0, Math.max(0, axisSize - effectiveLength));
  const across = clamp(cross ?? defaultAcross, 0, Math.max(0, crossSize - thickness));

  const layout: RulerLayout = {
    x: orientation === "horizontal" ? along : across,
    y: orientation === "horizontal" ? across : along,
    width: orientation === "horizontal" ? effectiveLength : thickness,
    height: orientation === "horizontal" ? thickness : effectiveLength,
    length: effectiveLength,
    thickness,
    maxLength,
  };

  const markerA = markers.a === null ? null : clamp(markers.a, 0, effectiveLength);
  const markerB = markers.b === null ? null : clamp(markers.b, 0, effectiveLength);
  const distancePx =
    markerA !== null && markerB !== null ? Math.abs(markerB - markerA) : null;
  const approx = unit !== "px" && !calibrated;
  const readout: RulerReadout = {
    a: markerA === null ? null : formatValue(toUnit(markerA, unit, pxPerMm), unit),
    b: markerB === null ? null : formatValue(toUnit(markerB, unit, pxPerMm), unit),
    distance:
      distancePx === null ? null : formatValue(toUnit(distancePx, unit, pxPerMm), unit),
    distancePx,
    approx,
  };
  const ticks = useMemo(
    () => buildTicks(effectiveLength, unit, pxPerMm, showMinor),
    [effectiveLength, unit, pxPerMm, showMinor],
  );

  const alongMax = Math.max(0, axisSize - effectiveLength);
  const acrossMax = Math.max(0, crossSize - thickness);

  function changeOrientation(next: RulerOrientation) {
    if (next === orientation) return;
    setOrientation(next);
    setOffset(null);
    setCross(null);
    setMarkers({ a: 0, b: null });
  }

  function changeUnit(next: RulerUnit) {
    setUnit(next);
  }

  function changeLength(next: number) {
    if (!Number.isFinite(next)) return;
    const value = clamp(Math.round(next), MIN_LENGTH_PX, maxLength);
    setLengthPx(value);
    setMarkers((current) => ({
      a: current.a === null ? null : clamp(current.a, 0, value),
      b: current.b === null ? null : clamp(current.b, 0, value),
    }));
  }

  function fitLength() {
    setLengthPx(maxLength);
    setMarkers((current) => ({
      a: current.a === null ? null : clamp(current.a, 0, maxLength),
      b: current.b === null ? null : clamp(current.b, 0, maxLength),
    }));
  }

  function toggleMinor() {
    setShowMinor((value) => !value);
  }

  /** Ручне введення DPI: людина сама стверджує, скільки пікселів у неї на дюйм. */
  function applyDpi(dpi: number) {
    if (!Number.isFinite(dpi)) return;
    const value = clamp(dpi, MIN_DPI, MAX_DPI);
    const next = value / 25.4;
    setPxPerMm(next);
    setCalibrated(true);
    setReferencePx((current) => clamp(next * referenceMm, MIN_REFERENCE_PX, MAX_REFERENCE_PX));
  }

  /** Вибір відомого предмета лише задає його паспортний розмір, а не калібрування. */
  function chooseReference(mm: number) {
    if (!Number.isFinite(mm) || mm <= 0) return;
    setReferenceMm(mm);
    setReferencePx(clamp(pxPerMm * mm, MIN_REFERENCE_PX, MAX_REFERENCE_PX));
  }

  /** Тягнеш смужку під реальний предмет — звідси й береться px на міліметр. */
  function resizeReference(px: number) {
    if (!Number.isFinite(px)) return;
    const value = clamp(Math.round(px), MIN_REFERENCE_PX, MAX_REFERENCE_PX);
    setReferencePx(value);
    if (referenceMm <= 0) return;
    setPxPerMm(value / referenceMm);
    setCalibrated(true);
  }

  function resetCalibration() {
    setPxPerMm(BASE_PX_PER_MM);
    setCalibrated(false);
    setReferencePx(clamp(BASE_PX_PER_MM * referenceMm, MIN_REFERENCE_PX, MAX_REFERENCE_PX));
  }

  function moveMarker(which: RulerMarker, px: number | null) {
    if (px !== null && !Number.isFinite(px)) return;
    const value = px === null ? null : clamp(px, 0, effectiveLength);
    setMarkers((current) => (which === "a" ? { ...current, a: value } : { ...current, b: value }));
  }

  function moveRuler(next: { along: number; across: number }) {
    setOffset(clamp(next.along, 0, alongMax));
    setCross(clamp(next.across, 0, acrossMax));
  }

  function resetMeasurement() {
    setMarkers({ a: 0, b: null });
  }

  function resetAll() {
    setOrientation("horizontal");
    setUnit("px");
    setLengthPx(DEFAULT_LENGTH_PX);
    setShowMinor(true);
    setMarkers({ a: 0, b: null });
    setOffset(null);
    setCross(null);
    resetCalibration();
  }

  return {
    stageRef,
    orientation,
    unit,
    showMinor,
    length: effectiveLength,
    minLength: MIN_LENGTH_PX,
    maxLength,
    layout,
    thickness,
    ticks,
    markers: { a: markerA, b: markerB },
    readout,
    pxPerMm,
    dpi: pxPerMm * 25.4,
    calibrated,
    referenceMm,
    referencePx,
    changeOrientation,
    changeUnit,
    changeLength,
    fitLength,
    toggleMinor,
    applyDpi,
    chooseReference,
    resizeReference,
    resetCalibration,
    moveMarker,
    moveRuler,
    resetMeasurement,
    resetAll,
  };
}

export type RulerController = {
  stageRef: RefObject<HTMLDivElement | null>;
  orientation: RulerOrientation;
  unit: RulerUnit;
  showMinor: boolean;
  length: number;
  minLength: number;
  maxLength: number;
  layout: RulerLayout;
  thickness: number;
  ticks: RulerTick[];
  markers: RulerMarkers;
  readout: RulerReadout;
  pxPerMm: number;
  dpi: number;
  calibrated: boolean;
  referenceMm: number;
  referencePx: number;
  changeOrientation: (next: RulerOrientation) => void;
  changeUnit: (next: RulerUnit) => void;
  changeLength: (next: number) => void;
  fitLength: () => void;
  toggleMinor: () => void;
  applyDpi: (dpi: number) => void;
  chooseReference: (mm: number) => void;
  resizeReference: (px: number) => void;
  resetCalibration: () => void;
  moveMarker: (which: RulerMarker, px: number | null) => void;
  moveRuler: (next: { along: number; across: number }) => void;
  resetMeasurement: () => void;
  resetAll: () => void;
};
