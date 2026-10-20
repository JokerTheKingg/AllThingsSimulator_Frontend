import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer id="footer">
      <Link className="brand footer-brand" to="/">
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
      <p>Маленький куточок інтернету для корисних(ні) інструментів і сумнівних ідей.</p>
      <div className="footer-links">
        <Link to="/#toolbox">Переглянути все</Link>
        <Link to="/#about">Про проєкт</Link>
        <a href="mailto:hello@example.com">Запропонувати штуку</a>
      </div>
      <div className="footer-bottom">
        <span>СТВОРЕНО З ЦІКАВОСТІ / 2026</span>
        <span>
          СТАН СИСТЕМИ: <i /> НАПЕВНО НОРМАЛЬНИЙ
        </span>
      </div>
    </footer>
  );
}
