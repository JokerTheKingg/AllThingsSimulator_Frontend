import { useEffect, useState } from "react";

import { tools as localTools } from "@/data/tools.local";
import type { Tool } from "@/data/types";
import { fetchTools } from "./api";

export type ToolsSource = "local" | "api";

/**
 * Каталог інструментів: спершу локальний (щоб сайт жив завжди),
 * потім підміняємо на бекендовий, якщо він відповів.
 */
export function useTools() {
  const [tools, setTools] = useState<Tool[]>(localTools);
  const [source, setSource] = useState<ToolsSource>("local");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetchTools(controller.signal)
      .then((remote) => {
        if (remote && remote.length > 0) {
          setTools(remote);
          setSource("api");
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  return { tools, source, loading };
}
