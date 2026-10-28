import { useMemo, useState } from "react";

import type { RadioStation } from "@/lib/radioApi";
import { useRadioStations } from "@/lib/useRadioStations";

import { RadioDevice } from "./RadioDevice";
import { useRadioPlayer } from "./useRadioPlayer";

const HINT_KEY = "ats.radio.hint";
const FAVORITES_KEY = "ats.radio.favorites";

type Tab = "all" | "favorites";

function readHintClosed() {
  try {
    return window.localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

function readFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

function persistFavorites(ids: string[]) {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    /* приватний режим — обране не переживе перезавантаження */
  }
}

function matches(station: RadioStation, query: string) {
  if (!query) return true;
  const haystack = `${station.name} ${station.country} ${station.genre}`.toLowerCase();
  return haystack.includes(query);
}

export function RadioTool() {
  const catalog = useRadioStations();
  const player = useRadioPlayer();

  const [hintOpen, setHintOpen] = useState(() => !readHintClosed());
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [genre, setGenre] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(readFavorites);

  const normalizedQuery = query.trim().toLowerCase();

  const genres = useMemo(() => {
    const seen = new Set<string>();
    for (const station of catalog.stations) seen.add(station.genre);
    return [...seen].sort((a, b) => a.localeCompare(b, "uk"));
  }, [catalog.stations]);

  const visible = useMemo(() => {
    const favoriteSet = new Set(favorites);
    return catalog.stations.filter((station) => {
      if (tab === "favorites" && !favoriteSet.has(station.id)) return false;
      if (genre && station.genre !== genre) return false;
      return matches(station, normalizedQuery);
    });
  }, [catalog.stations, favorites, genre, normalizedQuery, tab]);

  // Станція з пристрою може бути відфільтрована зі списку — тоді next/prev
  // ходять по повному каталогу, щоб кнопки не «застрягали».
  const stepList = visible.length > 0 ? visible : catalog.stations;

  const closeHint = () => {
    setHintOpen(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* приватний режим — просто ховаємо підказку */
    }
  };

  const toggleFavorite = (id: string) => {
    setFavorites((previous) => {
      const next = previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id];
      persistFavorites(next);
      return next;
    });
  };

  const resetFilters = () => {
    setQuery("");
    setGenre(null);
    setTab("all");
  };

  const filtersActive = query !== "" || genre !== null || tab !== "all";

  return (
    <div className="radio">
      <div className="gtool-grid">
        <section className="gbench">
          <div className="gbench-head">
            <span className="gchip" aria-live="polite">
              РАДІО · {player.isPlaying ? "ЕФІР" : player.status === "error" ? "ПОМИЛКА" : "ОЧІКУВАННЯ"}
            </span>
            <span className="gbench-status">
              {player.current
                ? `${player.current.country} · ${player.current.genre}`
                : `Станцій: ${catalog.stations.length}`}
            </span>
            <button
              type="button"
              className="gbench-hint"
              onClick={() => setHintOpen(true)}
              aria-label="Як користуватись радіо"
            >
              ?
            </button>
          </div>

          <RadioDevice player={player} stations={stepList} />

          <p className="gdisclaimer">
            Аудіо тягне сам браузер із публічного потоку станції — бекенд у передачі
            звуку не бере участі. Якщо потік мовчить або не відкривається, це проблема
            самої станції чи мережі, а не приладу.
          </p>
        </section>

        <aside className="gpanel" aria-label="Список радіостанцій">
          <div className="gpanel-title">
            <span>СТАНЦІЇ</span>
            <span className="gpanel-dot" data-on={player.isPlaying} />
          </div>

          <div className="radio-search">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Пошук за назвою, країною, жанром"
              aria-label="Пошук станцій"
            />
            {query !== "" && (
              <button type="button" onClick={() => setQuery("")} aria-label="Очистити пошук">
                ×
              </button>
            )}
          </div>

          <div className="radio-tabs">
            <button
              type="button"
              className={`gmode ${tab === "all" ? "is-active" : ""}`}
              aria-pressed={tab === "all"}
              onClick={() => setTab("all")}
            >
              Усі
            </button>
            <button
              type="button"
              className={`gmode ${tab === "favorites" ? "is-active" : ""}`}
              aria-pressed={tab === "favorites"}
              onClick={() => setTab("favorites")}
            >
              Обране · {favorites.length}
            </button>
          </div>

          {genres.length > 0 && (
            <div className="radio-genres" role="group" aria-label="Фільтр за жанром">
              <button
                type="button"
                className={`gpreset ${genre === null ? "is-active" : ""}`}
                aria-pressed={genre === null}
                onClick={() => setGenre(null)}
              >
                Усі жанри
              </button>
              {genres.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`gpreset ${genre === item ? "is-active" : ""}`}
                  aria-pressed={genre === item}
                  onClick={() => setGenre(genre === item ? null : item)}
                >
                  {item}
                </button>
              ))}
            </div>
          )}

          <div className="radio-list-head">
            <span>
              {visible.length} / {catalog.stations.length}
            </span>
            {filtersActive && (
              <button type="button" onClick={resetFilters}>
                СКИНУТИ ФІЛЬТРИ
              </button>
            )}
          </div>

          {catalog.status === "loading" && (
            <p className="radio-empty">Завантажуємо каталог станцій…</p>
          )}

          {catalog.status === "error" && catalog.error && (
            <div className="radio-catalog-error" role="alert">
              <p>{catalog.error}</p>
              <button type="button" className="gbtn gbtn-wide" onClick={catalog.retry}>
                СПРОБУВАТИ ЩЕ РАЗ
              </button>
            </div>
          )}

          {catalog.status !== "loading" && catalog.status !== "error" && visible.length === 0 && (
            <p className="radio-empty">
              {catalog.stations.length === 0
                ? "Каталог порожній — станцій немає."
                : tab === "favorites" && favorites.length === 0
                  ? "Обраного ще немає. Натисни ☆ біля станції, щоб зберегти її тут."
                  : "Нічого не знайдено. Спробуй інший запит або скинь фільтри."}
            </p>
          )}

          {visible.length > 0 && (
            <ul className="radio-list">
              {visible.map((station) => {
                const active = player.current?.id === station.id;
                const favorite = favorites.includes(station.id);
                const state = active
                  ? player.status === "playing"
                    ? "ON AIR"
                    : player.status === "error"
                      ? "ERR"
                      : player.status === "loading" || player.status === "buffering"
                        ? "LOAD"
                        : "PAUSE"
                  : "";

                return (
                  <li key={station.id} className={`radio-item ${active ? "is-active" : ""}`}>
                    <button
                      type="button"
                      className="radio-item-main"
                      onClick={() => player.select(station)}
                      aria-pressed={active}
                      aria-label={`${station.name} — ${station.country}, ${station.genre}`}
                    >
                      <span className="radio-item-avatar" aria-hidden="true">
                        {station.name.slice(0, 1).toUpperCase()}
                        {station.favicon && (
                          <img
                            src={station.favicon}
                            alt=""
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                      </span>
                      <span className="radio-item-text">
                        <b>{station.name}</b>
                        <span>
                          {station.country} · {station.genre}
                        </span>
                      </span>
                      <span className="radio-item-state" aria-hidden="true">
                        {state}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="radio-star"
                      onClick={() => toggleFavorite(station.id)}
                      aria-pressed={favorite}
                      aria-label={
                        favorite
                          ? `Прибрати ${station.name} з обраного`
                          : `Додати ${station.name} в обране`
                      }
                      title={favorite ? "Прибрати з обраного" : "Додати в обране"}
                    >
                      {favorite ? "★" : "☆"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="radio-source" data-source={catalog.source}>
            <span>{catalog.source === "api" ? "API" : "ДЕМО"}</span>
            <p>{catalog.note}</p>
            {catalog.status !== "loading" && (
              <button type="button" onClick={catalog.retry}>
                ОНОВИТИ КАТАЛОГ
              </button>
            )}
          </div>
        </aside>
      </div>

      {hintOpen && (
        <aside className="ghint" role="note">
          <div className="ghint-head">
            <span>ЯК КОРИСТУВАТИСЯ РАДІО</span>
            <button type="button" onClick={closeHint} aria-label="Закрити підказку">
              ×
            </button>
          </div>
          <ol>
            <li>
              Вибери станцію зі списку праворуч або гортай шкалу приймача. Кнопка ▶
              запускає потік, ❚❚ ставить на паузу, ◀◀ / ▶▶ перемикають станції по
              поточному списку.
            </li>
            <li>
              Пошук фільтрує за назвою, країною й жанром. Чіпи жанрів звужують список,
              «Обране» показує тільки зірочки. Зірочка біля станції зберігає її в
              обраному на цьому пристрої.
            </li>
            <li>
              Звук іде напряму зі станції: браузер відкриває її потік, бекенд аудіо не
              передає. Тому недоступність станції — це її власна проблема, і плеєр
              скаже про це окремо.
            </li>
            <li>
              Гучність і mute зберігаються між візитами. Якщо потік не почався за
              15 секунд, прилад покаже помилку й запропонує спробувати ще раз.
            </li>
          </ol>
          <p className="ghint-warn">
            {catalog.source === "demo"
              ? "Зараз увімкнено демо-каталог, а не відповідь API."
              : "Каталог прийшов із бекенда."}{" "}
            Потоки належать станціям, а не цьому сайту.
          </p>
          <button type="button" className="gbtn" onClick={closeHint}>
            Зрозуміло
          </button>
        </aside>
      )}
    </div>
  );
}
