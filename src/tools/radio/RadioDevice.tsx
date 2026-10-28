import type { RadioStation } from "@/lib/radioApi";

import type { RadioPlayer, RadioPlayerStatus } from "./useRadioPlayer";

const STATUS_LABEL: Record<RadioPlayerStatus, string> = {
  idle: "ОЧІКУВАННЯ",
  loading: "ЗАВАНТАЖЕННЯ",
  buffering: "БУФЕРИЗАЦІЯ",
  playing: "У ЕФІРІ",
  paused: "ПАУЗА",
  error: "ПОМИЛКА",
};

const VU_BARS = 18;

function streamHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "—";
  }
}

function percent(index: number, total: number): string {
  if (total <= 1) return "50%";
  return `${(index / (total - 1)) * 100}%`;
}

type Props = {
  player: RadioPlayer;
  stations: RadioStation[];
};

export function RadioDevice({ player, stations }: Props) {
  const current = player.current;
  const currentIndex = current
    ? stations.findIndex((station) => station.id === current.id)
    : -1;
  const playLabel = player.isBusy
    ? "Зупинити завантаження"
    : player.isPlaying
      ? "Пауза"
      : "Відтворити";

  const handlePlay = () => {
    if (!current) {
      if (stations[0]) player.select(stations[0]);
      return;
    }
    player.toggle();
  };

  return (
    <div className="radio-device">
      <div className="radio-brand-row">
        <span className="radio-brand">ATS</span>
        <i aria-hidden="true" />
        <span className="radio-brand-name">RECEIVER</span>
        <span className="radio-live" data-state={player.status}>
          {player.status === "playing" ? "ON AIR" : "STANDBY"}
        </span>
      </div>

      <div className="radio-display">
        <div className="radio-display-top">
          <span>{currentIndex >= 0 ? `CH ${String(currentIndex + 1).padStart(2, "0")}` : "CH --"}</span>
          <span>{current ? "STREAM" : "NO SIGNAL"}</span>
        </div>

        <div className="radio-display-name">{current?.name ?? "Немає станції"}</div>
        <div className="radio-display-meta">
          {current ? `${current.country} · ${current.genre}` : "Вибери станцію зі списку праворуч"}
        </div>

        <div className={`radio-vu ${player.isPlaying ? "is-live" : ""}`} aria-hidden="true">
          {Array.from({ length: VU_BARS }, (_, index) => (
            <i
              key={index}
              style={{
                animationDelay: `${(index % 7) * 0.09}s`,
                animationDuration: `${0.75 + (index % 5) * 0.12}s`,
              }}
            />
          ))}
        </div>

        <div className="radio-display-foot" data-status={player.status}>
          <b>{STATUS_LABEL[player.status]}</b>
          <span>
            {player.muted ? "MUTE" : `VOL ${Math.round(player.volume * 100)}%`}
          </span>
        </div>
      </div>

      <div className="radio-scale" role="group" aria-label="Шкала станцій">
        <div className="radio-scale-track">
          {stations.map((station, index) => (
            <button
              key={station.id}
              type="button"
              className={`radio-mark ${station.id === current?.id ? "is-current" : ""}`}
              style={{ left: percent(index, stations.length) }}
              onClick={() => player.select(station)}
              aria-pressed={station.id === current?.id}
              aria-label={`${station.name} — ${station.country}, ${station.genre}`}
              title={station.name}
            />
          ))}
          {currentIndex >= 0 && (
            <span
              className="radio-scale-cursor"
              style={{ left: percent(currentIndex, stations.length) }}
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      <div className="radio-controls">
        <button
          type="button"
          className="radio-key"
          onClick={() => player.prev(stations)}
          disabled={stations.length === 0}
          aria-label="Попередня станція"
          title="Попередня станція"
        >
          ◀◀
        </button>

        <button
          type="button"
          className="radio-key is-main"
          onClick={handlePlay}
          disabled={stations.length === 0}
          aria-label={playLabel}
          title={playLabel}
        >
          {player.isBusy ? "…" : player.isPlaying ? "❚❚" : "▶"}
        </button>

        <button
          type="button"
          className="radio-key"
          onClick={() => player.next(stations)}
          disabled={stations.length === 0}
          aria-label="Наступна станція"
          title="Наступна станція"
        >
          ▶▶
        </button>

        <div className="radio-volume">
          <button
            type="button"
            className="radio-key radio-mute"
            onClick={player.toggleMute}
            aria-pressed={player.muted}
            aria-label={player.muted ? "Увімкнути звук" : "Вимкнути звук"}
            title={player.muted ? "Увімкнути звук" : "Вимкнути звук"}
          >
            {player.muted ? "MUTE" : "VOL"}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(player.volume * 100)}
            onChange={(event) => player.setVolume(Number(event.target.value) / 100)}
            aria-label="Гучність"
          />
        </div>
      </div>

      {player.error && (
        <div className="radio-error" role="alert">
          <p>{player.error}</p>
          {current && (
            <button type="button" onClick={player.retry}>
              СПРОБУВАТИ ЩЕ РАЗ
            </button>
          )}
        </div>
      )}

      <div className="radio-plate">
        <span>HTML AUDIO</span>
        <span>{current ? streamHost(current.streamUrl) : "STREAM —"}</span>
        <span>{stations.length} CH</span>
      </div>

      <div className="radio-speaker" aria-hidden="true" />
    </div>
  );
}
