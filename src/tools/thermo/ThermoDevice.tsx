import { TEMP_MAX, TEMP_MIN, UNIT_LABEL, zoneOf } from "./useThermo";
import type { ThermoController, ThermoZone } from "./useThermo";

/** Друкована шкала: y 50 — це +50 °C, y 254 — це −30 °C. */
const Y_TOP = 50;
const Y_BOTTOM = 254;
const TUBE_LEFT = 92;
const TUBE_WIDTH = 24;
const TUBE_TOP = 40;
const TUBE_HEIGHT = 252;
const CENTER_X = TUBE_LEFT + TUBE_WIDTH / 2;
const BULB_CY = 302;
const BULB_R = 25;
const TICK_LEFT = 120;

const ZONE_TONE: Record<ThermoZone, string> = {
  cold: "#3f83cc",
  cool: "#3aa0ab",
  comfy: "#4a9d72",
  warm: "#d9a12b",
  hot: "#e0523c",
};

function yOf(celsius: number) {
  const share = Math.min(1, Math.max(0, (celsius - TEMP_MIN) / (TEMP_MAX - TEMP_MIN)));
  return Y_BOTTOM - share * (Y_BOTTOM - Y_TOP);
}

type Tick = {
  key: string;
  celsius: number;
  major: boolean;
  medium: boolean;
  label: string | null;
};

const CELSIUS_TICKS: Tick[] = Array.from(
  { length: TEMP_MAX - TEMP_MIN + 1 },
  (_, index) => TEMP_MIN + index,
).map((celsius) => ({
  key: `c${celsius}`,
  celsius,
  major: celsius % 10 === 0,
  medium: celsius % 5 === 0,
  label: celsius % 10 === 0 ? String(celsius) : null,
}));

/** 73 поділки по 2 °F уздовж фізичної шкали −22…122 °F. */
const FAHRENHEIT_TICKS: Tick[] = Array.from({ length: 73 }, (_, index) => -22 + index * 2).map(
  (fahrenheit) => ({
    key: `f${fahrenheit}`,
    celsius: (fahrenheit - 32) / 1.8,
    major: fahrenheit % 20 === 0,
    medium: fahrenheit % 10 === 0,
    label: fahrenheit % 20 === 0 ? String(fahrenheit) : null,
  }),
);

const ZONE_EDGES = [TEMP_MAX, 33, 26, 18, 8, TEMP_MIN];
const ZONE_STOPS = ZONE_EDGES.slice(0, -1).flatMap((top, index) => {
  const bottom = ZONE_EDGES[index + 1];
  const color = ZONE_TONE[zoneOf((top + bottom) / 2).id];
  const offsetFor = (celsius: number) =>
    `${(((yOf(celsius) - Y_TOP) / (Y_BOTTOM - Y_TOP)) * 100).toFixed(2)}%`;
  return [
    { offset: offsetFor(top), color },
    { offset: offsetFor(bottom), color },
  ];
});

