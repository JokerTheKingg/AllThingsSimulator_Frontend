import { useState } from "react";

import { ThermoDevice } from "./ThermoDevice";
import {
  MANUAL_PRESETS,
  MODES,
  SCENARIOS,
  SPEEDS,
  UNITS,
  UNIT_LABEL,
  fromUnit,
  toUnit,
  unitRange,
  useThermo,
} from "./useThermo";
import type { ThermoMode, ThermoUnit } from "./useThermo";

const HINT_KEY = "ats.thermometer.hint";

function readHintClosed() {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function ThermoTool() {
  const thermo = useThermo();
  const [hintOpen, setHintOpen] = useState(() => !readHintClosed());
  const [draft, setDraft] = useState<string | null>(null);

  const { readout, unit, mode, running, speed, temperature } = thermo;
  const unitLabel = UNIT_LABEL[unit];
  const range = unitRange(unit);
  const value = Number(toUnit(temperature, unit).toFixed(1));
  const draftValue = draft ?? readout.value;
  const scenarioLabel = SCENARIOS.find((item) => item.id === thermo.scenario)?.label ?? "";

  const statusText =
    mode === "manual"
      ? `Ручне значення · ${thermo.elapsed}`
      : running
        ? `Симуляція йде · ${thermo.elapsed}`
        : `Пауза · ${thermo.elapsed}`;

  const changeLabel =
    mode === "manual"
      ? "У ручному режимі прилад показує те, що ти поставив, і не рахує тенденцію."
      : readout.windowText === "дані накопичуються"
        ? "Дані накопичуються — тенденція з'явиться за кілька секунд."
        : `Зміна ${readout.windowText}.`;

  const closeHint = () => {
    setHintOpen(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* приватний режим — просто ховаємо підказку */
    }
  };

  function pickUnit(next: ThermoUnit) {
    thermo.changeUnit(next);
    setDraft(null);
  }

  function pickMode(next: ThermoMode) {
    thermo.changeMode(next);
    setDraft(null);
  }

  function commitDraft() {
    if (draft === null) return;
    const parsed = Number(draft.replace(",", "."));
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(range.max, Math.max(range.min, parsed));
      thermo.setManualTemperature(fromUnit(clamped, unit));
    }
    setDraft(null);
  }

  return (
    <div className="thermometer">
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
              aria-label="Як користуватись термометром"
            >
              ?
            </button>
          </div>

          <div className="thermo-readout">
            <div className="thermo-readout-main">
              <span className="thermo-readout-label">ТЕМПЕРАТУРА</span>
              <span className="thermo-readout-value">
                {readout.value}
                <i>{readout.unitLabel}</i>
              </span>
              <span className="thermo-readout-note">{changeLabel}</span>
            </div>

            <div className="thermo-trend" data-trend={readout.trend}>
              <span className="thermo-trend-arrow" aria-hidden="true">
                {readout.arrow}
              </span>
              <span className="thermo-trend-label">{readout.trendLabel}</span>
              <span className="thermo-trend-delta">{readout.deltaText}</span>
            </div>
          </div>

          <p className="thermo-status" data-zone={readout.zone}>
            <i aria-hidden="true" />
            <b>{readout.status}</b>
            <span>{readout.statusNote}</span>
          </p>

          <ThermoDevice thermo={thermo} />

          <p className="gdisclaimer">
            Це симуляція. Термометр не підключений до жодного датчика — температуру
            рахує браузер, а рідина намальована.
          </p>
        </section>

        <aside className="gpanel" aria-label="Налаштування термометра">
          <div className="gpanel-title">
            <span>НАЛАШТУВАННЯ</span>
            <span className="gpanel-dot" data-on={mode === "auto" && running} />
          </div>

          <fieldset className="gfield">
            <legend>
              Одиниці <b>{unitLabel}</b>
            </legend>
            <div className="gmodes thermo-pair">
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
              Перемикання одиниць не змінює саму температуру — лише те, як вона записана.
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>Режим</legend>
            <div className="gmodes thermo-pair">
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
                <div className="gpresets thermo-tri">
                  {SCENARIOS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`gpreset ${thermo.scenario === item.id ? "is-active" : ""}`}
                      aria-pressed={thermo.scenario === item.id}
                      onClick={() => thermo.changeScenario(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="gfield-note">
                  {SCENARIOS.find((item) => item.id === thermo.scenario)?.note}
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
                    thermo.changeSpeed(SPEEDS[Number(event.target.value)] ?? 3)
                  }
                  aria-label="Швидкість симуляції"
                />
                <div className="gfield-row">
                  <span className="gfield-note">Повільно</span>
                  <span className="gfield-note">Швидко</span>
                </div>
                <p className="gfield-note">
                  Одна секунда на екрані = {speed} секунди нагрівання чи охолодження.
                </p>
              </fieldset>
            </>
          )}

          {mode === "manual" && (
            <fieldset className="gfield">
              <legend>
                Температура{" "}
                <b>
                  {value.toFixed(1)} {unitLabel}
                </b>
              </legend>
              <input
                className="gslider"
                type="range"
                min={range.min}
                max={range.max}
                step={range.step}
                value={value}
                onChange={(event) =>
                  thermo.setManualTemperature(fromUnit(Number(event.target.value), unit))
                }
                aria-label="Температура вручну, повзунок"
              />
              <div className="gfield-row">
                <span className="gfield-note">{range.min}</span>
                <span className="gfield-note">{range.max}</span>
              </div>

              <label className="thermo-field">
                <span>Або введи число</span>
                <span className="thermo-field-box">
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
                    aria-label={`Температура вручну, ${unitLabel}`}
                  />
                  <i>{unitLabel}</i>
                </span>
              </label>

              <div className="gpresets thermo-tri">
                {MANUAL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className={`gpreset ${Math.abs(temperature - preset.value) < 0.05 ? "is-active" : ""}`}
                    onClick={() => {
                      thermo.setManualTemperature(preset.value);
                      setDraft(null);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="gfield-note">
                Повзунок, число й пресети задають одне й те саме значення. За межами
                шкали прилад його обрізає.
              </p>
            </fieldset>
          )}

          <div className="thermo-actions">
            {mode === "auto" && (
              <button type="button" className="gbtn" onClick={thermo.toggleRunning}>
                {running ? "Пауза" : "Продовжити"}
              </button>
            )}
            <button
              type="button"
              className="gbtn thermo-btn-ghost"
              onClick={() => {
                thermo.reset();
                setDraft(null);
              }}
            >
              Скинути
            </button>
          </div>

          <div className="gpanel-ref">
            <span>ДЛЯ ДОВІДКИ</span>
            <b>0 °C = 32 °F · 36.6 °C ≈ 98 °F</b>
            <p>
              Температура тіла зручна як орієнтир: у Цельсіях вона трохи вище за 36, у
              Фаренгейтах — трохи нижче за 100. Шкала приладу — від −30 до +50 °C.
            </p>
          </div>
        </aside>
      </div>

      {hintOpen && (
        <aside className="ghint" role="note">
          <div className="ghint-head">
            <span>ЯК ЧИТАТИ ТЕРМОМЕТР</span>
            <button type="button" onClick={closeHint} aria-label="Закрити підказку">
              ×
            </button>
          </div>
          <ol>
            <li>
              Висота стовпчика рідини, поділка на шкалі та велика цифра — це одне й те
              саме значення. Рідина піднімається повільно, як у справжньому склі.
            </li>
            <li>
              Шкала йде від −30 до +50 °C. Підписи — кожні 10°, дрібні поділки — по 1°.
              У Фаренгейтах крок інший, але висота рідини лишається тією ж.
            </li>
            <li>
              «Температура зростає» чи «знижується» — це зміна за останню хвилину
              симуляції. Кольорові зони підказують, холодно це чи спекотно.
            </li>
            <li>
              Хочеш своє значення — перемкни на «Ручний» і постав температуру повзунком
              або числом. «Скинути» повертає 22 °C, авторежим і сценарій «Стабільно».
            </li>
          </ol>
          <p className="ghint-warn">
            Це симуляція. У браузері немає термодатчика — прилад нічого реального не
            міряє.
          </p>
          <button type="button" className="gbtn" onClick={closeHint}>
            Зрозуміло
          </button>
        </aside>
      )}
    </div>
  );
}
