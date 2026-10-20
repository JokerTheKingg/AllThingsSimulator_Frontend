import { useEffect, useMemo, useState, type ReactNode } from "react";

type Category = "Щоденні інструменти" | "Симулятори" | "Експерименти" | "Випадкове";

type Tool = {
  name: string;
  category: Category;
  description: string;
  meta: string;
  accent: "red" | "blue" | "yellow" | "green";
  icon: string;
};

const tools: Tool[] = [
  {
    name: "Кишеньковий калькулятор",
    category: "Щоденні інструменти",
    description: "Приємно клацаючий калькулятор для щоденних обчислень.",
    meta: "12 ЦИФР",
    accent: "yellow",
    icon: "calculator",
  },
  {
    name: "Таймер фокусу",
    category: "Щоденні інструменти",
    description: "Встанови таймер, дай собі маленьку обіцянку й зроби справу.",
    meta: "25:00",
    accent: "red",
    icon: "timer",
  },
  {
    name: "Піксельна лінійка",
    category: "Щоденні інструменти",
    description: "Вимірюй усе на екрані в пікселях, пунктах або з чистої цікавості.",
    meta: "0—1000 ПКС",
    accent: "blue",
    icon: "ruler",
  },
  {
    name: "Майже лічильник Гейгера",
    category: "Симулятори",
    description: "Безпечний детектор радіації для світу без жодної радіації.",
    meta: "18 CPM",
    accent: "green",
    icon: "radar",
  },
  {
    name: "Настільний барометр",
    category: "Симулятори",
    description: "Спостерігай, як уявні атмосферні фронти рухаються браузером.",
    meta: "1013 hPa",
    accent: "blue",
    icon: "gauge",
  },
  {
    name: "Термометр",
    category: "Симулятори",
    description: "Рухайся від арктичного холоду до тривожної лабораторної спеки.",
    meta: "21.4°C",
    accent: "red",
    icon: "thermometer",
  },
  {
    name: "Нескінченний метроном",
    category: "Експерименти",
    description: "Візуальна ритм-машина, яка ніколи не втомлюється й не скаржиться.",
    meta: "120 BPM",
    accent: "yellow",
    icon: "metronome",
  },
  {
    name: "Зіткнення кольорів",
    category: "Експерименти",
    description: "Змішуй цифрові пігменти й знаходь кольори, які ще не мають назви.",
    meta: "RGB + ХАОС",
    accent: "blue",
    icon: "spark",
  },
  {
    name: "Крихітне радіо",
    category: "Випадкове",
    description: "Крути ручку між вигаданими станціями, що мовлять нізвідки.",
    meta: "88.7 FM",
    accent: "green",
    icon: "radio",
  },
  {
    name: "Монетка делюкс",
    category: "Випадкове",
    description: "Приймай важливі рішення з абсолютно зайвим кінематографічним напруженням.",
    meta: "50 / 50",
    accent: "yellow",
    icon: "coin",
  },
  {
    name: "Офісний фон",
    category: "Випадкове",
    description: "Генератор офісного шуму для підозріло тихої кімнати.",
    meta: "НІБИ ЗАЙНЯТІ",
    accent: "red",
    icon: "sound",
  },
  {
    name: "Вгадай хмару",
    category: "Експерименти",
    description: "Виріши, чи ця хмара схожа на кролика, корабель або просто погоду.",
    meta: "87% ПУХУ",
    accent: "green",
    icon: "cloud",
  },
];

const categories = ["Усі інструменти", "Щоденні інструменти", "Симулятори", "Експерименти", "Випадкове"] as const;