export function ThermoDevice({ thermo }: { thermo: ThermoController }) {
  const { readout, mode, running, unit } = thermo;
  const live = running && mode === "auto";
  const ticks = unit === "c" ? CELSIUS_TICKS : FAHRENHEIT_TICKS;
  const topY = yOf(readout.temperature);
  const liquidY = Number(topY.toFixed(2));

  return (
    <div className={`thermo-device ${live ? "is-live" : ""}`}>
      <div className="thermo-brand-row">
        <span className="thermo-logo">ATS</span>
        <div className="thermo-brand">
          <b>LAB THERMOMETER</b>
          <i>MODEL T-4 · SIMULATION UNIT</i>
        </div>
        <span className="thermo-live" data-live={live}>
          <i aria-hidden="true" />
          {mode === "manual" ? "MANUAL" : running ? "LIVE" : "PAUSE"}
        </span>
      </div>

      <div className="thermo-glass">
        <svg
          viewBox="0 0 240 344"
          role="img"
          aria-label={`Термометр: ${readout.value} ${readout.unitLabel}, ${readout.status.toLowerCase()}, ${readout.trendLabel.toLowerCase()}`}
        >
          <defs>
            <linearGradient id="thermo-cap" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8f8877" />
              <stop offset="0.35" stopColor="#ded7c5" />
              <stop offset="0.65" stopColor="#b9b1a0" />
              <stop offset="1" stopColor="#7a7363" />
            </linearGradient>
            <linearGradient id="thermo-zone-grad" x1="0" y1={Y_TOP} x2="0" y2={Y_BOTTOM} gradientUnits="userSpaceOnUse">
              {ZONE_STOPS.map((stop) => (
                <stop key={`${stop.offset}-${stop.color}`} offset={stop.offset} stopColor={stop.color} />
              ))}
            </linearGradient>
            <radialGradient id="thermo-bulb-shine" cx="0.36" cy="0.28" r="0.78">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.28" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="thermo-tube-bg" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.72" />
              <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.4" />
              <stop offset="1" stopColor="#d9d2bf" stopOpacity="0.5" />
            </linearGradient>
            <clipPath id="thermo-clip">
              <rect x={TUBE_LEFT} y={TUBE_TOP} width={TUBE_WIDTH} height={TUBE_HEIGHT} rx={12} />
              <circle cx={CENTER_X} cy={BULB_CY} r={23} />
            </clipPath>
          </defs>

          {/* Ковпачок і підвіс */}
          <rect x={95} y={22} width={18} height={8} rx={3} fill="url(#thermo-cap)" stroke="#6f6858" strokeWidth="0.8" />
          <rect x={88} y={28} width={32} height={13} rx={4} fill="url(#thermo-cap)" stroke="#6f6858" strokeWidth="0.9" />

          {/* Кольорова смуга зон обабіч шкали */}
          <rect
            className="thermo-zone-strip"
            x={72}
            y={Y_TOP}
            width={9}
            height={Y_BOTTOM - Y_TOP}
            rx={4.5}
            fill="url(#thermo-zone-grad)"
          />
          <rect
            className="thermo-zone-frame"
            x={72}
            y={Y_TOP}
            width={9}
            height={Y_BOTTOM - Y_TOP}
            rx={4.5}
          />
          <g className="thermo-zone-marker" style={{ transform: `translateY(${liquidY}px)` }}>
            <polygon points="61,-4 61,4 70,0" />
          </g>

          {/* Скло колби й трубки */}
          <circle className="thermo-bulb-bg" cx={CENTER_X} cy={BULB_CY} r={BULB_R} />
          <rect
            className="thermo-tube-bg"
            x={TUBE_LEFT}
            y={TUBE_TOP}
            width={TUBE_WIDTH}
            height={TUBE_HEIGHT}
            rx={12}
            fill="url(#thermo-tube-bg)"
          />

          {/* Рідина: стовпчик тягнеться знизу, колба заповнена завжди */}
          <g clipPath="url(#thermo-clip)">
            <g
              className="thermo-liquid"
              data-zone={readout.zone}
              style={{ transform: `translateY(${liquidY}px)` }}
            >
              <rect x={98.5} y={0} width={11} height={344} />
              <ellipse cx={CENTER_X} cy={0} rx={5.5} ry={2.6} />
            </g>
            <circle
              className="thermo-liquid-bulb"
              data-zone={readout.zone}
              cx={CENTER_X}
              cy={BULB_CY}
              r={22}
            />
          </g>

          {/* Трубка: контур, відблиски, колба */}
          <rect
            className="thermo-tube-frame"
            x={TUBE_LEFT}
            y={TUBE_TOP}
            width={TUBE_WIDTH}
            height={TUBE_HEIGHT}
            rx={12}
          />
          <line className="thermo-sheen" x1={96.5} y1={56} x2={96.5} y2={284} />
          <line className="thermo-sheen is-soft" x1={112.5} y1={58} x2={112.5} y2={282} />
          <circle className="thermo-bulb-ring" cx={CENTER_X} cy={BULB_CY} r={BULB_R} />
          <circle
            className="thermo-bulb-shine"
            cx={CENTER_X}
            cy={BULB_CY}
            r={BULB_R}
            fill="url(#thermo-bulb-shine)"
          />

          {/* Шкала */}
          {ticks.map((tick) => {
            const y = yOf(tick.celsius);
            const x2 = tick.major ? 136 : tick.medium ? 130 : 126;
            return (
              <g key={tick.key}>
                <line
                  className={`thermo-tick ${tick.major ? "is-major" : tick.medium ? "is-medium" : ""}`}
                  x1={TICK_LEFT}
                  y1={y}
                  x2={x2}
                  y2={y}
                />
                {tick.label && (
                  <text className="thermo-num" x={141} y={y + 2.7}>
                    {tick.label}
                  </text>
                )}
              </g>
            );
          })}

          <text className="thermo-unit-badge" x={141} y={42}>
            {UNIT_LABEL[unit]}
          </text>
          <text className="thermo-scale-brand" x={141} y={272}>
            {unit === "c" ? "CELSIUS" : "FAHRENHEIT"}
          </text>
          <text
            className="thermo-brand-vert"
            x={46}
            y={152}
            transform="rotate(-90 46 152)"
            textAnchor="middle"
          >
            ATS · LAB THERMOMETER
          </text>
        </svg>
      </div>

      <div className="thermo-zones" aria-hidden="true">
        {(["cold", "cool", "comfy", "warm", "hot"] as const).map((zone) => (
          <span key={zone} data-zone={zone} data-active={zone === readout.zone}>
            <i />
            {zone === "cold"
              ? "ХОЛОДНО"
              : zone === "cool"
                ? "ПРОХОЛОДНО"
                : zone === "comfy"
                  ? "КОМФОРТНО"
                  : zone === "warm"
                    ? "ТЕПЛО"
                    : "СПЕКОТНО"}
          </span>
        ))}
      </div>

      <div className="thermo-plate">
        <span>{UNIT_LABEL[unit]}</span>
        <span>{mode === "auto" ? (running ? "АВТОСИМУЛЯЦІЯ" : "ПАУЗА") : "РУЧНИЙ"}</span>
        <span>НЕ ДАТЧИК</span>
      </div>
    </div>
  );
}
