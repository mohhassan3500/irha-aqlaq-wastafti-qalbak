import { useCallback, useEffect, useRef, useState } from "react";
import { AppLogo } from "./components/AppLogo.tsx";
import { CategoryFilter } from "./components/CategoryFilter.tsx";
import { IndexModal } from "./components/IndexModal.tsx";
import { IssueList } from "./components/IssueList.tsx";
import {
  METHODOLOGY_STATEMENT,
  MethodologyModal,
} from "./components/MethodologyModal.tsx";
import { OfflineIndicator } from "./components/OfflineIndicator.tsx";
import { PWAInstallButton } from "./components/PWAInstallButton.tsx";
import { ReadingSettingsPanel } from "./components/ReadingSettingsPanel.tsx";
import { SearchBar } from "./components/SearchBar.tsx";
import { SplashScreen } from "./components/SplashScreen.tsx";
import { TopHeader } from "./components/TopHeader.tsx";
import {
  useArabicSearch,
  type ActiveFilter,
} from "./hooks/useArabicSearch.ts";
import { useAudioPlayer } from "./hooks/useAudioPlayer.ts";
import { useFavorites } from "./hooks/useFavorites.ts";
import { useFiqhData } from "./hooks/useFiqhData.ts";
import { useReadingPreferences } from "./hooks/useReadingPreferences.ts";
import { useVoiceInput } from "./hooks/useVoiceInput.ts";
import { toArabicNumber } from "./utils/issueThemes.ts";

