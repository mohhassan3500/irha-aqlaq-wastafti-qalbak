import { useEffect, useMemo, useState } from "react";
import {
  BookHeart,
  BookOpen,
  ChevronLeft,
  Feather,
  HeartHandshake,
  Home,
  Landmark,
  ListOrdered,
  Scale,
  Search,
  Star,
  X,
} from "lucide-react";
import type { ReadingTheme } from "../hooks/useReadingPreferences.ts";
import type { FiqhCategory, FiqhIssue } from "../types/fiqh.ts";
import { normalizeArabic } from "../utils/arabicNormalize.ts";
import {
  getIssueVisualTheme,
  toArabicNumber,
  type IssueVisualTheme,
} from "../utils/issueThemes.ts";

interface IndexModalProps {
  isOpen: boolean;
  issues: FiqhIssue[];
  readingTheme: ReadingTheme;
  openIssueId: string | null;
  isFavorite: (issueId: string) => boolean;
  onSelectIssue: (issueId: string) => void;
  onGoHome: () => void;
  onClose: () => void;
}

interface IndexedEntry {
  issue: FiqhIssue;
  folioNumber: number;
}

interface CategoryGroup {
  category: FiqhCategory;
  theme: IssueVisualTheme;
  items: IndexedEntry[];
}

function CategorySmallIcon({
  iconName,
  color,
}: {
  iconName: IssueVisualTheme["iconName"];
  color: string;
}) {
  const props = {
    className: "h-4 w-4 shrink-0",
    style: { color },
    "aria-hidden": true as const,
  };
  switch (iconName) {
    case "scale":
      return <Scale {...props} />;
    case "handshake":
      return <HeartHandshake {...props} />;
    case "bookHeart":
      return <BookHeart {...props} />;
    case "feather":
      return <Feather {...props} />;
    case "landmark":
      return <Landmark {...props} />;
    default:
      return <BookOpen {...props} />;
  }
}

