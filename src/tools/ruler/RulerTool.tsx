import { useState } from "react";

import { RulerCalibration, RulerDevice } from "./RulerDevice";
import { UNIT_LABEL, useRuler } from "./useRuler";
import type { RulerOrientation, RulerUnit } from "./useRuler";

const HINT_KEY = "ats.ruler.hint";

const ORIENTATIONS: Array<{ id: RulerOrientation; label: string }> = [
  { id: "horizontal", label: "Горизонтально" },
  { id: "vertical", label: "Вертикально" },
];

const UNITS: Array<{ id: RulerUnit; label: string }> = [
  { id: "px", label: "ПКС" },
  { id: "mm", label: "ММ" },
  { id: "cm", label: "СМ" },
];

function readHintClosed() {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function RulerTool() {
  const ruler = useRuler();
  const [hintOpen, setHintOpen] = useState(() => !readHintClosed());
  const [dpiDraft, setDpiDraft] = useState<string | null>(null);

  const { orientation, unit, showMinor, readout, markers } = ruler;
  const unitLabel = UNIT_LABEL[unit];
  const approx = readout.approx;
  const distance = readout.distance;
  const dpiValue = dpiDraft ?? String(Number(ruler.dpi.toFixed(1)));

  const statusText =
    unit === "px"
      ? "1 пкс = 1 CSS-піксель"
      : ruler.calibrated
        ? "калібрування застосовано"
        : "без калібрування — приблизно";

  const closeHint = () => {
    setHintOpen(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* приватний режим — просто ховаємо підказку */
    }
  };

  function commitDpi() {
    if (dpiDraft === null) return;
    const parsed = Number(dpiDraft.replace(",", "."));
    if (Number.isFinite(parsed)) ruler.applyDpi(parsed);
    setDpiDraft(null);
  }

  return (
    <div className="ruler">
      <div className="gtool-grid">
        <section className="gbench">
          <div className="gbench-head">
            <span className={`gchip ${approx ? "level-elevated" : ""}`} aria-live="polite">
              {approx ? "≈ " : ""}
              {unitLabel.toUpperCase()}
            </span>
            <span className="gbench-status">{statusText}</span>
            <button
              type="button"
              className="gbench-hint"
              onClick={() => setHintOpen(true)}
              aria-label="Як користуватись лінійкою"
            >
              ?
            </button>
          </div>

          <div className="ruler-readout">
            <div className="ruler-readout-main">
              <span className="ruler-readout-label">ВІДСТАНЬ A → B</span>
              <b className="ruler-readout-value" aria-live="polite">
                {distance === null ? (
                  "—"
                ) : (
                  <>
                    {approx ? "≈ " : ""}
                    {distance}
                    <i>{unitLabel}</i>
                  </>
                )}
              </b>
              {markers.b === null ? (
                <span className="ruler-readout-note">
                  Торкнись лінійки, щоб поставити B. A вже стоїть на нулі.
                </span>
              ) : (
                unit !== "px" &&
                readout.distancePx !== null && (
                  <span className="ruler-readout-note">
                    {Math.round(readout.distancePx)} CSS-пкс
                    {approx ? " · приблизно, без калібрування" : ""}
                  </span>
                )
              )}
            </div>
            <div className="gmetrics">
              <div>
                <span>A · {unitLabel}</span>
                <b>{readout.a ?? "—"}</b>
              </div>
              <div>
                <span>B · {unitLabel}</span>
                <b>{readout.b ?? "—"}</b>
              </div>
              <div>
                <span>ЛІНІЙКА</span>
                <b>{ruler.length} пкс</b>
              </div>
            </div>
          </div>

          <RulerDevice ruler={ruler} />

          <RulerCalibration ruler={ruler} />
        </section>

        <aside className="gpanel" aria-label="Налаштування лінійки">
          <div className="gpanel-title">
            <span>НАЛАШТУВАННЯ</span>
            <span className="gpanel-dot" data-on={ruler.calibrated || unit === "px"} />
          </div>

          <fieldset className="gfield">
            <legend>Орієнтація</legend>
            <div className="gmodes ruler-pair">
              {ORIENTATIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gmode ${orientation === item.id ? "is-active" : ""}`}
                  aria-pressed={orientation === item.id}
                  onClick={() => ruler.changeOrientation(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="gfield-note">
              Поворот скидає позначки, але не калібрування й не довжину.
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>Одиниці</legend>
            <div className="gmodes">
              {UNITS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gmode ${unit === item.id ? "is-active" : ""}`}
                  aria-pressed={unit === item.id}
                  onClick={() => ruler.changeUnit(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="gfield-note">
              {unit === "px"
                ? "Пікселі не залежать від калібрування — це точні CSS-пікселі."
                : ruler.calibrated
                  ? "Значення перераховані з твого калібрування."
                  : "Без калібрування показ іде з позначкою ≈."}
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>
              Довжина лінійки <b>{ruler.length} пкс</b>
            </legend>
            <input
              className="gslider"
              type="range"
              min={ruler.minLength}
              max={ruler.maxLength}
              step={1}
              value={ruler.length}
              onChange={(event) => ruler.changeLength(Number(event.target.value))}
              aria-label="Довжина лінійки"
            />
            <div className="gfield-row">
              <span className="gfield-note">{ruler.minLength}</span>
              <span className="gfield-note">{ruler.maxLength}</span>
            </div>
            <button type="button" className="gbtn gbtn-wide" onClick={ruler.fitLength}>
              Під розмір сцени
            </button>
          </fieldset>

          <fieldset className="gfield">
            <legend>Поділки</legend>
            <button
              type="button"
              role="switch"
              aria-checked={showMinor}
              className={`gtoggle ${showMinor ? "is-on" : ""}`}
              onClick={ruler.toggleMinor}
            >
              <span className="gtoggle-track">
                <i />
              </span>
              {showMinor ? "Дрібні поділки увімкнено" : "Тільки основні поділки"}
            </button>
            <p className="gfield-note">
              Крок підбирається під масштаб: у пікселях — 10, у міліметрах — 1 мм.
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>
              Калібрування <b>{ruler.pxPerMm.toFixed(2)} пкс/мм</b>
            </legend>
            <label className="ruler-dpi">
              <span>DPI екрана</span>
              <input
                type="text"
                inputMode="decimal"
                value={dpiValue}
                onChange={(event) => setDpiDraft(event.target.value)}
                onBlur={commitDpi}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    commitDpi();
                    event.currentTarget.blur();
                  } else if (event.key === "Escape") {
                    setDpiDraft(null);
                    event.currentTarget.blur();
                  }
                }}
                aria-label="DPI екрана"
              />
            </label>
            <p className="gfield-note">
              96 — це угадка, а не вимір. Точніше — еталонною смужкою під сценою.
            </p>
            <button
              type="button"
              className="gbtn gbtn-wide"
              onClick={ruler.resetCalibration}
              disabled={!ruler.calibrated}
            >
              Скинути калібрування
            </button>
          </fieldset>

          <div className="ruler-actions">
            <button type="button" className="gbtn" onClick={ruler.resetMeasurement}>
              Скинути вимір
            </button>
            <button type="button" className="gbtn" onClick={ruler.resetAll}>
              Скинути все
            </button>
          </div>
        </aside>
      </div>

      {hintOpen && (
        <aside className="ghint" role="note">
          <div className="ghint-head">
            <span>ЯК КОРИСТУВАТИСЬ</span>
            <button type="button" onClick={closeHint} aria-label="Закрити підказку">
              ×
            </button>
          </div>
          <ol>
            <li>
              Тягни саму лінійку — вона вільно лежить на сцені. Пунктирна ручка внизу рухає її
              стрілками.
            </li>
            <li>
              A і B — межі виміру. Тягни маркери або торкнись лінійки, щоб поставити B. Стрілки
              зсувають на 1 пкс, Shift — на 10.
            </li>
            <li>
              Пікселі точні завжди. Для мм і см відкалібруй масштаб: DPI у панелі або еталонна
              смужка під сценою.
            </li>
          </ol>
          <p className="ghint-warn">
            До калібрування фізичні одиниці приблизні: 96 DPI — це типова здогадка, а не
            властивість твого екрана.
          </p>
          <button type="button" className="gbtn" onClick={closeHint}>
            Зрозуміло
          </button>
        </aside>
      )}

      <p className="gdisclaimer">
        Лінійка міряє лише те, що намальовано в браузері, у CSS-пікселях. Міліметри й
        сантиметри з'являються тільки після калібрування і залежать від того, наскільки
        точно ти його зробив.
      </p>
    </div>
  );
}
