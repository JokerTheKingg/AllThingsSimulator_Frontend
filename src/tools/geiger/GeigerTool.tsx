import { useState } from "react";

import { GeigerDevice } from "./GeigerDevice";
import { CPM_PER_USVH, DOSE_MAX, DOSE_MIN, ISOTOPES, useGeiger } from "./useGeiger";
import type { DecayIsotope, GeigerMode } from "./useGeiger";

const HINT_KEY = "ats.geiger.hint";

const MODES: Array<{ id: GeigerMode; label: string; note: string }> = [
  { id: "auto", label: "Авто", note: "Фон гуляє сам, інколи трапляється гаряча пляма." },
  { id: "manual", label: "Ручний", note: "Ти сам задаєш дозу — прилад лише міряє." },
  { id: "decay", label: "Розпад", note: "Ізотоп видихається: 1 секунда = 1 година." },
];

const PRESETS = [
  { label: "Фон", value: 0.12 },
  { label: "Граніт", value: 0.45 },
  { label: "Дим-детектор", value: 1.6 },
  { label: "Аварія", value: 6.5 },
];

const LEVEL_LABEL = {
  calm: "ФОН",
  elevated: "ПІДВИЩЕНИЙ",
  danger: "НЕБЕЗПЕКА",
} as const;

function readHintClosed() {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function GeigerTool() {
  const geiger = useGeiger();
  const [hintOpen, setHintOpen] = useState(() => !readHintClosed());

  const {
    status,
    mode,
    manualDose,
    instability,
    isotope,
    sound,
    volume,
    readout,
    changeMode,
    setManualDose,
    setInstability,
    changeIsotope,
    restartDecay,
    triggerAnomaly,
    toggleSound,
    setVolume,
  } = geiger;

  const live = status === "on";
  const statusText = status === "off" ? "Вимкнено" : status === "warming" ? "Прогрів…" : "Вимірювання";
  const bars = Array.from({ length: 48 }, (_, index) => readout.history[index] ?? 0);
  const peakScale = Math.max(40, ...readout.history);

  const closeHint = () => {
    setHintOpen(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* приватний режим — просто ховаємо підказку */
    }
  };

  return (
    <div className="geiger">
      <div className="gtool-grid">
        <section className="gbench">
          <div className="gbench-head">
            <span className={`gchip level-${readout.level}`} aria-live="polite">
              {LEVEL_LABEL[readout.level]}
            </span>
            <span className="gbench-status">{statusText}</span>
            <button
              type="button"
              className="gbench-hint"
              onClick={() => setHintOpen(true)}
              aria-label="Як користуватись приладом"
            >
              ?
            </button>
          </div>

          <GeigerDevice geiger={geiger} />

          <div className="ghistory">
            <div className="ghistory-head">
              <span>ІСТОРІЯ CPM · 48 с</span>
              <span>макс {peakScale}</span>
            </div>
            <div className="ghistory-bars" aria-hidden="true">
              {bars.map((value, index) => (
                <i
                  key={index}
                  style={{ height: `${(value / peakScale) * 100}%` }}
                  data-hot={value / CPM_PER_USVH >= 1 ? "true" : undefined}
                />
              ))}
            </div>
          </div>
        </section>

        <aside className="gpanel" aria-label="Налаштування приладу">
          <div className="gpanel-title">
            <span>НАЛАШТУВАННЯ</span>
            <span className="gpanel-dot" data-on={status !== "off"} />
          </div>

          <fieldset className="gfield">
            <legend>Режим</legend>
            <div className="gmodes">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gmode ${mode === item.id ? "is-active" : ""}`}
                  aria-pressed={mode === item.id}
                  onClick={() => changeMode(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="gfield-note">{MODES.find((item) => item.id === mode)?.note}</p>
          </fieldset>

          {mode === "auto" && (
            <fieldset className="gfield">
              <legend>
                Нестабільність фону <b>{instability}%</b>
              </legend>
              <input
                className="gslider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={instability}
                onChange={(event) => setInstability(Number(event.target.value))}
                aria-label="Нестабільність фону"
              />
              <div className="gfield-row">
                <span className="gfield-note">Спокійно</span>
                <span className="gfield-note">Трусить</span>
              </div>
              <button
                type="button"
                className="gbtn gbtn-wide"
                onClick={triggerAnomaly}
                disabled={!live}
              >
                Створити аномалію
              </button>
              {!live && <p className="gfield-note">Спершу увімкни живлення на корпусі.</p>}
            </fieldset>
          )}

          {mode === "manual" && (
            <fieldset className="gfield">
              <legend>
                Задана доза <b>{manualDose.toFixed(2)} µSv/год</b>
              </legend>
              <input
                className="gslider"
                type="range"
                min={DOSE_MIN}
                max={DOSE_MAX}
                step={0.01}
                value={manualDose}
                onChange={(event) => setManualDose(Number(event.target.value))}
                aria-label="Задана доза"
              />
              <div className="gfield-row">
                <span className="gfield-note">{DOSE_MIN}</span>
                <span className="gfield-note">{DOSE_MAX}</span>
              </div>
              <div className="gpresets">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className={`gpreset ${Math.abs(manualDose - preset.value) < 0.005 ? "is-active" : ""}`}
                    onClick={() => setManualDose(preset.value)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {mode === "decay" && (
            <fieldset className="gfield">
              <legend>Ізотоп</legend>
              <div className="gmodes">
                {(Object.keys(ISOTOPES) as DecayIsotope[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`gmode ${isotope === key ? "is-active" : ""}`}
                    aria-pressed={isotope === key}
                    onClick={() => changeIsotope(key)}
                  >
                    {ISOTOPES[key].label}
                  </button>
                ))}
              </div>
              <div className="gmetrics">
                <div>
                  <span>ЛИШИЛОСЬ</span>
                  <b>{Math.round(readout.decayShare * 100)}%</b>
                </div>
                <div>
                  <span>МИНУЛО</span>
                  <b>{readout.decayHours.toFixed(1)} год</b>
                </div>
                <div>
                  <span>T½</span>
                  <b>{ISOTOPES[isotope].halfLife} год</b>
                </div>
              </div>
              <button type="button" className="gbtn gbtn-wide" onClick={restartDecay}>
                Заново
              </button>
            </fieldset>
          )}

          <fieldset className="gfield">
            <legend>Звук</legend>
            <button
              type="button"
              role="switch"
              aria-checked={sound}
              className={`gtoggle ${sound ? "is-on" : ""}`}
              onClick={toggleSound}
            >
              <span className="gtoggle-track">
                <i />
              </span>
              {sound ? "Клацання увімкнено" : "Клацання вимкнено"}
            </button>
            <input
              className="gslider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(volume * 100)}
              onChange={(event) => setVolume(Number(event.target.value) / 100)}
              disabled={!sound}
              aria-label="Гучність клацань"
            />
            <p className="gfield-note">
              {sound ? "Гучність можна прикрутити або вимкнути будь-коли." : "За замовчуванням тихо."}
            </p>
          </fieldset>

          <div className="gpanel-ref">
            <span>ПЕРЕРАХУНОК</span>
            <b>
              1 µSv/год ≈ {CPM_PER_USVH} імп/хв
            </b>
            <p>Покази рахуються з тих самих імпульсів, що й клацають.</p>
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
            <li>Увімкни живлення тумблером на корпусі — прилад прогріється півтори секунди.</li>
            <li>Обери режим праворуч: авто фон, ручна доза або розпад ізотопу.</li>
            <li>Звук вимкнений, доки ти сам його не ввімкнеш. Пульс і цифри працюють і без нього.</li>
          </ol>
          <p className="ghint-warn">
            Це симуляція. Прилад не містить детектора і не вимірює справжню радіацію.
          </p>
          <button type="button" className="gbtn" onClick={closeHint}>
            Зрозуміло
          </button>
        </aside>
      )}

      <p className="gdisclaimer">
        Усі імпульси генерує браузер. Показники в мікрозівертах на годину умовні й не
        стосуються реального оточення.
      </p>
    </div>
  );
}
