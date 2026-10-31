import { useMemo, useState } from "react";

import { CoinDevice } from "./CoinDevice";
import { PACES, faceLabel, useCoin } from "./useCoin";

const HINT_KEY = "ats.coin.hint";
const HISTORY_LIMIT = 12;

const timeFormat = new Intl.DateTimeFormat("uk-UA", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function readHintClosed() {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

function percent(part: number, total: number) {
  if (total === 0) return "—";
  return `${Math.round((part / total) * 100)}%`;
}

/** «1 КИДОК», «2 КИДКИ», «5 КИДКІВ» — і так само для 21/22/25. */
function tossLabel(total: number) {
  const tail = total % 100;
  const last = total % 10;
  const word =
    last === 1 && tail !== 11
      ? "КИДОК"
      : last >= 2 && last <= 4 && (tail < 12 || tail > 14)
        ? "КИДКИ"
        : "КИДКІВ";
  return `${total} ${word}`;
}

export function CoinTool() {
  const coin = useCoin();
  const [hintOpen, setHintOpen] = useState(() => !readHintClosed());

  const { phase, pace, paceId, stats, history, sound, volume } = coin;

  const statusText =
    phase === "tossing" ? "Монетка в повітрі" : phase === "result" ? "Кидок завершено" : "Готова до кидка";

  const shown = useMemo(() => history.slice(0, HISTORY_LIMIT), [history]);

  const closeHint = () => {
    setHintOpen(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* приватний режим — просто ховаємо підказку */
    }
  };

  return (
    <div className="coin">
      <div className="gtool-grid">
        <section className="gbench">
          <div className="gbench-head">
            <span className="gchip" aria-live="polite">
              {tossLabel(stats.total)}
            </span>
            <span className="gbench-status">{statusText}</span>
            <button
              type="button"
              className="gbench-hint"
              onClick={() => setHintOpen(true)}
              aria-label="Як користуватись монеткою"
            >
              ?
            </button>
          </div>

          <CoinDevice coin={coin} />

          <p className="gdisclaimer">
            Результат визначає crypto.getRandomValues() у браузері: монетка не має
            пам'яті й не підкручує серію. Орел і решка рівноймовірні — 50 / 50.
          </p>
        </section>

        <aside className="gpanel" aria-label="Налаштування монетки">
          <div className="gpanel-title">
            <span>НАЛАШТУВАННЯ</span>
            <span className="gpanel-dot" data-on={phase === "tossing"} />
          </div>

          <fieldset className="gfield">
            <legend>
              Тривалість <b>{pace.short}</b>
            </legend>
            <div className="gmodes">
              {PACES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`gmode ${paceId === item.id ? "is-active" : ""}`}
                  aria-pressed={paceId === item.id}
                  onClick={() => coin.setPace(item.id)}
                  disabled={phase === "tossing"}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="gfield-note">{pace.note}</p>
          </fieldset>

          <fieldset className="gfield">
            <legend>Звук</legend>
            <button
              type="button"
              role="switch"
              aria-checked={sound}
              className={`gtoggle ${sound ? "is-on" : ""}`}
              onClick={() => coin.setSound(!sound)}
            >
              <span className="gtoggle-track">
                <i />
              </span>
              {sound ? "Звук увімкнено" : "Звук вимкнено"}
            </button>
            <input
              className="gslider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(volume * 100)}
              onChange={(event) => coin.setVolume(Number(event.target.value) / 100)}
              disabled={!sound}
              aria-label="Гучність звуку монетки"
            />
            <p className="gfield-note">
              {sound
                ? "Свист під час злету й металевий удар при приземленні."
                : "За замовчуванням тихо — звук синтезується лише на твій розсуд."}
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>Статистика</legend>
            <div className="gmetrics">
              <div>
                <span>УСЬОГО</span>
                <b>{stats.total}</b>
              </div>
              <div>
                <span>ОРЕЛ</span>
                <b>{stats.heads}</b>
              </div>
              <div>
                <span>РЕШКА</span>
                <b>{stats.tails}</b>
              </div>
            </div>
            <p className="gfield-note">
              Орел {percent(stats.heads, stats.total)} · решка {percent(stats.tails, stats.total)}.
              Рахується лише завершений кидок.
            </p>
          </fieldset>

          <fieldset className="gfield">
            <legend>
              Історія <b>{history.length}</b>
            </legend>
            {shown.length === 0 ? (
              <p className="gfield-note">Порожньо — перший кидок попереду.</p>
            ) : (
              <ol className="coin-history">
                {shown.map((item, index) => (
                  <li key={item.id} data-face={item.face}>
                    <span className="coin-history-num">#{history.length - index}</span>
                    <b>{faceLabel(item.face)}</b>
                    <span className="coin-history-time">{timeFormat.format(item.at)}</span>
                  </li>
                ))}
              </ol>
            )}
            {history.length > HISTORY_LIMIT && (
              <p className="gfield-note">
                Показано останні {HISTORY_LIMIT} із {history.length}.
              </p>
            )}
            <button
              type="button"
              className="gbtn gbtn-wide"
              onClick={coin.clearHistory}
              disabled={history.length === 0}
            >
              Очистити історію
            </button>
          </fieldset>

          <div className="gpanel-ref">
            <span>ЧЕСНІСТЬ</span>
            <b>50 / 50</b>
            <p>
              Жодних ваг, зсувів чи «гарячих» боків. Кожен кидок — незалежний випадок,
              серії не впливають на наступний результат.
            </p>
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
            <li>Натисни «Підкинути монетку» — результат визначено ще до злету.</li>
            <li>Монетка обертається, падає, відскакує й лягає тим боком, який випав.</li>
            <li>Поки вона в повітрі, кнопка заблокована: зайвий клік не додасть кидка.</li>
            <li>Праворуч — тривалість, звук, статистика та історія. Історію можна очистити.</li>
          </ol>
          <p className="ghint-warn">
            Це симуляція випадковості. Монетка не має фізики справжнього металу — лише
            анімацію, яка показує вже визначений результат.
          </p>
          <button type="button" className="gbtn" onClick={closeHint}>
            Зрозуміло
          </button>
        </aside>
      )}
    </div>
  );
}
