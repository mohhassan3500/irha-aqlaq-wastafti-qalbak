import { BookOpen, Home, ListOrdered, Moon, Sun } from "lucide-react";
import type { ActiveFilter } from "../hooks/useArabicSearch.ts";
import type { ReadingTheme } from "../hooks/useReadingPreferences.ts";
import { AppLogo } from "./AppLogo.tsx";

interface TopHeaderProps {
  activeCategory: ActiveFilter;
  readingTheme: ReadingTheme;
  onSelectCategory: (category: ActiveFilter) => void;
  onGoHome: () => void;
  onOpenIndex: () => void;
  onOpenMethodology: () => void;
  onOpenReadingSettings: () => void;
}

const NAV_CATEGORIES: { label: string; value: ActiveFilter }[] = [
  { label: "الكل", value: "الكل" },
  { label: "المفضلة", value: "المفضلة" },
  { label: "معاملات مالية", value: "معاملات مالية" },
  { label: "آداب وأخلاق", value: "آداب وأخلاق" },
  { label: "أسرة ومرأة", value: "أسرة ومرأة" },
];

export function TopHeader({
  activeCategory,
  readingTheme,
  onSelectCategory,
  onGoHome,
  onOpenIndex,
  onOpenMethodology,
  onOpenReadingSettings,
}: TopHeaderProps) {
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-[var(--border-strong)] bg-[var(--bg-header)] shadow-[0_2px_10px_rgba(0,0,0,0.28)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 px-2.5 py-2.5 sm:gap-5 sm:px-6 sm:py-3">
        {/* Zone 1: Official Green-Book / Gold-Rays / Pink-Heart Emblem + Gold Title */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="العودة إلى الشاشة الرئيسية"
          className="inline-flex min-w-0 cursor-pointer items-center gap-1.5 font-serif text-[14px] font-bold text-[var(--accent-primary)] transition-colors hover:text-[var(--accent-gold-text)] whitespace-nowrap shrink-0 sm:gap-2.5 sm:text-xl"
        >
          <AppLogo className="h-7 w-7 shrink-0 sm:h-10 sm:w-10" />
          <span className="sm:hidden">ارح عقلك</span>
          <span className="hidden sm:inline">ارح عقلك واستفتي قلبك</span>
        </button>

        {/* Zone 2: Clean Single-Line Text Navigation Links */}
        <nav
          aria-label="الأقسام الفقهية"
          className="hidden xl:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_CATEGORIES.map((item) => {
            const isActive = activeCategory === item.value;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onSelectCategory(item.value)}
                className={`cursor-pointer border-b py-1 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? "border-[var(--accent-primary)] text-[var(--accent-primary)]"
                    : "border-transparent text-[var(--text-muted)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Return Home + Golden Index + Reading Settings + Methodology */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="العودة إلى الشاشة الرئيسية"
            title="العودة إلى الشاشة الرئيسية"
            className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--accent-gold)]/65 bg-[var(--accent-gold-bg)] px-2 py-1.5 text-xs font-bold text-[var(--accent-gold-text)] transition-colors hover:border-[var(--accent-gold)] hover:opacity-90 whitespace-nowrap shrink-0 sm:min-h-[40px] sm:gap-1.5 sm:px-3.5"
          >
            <Home
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)] sm:h-4 sm:w-4"
              aria-hidden="true"
            />
            <span>الرئيسية</span>
          </button>

          <button
            type="button"
            onClick={onOpenIndex}
            aria-label="فتح فهرس جميع المسائل الفقهية"
            title="فهرس جميع المسائل"
            className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--accent-gold)]/55 bg-[var(--accent-gold-bg)] px-2 py-1.5 text-xs font-bold text-[var(--accent-gold-text)] transition-colors hover:border-[var(--accent-gold)] hover:opacity-90 whitespace-nowrap shrink-0 sm:min-h-[40px] sm:gap-1.5 sm:px-3.5"
          >
            <ListOrdered
              className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <span>الفهرس</span>
          </button>

          <button
            type="button"
            onClick={onOpenReadingSettings}
            aria-label="أوضاع القراءة المريحة للعين وإعدادات الخط"
            title="أوضاع القراءة المريحة للعين"
            className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-alt)] whitespace-nowrap shrink-0 sm:min-h-[40px] sm:px-3.5"
          >
            {readingTheme === "night" ? (
              <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : readingTheme === "sepia" ? (
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden md:inline">أوضاع القراءة</span>
          </button>

          <button
            type="button"
            onClick={onOpenMethodology}
            className="min-h-[38px] cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-alt)] whitespace-nowrap shrink-0 sm:min-h-[40px] sm:px-4"
          >
            <span className="sm:hidden">المنهج</span>
            <span className="hidden sm:inline">المنهج والتنبيه</span>
          </button>
        </div>
      </div>
    </header>
  );
}
