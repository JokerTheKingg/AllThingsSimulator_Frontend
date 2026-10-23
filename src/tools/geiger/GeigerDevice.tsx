import type { GeigerController } from "./useGeiger";

const CX = 110;
const CY = 104;
const R = 86;
const NEEDLE_R = 72;

/** Логарифмічна шкала: підписи лише на декадах, між ними — короткі позначки. */
const TICKS: Array<{ value: number; major?: boolean }> = [
  { value: 0.01, major: true },
  { value: 0.02 },
  { value: 0.05 },
  { value: 0.1, major: true },
  { value: 0.2 },
  { value: 0.5 },
  { value: 1, major: true },
  { value: 2 },
  { value: 5 },
  { value: 10, major: true },
  { value: 20 },
  { value: 50 },
  { value: 100, major: true },
];

const MODE_LABEL: Record<GeigerController["mode"], string> = {
  auto: "АВТО",
  manual: "РУЧНИЙ",
  decay: "РОЗПАД",
};

const LEVEL_LABEL = {
  calm: "ФОН",
  elevated: "ПІДВИЩЕНИЙ",
  danger: "НЕБЕЗПЕКА",
} as const;

function fraction(dose: number) {
  const value = Math.min(100, Math.max(0.01, dose));
  return (Math.log10(value) + 2) / 4;
}

function polar(f: number, r: number) {
  const radians = f * Math.PI;
  return { x: CX - r * Math.cos(radians), y: CY - r * Math.sin(radians) };
}

function arc(from: number, to: number, r: number) {
  const start = polar(from, r);
  const end = polar(to, r);
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} A ${r} ${r} 0 0 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

function formatDose(dose: number) {
  if (dose >= 10) return dose.toFixed(1);
  return dose.toFixed(2);
}

export function GeigerDevice({ geiger }: { geiger: GeigerController }) {
  const { status, mode, sound, readout, alarm, tubeRef, pulseRef, power, reset } = geiger;
  const live = status === "on";
  const angle = fraction(readout.needle) * 180 - 90;

  return (
    <div className={`gdevice ${live ? "is-live" : ""}`}>
      <div className="gdevice-brand">
        <span className="gdevice-logo">ATS</span>
        <div className="gdevice-title">
          <b>RADIATION MONITOR</b>
          <i>MODEL G-11 · SIMULATION UNIT</i>
        </div>
        <span className="gdevice-serial">№ 0041</span>
      </div>

      <div className="gdevice-face">
        <div className={`glcd ${status === "off" ? "is-off" : ""}`}>
          <div className="glcd-top">
            <span>{MODE_LABEL[mode]}</span>
            <span>{status === "off" ? "OFF" : status === "warming" ? "PROG" : "MEAS"}</span>
          </div>

          <div className="glcd-dose">
            <b>{status === "off" ? "-.--" : formatDose(readout.dose)}</b>
            <i>µSv/год</i>
          </div>

          <div className="glcd-row">
            <span>
              <em>CPM</em> {readout.cpm}
            </span>
            <span>
              <em>Σ</em> {readout.total}
            </span>
            <span>
              <em>MAX</em> {formatDose(readout.peak)}
            </span>
          </div>

          <div className={`glcd-foot level-${readout.level}`}>
            <span>{status === "off" ? "ЖИВЛЕННЯ ВИМКНЕНО" : LEVEL_LABEL[readout.level]}</span>
            <span>{readout.seconds}s</span>
          </div>

          {status === "warming" && <div className="glcd-warm">ПРОГРІВ ТРУБКИ</div>}
        </div>

        <div className={`gdial ${status === "warming" ? "is-warming" : ""}`}>
          <svg viewBox="0 0 220 124" role="img" aria-label={`Шкала: ${formatDose(readout.dose)} мікрозівертів на годину`}>
            <path className="gdial-arc" d={arc(0, 1, R)} />
            <path className="gdial-danger" d={arc(fraction(1), 1, R)} />

            {TICKS.map(({ value, major }) => {
              const f = fraction(value);
              const outer = polar(f, R);
              const inner = polar(f, major ? 74 : 79);
              const label = polar(f, 64);

              return (
                <g key={value}>
                  <line
                    className={`gdial-tick ${major ? "is-major" : ""}`}
                    x1={inner.x}
                    y1={inner.y}
                    x2={outer.x}
                    y2={outer.y}
                  />
                  {major && (
                    <text className="gdial-label" x={label.x} y={label.y + 2.5} textAnchor="middle">
                      {String(value)}
                    </text>
                  )}
                </g>
              );
            })}

            <text className="gdial-unit" x={CX} y={120} textAnchor="middle">
              µSv/год · ЛОГ. ШКАЛА
            </text>

            <g
              className="gneedle"
              style={{ transform: `rotate(${angle.toFixed(2)}deg)` }}
            >
              <line x1={CX} y1={CY} x2={CX} y2={CY - NEEDLE_R} />
            </g>
            <circle className="gdial-hub" cx={CX} cy={CY} r={5} />
            <circle className="gdial-hub-dot" cx={CX} cy={CY} r={1.8} />
          </svg>
        </div>

        <div className="gspeaker" aria-hidden="true" />
      </div>

      <div className="gdevice-foot">
        <div className="gtube">
          <span className="gtube-window">
            <i className="gtube-glow" ref={tubeRef} />
            <i className="gtube-wire" aria-hidden="true" />
          </span>
          <span className="gtube-cap">ТРУБКА</span>
        </div>

        <div className="gleds">
          <span className={`gled-group ${status !== "off" ? "is-on" : ""}`}>
            <i className="gled gled-pwr" />
            PWR
          </span>
          <span className="gled-group">
            <i className="gled gled-pulse" ref={pulseRef} />
            PULSE
          </span>
          <span className={`gled-group ${alarm ? "is-on is-alarm" : ""}`}>
            <i className="gled gled-alarm" />
            ALARM
          </span>
        </div>

        <div className="gpower-block">
          <button
            type="button"
            role="switch"
            aria-checked={status !== "off"}
            aria-label="Живлення приладу"
            className={`gpower ${status !== "off" ? "is-on" : ""}`}
            onClick={power}
          >
            <span className="gpower-track">
              <i />
            </span>
            <em>{status === "off" ? "OFF" : "ON"}</em>
          </button>

          <button type="button" className="greset" onClick={reset} disabled={status === "off"}>
            RESET
          </button>
        </div>
      </div>

      <div className="gdevice-plate">
        <span>СИМУЛЯЦІЯ</span>
        <span>{sound ? "ЗВУК УВІМК." : "ЗВУК ВИМК."}</span>
        <span>НЕ ДОЗИМЕТР</span>
      </div>
    </div>
  );
}
