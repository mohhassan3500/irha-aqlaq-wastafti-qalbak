import { Star } from "lucide-react";
import type { ActiveFilter } from "../hooks/useArabicSearch.ts";
import { toArabicNumber } from "../utils/issueThemes.ts";

interface CategoryFilterProps {
  categories: ActiveFilter[];
  activeCategory: ActiveFilter;
  favoritesCount: number;
  onSelectCategory: (category: ActiveFilter) => void;
}

export function CategoryFilter({
  categories,
  activeCategory,
  favoritesCount,
  onSelectCategory,
}: CategoryFilterProps) {
  return (
    <div
      role="tablist"
      aria-label="تصفية المسائل حسب الباب الفقهي أو المفضلة"
      className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl bg-[var(--bg-surface-alt)] p-1.5"
    >
      {categories.map((category) => {
        const isActive = activeCategory === category;
        const isFavorites = category === "المفضلة";
        return (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectCategory(category)}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              isActive
                ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            {isFavorites && (
              <Star
                className={`h-3.5 w-3.5 shrink-0 ${
                  favoritesCount > 0 || isActive
                    ? "fill-[var(--accent-gold)] text-[var(--accent-gold)]"
                    : "text-[var(--accent-gold)]"
                }`}
                aria-hidden="true"
              />
            )}
            <span>
              {isFavorites && favoritesCount > 0
                ? `${category} (${toArabicNumber(favoritesCount)})`
                : category}
            </span>
          </button>
        );
      })}
    </div>
  );
}