const QUICK_SUGGESTIONS = [
  "عوائد البنوك",
  "مصافحة المرأة",
  "الغناء والفن",
  "القطط والكلاب",
  "التصوير الفوتوغرافي",
  "المسح على الشراب",
];

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [query, setQuery] = useState<string>("");
  const [activeCategory, setActiveCategory] = useState<ActiveFilter>("الكل");
  const [openIssueId, setOpenIssueId] = useState<string | null>(null);
  const [highlightedIssueId, setHighlightedIssueId] = useState<string | null>(
    null
  );
  const [isMethodologyOpen, setIsMethodologyOpen] = useState<boolean>(false);
  const [isReadingSettingsOpen, setIsReadingSettingsOpen] =
    useState<boolean>(false);
  const [isIndexOpen, setIsIndexOpen] = useState<boolean>(false);
  const highlightTimerRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  const {
    preferences,
    setTheme,
    setLineSpacing,
    increaseFont,
    decreaseFont,
    resetPreferences,
    canIncreaseFont,
    canDecreaseFont,
  } = useReadingPreferences();

  const { issues, sourceLabel, isLoading, error, reload } = useFiqhData();
  const { favoriteIds, favoritesCount, isFavorite, toggleFavorite } =
    useFavorites();
  const { results, categories } = useArabicSearch(
    issues,
    query,
    activeCategory,
    favoriteIds
  );
  const {
    activeCardId,
    audioStatus,
    audioError,
    playOpinionAudio,
    stopAllAudio,
  } = useAudioPlayer();

  // Auto-open the top match when searching so four-madhab cards appear immediately
  useEffect(() => {
    if (results.length > 0 && openIssueId === null && query.trim().length > 0) {
      setOpenIssueId(results[0].id);
    }
  }, [results, openIssueId, query]);

  const handleTranscript = useCallback(
    (transcript: string) => {
      stopAllAudio();
      // Reset category filter to All so voice search always scans every issue immediately
      setActiveCategory("الكل");
      setQuery(transcript);
      setOpenIssueId(null);
    },
    [stopAllAudio]
  );

  const {
    isVoiceSupported,
    voiceState,
    interimTranscript,
    voiceError,
    toggleVoiceInput,
    stopVoiceInput,
    clearVoiceError,
  } = useVoiceInput({ onTranscript: handleTranscript });

  const handleToggleIssue = useCallback(
    (issueId: string) => {
      stopAllAudio();
      setOpenIssueId((prev) => (prev === issueId ? null : issueId));
    },
    [stopAllAudio]
  );

  const handleSelectCategory = useCallback(
    (category: ActiveFilter) => {
      stopAllAudio();
      setActiveCategory(category);
      setOpenIssueId(null);
    },
    [stopAllAudio]
  );

  const handleResetFilters = useCallback(() => {
    stopAllAudio();
    setQuery("");
    setActiveCategory("الكل");
    setOpenIssueId(issues[0]?.id ?? null);
  }, [stopAllAudio, issues]);

  const handleGoHome = useCallback(() => {
    stopAllAudio();
    setActiveCategory("الكل");
    setQuery("");
    setOpenIssueId(issues[0]?.id ?? null);
  }, [stopAllAudio, issues]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const handleSelectFromIndex = useCallback(
    (issueId: string) => {
      setIsIndexOpen(false);
      stopAllAudio();
      // Reset category & search filters so target issue is guaranteed visible with exact numbering
      setActiveCategory("الكل");
      setQuery("");
      // Automatically open this issue's four-madhab opinions and close any other open issue
      setOpenIssueId(issueId);
      setHighlightedIssueId(issueId);

      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedIssueId(null);
      }, 2800);

      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      // Wait briefly for modal scroll-lock release and list re-render before scrolling smoothly
      scrollTimerRef.current = window.setTimeout(() => {
        const el = document.getElementById(`issue-card-${issueId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
    },
    [stopAllAudio]
  );

  const handleEnterApp = useCallback(() => {
    setShowSplash(false);
    setOpenIssueId((prev) => prev ?? issues[0]?.id ?? null);
  }, [issues]);

  const hasActiveFilterOrQuery =
    query.trim().length > 0 || activeCategory !== "الكل";

  return (
    <>
      {showSplash ? (
        <SplashScreen
          readingTheme={preferences.theme}
          onOpenReadingSettings={() => setIsReadingSettingsOpen(true)}
          onEnter={handleEnterApp}
        />
      ) : (
        <div className="flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
          <TopHeader
            activeCategory={activeCategory}
            readingTheme={preferences.theme}
            onSelectCategory={handleSelectCategory}
            onGoHome={handleGoHome}
            onOpenIndex={() => setIsIndexOpen(true)}
            onOpenMethodology={() => setIsMethodologyOpen(true)}
            onOpenReadingSettings={() => setIsReadingSettingsOpen(true)}
          />

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-9">
            {/* Book Cover Header (غلاف الكتاب) */}
            <section className="relative mx-auto max-w-4xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-7 text-center sm:px-10 sm:py-9">
              {/* Double inner golden book-cover frame */}
              <div
                aria-hidden="true"
                style={{ opacity: "var(--cover-ornament-opacity)" }}
                className="pointer-events-none absolute inset-[7px] rounded-[11px] border border-[var(--accent-gold)]"
              />

              {/* Subtle Islamic corner stars on book cover */}
              <svg
                aria-hidden="true"
                style={{ opacity: "var(--cover-ornament-opacity)" }}
                className="pointer-events-none absolute top-3.5 start-3.5 h-8 w-8 text-[var(--accent-gold)] select-none"
                viewBox="0 0 36 36"
                fill="none"
              >
                <rect
                  x="8"
                  y="8"
                  width="20"
                  height="20"
                  stroke="currentColor"
                  strokeWidth="1"
                />
                <rect
                  x="8"
                  y="8"
                  width="20"
                  height="20"
                  transform="rotate(45 18 18)"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </svg>
              <svg
                aria-hidden="true"
                style={{ opacity: "var(--cover-ornament-opacity)" }}
                className="pointer-events-none absolute top-3.5 end-3.5 h-8 w-8 text-[var(--accent-gold)] select-none"
                viewBox="0 0 36 36"
                fill="none"
              >
                <rect
                  x="8"
                  y="8"
                  width="20"
                  height="20"
                  stroke="currentColor"
                  strokeWidth="1"
                />
                <rect
                  x="8"
                  y="8"
                  width="20"
                  height="20"
                  transform="rotate(45 18 18)"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </svg>

              <div className="relative z-10">
                <div className="mb-3 flex justify-center">
                  <AppLogo className="h-14 w-14 drop-shadow-[0_4px_14px_rgba(212,175,55,0.22)] sm:h-16 sm:w-16" />
                </div>

                <p className="font-serif text-base text-[var(--accent-gold-text)] sm:text-lg">
                  ﴿وَاسْأَلُوا أَهْلَ الذِّكْرِ إِن كُنتُمْ لَا تَعْلَمُونَ﴾
                </p>

                {/* Ornamental divider */}
                <div
                  className="mx-auto my-3 flex max-w-[200px] items-center gap-3 text-[var(--accent-gold)]"
                  aria-hidden="true"
                >
                  <span className="h-px flex-1 bg-[var(--border-strong)]" />
                  <span className="text-xs">❖</span>
                  <span className="h-px flex-1 bg-[var(--border-strong)]" />
                </div>

                <h1 className="editorial-headline text-3xl font-bold text-[var(--accent-primary)] sm:text-4xl md:text-[2.65rem]">
                  ارح عقلك واستفتي قلبك
                </h1>

                <p className="mt-2 font-serif text-lg font-medium text-[var(--text-muted)] sm:text-xl">
                  موسوعة مختصرة لآراء المذاهب الأربعة
                </p>

                <div className="mt-3.5 flex justify-center empty:hidden">
                  <PWAInstallButton />
                </div>

                <div className="mx-auto mt-6 max-w-2xl text-start">
                  <SearchBar
                    query={query}
                    onQueryChange={(val) => {
                      setQuery(val);
                      if (!val.trim()) {
                        setOpenIssueId(issues[0]?.id ?? null);
                      } else {
                        setOpenIssueId(null);
                      }
                    }}
                    isVoiceSupported={isVoiceSupported}
                    voiceState={voiceState}
                    interimTranscript={interimTranscript}
                    voiceError={voiceError}
                    resultsCount={results.length}
                    totalCount={issues.length}
                    onToggleVoice={toggleVoiceInput}
                    onStopVoice={stopVoiceInput}
                    onClearVoiceError={clearVoiceError}
                    quickSuggestions={QUICK_SUGGESTIONS}
                  />
                </div>
              </div>
            </section>

            {/* Clear Scholarly & Methodological Disclaimer Banner (Verbatim Statement) */}
            <aside
              aria-label="المنهج والتنبيه"
              className="mx-auto mt-6 max-w-4xl rounded-xl border border-[var(--border-strong)] bg-[var(--bg-banner)] px-5 py-4 text-start sm:px-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--accent-gold)]">
                  ❖ المنهج والتنبيه
                </p>
                <button
                  type="button"
                  onClick={() => setIsMethodologyOpen(true)}
                  className="cursor-pointer text-xs font-semibold text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/40 underline-offset-4 hover:decoration-[var(--accent-primary)]"
                >
                  قراءة التفاصيل
                </button>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-body)]">
                {METHODOLOGY_STATEMENT}
              </p>
            </aside>

            {/* Top Category Filter Bar + Illuminated Book Pages List */}
            <section className="mt-7 sm:mt-8">
              <div className="mb-5 flex flex-col items-start justify-between gap-3 border-b border-[var(--border-strong)] pb-4 sm:flex-row sm:items-center">
                <CategoryFilter
                  categories={categories}
                  activeCategory={activeCategory}
                  favoritesCount={favoritesCount}
                  onSelectCategory={handleSelectCategory}
                />
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {hasActiveFilterOrQuery && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="min-h-[36px] cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)] whitespace-nowrap"
                    >
                      مسح البحث والرجوع لكل المسائل
                    </button>
                  )}
                  <p className="text-xs font-medium text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                    {isLoading
                      ? "جارٍ التحميل..."
                      : `عرض ${toArabicNumber(results.length)} من أصل ${toArabicNumber(issues.length)} مسألة`}
                  </p>
                </div>
              </div>

              <IssueList
                issues={results}
                openIssueId={openIssueId}
                highlightedIssueId={highlightedIssueId}
                activeFilter={activeCategory}
                readingTheme={preferences.theme}
                isLoading={isLoading}
                error={error}
                query={query}
                activeCardId={activeCardId}
                audioStatus={audioStatus}
                audioError={audioError}
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
                onToggleIssue={handleToggleIssue}
                onPlayOpinionAudio={playOpinionAudio}
                onStopAudio={stopAllAudio}
                onClearSearch={handleResetFilters}
                onRetryLoad={reload}
                fallbackSuggestions={issues}
              />
            </section>
          </main>

          {/* Quiet Editorial Footer */}
          <footer className="safe-bottom border-t border-[var(--border-strong)] bg-[var(--bg-footer)]">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center text-xs text-[var(--text-muted)] sm:flex-row sm:px-6 sm:text-start">
              <p>
                ارح عقلك واستفتي قلبك — موسوعة مختصرة لآراء المذاهب الأربعة ·
                اختلاف الفقهاء سعة ورحمة.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setIsIndexOpen(true)}
                  className="cursor-pointer py-1 font-semibold text-[var(--accent-gold-text)] transition-colors hover:text-[var(--accent-gold)]"
                >
                  الفهرس
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setIsReadingSettingsOpen(true)}
                  className="cursor-pointer py-1 transition-colors hover:text-[var(--accent-primary)]"
                >
                  أوضاع القراءة
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setIsMethodologyOpen(true)}
                  className="cursor-pointer py-1 transition-colors hover:text-[var(--accent-primary)]"
                >
                  المنهج والتنبيه
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    stopAllAudio();
                    setShowSplash(true);
                  }}
                  className="cursor-pointer py-1 transition-colors hover:text-[var(--accent-primary)]"
                >
                  الشاشة الافتتاحية
                </button>
              </div>
            </div>
          </footer>

          <MethodologyModal
            isOpen={isMethodologyOpen}
            sourceLabel={sourceLabel}
            issues={issues}
            onClose={() => setIsMethodologyOpen(false)}
            onRevisitSplash={() => {
              stopAllAudio();
              setShowSplash(true);
            }}
          />

          <IndexModal
            isOpen={isIndexOpen}
            issues={issues}
            readingTheme={preferences.theme}
            openIssueId={openIssueId}
            isFavorite={isFavorite}
            onSelectIssue={handleSelectFromIndex}
            onClose={() => setIsIndexOpen(false)}
          />
        </div>
      )}

      <ReadingSettingsPanel
        isOpen={isReadingSettingsOpen}
        preferences={preferences}
        canIncreaseFont={canIncreaseFont}
        canDecreaseFont={canDecreaseFont}
        onSelectTheme={setTheme}
        onSelectLineSpacing={setLineSpacing}
        onIncreaseFont={increaseFont}
        onDecreaseFont={decreaseFont}
        onReset={resetPreferences}
        onClose={() => setIsReadingSettingsOpen(false)}
      />

      <OfflineIndicator />
    </>
  );
}
