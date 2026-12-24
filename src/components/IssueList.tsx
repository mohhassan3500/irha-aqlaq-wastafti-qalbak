import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookHeart,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Feather,
  FileAudio,
  HeartHandshake,
  Home,
  Landmark,
  ListOrdered,
  Scale,
  Star,
} from "lucide-react";
import type { ActiveFilter } from "../hooks/useArabicSearch.ts";
import type { ReadingTheme } from "../hooks/useReadingPreferences.ts";
import type {
  AudioPlaybackState,
  FiqhIssue,
  MadhabKey,
} from "../types/fiqh.ts";
import {
  copyTextToClipboard,
  formatIssueAudioExport,
} from "../utils/audioExport.ts";
import {
  getIssueVisualTheme,
  getMadhabVisuals,
  toArabicNumber,
  type IssueVisualTheme,
  type OrnamentVariant,
} from "../utils/issueThemes.ts";
import { HighlightText } from "./HighlightText.tsx";
import { MadhabCard } from "./MadhabCard.tsx";

interface IssueListProps {
  issues: FiqhIssue[];
  openIssueId: string | null;
  highlightedIssueId?: string | null;
  activeFilter: ActiveFilter;
  readingTheme: ReadingTheme;
  isLoading: boolean;
  error: string | null;
  query: string;
  activeCardId: string | null;
  audioStatus: AudioPlaybackState;
  audioError: string | null;
  isFavorite: (issueId: string) => boolean;
  onToggleFavorite: (issueId: string) => void;
  onToggleIssue: (issueId: string) => void;
  onPlayOpinionAudio: (
    issueId: string,
    madhhab: MadhabKey,
    text: string,
    audioUrl?: string | null
  ) => void;
  onStopAudio: () => void;
  onClearSearch: () => void;
  onGoHome: () => void;
  onOpenIndex?: () => void;
  onRetryLoad: () => void;
  fallbackSuggestions: FiqhIssue[];
}

function formatIssueForShare(issue: FiqhIssue): string {
  const lines: string[] = [
    `❖ ${issue.title}`,
    `التصنيف: ${issue.category}`,
    issue.summary,
    "",
    "آراء المذاهب الأربعة:",
  ];

  for (const op of issue.opinions) {
    lines.push("");
    lines.push(`• ${op.madhabName} (${op.imamName}): ${op.rulingSummary}`);
    lines.push(`  الشرح: ${op.explanation}`);
    lines.push(`  الدليل: ${op.evidenceText} (${op.evidenceSource})`);
  }

  lines.push("");
  lines.push("— من تطبيق: ارح عقلك واستفتي قلبك (اختلاف الفقهاء رحمة)");
  return lines.join("\n");
}

const MADHAB_TABS: { label: string; value: MadhabKey | "all" }[] = [
  { label: "المذاهب الأربعة", value: "all" },
  { label: "الحنفي", value: "hanafi" },
  { label: "المالكي", value: "maliki" },
  { label: "الشافعي", value: "shafii" },
  { label: "الحنبلي", value: "hanbali" },
];

