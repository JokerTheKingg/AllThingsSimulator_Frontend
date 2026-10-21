import { CATEGORIES, type CategoryFilter } from "@/data/categories";
import { SearchIcon } from "./Icon";

type FiltersProps = {
  category: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  query: string;
  onQueryChange: (value: string) => void;
  /** Скільки інструментів у кожній категорії (без урахування пошуку). */
  counts: Record<CategoryFilter, number>;
  /** Скільки знайдено за поточним фільтром і пошуком, і скільки всього. */
  found: number;
  total: number;
};

export function Filters({
  category,
  onCategoryChange,
  query,
  onQueryChange,
  counts,
  found,
  total,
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
            <span>{item}</span>
            <b className="filter-count">{counts[item]}</b>
          </button>
        ))}
      </div>
      <label className="collection-search">
        <span className="collection-count">
          {found} / {total}
        </span>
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