export function IndexModal({
  isOpen,
  issues,
  openIssueId,
  isFavorite,
  onSelectIssue,
  onGoHome,
  onClose,
}: IndexModalProps) {
  const [filterQuery, setFilterQuery] = useState<string>("");

  // Lock background page scroll while the Index modal is open (iOS Safari safe)
  useEffect(() => {
    if (!isOpen) {
      setFilterQuery("");
      return;
    }

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Dynamically build numbered entries & category groups directly from `issues`
  const { groups, filteredCount } = useMemo(() => {
    const normalizedFilter = normalizeArabic(filterQuery);
    const trimmedRaw = filterQuery.trim();

    const matched: IndexedEntry[] = [];
    for (let i = 0; i < issues.length; i += 1) {
      const issue = issues[i];
      const folioNumber = i + 1;

      if (!normalizedFilter && !trimmedRaw) {
        matched.push({ issue, folioNumber });
        continue;
      }

      const normTitle = normalizeArabic(issue.title);
      const normCategory = normalizeArabic(issue.category);
      const arabicNum = toArabicNumber(folioNumber);
      const latinNum = String(folioNumber);

      if (
        (normalizedFilter &&
          (normTitle.includes(normalizedFilter) ||
            normCategory.includes(normalizedFilter))) ||
        (trimmedRaw &&
          (arabicNum.includes(trimmedRaw) || latinNum.includes(trimmedRaw)))
      ) {
        matched.push({ issue, folioNumber });
      }
    }

    const groupMap = new Map<FiqhCategory, IndexedEntry[]>();
    for (const entry of matched) {
      const existing = groupMap.get(entry.issue.category);
      if (existing) {
        existing.push(entry);
      } else {
        groupMap.set(entry.issue.category, [entry]);
      }
    }

    const builtGroups: CategoryGroup[] = [];
    let categoryIdx = 0;
    for (const [category, items] of groupMap.entries()) {
      builtGroups.push({
        category,
        theme: getIssueVisualTheme(category, categoryIdx, 0, "night"),
        items,
      });
      categoryIdx += 1;
    }

    return { groups: builtGroups, filteredCount: matched.length };
  }, [issues, filterQuery]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fiqh-index-title"
      className="fixed inset-0 z-50 flex h-[100dvh] w-full items-end justify-center overflow-hidden bg-[var(--bg-overlay)] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-bottom flex h-[92dvh] max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl sm:h-[85dvh] sm:max-h-[85dvh] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Ornamental Header with Total Count & Clear Close Button */}
        <div className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] px-4 pt-4 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-gold)]">
                <ListOrdered className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>❖ فهرس الكتاب الكامل</span>
              </p>
              <h2
                id="fiqh-index-title"
                className="editorial-headline mt-1 text-xl font-bold text-[var(--accent-primary)] sm:text-2xl"
              >
                فهرس المسائل — إجمالي: {toArabicNumber(issues.length)} مسألة
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onGoHome}
                aria-label="العودة إلى الشاشة الرئيسية"
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-gold)]/65 bg-[var(--accent-gold-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--accent-gold-text)] transition-colors hover:border-[var(--accent-gold)]"
              >
                <Home
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>الرئيسية</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق الفهرس"
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-gold)] hover:text-[var(--accent-gold-text)]"
              >
                <span className="hidden sm:inline">إغلاق</span>
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Quick Filter Input inside Index (16px font to prevent iOS Safari zoom) */}
          <div className="relative mt-3.5">
            <Search
              className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="تصفية سريعة في الفهرس باسم المسألة أو القسم أو الرقم..."
              aria-label="تصفية أسماء المسائل في الفهرس"
              className="min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] ps-10 pe-10 text-[16px] leading-normal text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 transition-colors focus:border-[var(--accent-gold)] focus:outline-none"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery("")}
                aria-label="مسح بحث الفهرس"
                className="absolute top-1/2 end-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {filterQuery.trim() && (
            <p className="mt-2 text-xs font-medium text-[var(--accent-gold-text)]">
              عرض {toArabicNumber(filteredCount)} من أصل{" "}
              {toArabicNumber(issues.length)} مسألة مطابقة
            </p>
          )}
        </div>

        {/* Smooth Scrollable Categorized Index List (overscroll-contain for iOS Safari) */}
        <div
          className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {groups.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] px-5 py-8 text-center">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                لا توجد مسألة في الفهرس مطابقة لعبارة «{filterQuery.trim()}»
              </p>
              <button
                type="button"
                onClick={() => setFilterQuery("")}
                className="mt-3 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
              >
                عرض جميع المسائل في الفهرس
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((group) => (
                <section
                  key={group.category}
                  aria-label={`قسم ${group.category}`}
                >
                  {/* Distinct Gold / Emerald Category Heading */}
                  <div
                    style={{
                      backgroundColor: group.theme.headerBg,
                      borderColor: group.theme.borderColor,
                    }}
                    className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <CategorySmallIcon
                        iconName={group.theme.iconName}
                        color={group.theme.accentColor}
                      />
                      <h3
                        style={{ color: group.theme.badgeText }}
                        className="editorial-headline truncate text-base font-bold sm:text-lg"
                      >
                        {group.category}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-md border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-gold-text)] tabular-nums">
                      {toArabicNumber(group.items.length)}{" "}
                      {group.items.length === 1
                        ? "مسألة"
                        : group.items.length === 2
                          ? "مسألتان"
                          : group.items.length <= 10
                            ? "مسائل"
                            : "مسألة"}
                    </span>
                  </div>

                  {/* Numbered Issues List under this Category */}
                  <ul className="divide-y divide-[var(--border-divider)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-soft)]">
                    {group.items.map(({ issue, folioNumber }) => {
                      const isCurrentlyOpen = openIssueId === issue.id;
                      const saved = isFavorite(issue.id);

                      return (
                        <li key={issue.id}>
                          <button
                            type="button"
                            onClick={() => onSelectIssue(issue.id)}
                            className={`flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-start transition-colors hover:bg-[var(--bg-surface-alt)] ${
                              isCurrentlyOpen
                                ? "bg-[var(--accent-gold-bg)]/60"
                                : ""
                            }`}
                          >
                            <span className="min-w-0 flex-1 text-sm leading-relaxed text-[var(--text-primary)]">
                              <span className="font-bold text-[var(--accent-gold-text)]">
                                المسألة {toArabicNumber(folioNumber)}
                              </span>
                              <span
                                className="mx-1.5 text-[var(--accent-gold)]"
                                aria-hidden="true"
                              >
                                —
                              </span>
                              <span className="font-medium">{issue.title}</span>
                            </span>

                            <span className="flex shrink-0 items-center gap-1.5">
                              {saved && (
                                <Star
                                  className="h-3.5 w-3.5 fill-[var(--accent-gold)] text-[var(--accent-gold)]"
                                  aria-label="محفوظة في المفضلة"
                                />
                              )}
                              <ChevronLeft
                                className="h-4 w-4 text-[var(--accent-gold)]"
                                aria-hidden="true"
                              />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Bottom Bar with Return to Home Button */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-header)] px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-bold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-gold)] hover:text-[var(--accent-gold-text)]"
          >
            إغلاق الفهرس
          </button>
        </div>
      </div>
    </div>
  );
}
