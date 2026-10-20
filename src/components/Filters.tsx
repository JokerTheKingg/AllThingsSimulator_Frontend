import { CATEGORIES, type CategoryFilter } from "@/data/categories";
import { SearchIcon } from "./Icon";

type FiltersProps = {
  category: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  query: string;
  onQueryChange: (value: string) => void;
};

export function Filters({
  category,
  onCategoryChange,
  query,
  onQueryChange,
}: FiltersProps) {
  return (
    <div className="tool-controls">
      <div className="filters" aria-label="Фільтрувати інструменти">
        {CATEGORIES.map((item) => (
          <button
            key={item}
            className={category === item ? "active" : ""}
            onClick={() => onCategoryChange(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <label className="collection-search">
        <SearchIcon />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Пошук у колекції"
          aria-label="Пошук у колекції"
        />
      </label>
    </div>
  );
}
