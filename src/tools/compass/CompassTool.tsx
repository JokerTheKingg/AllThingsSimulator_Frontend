import { useState } from "react";

import { CompassDevice } from "./CompassDevice";
import { DISPLAYS, normalize, pad3, useCompass } from "./useCompass";
import type { CompassDisplay } from "./useCompass";

const HINT_KEY = "ats.compass.hint";

const BEARINGS = [
  { label: "Пн", value: 0 },
  { label: "Сх", value: 90 },
  { label: "Пд", value: 180 },
  { label: "Зх", value: 270 },
];

function readHintClosed() {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function CompassTool() {
  const compass = useCompass();
  const [hintOpen, setHintOpen] = useState(() => !readHintClosed());
  const [draft, setDraft] = useState<string | null>(null);

  const { readout, heading, marker, display } = compass;
  const draftValue = draft ?? String(readout.degrees);

  const closeHint = () => {
    setHintOpen(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* приватний режим — просто ховаємо підказку */
    }
  };

  function commitDraft() {
    if (draft === null) return;
    const parsed = Number(draft.replace(",", "."));
    if (Number.isFinite(parsed)) compass.setHeading(normalize(Math.round(parsed)));
    setDraft(null);
  }

  function pickDisplay(next: CompassDisplay) {
    compass.setDisplay(next);
  }

  return (
    <div className="compass">
      <div className="gtool-grid">
        <section className="gbench">
          <div className="gbench-head">
            <span className="gchip" aria-live="polite">
              КОМПАС · {readout.short.toUpperCase()}
            </span>
            <span className="gbench-status">
              Безель {readout.markerAzimuth}° · Δ {readout.deltaText}
            </span>
            <button
              type="button"
              className="gbench-hint"
              onClick={() => setHintOpen(true)}
              aria-label="Як користуватись компасом"
            >
              ?
            </button>
          </div>

          <div className="compass-readout">
            <div className="compass-readout-main">
              <span className="compass-readout-label">АЗИМУТ КОРПУСУ</span>
              <span className="compass-readout-value">
                {readout.value}
                <i>{display === "deg" ? "°" : ""}</i>
              </span>
              <span className="compass-readout-note">
                {display === "deg"
                  ? `${readout.short} · ${readout.full}`
                  : `${readout.azimuth}° · ${readout.full}`}
              </span>
            </div>

            <div className="compass-side">
              <span className="compass-side-label">МІТКА БЕЗЕЛЯ</span>
              <span className="compass-side-value">
                {readout.markerAzimuth}
                <i>°</i>
              </span>
              <span className="compass-side-note">
                {readout.markerShort} · {readout.deltaText}
              </span>
            </div>
          </div>

          <p className="compass-status" data-aligned={readout.aligned}>
            <i aria-hidden="true" />
            <b>{readout.aligned ? "Корпус на мітці" : `Розбіжність ${readout.deltaText}`}</b>
            <span>{readout.deltaNote}</span>
          </p>

          <CompassDevice compass={compass} />

          <p className="gdisclaimer">
            Це симуляція. Магнітного поля в браузері немає — стрілка, корпус і безель
            рухаються лише за твоїми діями, нічого реального не міряється.
          </p>
        </section>

        <aside className="gpanel" aria-label="Налаштування компаса">
          <div className="gpanel-title">
            <span>НАЛАШТУВАННЯ</span>
            <span className="gpanel-dot" data-on={readout.aligned} />
          </div>

          <fieldset className="gfield">
            <legend>
              Курс корпусу <b>{pad3(heading)}°</b>
            </legend>
            <input
              className="gslider"
              type="range"
              min={0}
              max={359}
              step={1}
              value={readout.degrees}
              onChange={(event) => compass.setHeading(Number(event.target.value))}
              aria-label="Курс корпусу, повзунок"
            />
            <div className="gfield-row">
              <span className="gfield-note">0° Пн</span>
              <span className="gfield-note">359°</span>
            </div>

            <label className="thermo-field">
              <span>Або введи число</span>
              <span className="thermo-field-box">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={359}
                  step={1}
                  value={draftValue}
                  onChange={(event) => setDraft(event.target.value)}
                  onBlur={commitDraft}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                    if (event.key === "Escape") setDraft(null);
                  }}
                  aria-label="Курс корпусу, градуси"
                />
                <i>°</i>
              </span>
            </label>
            <p className="gfield-note">
              Повзунок і число задають один кут. 360° — це той самий 0°, тому шкала
              закінчується на 359°.
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>
              Безель <b>{pad3(marker)}°</b>
            </legend>
            <input
              className="gslider"
              type="range"
              min={0}
              max={359}
              step={1}
              value={readout.markerDegrees}
              onChange={(event) => compass.setMarker(Number(event.target.value))}
              aria-label="Мітка безеля, повзунок"
            />
            <div className="gpresets compass-quad">
              {BEARINGS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`gpreset ${readout.markerDegrees === item.value ? "is-active" : ""}`}
                  aria-pressed={readout.markerDegrees === item.value}
                  onClick={() => compass.setMarker(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="gbtn gbtn-wide"
              onClick={() => compass.setMarker(heading)}
            >
              Поставити мітку на курс
            </button>
            <p className="gfield-note">
              Кільце крутиться незалежно від корпусу. Коли мітка збігається з курсом,
              різниця стає нулем.
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>Показ</legend>
            <div className="gmodes thermo-pair">
              {DISPLAYS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gmode ${display === item.id ? "is-active" : ""}`}
                  aria-pressed={display === item.id}
                  onClick={() => pickDisplay(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="gfield-note">{DISPLAYS.find((item) => item.id === display)?.note}</p>
          </fieldset>

          <div className="compass-actions">
            <button
              type="button"
              className="gbtn gbtn-wide"
              onClick={() => {
                compass.reset();
                setDraft(null);
              }}
            >
              Скинути
            </button>
          </div>

          <div className="gpanel-ref">
            <span>ДЛЯ ДОВІДКИ</span>
            <b>Пн 0° · Сх 90° · Пд 180° · Зх 270°</b>
            <p>
              Азимут рахується за годинниковою стрілкою від півночі. Стрілка завжди
              показує на північ, а червона мітка на корпусі — куди повернутий корпус.
              Кут між ними і є азимутом.
            </p>
          </div>
        </aside>
      </div>

      {hintOpen && (
        <aside className="ghint" role="note">
          <div className="ghint-head">
            <span>ЯК КОРИСТУВАТИСЯ КОМПАСОМ</span>
            <button type="button" onClick={closeHint} aria-label="Закрити підказку">
              ×
            </button>
          </div>
          <ol>
            <li>
              Стрілка завжди показує на північ. Червона мітка на корпусі — це напрямок
              корпусу. Поверни корпус повзунком або потягни циферблат — і стрілка
              поповзе по шкалі.
            </li>
            <li>
              Безель — окреме кільце. Тягни його за зовнішній край або крути повзунком:
              він повертається незалежно від корпусу й показує ціль.
            </li>
            <li>
              Велика цифра — азимут корпусу: 0° — північ, 90° — схід, 180° — південь,
              270° — захід. Перемикач «Сторони» показує назву замість числа.
            </li>
            <li>
              «Поставити мітку на курс» прирівнює безель до корпусу. «Скинути» повертає
              корпус і кільце на північ.
            </li>
          </ol>
          <p className="ghint-warn">
            Це симуляція. Магнітного датчика немає — прилад нічого реального не міряє.
          </p>
          <button type="button" className="gbtn" onClick={closeHint}>
            Зрозуміло
          </button>
        </aside>
      )}
    </div>
  );
}