function ToolIcon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    calculator: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11h1m3 0h1m3 0h.01M8 15h1m3 0h1m3 0h.01M8 18h5" /></>,
    timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v5l3 2M9 2h6" /></>,
    ruler: <><path d="m4 17 13-13 3 3L7 20l-3-3Z" /><path d="m13 8 3 3m-6 0 2 2m-5 1 3 3" /></>,
    radar: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><path d="M12 12 18 7M12 3v2M3 12h2" /></>,
    gauge: <><path d="M4 17a8 8 0 1 1 16 0" /><path d="m12 14 4-5M7 18h10" /></>,
    thermometer: <><path d="M9 14.8V5a3 3 0 0 1 6 0v9.8a5 5 0 1 1-6 0Z" /><path d="M12 8v9" /></>,
    metronome: <><path d="m8 3-3 18h14L16 3H8Z" /><path d="m12 16 2-9M9 17h6" /></>,
    spark: <><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" /><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" /></>,
    radio: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="m7 7 10-4M7 11h7M7 15h4" /><circle cx="17" cy="15" r="2" /></>,
    coin: <><circle cx="12" cy="12" r="9" /><path d="M9 8h4a3 3 0 0 1 0 6H9m3-6v10" /></>,
    sound: <><path d="M5 10v4h3l4 4V6L8 10H5Z" /><path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" /></>,
    cloud: <path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 9 4.5 4.5 0 0 0 7 18Z" />,
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