function CategoryEmblemIcon({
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

function CornerOrnamentSvg({
  variant,
  color,
}: {
  variant: OrnamentVariant;
  color: string;
}) {
  const svgStyle = { color, opacity: "var(--ornament-opacity)" };

  if (variant === "khatam") {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none h-10 w-10 select-none"
        style={svgStyle}
        viewBox="0 0 48 48"
        fill="none"
      >
        <rect
          x="12"
          y="12"
          width="24"
          height="24"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <rect
          x="12"
          y="12"
          width="24"
          height="24"
          transform="rotate(45 24 24)"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <circle cx="24" cy="24" r="4" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    );
  }
  if (variant === "arch") {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none h-10 w-10 select-none"
        style={svgStyle}
        viewBox="0 0 48 48"
        fill="none"
      >
        <path
          d="M8 40V22C8 13 16 7 24 4C32 7 40 13 40 22V40"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M14 40V24C14 17 19 13 24 11C29 13 34 17 34 24V40"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle cx="24" cy="24" r="3" fill="currentColor" />
      </svg>
    );
  }
  if (variant === "rosette") {
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none h-10 w-10 select-none"
        style={svgStyle}
        viewBox="0 0 48 48"
        fill="none"
      >
        <circle
          cx="24"
          cy="24"
          r="16"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeDasharray="3 3"
        />
        <circle
          cx="24"
          cy="24"
          r="10"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path d="M24 6V42M6 24H42" stroke="currentColor" strokeWidth="0.9" />
        <circle cx="24" cy="24" r="3" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none h-10 w-10 select-none"
      style={svgStyle}
      viewBox="0 0 48 48"
      fill="none"
    >
      <polygon
        points="24,5 43,24 24,43 5,24"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <polygon
        points="24,12 36,24 24,36 12,24"
        stroke="currentColor"
        strokeWidth="1"
      />
      <circle cx="24" cy="24" r="3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function IssueList({
  issues,
  openIssueId,
  highlightedIssueId = null,
  activeFilter,
  readingTheme,
  isLoading,
  error,
  query,
  activeCardId,
  audioStatus,
  audioError,
  isFavorite,
  onToggleFavorite,
  onToggleIssue,
  onPlayOpinionAudio,
  onStopAudio,
  onClearSearch,
  onGoHome,
  onOpenIndex,
  onRetryLoad,
  fallbackSuggestions,
}: IssueListProps) {
  const [focusedMadhabByIssue, setFocusedMadhabByIssue] = useState<
    Record<string, MadhabKey | "all">
  >({});
  const [copiedIssueId, setCopiedIssueId] = useState<string | null>(null);
  const [copiedAudioIssueId, setCopiedAudioIssueId] = useState<string | null>(
    null
  );
  const copyTimerRef = useRef<number | null>(null);
  const copyAudioTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (copyAudioTimerRef.current !== null) {
        window.clearTimeout(copyAudioTimerRef.current);
      }
    };
  }, []);

  const handleCopyIssue = useCallback(async (issue: FiqhIssue) => {
    const shareText = formatIssueForShare(issue);
    const copied = await copyTextToClipboard(shareText);
    if (copied) {
      setCopiedIssueId(issue.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedIssueId(null);
      }, 2500);
    }
  }, []);

  const handleCopyIssueAudioScript = useCallback(async (issue: FiqhIssue) => {
    const audioText = formatIssueAudioExport(issue);
    const copied = await copyTextToClipboard(audioText);
    if (copied) {
      setCopiedAudioIssueId(issue.id);
      if (copyAudioTimerRef.current !== null) {
        window.clearTimeout(copyAudioTimerRef.current);
      }
      copyAudioTimerRef.current = window.setTimeout(() => {
        setCopiedAudioIssueId(null);
      }, 2500);
    }
  }, []);

  // Precompute visual theme per issue adapted to the active reading mode
  const themedIssues = useMemo(() => {
    const categoryCounter: Record<string, number> = {};
    return issues.map((issue, idx) => {
      const offset = categoryCounter[issue.category] ?? 0;
      categoryCounter[issue.category] = offset + 1;
      return {
        issue,
        folioNumber: idx + 1,
        theme: getIssueVisualTheme(issue.category, idx, offset, readingTheme),
      };
    });
  }, [issues, readingTheme]);

  if (isLoading) {
    return (
      <div
        aria-label="جارٍ تحميل المسائل الفقهية"
        className="flex flex-col gap-5"
      >
        {[1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="h-3.5 w-24 rounded bg-[var(--bg-surface-alt)]" />
            <div className="mt-4 h-6 w-3/4 rounded bg-[var(--bg-surface-alt)]" />
            <div className="mt-3 h-4 w-full rounded bg-[var(--bg-surface-alt)]" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
        <p className="text-base font-medium text-[var(--text-primary)]">
          {error}
        </p>
        <button
          type="button"
          onClick={onRetryLoad}
          className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-medium text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (issues.length === 0) {
    const isFavoritesEmpty = activeFilter === "المفضلة" && !query.trim();
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 text-center sm:p-8">
        {isFavoritesEmpty ? (
          <Star
            className="mx-auto h-8 w-8 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
        ) : (
          <BookOpen
            className="mx-auto h-8 w-8 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
        )}
        <h3 className="editorial-headline mt-4 text-xl font-bold text-[var(--text-primary)]">
          {isFavoritesEmpty
            ? "لا توجد مسائل محفوظة في المفضلة بعد"
            : "لم نجد مسألة مطابقة لبحثك"}
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
          {isFavoritesEmpty
            ? "اضغط على زر النجمة (☆) في أي مسألة لحفظها هنا والرجوع إليها بسهولة في أي وقت."
            : query
              ? `لم تظهر نتائج مطابقة لعبارة «${query}». جرّب البحث بكلمة أبسط أو اختر من المسائل المقترحة أدناه.`
              : "لا توجد مسائل في هذا القسم حالياً."}
        </p>

        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-bold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>العودة للرئيسية</span>
          </button>
        </div>

        {fallbackSuggestions.length > 0 && (
          <div className="mt-7 border-t border-[var(--border-subtle)] pt-6 text-start">
            <p className="mb-3 text-xs font-medium text-[var(--text-muted)]">
              مسائل مقترحة للقراءة:
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {fallbackSuggestions.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClearSearch();
                    onToggleIssue(item.id);
                  }}
                  className="flex min-h-[46px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] px-4 py-3 text-start text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                >
                  <span className="truncate">{item.title}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="reading-scope flex flex-col gap-6"
      data-reading-theme={readingTheme}
    >
      {themedIssues.map(({ issue, folioNumber, theme }) => {
        const isOpen = openIssueId === issue.id;
        const isHighlighted = highlightedIssueId === issue.id;
        const saved = isFavorite(issue.id);
        const isCopied = copiedIssueId === issue.id;
        const focusedMadhab = focusedMadhabByIssue[issue.id] || "all";
        const visibleOpinions =
          focusedMadhab === "all"
            ? issue.opinions
            : issue.opinions.filter((op) => op.madhabKey === focusedMadhab);

        return (
          <article
            key={issue.id}
            id={`issue-card-${issue.id}`}
            style={{
              borderColor: isHighlighted
                ? "var(--accent-gold)"
                : isOpen
                  ? theme.accentColor
                  : theme.borderColor,
            }}
            className={`relative scroll-mt-20 overflow-hidden rounded-2xl border bg-[var(--bg-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-all sm:scroll-mt-24 ${
              isHighlighted
                ? "ring-2 ring-[var(--accent-gold)] ring-offset-2 ring-offset-[var(--bg-app)]"
                : ""
            }`}
          >
            {/* Subtle inner manuscript golden/themed frame */}
            <div
              aria-hidden="true"
              style={{ borderColor: theme.innerFrameColor }}
              className="pointer-events-none absolute inset-[6px] rounded-[12px] border"
            />

            {/* Side signature title bar (شريط العنوان الجانبي) on RTL right edge */}
            <div
              aria-hidden="true"
              style={{ backgroundColor: theme.accentColor }}
              className="pointer-events-none absolute top-0 bottom-0 start-0 w-1.5"
            />

            {/* Book Page Header (non-nested interactive controls for reliable iOS Safari taps) */}
            <div className="relative z-10 w-full text-start">
              {/* Tinted Manuscript Title Band with Corner Icon, Ornament & Quick Actions */}
              <div
                style={{
                  backgroundColor: theme.headerBg,
                  borderBottomColor: theme.borderColor,
                }}
                className="relative border-b px-5 py-4 ps-6 sm:px-7 sm:py-5 sm:ps-8"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleIssue(issue.id)}
                    aria-expanded={isOpen}
                    aria-controls={`issue-panel-${issue.id}`}
                    className="min-w-0 flex-1 cursor-pointer text-start"
                  >
                    {/* Sequential Folio Number + Category with Icon */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        style={{
                          backgroundColor: theme.badgeBg,
                          color: theme.badgeText,
                          borderColor: theme.borderColor,
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-bold"
                      >
                        <CategoryEmblemIcon
                          iconName={theme.iconName}
                          color={theme.accentColor}
                        />
                        <span>المسألة {toArabicNumber(folioNumber)}</span>
                      </span>

                      <span
                        style={{ color: theme.goldColor }}
                        aria-hidden="true"
                      >
                        ❖
                      </span>

                      <span
                        style={{ color: theme.badgeText }}
                        className="font-semibold"
                      >
                        <HighlightText text={issue.category} query={query} />
                      </span>
                    </div>

                    {/* Issue Title in Classic Amiri Calligraphy */}
                    <h2 className="editorial-headline reading-title mt-2.5 font-bold text-[var(--text-primary)]">
                      <HighlightText text={issue.title} query={query} />
                    </h2>
                  </button>

                  {/* Right/End Utility Group: Favorite Star + Share/Copy + Ornament */}
                  <div className="flex shrink-0 items-start gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(issue.id);
                      }}
                      aria-pressed={saved}
                      aria-label={
                        saved
                          ? `إزالة «${issue.title}» من المفضلة`
                          : `حفظ «${issue.title}» في المفضلة`
                      }
                      title={saved ? "إزالة من المفضلة" : "حفظ في المفضلة"}
                      className={`inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        saved
                          ? "border-[var(--accent-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold-text)]"
                          : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Star
                        className={`h-4 w-4 shrink-0 ${
                          saved
                            ? "fill-[var(--accent-gold)] text-[var(--accent-gold)]"
                            : ""
                        }`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">
                        {saved ? "محفوظة" : "مفضلة"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleCopyIssue(issue);
                      }}
                      aria-label={`نسخ ومشاركة مسألة «${issue.title}»`}
                      title="نسخ المسألة وآراء المذاهب والأدلة"
                      className={`inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isCopied
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                          : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="hidden sm:inline">نسخ ومشاركة</span>
                        </>
                      )}
                    </button>

                    <div className="hidden shrink-0 md:block">
                      <CornerOrnamentSvg
                        variant={theme.ornament}
                        color={theme.accentColor}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Book Page Excerpt & Four-Madhab Legend */}
              <div className="px-5 py-4 ps-6 sm:px-7 sm:py-5 sm:ps-8">
                <p
                  onClick={() => onToggleIssue(issue.id)}
                  className="reading-summary cursor-pointer text-[var(--text-body)]"
                >
                  <HighlightText text={issue.summary} query={query} />
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-divider)] pt-3.5">
                  {/* Four Madhabs Color Legend */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium">
                    {(["hanafi", "maliki", "shafii", "hanbali"] as const).map(
                      (key, idx) => {
                        const madhabVisual = getMadhabVisuals(
                          key,
                          readingTheme
                        );
                        return (
                          <span
                            key={key}
                            className="inline-flex items-center gap-1.5"
                          >
                            {idx > 0 && (
                              <span
                                className="text-[var(--border-strong)]"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                            )}
                            <span style={{ color: madhabVisual.badgeText }}>
                              {madhabVisual.shortLabel}
                            </span>
                          </span>
                        );
                      }
                    )}
                  </div>

                  {/* Dedicated Accordion Toggle Button */}
                  <button
                    type="button"
                    onClick={() => onToggleIssue(issue.id)}
                    aria-expanded={isOpen}
                    aria-controls={`issue-panel-${issue.id}`}
                    style={{
                      backgroundColor: isOpen
                        ? theme.accentColor
                        : theme.badgeBg,
                      color: isOpen
                        ? readingTheme === "night"
                          ? "#0F1714"
                          : "#FDFBF7"
                        : theme.badgeText,
                      borderColor: theme.borderColor,
                    }}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
                  >
                    <span>
                      {isOpen
                        ? "إغلاق آراء المذاهب"
                        : "افتح آراء المذاهب الأربعة"}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Expanded Book Spread: Madhab Tabs + Four Color-Coded Madhab Cards */}
            {isOpen && (
              <div
                id={`issue-panel-${issue.id}`}
                style={{ borderTopColor: theme.borderColor }}
                className="relative z-10 border-t bg-[var(--bg-surface-spread)] px-4 py-5 ps-5 sm:px-7 sm:py-6 sm:ps-8"
              >
                {/* Ornamental chapter separator */}
                <div className="mb-4 text-center">
                  <div
                    className="flex items-center justify-center gap-3 text-xs font-medium"
                    style={{ color: theme.accentColor }}
                  >
                    <span
                      style={{ backgroundColor: theme.borderColor }}
                      className="h-px flex-1"
                    />
                    <span>﴿ أقوال أئمة المذاهب الأربعة ﴾</span>
                    <span
                      style={{ backgroundColor: theme.borderColor }}
                      className="h-px flex-1"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                    عرض هذه الآراء للبيان العلمي المبسط ولا يعني الترجيح بينها
                  </p>
                </div>

                {/* Quick Madhab Filter Tabs + Copy All 4 Audio Scripts for MP3 generation */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
                  <div
                    role="tablist"
                    aria-label={`تصفية المذاهب لمسألة ${issue.title}`}
                    className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tab-track)] p-1.5"
                  >
                    {MADHAB_TABS.map((tab) => {
                      const isSelected = focusedMadhab === tab.value;
                      const tabAccent =
                        tab.value === "all"
                          ? theme.accentColor
                          : getMadhabVisuals(tab.value, readingTheme)
                              .accentColor;

                      return (
                        <button
                          key={tab.value}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() =>
                            setFocusedMadhabByIssue((prev) => ({
                              ...prev,
                              [issue.id]: tab.value,
                            }))
                          }
                          style={
                            isSelected
                              ? {
                                  backgroundColor: "var(--bg-surface)",
                                  color: tabAccent,
                                }
                              : undefined
                          }
                          className={`min-h-[40px] cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            isSelected
                              ? "shadow-xs"
                              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyIssueAudioScript(issue)}
                    title="نسخ أسماء ملفات MP3 المقترحة ونصوص القراءة الصوتية للمذاهب الأربعة"
                    className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      copiedAudioIssueId === issue.id
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                    }`}
                  >
                    {copiedAudioIssueId === issue.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>تم نسخ نصوص الصوت</span>
                      </>
                    ) : (
                      <>
                        <FileAudio className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>نسخ نص القراءة الصوتية</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Four Distinct Madhab Cards */}
                <div
                  className={`grid gap-4 sm:gap-5 ${
                    focusedMadhab === "all"
                      ? "grid-cols-1 lg:grid-cols-2"
                      : "grid-cols-1 max-w-2xl"
                  }`}
                >
                  {visibleOpinions.map((opinion) => {
                    const originalIndex = issue.opinions.findIndex(
                      (o) => o.madhabKey === opinion.madhabKey
                    );
                    const cardId = `${issue.id}:${opinion.madhabKey}`;
                    return (
                      <MadhabCard
                        key={opinion.madhabKey}
                        issueId={issue.id}
                        issueTitle={issue.title}
                        opinion={opinion}
                        indexNumber={originalIndex >= 0 ? originalIndex : 0}
                        readingTheme={readingTheme}
                        highlightQuery={query}
                        isActiveCard={activeCardId === cardId}
                        audioStatus={audioStatus}
                        audioError={audioError}
                        onPlayOpinionAudio={onPlayOpinionAudio}
                        onStopAudio={onStopAudio}
                      />
                    );
                  })}
                </div>

                {/* Bottom In-Page Navigation Bar: Return to Home, Open Index, Close Issue */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-divider)] pt-4">
                  <button
                    type="button"
                    onClick={onGoHome}
                    className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-bold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>العودة للرئيسية</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    {onOpenIndex && (
                      <button
                        type="button"
                        onClick={onOpenIndex}
                        className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <ListOrdered className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>الفهرس</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleIssue(issue.id)}
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                    >
                      <span>إغلاق المسألة</span>
                      <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
