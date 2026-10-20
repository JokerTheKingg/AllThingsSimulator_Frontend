import { useMemo, useState } from "react";

import { ALL_CATEGORIES, type CategoryFilter } from "@/data/categories";
import { useTools } from "@/lib/useTools";
import { Filters } from "@/components/Filters";
import { Hero } from "@/components/Hero";
import { Marquee } from "@/components/Marquee";
// import { Randomizer } from "@/components/Randomizer";
import { ToolGrid } from "@/components/ToolGrid";

type HomeProps = {
  query: string;
  onQueryChange: (value: string) => void;
};

export function Home({ query, onQueryChange }: HomeProps) {
  const { tools } = useTools();
  const [category, setCategory] = useState<CategoryFilter>(ALL_CATEGORIES);
  const [surprise, setSurprise] = useState<string | null>(null);

  const filteredTools = useMemo(() => {
    const search = query.toLowerCase().trim();
    return tools.filter(
      (tool) =>
        (category === ALL_CATEGORIES || tool.category === category) &&
        (!search ||
          tool.name.toLowerCase().includes(search) ||
          tool.description.toLowerCase().includes(search) ||
          tool.category.toLowerCase().includes(search)),
    );
  }, [tools, category, query]);

  const surpriseMe = () => {
    const pick = tools[Math.floor(Math.random() * tools.length)];
    if (!pick) return;
    setSurprise(pick.name);
    setCategory(ALL_CATEGORIES);
    onQueryChange(pick.name);
    document.querySelector("#toolbox")?.scrollIntoView({ behavior: "smooth" });
  };

  const resetFilters = () => {
    onQueryChange("");
    setCategory(ALL_CATEGORIES);
    setSurprise(null);
  };

  return (
    <main>
      <Hero onSurprise={surpriseMe} />

      <Marquee />

      <section className="collection" id="toolbox">
        <div className="section-heading">
          <div>
            <span className="section-number">01 / КОЛЕКЦІЯ</span>
            <h2>
              Обери інструмент
              <br />
              Поглянь, що буде.
            </h2>
          </div>
          <p>Деякі практичні. Деякі лише вдають. Усі працюють просто у твоєму браузері.</p>
        </div>

        <Filters
          category={category}
          onCategoryChange={setCategory}
          query={query}
          onQueryChange={onQueryChange}
        />

        {surprise && query === surprise && (
          <div className="surprise-note">
            Машина обрала для тебе <strong>{surprise}</strong>. Удачі.
            <button onClick={resetFilters}>Очистити</button>
          </div>
        )}

        <ToolGrid tools={filteredTools} />

        {filteredTools.length === 0 && (
          <div className="empty-state">
            <span>НЕМАЄ СИГНАЛУ</span>
            <h3>У збірнику нічого такого немає.</h3>
            <button onClick={resetFilters}>Скинути фільтри</button>
          </div>
        )}
      </section>

      {/* button surprise me(big yellow section at the bottom) */}
      {/* <Randomizer onSurprise={surpriseMe} /> */}
    </main>
  );
}