export default function App() {
  const [category, setCategory] = useState<(typeof categories)[number]>("Усі інструменти");
  const [query, setQuery] = useState("");
  const [time, setTime] = useState(new Date());
  const [surprise, setSurprise] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = window.localStorage.getItem("ats-theme");
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("ats-theme", theme);
  }, [theme]);

  const filteredTools = useMemo(() => {
    const search = query.toLowerCase().trim();
    return tools.filter(
      (tool) =>
        (category === "Усі інструменти" || tool.category === category) &&
        (!search ||
          tool.name.toLowerCase().includes(search) ||
          tool.description.toLowerCase().includes(search) ||
          tool.category.toLowerCase().includes(search)),
    );
  }, [category, query]);

  const surpriseMe = () => {
    const pick = tools[Math.floor(Math.random() * tools.length)];
    setSurprise(pick.name);
    setCategory("Усі інструменти");
    setQuery(pick.name);
    document.querySelector("#toolbox")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="All Things Simulator — головна">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>ALL THINGS<br />SIMULATOR</span>
        </a>
        <nav aria-label="Головна навігація">
          <a href="#toolbox">Інструменти</a>
          <a href="#about">Що це?</a>
          <a href="#footer">Нотатки</a>
        </nav>
        <div className="header-actions">
          <label className="header-search">
            <SearchIcon />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Знайти щось..."
              aria-label="Пошук інструментів"
            />
            <kbd>⌘ K</kbd>
          </label>
          <button
            className="theme-toggle"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label={theme === "light" ? "Увімкнути темну тему" : "Увімкнути світлу тему"}
            title={theme === "light" ? "Темна тема" : "Світла тема"}
          >
            <span aria-hidden="true">{theme === "light" ? "◐" : "☀"}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="about">
          <div className="hero-copy">
            <div className="eyebrow"><span>●</span> ШУХЛЯ ДИВНИХ РЕЧЕЙ З ІНТЕРНЕТУ</div>
            <h1>Корисні речі.<br /><em>Некорисні речі.</em><br />І все між ними.</h1>
            <p>
              Колекція інтерактивних інструментів, маленьких симуляцій і браузерних
              механізмів, що постійно зростає. Без входу. Без інструкцій. Просто натискай.
            </p>
            <div className="hero-actions">
              <a className="primary-button" href="#toolbox">Відкрити колекцію <span>↓</span></a>
              <button className="text-button" onClick={surpriseMe}>
                <span className="dice">◆</span> Здивуй мене
              </button>
            </div>
          </div>

          <div className="hero-machine" aria-label="Демонстрація симулятора живого годинника">
            <div className="machine-label">
              <span>ІНСТРУМЕНТ № 003</span>
              <span className="live-dot">НАЖИВО</span>
            </div>
            <div className="clock-face">
              <span className="clock-city">ЛОКАЛЬНИЙ / ЗЕМЛЯ</span>
              <strong>{time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}</strong>
              <span>{time.toLocaleDateString("uk-UA", { weekday: "long", day: "2-digit", month: "short", year: "numeric" }).toUpperCase()}</span>
              <div className="clock-grid" aria-hidden="true" />
            </div>
            <div className="machine-controls">
              <div><span>UTC</span><b>{String(-time.getTimezoneOffset() / 60).padStart(2, "0")}</b></div>
              <div><span>СЕКУНДИ</span><b>{String(time.getSeconds()).padStart(2, "0")}</b></div>
              <button aria-label="Налаштування годинника">↗</button>
            </div>
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
          </div>
        </section>

        <section className="marquee" aria-label="Приклади доступних інструментів">
          <div>
            КАЛЬКУЛЯТОР <span>✦</span> ТАЙМЕР <span>✦</span> РАДІО <span>✦</span> ЛІНІЙКА
            <span>✦</span> ЛІЧИЛЬНИК ГЕЙГЕРА <span>✦</span> БАРОМЕТР <span>✦</span>
          </div>
        </section>

        <section className="collection" id="toolbox">
          <div className="section-heading">
            <div>
              <span className="section-number">01 / КОЛЕКЦІЯ</span>
              <h2>Обери штуку.<br />Поглянь, що буде.</h2>
            </div>
            <p>Деякі практичні. Деякі лише вдають. Усі працюють просто у твоєму браузері.</p>
          </div>

          <div className="tool-controls">
            <div className="filters" aria-label="Фільтрувати інструменти">
              {categories.map((item) => (
                <button
                  key={item}
                  className={category === item ? "active" : ""}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <label className="collection-search">
              <SearchIcon />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Пошук у колекції"
                aria-label="Пошук у колекції"
              />
            </label>
          </div>

          {surprise && query === surprise && (
            <div className="surprise-note">
              Машина обрала для тебе <strong>{surprise}</strong>. Удачі.
              <button onClick={() => { setQuery(""); setSurprise(null); }}>Очистити</button>
            </div>
          )}

          <div className="tool-grid">
            {filteredTools.map((tool, index) => (
              <article className={`tool-card accent-${tool.accent}`} key={tool.name}>
                <div className="card-topline">
                  <span>{String(tools.indexOf(tool) + 1).padStart(2, "0")}</span>
                  <span>{tool.category}</span>
                </div>
                <div className="tool-icon"><ToolIcon name={tool.icon} /></div>
                <div className="tool-meta">{tool.meta}</div>
                <h3>{tool.name}</h3>
                <p>{tool.description}</p>
                <button className="open-tool" aria-label={`Відкрити ${tool.name}`}>
                  ВІДКРИТИ <span>↗</span>
                </button>
                <div className="card-corner" aria-hidden="true">{index % 2 === 0 ? "+" : "•"}</div>
              </article>
            ))}
          </div>

          {filteredTools.length === 0 && (
            <div className="empty-state">
              <span>НЕМАЄ СИГНАЛУ</span>
              <h3>У шухляді нічого такого немає.</h3>
              <button onClick={() => { setQuery(""); setCategory("Усі інструменти"); }}>Скинути фільтри</button>
            </div>
          )}
        </section>

          {/* button surprise me(big yellow section at the bottom) */}
        {/* <section className="randomizer">
          <div className="random-symbol" aria-hidden="true">?</div>
          <div>
            <span>НЕ МОЖЕШ ВИРІШИТИ?</span>
            <h2>Нехай машина обере.</h2>
            <p>Один клік. Один випадковий інструмент. Можливо, корисний.</p>
          </div>
          <button onClick={surpriseMe}>ЗДИВУЙ МЕНЕ <span>◆</span></button>
        </section> */}
      </main>

      <footer id="footer">
        <a className="brand footer-brand" href="#">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>ALL THINGS<br />SIMULATOR</span>
        </a>
        <p>Маленький куточок інтернету для корисних інструментів і сумнівних ідей.</p>
        <div className="footer-links">
          <a href="#toolbox">Переглянути все</a>
          <a href="#about">Про проєкт</a>
          <a href="mailto:hello@example.com">Запропонувати штуку</a>
        </div>
        <div className="footer-bottom">
          <span>СТВОРЕНО З ЦІКАВОСТІ / 2026</span>
          <span>СТАН СИСТЕМИ: <i /> НАПЕВНО НОРМАЛЬНИЙ</span>
        </div>
      </footer>
    </div>
  );
}
