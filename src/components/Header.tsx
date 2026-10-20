import { Link } from "react-router-dom";

import { SearchIcon } from "./Icon";

type ThemeToggleProps = {
  theme: "light" | "dark";
  onToggle: () => void;
};

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      aria-label={theme === "light" ? "Увімкнути темну тему" : "Увімкнути світлу тему"}
      title={theme === "light" ? "Темна тема" : "Світла тема"}
    >
      <span aria-hidden="true">{theme === "light" ? "◐" : "☀"}</span>
    </button>
  );
}

type HeaderProps = {
  query: string;
  onQueryChange: (value: string) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
};

export function Header({ query, onQueryChange, theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="All Things Simulator — головна">
        <span className="brand-mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>
          ALL THINGS
          <br />
          SIMULATOR
        </span>
      </Link>
      <nav aria-label="Головна навігація">
        <Link to="/#toolbox">Інструменти</Link>
        <Link to="/#about">Що це?</Link>
        <Link to="/#footer">Нотатки</Link>
      </nav>
      <div className="header-actions">
        <label className="header-search">
          <SearchIcon />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Знайти щось..."
            aria-label="Пошук інструментів"
          />
          {/* <kbd>⌘ K</kbd> --hotkey(i hate that symbol -> ⌘ just trash)*/}
        </label>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
