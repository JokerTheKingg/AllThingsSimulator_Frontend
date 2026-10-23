import { Link, useParams } from "react-router-dom";

import { ToolIcon } from "@/components/Icon";
import { useTools } from "@/lib/useTools";
import { TOOL_COMPONENTS } from "@/tools/registry";

export function NotFound() {
  return (
    <main className="tool-page">
      <Link className="back-link" to="/">
        ← Назад до колекції
      </Link>
      <div className="tool-placeholder">
        <span>НЕ ЗНАЙДЕНО</span>
        <h1>Такого інструмента тут немає.</h1>
        <Link className="tool-btn" to="/">
          До колекції
        </Link>
      </div>
    </main>
  );
}

export function ToolPage() {
  const { slug } = useParams();
  const { tools } = useTools();
  const tool = slug ? tools.find((item) => item.slug === slug) : undefined;

  if (!tool) return <NotFound />;

  const ToolComponent = TOOL_COMPONENTS[tool.slug];

  return (
    <main className={`tool-page ${ToolComponent ? "tool-page-live" : ""}`}>
      <Link className="back-link" to="/">
        ← Назад до колекції
      </Link>

      <header className={`tool-page-head ${ToolComponent ? "is-compact" : ""}`}>
        <div>
          <span className="section-number">ІНСТРУМЕНТ / {tool.category.toUpperCase()}</span>
          <h1>{tool.name}</h1>
          <p>{tool.description}</p>
        </div>
        <div className={`tool-page-badge accent-${tool.accent}`}>{tool.meta}</div>
      </header>

      {ToolComponent ? (
        <ToolComponent tool={tool} />
      ) : (
        <section className={`tool-stage accent-${tool.accent}`}>
          <div className="tool-stage-grid" aria-hidden="true" />
          <div className="tool-icon">
            <ToolIcon name={tool.icon} />
          </div>
          <div className="tool-stage-meta">
            <span>СТАТУС</span>
            <b>В РОБОТІ</b>
          </div>
          <div className="tool-stage-meta">
            <span>ПОКАЗНИК</span>
            <b>{tool.meta}</b>
          </div>
          <p className="tool-stage-note">
            Прилад ще збирають. Повертайся пізніше — або обери щось інше з колекції.
          </p>
          <Link className="tool-btn" to="/">
            До колекції
          </Link>
        </section>
      )}
    </main>
  );
}
