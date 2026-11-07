import { useEffect, useState } from "react";

export function Hero({ onSurprise }: { onSurprise: () => void }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const utcOffset = String(-time.getTimezoneOffset() / 60).padStart(2, "0");

  return (
    <section className="hero" id="about">
      <div className="hero-copy">
        <div className="eyebrow">
          <span>●</span> КОЛЕКЦІЯ ІНТЕРАКТИВНИХ ІНСТРУМЕНТІВ
        </div>
        <h1>
          Колекція
          <br />
          <em>Інтерактивних</em>
          <br />
          Інструментів
        </h1>
        <p>
          Інтерактивні інструменти, симулятори та експерименти. 
          Одна колекція - безліч способів провести час.
        </p>
        <div className="hero-actions">
          <a className="primary-button" href="#toolbox">
            Відкрити колекцію <span>↓</span>
          </a>
          <button className="text-button" onClick={onSurprise}>
            <span className="dice">◆</span> Здивуй мене
          </button>
        </div>
      </div>

      <div className="hero-visual">
        <div className="orbital-field" aria-hidden="true">
          <div className="orbit-track orbit-track-outer">
            <i className="orbit-node orbit-node-red" />
          </div>
          <div className="orbit-track orbit-track-inner">
            <i className="orbit-node orbit-node-yellow" />
          </div>
          <div className="coordinate-axis axis-horizontal" />
          <div className="coordinate-axis axis-vertical" />
          <div className="hero-shape" />
          <span className="orbit-index">03</span>
        </div>

        <div className="hero-machine" aria-label="Демонстрація симулятора живого годинника">
          <div className="machine-label">
            <span>ІНСТРУМЕНТ № 003</span>
            <span className="live-dot">НАЖИВО</span>
          </div>
          <div className="clock-face">
            <span className="clock-city">ЛОКАЛЬНИЙ / ЗЕМЛЯ</span>
            <strong>
              {time.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
              })}
            </strong>
            <span>
              {time
                .toLocaleDateString("uk-UA", {
                  weekday: "long",
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
                .toUpperCase()}
            </span>
            <div className="clock-grid" aria-hidden="true" />
          </div>
          <div className="machine-controls">
            <div>
              <span>UTC</span>
              <b>{utcOffset}</b>
            </div>
            <div>
              <span>СЕКУНДИ</span>
              <b>{String(time.getSeconds()).padStart(2, "0")}</b>
            </div>
            {/* Кнопка-заглушка без дії: прибрана, щоб не було мертвого елемента.
            <button aria-label="Налаштування годинника">↗</button>
            */}
          </div>
          <div className="orbit orbit-one" aria-hidden="true" />
          <div className="orbit orbit-two" aria-hidden="true" />
        </div>

        <div className="orbit-status" aria-hidden="true">
          <span>ОРБІТА / 03</span>
          <b>СТАБІЛЬНА</b>
        </div>
      </div>
    </section>
  );
}
