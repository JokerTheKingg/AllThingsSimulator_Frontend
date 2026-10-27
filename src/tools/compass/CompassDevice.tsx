import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import { CARDINALS, normalize, shortestDelta } from "./useCompass";
import type { CompassController } from "./useCompass";

/** Полотно 320×320, центр — 160,160. Усе в цих координатах, не в CSS-пікселях. */
const CX = 160;
const CY = 160;
const R_BEZEL_IN = 124;

type P = { x: number; y: number };

/** Точка на колі: 0° — угорі, далі за годинниковою. */
function point(radius: number, deg: number): P {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + radius * Math.sin(rad), y: CY - radius * Math.cos(rad) };
}

/** Поділки кожні 2°: дрібна, середня (кожні 10°), велика (кожні 30°). */
const TICKS = Array.from({ length: 180 }, (_, index) => index * 2).map((deg) => {
  const major = deg % 30 === 0;
  const medium = !major && deg % 10 === 0;
  return {
    deg,
    major,
    medium,
    outer: point(120, deg),
    inner: point(major ? 100 : medium ? 106 : 111, deg),
  };
});

/** Підписи через 30°, крім нуля — нуль позначає літера N. */
const NUMBERS = Array.from({ length: 11 }, (_, index) => (index + 1) * 30).map((deg) => ({
  deg,
  at: point(91, deg),
  label: String(deg),
}));

const CARDS = CARDINALS.map((item) => ({
  ...item,
  at: point(64, item.deg),
  main: item.deg % 90 === 0,
}));

/** Накатка на безелі — 60 рисок. */
const KNURL = Array.from({ length: 60 }, (_, index) => index * 6).map((deg) => ({
  deg,
  a: point(146, deg),
  b: point(151.5, deg),
}));

const SCREWS = [45, 135, 225, 315].map((deg) => point(154.5, deg));

type Drag = { target: "case" | "bezel"; last: number };

