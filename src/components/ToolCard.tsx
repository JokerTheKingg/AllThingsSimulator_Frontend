import { Link } from "react-router-dom";

import type { Tool } from "@/data/types";
import { ToolIcon } from "./Icon";

type ToolCardProps = {
  tool: Tool;
  index: number;
};

export function ToolCard({ tool, index }: ToolCardProps) {
  return (
    <article className={`tool-card accent-${tool.accent}`}>
      <div className="card-topline">
        <span>{String(index + 1).padStart(2, "0")}</span>
        <span>{tool.category}</span>
      </div>
      <div className="tool-icon">
        <ToolIcon name={tool.icon} />
      </div>
      <div className="tool-meta">{tool.meta}</div>
      <h3>{tool.name}</h3>
      <p>{tool.description}</p>
      <Link className="open-tool" to={`/tools/${tool.slug}`} aria-label={`Відкрити ${tool.name}`}>
        ВІДКРИТИ <span>↗</span>
      </Link>
      <div className="card-corner" aria-hidden="true">
        {index % 2 === 0 ? "+" : "•"}
      </div>
    </article>
  );
}
