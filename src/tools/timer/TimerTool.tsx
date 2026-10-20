import { useEffect, useState } from "react";

import type { Tool } from "@/data/types";

const PRESETS = [5, 15, 25] as const;

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function TimerTool({ tool }: { tool: Tool }) {
  const [total, setTotal] = useState(25 * 60);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (left === 0) setRunning(false);
  }, [left]);

  const pick = (minutes: number) => {
    setTotal(minutes * 60);
    setLeft(minutes * 60);
    setRunning(false);
  };

  const reset = () => {
    setLeft(total);
    setRunning(false);
  };

  const progress = total > 0 ? ((total - left) / total) * 100 : 0;
  const finished = left === 0;

  return (
    <section className="tool-panel">
      <div className="timer-display" aria-live="polite">
        {formatTime(left)}
      </div>

      <div className="progress-track" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="tool-buttons">
        <button className="tool-btn" onClick={() => setRunning((value) => !value)}>
          {running ? "ПАУЗА" : finished ? "ЩЕ РАЗ" : "СТАРТ"}
        </button>
        <button className="tool-btn ghost" onClick={reset}>
          СКИДАТИ
        </button>
      </div>

      <div className="tool-presets">
        <span>ПРЕСЕТИ</span>
        {PRESETS.map((minutes) => (
          <button
            key={minutes}
            className={`preset-btn${total === minutes * 60 ? " active" : ""}`}
            onClick={() => pick(minutes)}
          >
            {minutes} ХВ
          </button>
        ))}
      </div>

      {finished && <p className="tool-note">Час вичерпано. {tool.name} каже: тримай себе.</p>}
    </section>
  );
}