export function CompassDevice({ compass }: { compass: CompassController }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState(false);

  const { headingAngle, markerAngle, readout } = compass;

  /** Клієнтські координати -> кут і радіус у полотні 320×320. */
  const hit = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 320;
    const y = ((clientY - rect.top) / rect.height) * 320;
    return {
      angle: normalize(Math.atan2(x - CX, CY - y) * (180 / Math.PI)),
      radius: Math.hypot(x - CX, y - CY),
    };
  };

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const at = hit(event.clientX, event.clientY);
    if (!at) return;
    dragRef.current = {
      target: at.radius >= R_BEZEL_IN - 2 ? "bezel" : "case",
      last: at.angle,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const at = hit(event.clientX, event.clientY);
    if (!at) return;
    const delta = shortestDelta(drag.last, at.angle);
    drag.last = at.angle;
    if (Math.abs(delta) < 0.01) return;
    if (drag.target === "bezel") compass.nudgeMarker(delta);
    else compass.nudgeHeading(delta);
  };

  const endDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div className="compass-device gdevice">
      <div className="compass-brand-row">
        <span className="compass-brand">ATS</span>
        <i aria-hidden="true" />
        <span className="compass-brand-name">КОМПАС</span>
        <span className="compass-live" data-dragging={dragging}>
          {dragging ? "ОБЕРТАННЯ" : "ЖИВИЙ"}
        </span>
      </div>

      <div className={`compass-dial ${dragging ? "is-dragging" : ""}`}>
        <svg
          ref={svgRef}
          viewBox="0 0 320 320"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
          role="img"
          aria-label={`Компас. Курс корпусу ${readout.azimuth} градусів, мітка ${readout.markerAzimuth}`}
        >
          <defs>
            <radialGradient id="compass-face" cx="50%" cy="36%" r="74%">
              <stop offset="0%" stopColor="#f8f3e7" />
              <stop offset="62%" stopColor="#eee8d8" />
              <stop offset="100%" stopColor="#dcd5c1" />
            </radialGradient>
            <linearGradient id="compass-bezel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#efe9da" />
              <stop offset="38%" stopColor="#d6cfbc" />
              <stop offset="72%" stopColor="#b9b2a0" />
              <stop offset="100%" stopColor="#d8d1be" />
            </linearGradient>
            <linearGradient id="compass-rim" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3d4447" />
              <stop offset="55%" stopColor="#232829" />
              <stop offset="100%" stopColor="#14181a" />
            </linearGradient>
            <radialGradient id="compass-glass" cx="34%" cy="24%" r="80%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity=".5" />
              <stop offset="46%" stopColor="#ffffff" stopOpacity=".1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <filter id="compass-case-shadow" x="-25%" y="-25%" width="150%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000" floodOpacity=".24" />
            </filter>
            <filter id="compass-needle-shadow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2.6" floodColor="#000" floodOpacity=".3" />
            </filter>
          </defs>

          {/* Корпус + карта: обертаються разом на курс. */}
          <g className="compass-case" style={{ transform: `rotate(${headingAngle}deg)` }}>
            <circle cx={CX} cy={CY} r={157} fill="url(#compass-rim)" filter="url(#compass-case-shadow)" />
            <circle cx={CX} cy={CY} r={153} fill="none" stroke="#4a5254" strokeWidth="1" />

            {SCREWS.map((screw, index) => (
              <g key={`screw-${index}`}>
                <circle cx={screw.x} cy={screw.y} r="4.4" fill="#8f948f" stroke="#121617" strokeWidth=".8" />
                <line
                  x1={screw.x - 3}
                  y1={screw.y}
                  x2={screw.x + 3}
                  y2={screw.y}
                  stroke="#2a2f30"
                  strokeWidth="1.1"
                />
              </g>
            ))}

            <circle cx={CX} cy={CY} r={122} fill="url(#compass-face)" stroke="#a8a18d" strokeWidth="1.4" />

            {TICKS.map((tick) => (
              <line
                key={`tick-${tick.deg}`}
                x1={tick.inner.x}
                y1={tick.inner.y}
                x2={tick.outer.x}
                y2={tick.outer.y}
                stroke={tick.major ? "#2c2a22" : tick.medium ? "#4c4839" : "#7d7765"}
                strokeWidth={tick.major ? 1.7 : tick.medium ? 1.1 : 0.7}
              />
            ))}

            {NUMBERS.map((num) => (
              <text
                key={`num-${num.deg}`}
                className="compass-num"
                x={num.at.x}
                y={num.at.y}
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${num.deg} ${num.at.x} ${num.at.y})`}
              >
                {num.label}
              </text>
            ))}

            {CARDS.map((card) => (
              <text
                key={`card-${card.id}`}
                className={`compass-card ${card.main ? "is-main" : ""} ${card.id === "n" ? "is-north" : ""}`}
                x={card.at.x}
                y={card.at.y}
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${card.deg} ${card.at.x} ${card.at.y})`}
              >
                {card.latin}
              </text>
            ))}

            {/* Червона мітка курсу: кут між нею і стрілкою = азимут корпусу. */}
            <g className="compass-lubber">
              <line x1={CX} y1="37" x2={CX} y2="51" />
              <path d="M160 61 L153.5 46 L166.5 46 Z" />
            </g>

            {/* Безель живе всередині корпусу, але компенсує його поворот. */}
            <g
              className="compass-bezel"
              style={{ transform: `rotate(${markerAngle - headingAngle}deg)` }}
            >
              <circle
                cx={CX}
                cy={CY}
                r={138}
                fill="none"
                stroke="url(#compass-bezel)"
                strokeWidth="28"
              />
              <circle cx={CX} cy={CY} r={152} fill="none" stroke="#8f8875" strokeWidth="1.2" />
              <circle cx={CX} cy={CY} r={124} fill="none" stroke="#9d9683" strokeWidth="1.2" />

              {KNURL.map((line) => (
                <line
                  key={`knurl-${line.deg}`}
                  x1={line.a.x}
                  y1={line.a.y}
                  x2={line.b.x}
                  y2={line.b.y}
                  stroke="#9b9481"
                  strokeWidth="1"
                  strokeOpacity=".85"
                />
              ))}

              <path
                className="compass-marker"
                d="M160 34 L152.5 15 L167.5 15 Z"
                fill="#f4eeda"
                stroke="#2b2f31"
                strokeWidth="1.1"
              />
            </g>
          </g>

          {/* Стрілка: у екранних координатах завжди на північ. */}
          <g className="compass-needle" filter="url(#compass-needle-shadow)">
            <path d="M160 80 L166.5 160 L160 167 L153.5 160 Z" fill="#c0392b" stroke="#1b1b1b" strokeWidth=".8" />
            <path d="M160 200 L166.5 160 L160 153 L153.5 160 Z" fill="#2f3437" stroke="#1b1b1b" strokeWidth=".8" />
          </g>

          <circle cx={CX} cy={CY} r="12" fill="none" stroke="#a99f86" strokeWidth="1" strokeOpacity=".8" />
          <circle cx={CX} cy={CY} r="9" fill="#cfc8b6" stroke="#1b1b1b" strokeWidth="1" />
          <circle cx={CX} cy={CY} r="3.4" fill="#1b1b1b" />

          <circle cx={CX} cy={CY} r={152} fill="url(#compass-glass)" pointerEvents="none" />
          <circle
            cx={CX}
            cy={CY}
            r={151.4}
            fill="none"
            stroke="#ffffff"
            strokeOpacity=".3"
            strokeWidth="1"
            pointerEvents="none"
          />
        </svg>
      </div>

      <div className="compass-plate">
        <span>
          <i className="compass-plate-dot" data-tone="north" /> стрілка — пн
        </span>
        <span>
          <i className="compass-plate-dot" data-tone="target" /> мітка — ціль
        </span>
        <span className="compass-plate-value">{readout.azimuth}°</span>
      </div>
    </div>
  );
}
