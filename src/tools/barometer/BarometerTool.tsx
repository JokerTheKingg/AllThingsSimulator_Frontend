import { useState } from "react";

import { BarometerDevice } from "./BarometerDevice";
import {
  MANUAL_PRESETS,
  MODES,
  SCENARIOS,
  SPEEDS,
  UNITS,
  UNIT_LABEL,
  formatPressure,
  fromUnit,
  toUnit,
  unitRange,
  useBarometer,
} from "./useBarometer";
import type { BaroMode, BaroUnit } from "./useBarometer";

const HINT_KEY = "ats.barometer.hint";

function readHintClosed() {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function BarometerTool() {
  const baro = useBarometer();
  const [hintOpen, setHintOpen] = useState(() => !readHintClosed());
  const [draft, setDraft] = useState<string | null>(null);

  const { readout, unit, mode, running, speed, pressure } = baro;
  const unitLabel = UNIT_LABEL[unit];
  const range = unitRange(unit);
  const value = Number(toUnit(pressure, unit).toFixed(1));
  const draftValue = draft ?? formatPressure(pressure, unit);
  const scenarioLabel = SCENARIOS.find((item) => item.id === baro.scenario)?.label ?? "";

  const statusText =
    mode === "manual"
      ? `Ручне значення · ${baro.elapsed}`
      : running
        ? `Симуляція йде · ${baro.elapsed}`
        : `Пауза · ${baro.elapsed}`;

  const changeLabel =
    readout.windowText === "дані накопичуються"
      ? "Дані накопичуються — тенденція з'явиться за кілька секунд."
      : mode === "manual"
        ? "Зміна від моменту переходу в ручний режим."
        : `Зміна ${readout.windowText}.`;

  const closeHint = () => {
    setHintOpen(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* приватний режим — просто ховаємо підказку */
    }
  };

  function pickUnit(next: BaroUnit) {
    baro.changeUnit(next);
    setDraft(null);
  }

  function pickMode(next: BaroMode) {
    baro.changeMode(next);
    setDraft(null);
  }

  function commitDraft() {
    if (draft === null) return;
    const parsed = Number(draft.replace(",", "."));
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(range.max, Math.max(range.min, parsed));
      baro.setManualPressure(fromUnit(clamped, unit));
    }
    setDraft(null);
  }

  return (
    <div className="barometer">
      <div className="gtool-grid">
        <section className="gbench">
          <div className="gbench-head">
            <span className="gchip" aria-live="polite">
              {mode === "auto" ? `АВТО · ${scenarioLabel.toUpperCase()}` : "РУЧНИЙ"}
            </span>
            <span className="gbench-status">{statusText}</span>
            <button
              type="button"
              className="gbench-hint"
              onClick={() => setHintOpen(true)}
              aria-label="Як користуватись барометром"
            >
              ?
            </button>
          </div>

          <div className="baro-readout">
            <div className="baro-readout-main">
              <span className="baro-readout-label">АТМОСФЕРНИЙ ТИСК</span>
              <span className="baro-readout-value">
                {readout.value}
                <i>{readout.unitLabel}</i>
              </span>
              <span className="baro-readout-note">{changeLabel}</span>
            </div>

            <div className="baro-trend" data-trend={readout.trend}>
              <span className="baro-trend-arrow" aria-hidden="true">
                {readout.arrow}
              </span>
              <span className="baro-trend-label">{readout.trendLabel}</span>
              <span className="baro-trend-delta">{readout.deltaText}</span>
            </div>
          </div>

          <p className="baro-note">{readout.trendNote}</p>

          <BarometerDevice baro={baro} />

          <p className="gdisclaimer">
            Це симуляція. Барометр не підключений до жодного датчика й не знає справжньої
            погоди — усі значення рахує браузер.
          </p>
        </section>

        <aside className="gpanel" aria-label="Налаштування барометра">
          <div className="gpanel-title">
            <span>НАЛАШТУВАННЯ</span>
            <span className="gpanel-dot" data-on={mode === "auto" && running} />
          </div>

          <fieldset className="gfield">
            <legend>
              Одиниці <b>{unitLabel}</b>
            </legend>
            <div className="gmodes baro-tri">
              {UNITS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gmode ${unit === item.id ? "is-active" : ""}`}
                  aria-pressed={unit === item.id}
                  onClick={() => pickUnit(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="gfield-note">
              Перемикання одиниць не змінює сам тиск — лише те, як він записаний.
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>Режим</legend>
            <div className="gmodes baro-pair">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gmode ${mode === item.id ? "is-active" : ""}`}
                  aria-pressed={mode === item.id}
                  onClick={() => pickMode(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="gfield-note">{MODES.find((item) => item.id === mode)?.note}</p>
          </fieldset>

          {mode === "auto" && (
            <>
              <fieldset className="gfield">
                <legend>
                  Сценарій <b>{scenarioLabel}</b>
                </legend>
                <div className="gpresets baro-tri">
                  {SCENARIOS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`gpreset ${baro.scenario === item.id ? "is-active" : ""}`}
                      aria-pressed={baro.scenario === item.id}
                      onClick={() => baro.changeScenario(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="gfield-note">
                  {SCENARIOS.find((item) => item.id === baro.scenario)?.note}
                </p>
              </fieldset>

              <fieldset className="gfield">
                <legend>
                  Швидкість <b>×{speed}</b>
                </legend>
                <input
                  className="gslider"
                  type="range"
                  min={0}
                  max={SPEEDS.length - 1}
                  step={1}
                  value={Math.max(
                    0,
                    SPEEDS.findIndex((item) => item === speed),
                  )}
                  onChange={(event) =>
                    baro.changeSpeed(SPEEDS[Number(event.target.value)] ?? 3)
                  }
                  aria-label="Швидкість симуляції"
                />
                <div className="gfield-row">
                  <span className="gfield-note">Повільно</span>
                  <span className="gfield-note">Швидко</span>
                </div>
                <p className="gfield-note">
                  Одна секунда на екрані = {speed} секунди погоди.
                </p>
              </fieldset>
            </>
          )}

          {mode === "manual" && (
            <fieldset className="gfield">
              <legend>
                Тиск <b>{value.toFixed(1)} {unitLabel}</b>
              </legend>
              <input
                className="gslider"
                type="range"
                min={range.min}
                max={range.max}
                step={range.step}
                value={value}
                onChange={(event) =>
                  baro.setManualPressure(fromUnit(Number(event.target.value), unit))
                }
                aria-label="Тиск вручну, повзунок"
              />
              <div className="gfield-row">
                <span className="gfield-note">{range.min}</span>
                <span className="gfield-note">{range.max}</span>
              </div>

              <label className="baro-field">
                <span>Або введи число</span>
                <span className="baro-field-box">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={range.min}
                    max={range.max}
                    step={range.step}
                    value={draftValue}
                    onChange={(event) => setDraft(event.target.value)}
                    onBlur={commitDraft}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.currentTarget.blur();
                      if (event.key === "Escape") setDraft(null);
                    }}
                    aria-label={`Тиск вручну, ${unitLabel}`}
                  />
                  <i>{unitLabel}</i>
                </span>
              </label>

              <div className="gpresets">
                {MANUAL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className={`gpreset ${Math.abs(pressure - preset.value) < 0.2 ? "is-active" : ""}`}
                    onClick={() => {
                      baro.setManualPressure(preset.value);
                      setDraft(null);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="gfield-note">
                Повзунок і поле задають одне й те саме значення. Тенденцію прилад у
                ручному режимі не рахує.
              </p>
            </fieldset>
          )}

          <div className="baro-actions">
            {mode === "auto" && (
              <button type="button" className="gbtn" onClick={baro.toggleRunning}>
                {running ? "Пауза" : "Продовжити"}
              </button>
            )}
            <button
              type="button"
              className="gbtn baro-btn-ghost"
              onClick={() => {
                baro.reset();
                setDraft(null);
              }}
            >
              Скинути
            </button>
          </div>

          <div className="gpanel-ref">
            <span>ДЛЯ ДОВІДКИ</span>
            <b>1013 hPa ≈ 760 мм рт. ст.</b>
            <p>
              Нормальний тиск на рівні моря. Нижче — схиляється до циклону, вище — до
              антициклону. Це орієнтир, а не прогноз.
            </p>
          </div>
        </aside>
      </div>

      {hintOpen && (
        <aside className="ghint" role="note">
          <div className="ghint-head">
            <span>ЯК ЧИТАТИ БАРОМЕТР</span>
            <button type="button" onClick={closeHint} aria-label="Закрити підказку">
              ×
            </button>
          </div>
          <ol>
            <li>
              Барометр показує атмосферний тиск. Стрілка й велика цифра — це те саме
              значення, лише в різному вигляді.
            </li>
            <li>
              Шкала йде від 960 до 1060 hPa. Одиниці перемикаються праворуч, але сам тиск
              від цього не змінюється.
            </li>
            <li>
              «Тиск зростає» чи «знижується» — це різниця за останні хвилини симуляції.
              Побутові прикмети з цього приблизні.
            </li>
            <li>
              Хочеш своє значення — перемкни на «Ручний» і постав тиск повзунком або
              числом. «Скинути» повертає норму й запускає авторежим.
            </li>
          </ol>
          <p className="ghint-warn">
            Це симуляція. У браузері немає датчика тиску, а «прогноз» — лише тенденція
            показника.
          </p>
          <button type="button" className="gbtn" onClick={closeHint}>
            Зрозуміло
          </button>
        </aside>
      )}
    </div>
  );
}
