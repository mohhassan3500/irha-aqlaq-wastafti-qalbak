import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowLeft,
  BookOpen,
  Home,
  RefreshCw,
  Scale,
  Search,
  Shield,
} from "lucide-react";
import { AppLogo } from "./components/AppLogo.tsx";
import { CategoryFilter } from "./components/CategoryFilter.tsx";
import { IndexModal } from "./components/IndexModal.tsx";
import { IssueList } from "./components/IssueList.tsx";
import {
  METHODOLOGY_STATEMENT,
  MethodologyModal,
  type MethodologyFocusSection,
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
import { APP_VERSION_LABEL } from "./config/version.ts";
import { useVoiceInput } from "./hooks/useVoiceInput.ts";
import { toArabicNumber } from "./utils/issueThemes.ts";
import {
  applyAppUpdate,
  getPwaUpdateSnapshot,
  subscribePwaUpdate,
} from "./utils/pwaUpdate.ts";

const QUICK_SUGGESTIONS = [
  "عوائد البنوك",
  "مصافحة المرأة",
  "الغناء والفن",
  "القطط والكلاب",
  "التصوير الفوتوغرافي",
  "المسح على الشراب",
];

const BIDAH_QUICK_SUGGESTIONS = [
  "الإسراء والمعراج",
  "نصف شعبان",
  "التمائم والودع",
  "التمسح بالقبور",
  "صلاة التسابيح",
  "التصوف",
];

const BIDAH_CATEGORY = "البدع في عصرنا اليوم" as const;

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [query, setQuery] = useState<string>("");
  const [activeCategory, setActiveCategory] = useState<ActiveFilter>("الكل");
  const [openIssueId, setOpenIssueId] = useState<string | null>(null);
  const [highlightedIssueId, setHighlightedIssueId] = useState<string | null>(
    null
  );
  const [isMethodologyOpen, setIsMethodologyOpen] = useState<boolean>(false);
  const [methodologyFocusSection, setMethodologyFocusSection] =
    useState<MethodologyFocusSection>("methodology");
  const [isReadingSettingsOpen, setIsReadingSettingsOpen] =
    useState<boolean>(false);
  const [isIndexOpen, setIsIndexOpen] = useState<boolean>(false);
  const [showFloatingHome, setShowFloatingHome] = useState<boolean>(false);
  const pwaUpdate = useSyncExternalStore(
    subscribePwaUpdate,
    getPwaUpdateSnapshot
  );
  const highlightTimerRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  const {
    preferences,
    setTheme,
    setLineSpacing,
    setTtsVoice,
    setAudioSpeed,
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
  } = useAudioPlayer({
    voice: preferences.ttsVoice,
    playbackRate: preferences.audioSpeed,
  });

  const bidahIssuesCount = useMemo(
    () => issues.filter((issue) => issue.category === BIDAH_CATEGORY).length,
    [issues]
  );

  const isBidahSection = activeCategory === BIDAH_CATEGORY;

  // Auto-open the top match when searching so four-madhab cards appear immediately
  useEffect(() => {
    if (results.length > 0 && openIssueId === null && query.trim().length > 0) {
      setOpenIssueId(results[0].id);
    }
  }, [results, openIssueId, query]);

  const handleTranscript = useCallback(
    (transcript: string) => {
      stopAllAudio();
      // Keep Bid'ah scope when searching inside the dedicated Bid'ah section; otherwise scan all issues
      if (activeCategory !== BIDAH_CATEGORY) {
        setActiveCategory("الكل");
      }
      setQuery(transcript);
      setOpenIssueId(null);
    },
    [stopAllAudio, activeCategory]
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
    stopVoiceInput();
    setIsIndexOpen(false);
    setIsMethodologyOpen(false);
    setIsReadingSettingsOpen(false);
    setActiveCategory("الكل");
    setQuery("");
    setHighlightedIssueId(null);
    setOpenIssueId(null);
    setShowSplash(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [stopAllAudio, stopVoiceInput]);

  useEffect(() => {
    if (showSplash) {
      setShowFloatingHome(false);
      return;
    }

    const handleScroll = () => {
      setShowFloatingHome(window.scrollY > 360);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [showSplash]);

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

  const handleOpenBidahSection = useCallback(() => {
    stopAllAudio();
    stopVoiceInput();
    setIsIndexOpen(false);
    setIsMethodologyOpen(false);
    setIsReadingSettingsOpen(false);
    setShowSplash(false);
    setQuery("");
    setActiveCategory(BIDAH_CATEGORY);
    setOpenIssueId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [stopAllAudio, stopVoiceInput]);

  const handleOpenMethodology = useCallback(
    (section: MethodologyFocusSection = "methodology") => {
      setMethodologyFocusSection(section);
      setIsMethodologyOpen(true);
    },
    []
  );

  const handleFocusBidahSearch = useCallback(() => {
    const input = document.getElementById(
      "bidah-quick-search-input"
    ) as HTMLInputElement | null;
    if (input) {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus();
    }
  }, []);

  const hasActiveFilterOrQuery =
    query.trim().length > 0 || activeCategory !== "الكل";

  return (
    <>
      {showSplash ? (
        <SplashScreen
          readingTheme={preferences.theme}
          bidahCount={bidahIssuesCount}
          onOpenReadingSettings={() => setIsReadingSettingsOpen(true)}
          onEnter={handleEnterApp}
          onEnterBidah={handleOpenBidahSection}
        />
      ) : (
        <div className="flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
          <TopHeader
            activeCategory={activeCategory}
            readingTheme={preferences.theme}
            onSelectCategory={handleSelectCategory}
            onGoHome={handleGoHome}
            onOpenIndex={() => setIsIndexOpen(true)}
            onOpenMethodology={() => handleOpenMethodology("methodology")}
            onOpenReadingSettings={() => setIsReadingSettingsOpen(true)}
          />

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-9">
            {isBidahSection ? (
              /* Dedicated «البدع في عصرنا اليوم» Section Header View */
              <section
                aria-labelledby="bidah-section-heading"
                className="relative mx-auto max-w-4xl overflow-hidden rounded-2xl border border-[#D4AF37]/75 bg-gradient-to-b from-[#0C273A] via-[#091F33] to-[#081B2E] px-5 py-6 sm:px-8 sm:py-8 shadow-[0_10px_32px_rgba(0,0,0,0.32)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[6px] rounded-[11px] border border-[#D4AF37]/30"
                />

                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#081B2E]/85 px-3 py-1.5 text-xs font-bold text-[#E5C158]">
                      <Shield
                        className="h-4 w-4 shrink-0 text-[#D4AF37]"
                        aria-hidden="true"
                      />
                      <span>قسم مخصص</span>
                      <span className="text-[#D4AF37]/60" aria-hidden="true">
                        •
                      </span>
                      <span className="tabular-nums">
                        {toArabicNumber(bidahIssuesCount)} مسألة
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleFocusBidahSearch}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4AF37]/55 bg-[#0A2237] px-3 py-1.5 text-xs font-semibold text-[#E5C158] transition-colors hover:border-[#E5C158] hover:bg-[#0D2B44] whitespace-nowrap"
                      >
                        <Search
                          className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]"
                          aria-hidden="true"
                        />
                        <span>بحث سريع</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGoHome}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4AF37]/75 bg-[#D4AF37]/15 px-3 py-1.5 text-xs font-bold text-[#E5C158] transition-colors hover:border-[#E5C158] hover:bg-[#D4AF37]/25 whitespace-nowrap"
                      >
                        <Home
                          className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]"
                          aria-hidden="true"
                        />
                        <span>العودة للرئيسية</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 text-center sm:text-start">
                    <h1
                      id="bidah-section-heading"
                      className="editorial-headline text-2xl font-bold text-[#E5C158] sm:text-3xl"
                    >
                      🛡️ البدع في عصرنا اليوم
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-body)]">
                      عرض علمي مقارن لآراء المذاهب الأربعة والمحققين في أبرز
                      المحدثات المعاصرة، مع بيان الضابط الشرعي بين السنة الحسنة
                      والبدعة المذمومة دون ترجيح.
                    </p>
                  </div>

                  {/* Action Row: Criterion Modal Button + Return to All Sections */}
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleOpenMethodology("bidah-rule")}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4AF37] bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#081B2E] transition-colors hover:bg-[#E5C158] sm:text-sm"
                    >
                      <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>ضابط التفرقة بين السنة الحسنة والبدعة المذمومة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        stopAllAudio();
                        setActiveCategory("الكل");
                        setQuery("");
                        setOpenIssueId(null);
                      }}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#081B2E]/80 px-4 py-2 text-xs font-semibold text-[#E5C158] transition-colors hover:border-[#D4AF37] hover:bg-[#0D2B44] sm:text-sm"
                    >
                      <BookOpen
                        className="h-4 w-4 shrink-0 text-[#D4AF37]"
                        aria-hidden="true"
                      />
                      <span>عرض جميع أقسام الموسوعة</span>
                    </button>
                  </div>

                  {/* Built-in Quick Search (Text + Voice) scoped to Bid'ah issues */}
                  <div className="mt-5 text-start">
                    <SearchBar
                      inputId="bidah-quick-search-input"
                      query={query}
                      onQueryChange={(val) => {
                        setQuery(val);
                        setOpenIssueId(null);
                      }}
                      isVoiceSupported={isVoiceSupported}
                      voiceState={voiceState}
                      interimTranscript={interimTranscript}
                      voiceError={voiceError}
                      resultsCount={results.length}
                      totalCount={bidahIssuesCount}
                      onToggleVoice={toggleVoiceInput}
                      onStopVoice={stopVoiceInput}
                      onClearVoiceError={clearVoiceError}
                      quickSuggestions={BIDAH_QUICK_SUGGESTIONS}
                      placeholder="ابحث داخل قسم البدع... مثل: الإسراء، التمائم، القبور، التصوف"
                    />
                  </div>
                </div>
              </section>
            ) : (
              /* Main Book Cover Header (غلاف الكتاب) */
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

                  {/* Prominent Dedicated Card/Button for «البدع في عصرنا اليوم» */}
                  <div className="mx-auto mt-5 max-w-2xl">
                    <button
                      type="button"
                      onClick={handleOpenBidahSection}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/80 bg-gradient-to-l from-[#0B2D38] via-[#0B2239] to-[#0D303A] px-4 py-3.5 text-start shadow-[0_6px_20px_rgba(0,0,0,0.28)] transition-all hover:border-[#E5C158] hover:brightness-110 sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/60 bg-[#081B2E]/90 text-[#E5C158] shadow-inner"
                        >
                          <Shield className="h-5 w-5 text-[#D4AF37]" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-serif text-base font-bold text-[#E5C158] sm:text-lg">
                              البدع في عصرنا اليوم
                            </span>
                            {bidahIssuesCount > 0 && (
                              <span className="rounded-md border border-[#D4AF37]/50 bg-[#081B2E]/80 px-2 py-0.5 text-[11px] font-bold text-[#E5C158] tabular-nums">
                                {toArabicNumber(bidahIssuesCount)} مسألة
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#E5C158]/80 sm:text-sm">
                            دليل مقارن للمحدثات المعاصرة وضابط التفرقة بين السنة
                            الحسنة والبدعة المذمومة
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D4AF37]/55 bg-[#081B2E]/75 px-3 py-1.5 text-xs font-bold text-[#E5C158] transition-colors group-hover:bg-[#D4AF37] group-hover:text-[#081B2E]">
                        <span>دخول</span>
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Clear Scholarly & Methodological Disclaimer Banner (Verbatim Statement) */}
            {!isBidahSection && (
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
                    onClick={() => handleOpenMethodology("methodology")}
                    className="cursor-pointer text-xs font-semibold text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/40 underline-offset-4 hover:decoration-[var(--accent-primary)]"
                  >
                    قراءة التفاصيل
                  </button>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-body)]">
                  {METHODOLOGY_STATEMENT}
                </p>
              </aside>
            )}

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
                      onClick={handleGoHome}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-gold)]/60 bg-[var(--accent-gold-bg)] px-3 py-1.5 text-xs font-bold text-[var(--accent-gold-text)] transition-colors hover:border-[var(--accent-gold)] whitespace-nowrap"
                    >
                      <Home
                        className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>العودة للرئيسية</span>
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
                onGoHome={handleGoHome}
                onOpenIndex={() => setIsIndexOpen(true)}
                onRetryLoad={reload}
                fallbackSuggestions={issues}
              />
            </section>
          </main>

          {/* Quiet Editorial Footer with bottom clearance for fixed signature + version bar */}
          <footer className="border-t border-[var(--border-strong)] bg-[var(--bg-footer)] pb-24 sm:pb-24">
            <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
              <div className="flex flex-col items-center justify-between gap-3 text-center text-xs text-[var(--text-muted)] sm:flex-row sm:text-start">
                <p>
                  ارح عقلك واستفتي قلبك — موسوعة مختصرة لآراء المذاهب الأربعة ·
                  اختلاف الفقهاء سعة ورحمة.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={handleGoHome}
                    className="cursor-pointer py-1 font-semibold text-[var(--accent-gold-text)] transition-colors hover:text-[var(--accent-gold)]"
                  >
                    الرئيسية
                  </button>
                  <span aria-hidden="true">·</span>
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
                    onClick={() => handleOpenMethodology("methodology")}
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
            </div>
          </footer>

          {/* Floating Return-to-Home Button positioned cleanly above the fixed signature bar */}
          {showFloatingHome &&
            !isIndexOpen &&
            !isMethodologyOpen &&
            !isReadingSettingsOpen && (
              <button
                type="button"
                onClick={handleGoHome}
                aria-label="العودة للرئيسية"
                style={{
                  bottom: "calc(4.6rem + env(safe-area-inset-bottom, 0px))",
                }}
                className="fixed end-4 z-20 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--accent-gold)]/70 bg-[var(--bg-header)]/95 px-3.5 py-2 text-xs font-bold text-[var(--accent-gold-text)] shadow-[0_6px_22px_rgba(0,0,0,0.45)] backdrop-blur-sm transition-colors hover:border-[var(--accent-gold)] hover:bg-[var(--bg-surface-alt)] sm:end-6 sm:text-sm"
              >
                <Home
                  className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>العودة للرئيسية</span>
              </button>
            )}

          {/* Always-Visible Calm Golden Signature & Version Bar at bottom of Viewport (iOS safe-area aware) */}
          <div
            role="contentinfo"
            aria-label="إهداء وتوقيع التطبيق"
            className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-[var(--accent-gold)]/35 bg-[#081B2E]/92 backdrop-blur-md"
          >
            {pwaUpdate.hasPendingUpdate && (
              <div className="border-b border-[#D4AF37]/30 bg-[#0C263B]/95 px-3 py-1.5 text-center">
                <button
                  type="button"
                  onClick={() => void applyAppUpdate()}
                  className="inline-flex min-h-[32px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/75 bg-[#D4AF37]/15 px-3 py-1 text-xs font-bold text-[#E5C158] transition-colors hover:bg-[#D4AF37] hover:text-[#081B2E]"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>يتوفر تحديث جديد — تحديث التطبيق</span>
                </button>
              </div>
            )}
            <div className="mx-auto max-w-6xl px-3 py-2 text-center sm:px-6 sm:py-2.5">
              <p className="font-amiri text-[12px] font-bold leading-snug tracking-wide text-[#E5C158] sm:text-[13px]">
                <span className="text-[#D4AF37]" aria-hidden="true">
                  ❖{" "}
                </span>
                فكرة وإعداد: د/ محمد حسن
                <span className="mx-1.5 text-[#D4AF37]" aria-hidden="true">
                  •
                </span>
                صدقة جارية بإذن الله
                <span className="text-[#D4AF37]" aria-hidden="true">
                  {" "}
                  ❖
                </span>
              </p>
              <p className="mt-0.5 text-[11px] font-medium tracking-wide text-[#E5C158]/75">
                {APP_VERSION_LABEL}
              </p>
            </div>
          </div>

          <MethodologyModal
            isOpen={isMethodologyOpen}
            sourceLabel={sourceLabel}
            issues={issues}
            initialFocusSection={methodologyFocusSection}
            onGoHome={handleGoHome}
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
            onGoHome={handleGoHome}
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
        onSelectTtsVoice={setTtsVoice}
        onSelectAudioSpeed={setAudioSpeed}
        onIncreaseFont={increaseFont}
        onDecreaseFont={decreaseFont}
        onReset={resetPreferences}
        onGoHome={handleGoHome}
        onClose={() => setIsReadingSettingsOpen(false)}
      />

      <OfflineIndicator />
    </>
  );
}
