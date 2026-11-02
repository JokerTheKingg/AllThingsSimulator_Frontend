import { useState } from "react";

import { OscilloscopeDevice } from "./OscilloscopeDevice";
import {
  AMP_MAX,
  AMP_MIN,
  FORMS,
  FREQ_MAX,
  FREQ_MIN,
  OFFSET_MAX,
  OFFSET_MIN,
  TIME_DIVS,
  formatElapsed,
  formatOffset,
  formatVoltage,
  useOscilloscope,
} from "./useOscilloscope";

const HINT_KEY = "ats.oscilloscope.hint";

function readHintClosed() {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function OscilloscopeTool() {
  const osc = useOscilloscope();
  const [hintOpen, setHintOpen] = useState(() => !readHintClosed());

  const { params, readout, running } = osc;
  const form = FORMS.find((item) => item.id === params.form) ?? FORMS[0];

  const statusText = running
    ? `Розгортка йде · ${formatElapsed(osc.live.elapsed)}`
    : `Пауза · ${formatElapsed(osc.live.elapsed)}`;

  const closeHint = () => {
    setHintOpen(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* приватний режим — просто ховаємо підказку */
    }
  };

  return (
    <div className="oscilloscope">
      <div className="gtool-grid">
        <section className="gbench">
          <div className="gbench-head">
            <span className="gchip" aria-live="polite">
              {running ? "LIVE" : "HOLD"}
            </span>
            <span className="gbench-status">{statusText}</span>
            <button
              type="button"
              className="gbench-hint"
              onClick={() => setHintOpen(true)}
              aria-label="Як користуватись осцилографом"
            >
              ?
            </button>
          </div>

          <div className="osc-readout">
            <div className="osc-readout-main">
              <span className="osc-readout-label">МИТТЄВА НАПРУГА · CH1</span>
              <span className="osc-readout-value" aria-live="off">
                {formatVoltage(osc.live.voltage)}
                <i>V</i>
              </span>
              <span className="osc-readout-note">
                {readout.formLabel} · {readout.cyclesText}
              </span>
            </div>

            <div className="osc-readout-side">
              <div>
                <span>РОЗГОРТКА</span>
                <b>{readout.scanText}</b>
              </div>
              <div>
                <span>ВІКНО</span>
                <b>{readout.windowText}</b>
              </div>
              <div>
                <span>МАСШТАБ</span>
                <b>{readout.voltScaleText}</b>
              </div>
            </div>
          </div>

          <div className="osc-metrics gmetrics">
            <div>
              <span>ЧАСТОТА</span>
              <b>{readout.frequencyText}</b>
            </div>
            <div>
              <span>ПЕРІОД</span>
              <b>{readout.periodText}</b>
            </div>
            <div>
              <span>АМПЛІТУДА</span>
              <b>{readout.amplitudeText}</b>
            </div>
            <div>
              <span>РОЗМАХ</span>
              <b>{readout.peakToPeakText}</b>
            </div>
            <div>
              <span>ЗМІЩЕННЯ</span>
              <b>{readout.offsetText}</b>
            </div>
            <div>
              <span>ВІКНО</span>
              <b>{readout.windowText}</b>
            </div>
          </div>

          <OscilloscopeDevice osc={osc} />

          <p className="gdisclaimer">
            Це симуляція. Осцилограф не має входу, щупа чи джерела сигналу — усі
            значення рахує браузер за обраною формою.
          </p>
        </section>

        <aside className="gpanel" aria-label="Налаштування осцилографа">
          <div className="gpanel-title">
            <span>НАЛАШТУВАННЯ</span>
            <span className="gpanel-dot" data-on={running} />
          </div>

          <fieldset className="gfield">
            <legend>
              Форма <b>{form.label}</b>
            </legend>
            <div className="gpresets osc-forms">
              {FORMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gpreset ${params.form === item.id ? "is-active" : ""}`}
                  aria-pressed={params.form === item.id}
                  onClick={() => osc.setForm(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="gfield-note">{form.note}</p>
          </fieldset>

          <fieldset className="gfield">
            <legend>
              Частота <b>{params.frequency.toFixed(1)} Hz</b>
            </legend>
            <input
              className="gslider"
              type="range"
              min={FREQ_MIN}
              max={FREQ_MAX}
              step={0.1}
              value={params.frequency}
              onChange={(event) => osc.setFrequency(Number(event.target.value))}
              aria-label="Частота сигналу, герци"
            />
            <div className="gfield-row">
              <span className="gfield-note">{FREQ_MIN} Hz</span>
              <span className="gfield-note">{FREQ_MAX} Hz</span>
            </div>
          </fieldset>

          <fieldset className="gfield">
            <legend>
              Амплітуда <b>{params.amplitude.toFixed(1)} V</b>
            </legend>
            <input
              className="gslider"
              type="range"
              min={AMP_MIN}
              max={AMP_MAX}
              step={0.1}
              value={params.amplitude}
              onChange={(event) => osc.setAmplitude(Number(event.target.value))}
              aria-label="Амплітуда сигналу, вольти"
            />
            <div className="gfield-row">
              <span className="gfield-note">{AMP_MIN} V</span>
              <span className="gfield-note">{AMP_MAX} V</span>
            </div>
          </fieldset>

          <fieldset className="gfield">
            <legend>
              Зміщення <b>{formatOffset(params.offset)} V</b>
            </legend>
            <input
              className="gslider"
              type="range"
              min={OFFSET_MIN}
              max={OFFSET_MAX}
              step={0.1}
              value={params.offset}
              onChange={(event) => osc.setOffset(Number(event.target.value))}
              aria-label="Зміщення сигналу, вольти"
            />
            <div className="gfield-row">
              <span className="gfield-note">{formatOffset(OFFSET_MIN)} V</span>
              <span className="gfield-note">{formatOffset(OFFSET_MAX)} V</span>
            </div>
          </fieldset>

          <fieldset className="gfield">
            <legend>
              Розгортка <b>{params.timeDiv} мс/поділ</b>
            </legend>
            <div className="osc-time">
              {TIME_DIVS.map((ms) => (
                <button
                  key={ms}
                  type="button"
                  className={`gpreset ${params.timeDiv === ms ? "is-active" : ""}`}
                  aria-pressed={params.timeDiv === ms}
                  onClick={() => osc.setTimeDiv(ms)}
                >
                  {ms}
                </button>
              ))}
            </div>
            <p className="gfield-note">
              Час на одну горизонтальну поділку; уся ширина екрана — 10 поділок.
            </p>
          </fieldset>

          <div className="osc-actions">
            <button type="button" className="gbtn" onClick={osc.toggleRunning}>
              {running ? "Пауза" : "Продовжити"}
            </button>
            <button
              type="button"
              className="gbtn osc-btn-ghost"
              onClick={osc.reset}
            >
              Скинути
            </button>
          </div>

          <div className="gpanel-ref">
            <span>ДЛЯ ДОВІДКИ</span>
            <b>1 період = 1 / f</b>
            <p>
              Вертикальний масштаб підбирається сам, щоб сигнал уміщався у вісім
              поділок. Центр екрана — 0 V, тому зміщення зсуває всю трасу вгору або
              вниз.
            </p>
          </div>
        </aside>
      </div>

      {hintOpen && (
        <aside className="ghint" role="note">
          <div className="ghint-head">
            <span>ЯК ЧИТАТИ ОСЦИЛОГРАФ</span>
            <button type="button" onClick={closeHint} aria-label="Закрити підказку">
              ×
            </button>
          </div>
          <ol>
            <li>
              Правий край екрана — теперішній момент, лівіше — минуле. Траса повзе
              справа наліво: найновіші дані завжди біля правої межі.
            </li>
            <li>
              Форма, частота, амплітуда й зміщення змінюють сигнал одразу — навіть коли
              розгортка стоїть на паузі.
            </li>
            <li>
              «Розгортка» задає час на одну горизонтальну поділку. Менше значення —
              ближче до окремих коливань, більше — ширший шматок часу в кадрі.
            </li>
            <li>
              «Пауза» зупиняє анімацію, «Скинути» повертає типові параметри й починає
              відлік з нуля.
            </li>
          </ol>
          <p className="ghint-warn">
            Це симуляція. Жодного входу, щупа чи реального сигналу тут немає — форму
            генерує браузер.
          </p>
          <button type="button" className="gbtn" onClick={closeHint}>
            Зрозуміло
          </button>
        </aside>
      )}
    </div>
  );
}
