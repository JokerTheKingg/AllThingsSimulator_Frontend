import type { Tool } from "@/data/types";
import { ToolCard } from "./ToolCard";

type ToolGridProps = {
  tools: Tool[];
};

export function ToolGrid({ tools }: ToolGridProps) {
  if (tools.length === 0) return null;

  return (
    <div className="tool-grid">
      {tools.map((tool, index) => (
        <ToolCard key={tool.slug} tool={tool} index={index} />
      ))}
    </div>
  );
}
