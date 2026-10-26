import { HPA_MAX, HPA_MIN, UNIT_LABEL, toUnit } from "./useBarometer";
import type { BaroController } from "./useBarometer";

const CX = 120;
const CY = 124;
const R_FACE = 102;
const R_TICK_OUT = 94;
const R_TICK_MINOR = 89;
const R_TICK_MEDIUM = 86;
const R_TICK_MAJOR = 84;
const R_LABEL = 73;
const NEEDLE_R = 68;

/** Поділки кожні 2 hPa: 51 позначка від 960 до 1060. */
const TICKS = Array.from({ length: 51 }, (_, index) => HPA_MIN + index * 2);

function angleOf(hpa: number) {
  const share = Math.min(1, Math.max(0, (hpa - HPA_MIN) / (HPA_MAX - HPA_MIN)));
  return -135 + share * 270;
}

function polar(deg: number, r: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.sin(rad), y: CY - r * Math.cos(rad) };
}

export function BarometerDevice({ baro }: { baro: BaroController }) {
  const { readout, mode, running, unit } = baro;
  const angle = angleOf(readout.pressure);
  const live = running && mode === "auto";
  const numberFor = (hpa: number) =>
    unit === "mmhg" ? String(Math.round(toUnit(hpa, unit))) : String(hpa);

  return (
    <div className={`baro-device ${live ? "is-live" : ""}`}>
      <div className="baro-brand-row">
        <span className="baro-logo">ATS</span>
        <div className="baro-brand">
          <b>ANEROID BAROMETER</b>
          <i>MODEL B-2 · SIMULATION UNIT</i>
        </div>
        <span className="baro-serial">№ 0312</span>
      </div>

      <div className="baro-case">
        <div className="baro-bezel">
          <div className="baro-glass">
            <svg
              viewBox="0 0 240 240"
              role="img"
              aria-label={`Барометр: ${readout.value} ${readout.unitLabel}, ${readout.trendLabel.toLowerCase()}`}
            >
              <circle className="baro-face" cx={CX} cy={CY} r={R_FACE} />
              <circle className="baro-hair" cx={CX} cy={CY} r={R_TICK_OUT + 1} />

              {TICKS.map((hpa) => {
                const major = hpa % 20 === 0;
                const medium = !major && hpa % 10 === 0;
                const deg = angleOf(hpa);
                const outer = polar(deg, R_TICK_OUT);
                const inner = polar(
                  deg,
                  major ? R_TICK_MAJOR : medium ? R_TICK_MEDIUM : R_TICK_MINOR,
                );
                const label = polar(deg, R_LABEL);

                return (
                  <g key={hpa}>
                    <line
                      className={`baro-tick ${major ? "is-major" : medium ? "is-medium" : ""}`}
                      x1={inner.x}
                      y1={inner.y}
                      x2={outer.x}
                      y2={outer.y}
                    />
                    {major && (
                      <text className="baro-dial-num" x={label.x} y={label.y} textAnchor="middle">
                        {numberFor(hpa)}
                      </text>
                    )}
                  </g>
                );
              })}

              <text className="baro-dial-brand" x={CX} y={CY + 42} textAnchor="middle">
                ANEROID BAROMETER
              </text>
              <text className="baro-dial-unit" x={CX} y={CY + 56} textAnchor="middle">
                {UNIT_LABEL[unit]}
              </text>
              <text className="baro-dial-sim" x={CX} y={CY + 71} textAnchor="middle">
                СИМУЛЯЦІЯ
              </text>

              <g className="baro-needle" style={{ transform: `rotate(${angle.toFixed(2)}deg)` }}>
                <line className="baro-needle-tail" x1={CX} y1={CY} x2={CX} y2={CY + 19} />
                <polygon
                  className="baro-needle-blade"
                  points={`${CX},${CY - NEEDLE_R} ${CX + 2.4},${CY} ${CX - 2.4},${CY}`}
                />
              </g>

              <circle className="baro-hub" cx={CX} cy={CY} r={8} />
              <circle className="baro-hub-inner" cx={CX} cy={CY} r={4} />
              <circle className="baro-hub-dot" cx={CX} cy={CY} r={1.5} />
            </svg>
          </div>
        </div>

        <span className="baro-knob" aria-hidden="true">
          <i />
        </span>
      </div>

      <div className="baro-plate">
        <span>{UNIT_LABEL[unit]}</span>
        <span>{mode === "auto" ? (running ? "АВТОСИМУЛЯЦІЯ" : "ПАУЗА") : "РУЧНИЙ"}</span>
        <span>НЕ ДАТЧИК</span>
      </div>
    </div>
  );
}
