import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Moon,
  Pause,
  Shield,
  Sun,
  Volume2,
} from "lucide-react";
import type { ReadingTheme } from "../hooks/useReadingPreferences.ts";
import {
  registerExternalAudioStopper,
  stopSharedAudioElement,
} from "../utils/audioManager.ts";
import { APP_VERSION_LABEL } from "../config/version.ts";
import { toArabicNumber } from "../utils/issueThemes.ts";
import { AppLogo } from "./AppLogo.tsx";

const SPLASH_VERSE_AUDIO_URL =
  "https://everyayah.com/data/MaherAlMuaiqly128kbps/016043.mp3";

// Module-level singleton lock ensuring at most one splash recitation can ever play
let activeSplashAudio: HTMLAudioElement | null = null;
let lastAutoPlayTimestamp = 0;

interface SplashScreenProps {
  readingTheme: ReadingTheme;
  bidahCount: number;
  onOpenReadingSettings: () => void;
  onEnter: () => void;
  onEnterBidah: () => void;
}

export function SplashScreen({
  readingTheme,
  bidahCount,
  onOpenReadingSettings,
  onEnter,
  onEnterBidah,
}: SplashScreenProps) {
  const mainRef = useRef<HTMLElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef<number>(0);
  const isDismissedRef = useRef<boolean>(false);
  const playInFlightRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [awaitingGesture, setAwaitingGesture] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const stopRecitation = useCallback(() => {
    isDismissedRef.current = true;
    playInFlightRef.current = false;
    playTokenRef.current += 1;

    const audio = audioRef.current;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore pause/seek errors on unready media
      }
    }

    if (activeSplashAudio && activeSplashAudio !== audio) {
      try {
        activeSplashAudio.pause();
        activeSplashAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }

    activeSplashAudio = null;
    setIsPlaying(false);
    setAwaitingGesture(false);
  }, []);

  const startRecitation = useCallback((fromUserGesture: boolean) => {
    const audio = audioRef.current;
    if (!audio || isDismissedRef.current) return;

    // Prevent any echo or double playback: stop shared audio & reset splash audio first
    stopSharedAudioElement();
    if (activeSplashAudio && activeSplashAudio !== audio) {
      try {
        activeSplashAudio.pause();
        activeSplashAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    activeSplashAudio = audio;

    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // Ignore seek error before metadata loads
    }

    isDismissedRef.current = false;
    playTokenRef.current += 1;
    const myToken = playTokenRef.current;
    playInFlightRef.current = true;
    setAudioError(null);

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          playInFlightRef.current = false;
          if (isDismissedRef.current || playTokenRef.current !== myToken) {
            try {
              audio.pause();
              audio.currentTime = 0;
            } catch {
              // ignore
            }
            setIsPlaying(false);
            return;
          }
          setAwaitingGesture(false);
          setIsPlaying(true);
        })
        .catch((err: unknown) => {
          playInFlightRef.current = false;
          setIsPlaying(false);
          if (isDismissedRef.current || playTokenRef.current !== myToken) {
            return;
          }
          const errName =
            err && typeof err === "object" && "name" in err
              ? String((err as { name?: unknown }).name)
              : "";

          if (!fromUserGesture || errName === "NotAllowedError") {
            // iOS / PWA autoplay policy blocked playback: enter silent awaiting-touch mode
            setAudioError(null);
            setAwaitingGesture(true);
          } else if (errName !== "AbortError") {
            setAudioError("تعذّر تشغيل التلاوة. يرجى الضغط مجدداً.");
          }
        });
    } else {
      playInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    const unregisterStopper = registerExternalAudioStopper(stopRecitation);
    const audio = audioRef.current;
    if (!audio) {
      return () => {
        unregisterStopper();
      };
    }

    // Ensure legacy iOS Safari inline playback attribute is explicitly set on the DOM node
    audio.setAttribute("webkit-playsinline", "true");
    audio.setAttribute("playsinline", "true");

    // Stop any leftover splash audio before binding this single <audio> ref
    if (activeSplashAudio && activeSplashAudio !== audio) {
      try {
        activeSplashAudio.pause();
        activeSplashAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    activeSplashAudio = audio;
    isDismissedRef.current = false;

    const handlePlay = () => {
      if (isDismissedRef.current) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
        return;
      }
      setAwaitingGesture(false);
      setIsPlaying(true);
      setAudioError(null);
    };
    const handlePause = () => {
      setIsPlaying(false);
    };
    const handleEnded = () => {
      playInFlightRef.current = false;
      setIsPlaying(false);
    };
    const handleError = () => {
      playInFlightRef.current = false;
      setIsPlaying(false);
      // Do not show a noisy error banner during blocked autoplay; keep tap-to-play ready
      setAwaitingGesture(true);
    };
    const handleLeavePage = () => {
      if (document.hidden) {
        stopRecitation();
      }
    };

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    window.addEventListener("pagehide", stopRecitation);
    document.addEventListener("visibilitychange", handleLeavePage);

    // Attempt autoplay strictly once (avoid duplicate triggers on rapid remount)
    const now = Date.now();
    if (
      now - lastAutoPlayTimestamp > 1200 &&
      audio.paused &&
      !playInFlightRef.current
    ) {
      lastAutoPlayTimestamp = now;
      startRecitation(false);
    } else if (audio.paused) {
      setAwaitingGesture(true);
    }

    return () => {
      unregisterStopper();
      stopRecitation();
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      window.removeEventListener("pagehide", stopRecitation);
      document.removeEventListener("visibilitychange", handleLeavePage);
    };
  }, [stopRecitation, startRecitation]);

  // One-time tap-anywhere listener on SplashScreen when iOS blocks initial autoplay
  useEffect(() => {
    if (!awaitingGesture) return;
    const container = mainRef.current;
    if (!container) return;

    let consumed = false;

    const detach = () => {
      container.removeEventListener("touchstart", handleFirstGesture);
      container.removeEventListener("click", handleFirstGesture);
    };

    const handleFirstGesture = (event: Event) => {
      if (consumed || isDismissedRef.current) {
        detach();
        return;
      }

      const target = event.target as HTMLElement | null;
      // Do not hijack taps on interactive buttons («ابدأ», «البدع», «أوضاع القراءة», «استمع للآية»)
      if (target?.closest("button, a, [data-splash-ignore-gesture]")) {
        return;
      }

      consumed = true;
      detach();
      setAwaitingGesture(false);
      startRecitation(true);
    };

    container.addEventListener("touchstart", handleFirstGesture, {
      passive: true,
    });
    container.addEventListener("click", handleFirstGesture);

    return () => {
      detach();
    };
  }, [awaitingGesture, startRecitation]);

  const handleToggleAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    setAwaitingGesture(false);
    setAudioError(null);

    // Explicit manual toggle: if currently playing or starting, pause & reset cleanly
    if (!audio.paused || playInFlightRef.current) {
      playTokenRef.current += 1;
      playInFlightRef.current = false;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
      setIsPlaying(false);
      return;
    }

    // Trigger play() synchronously inside user onClick for iOS Safari
    startRecitation(true);
  }, [startRecitation]);

  const handleEnter = useCallback(() => {
    stopRecitation();
    onEnter();
  }, [stopRecitation, onEnter]);

  const handleEnterBidah = useCallback(() => {
    stopRecitation();
    onEnterBidah();
  }, [stopRecitation, onEnterBidah]);

  return (
    <main
      ref={mainRef}
      className="safe-top safe-bottom relative flex min-h-[100dvh] w-full flex-col items-center justify-between overflow-x-hidden bg-[var(--bg-header)] px-5 py-6 text-[var(--text-primary)] sm:px-6 sm:py-10"
    >
      {/* Single declarative <audio> element with preload="auto", playsInline & webkit-playsinline */}
      <audio
        ref={audioRef}
        src={SPLASH_VERSE_AUDIO_URL}
        preload="auto"
        playsInline
        {...({ "webkit-playsinline": "true" } as Record<string, string>)}
      />

      {/* Quick Reading Mode button at top corner */}
      <div className="safe-top absolute top-4 end-4 z-20 sm:top-6 sm:end-6">
        <button
          type="button"
          onClick={onOpenReadingSettings}
          aria-label="أوضاع القراءة المريحة للعين"
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-alt)]"
        >
          {readingTheme === "night" ? (
            <Moon className="h-4 w-4" aria-hidden="true" />
          ) : readingTheme === "sepia" ? (
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Sun className="h-4 w-4" aria-hidden="true" />
          )}
          <span>أوضاع القراءة</span>
        </button>
      </div>

      {/* Decorative geometric corners strictly isolated from pointer events */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      >
        <svg
          className="absolute top-0 start-0 h-40 w-40 text-[var(--accent-gold)] opacity-[0.12] sm:h-64 sm:w-64"
          viewBox="0 0 240 240"
          fill="none"
        >
          <g stroke="currentColor" strokeWidth="1">
            <rect x="28" y="28" width="96" height="96" />
            <rect
              x="28"
              y="28"
              width="96"
              height="96"
              transform="rotate(45 76 76)"
            />
            <circle cx="76" cy="76" r="28" />
          </g>
        </svg>

        <svg
          className="absolute bottom-0 end-0 h-40 w-40 text-[var(--accent-primary)] opacity-[0.10] sm:h-64 sm:w-64"
          viewBox="0 0 240 240"
          fill="none"
        >
          <g stroke="currentColor" strokeWidth="1">
            <rect x="116" y="116" width="96" height="96" />
            <rect
              x="116"
              y="116"
              width="96"
              height="96"
              transform="rotate(45 164 164)"
            />
            <circle cx="164" cy="164" r="28" />
          </g>
        </svg>
      </div>

      {/* Stable editorial centerpiece */}
      <div className="relative z-10 my-auto w-full max-w-2xl pt-8 text-center sm:pt-4">
        {/* Official Green Multi-Page Book + Golden Rays + Pink Heart Emblem */}
        <div className="mb-4 flex items-center justify-center sm:mb-6">
          <AppLogo
            className="h-16 w-16 drop-shadow-[0_6px_18px_rgba(212,175,55,0.22)] sm:h-24 sm:w-24"
            decorative={false}
          />
        </div>

        {/* Hairline ornament above verse */}
        <div className="mx-auto mb-4 flex max-w-xs items-center gap-4 sm:mb-6">
          <span className="h-px flex-1 bg-[var(--border-subtle)]" />
          <span className="text-xs font-medium text-[var(--accent-gold)]">
            بسم الله الرحمن الرحيم
          </span>
          <span className="h-px flex-1 bg-[var(--border-subtle)]" />
        </div>

        {/* Quranic Verse in authentic Amiri calligraphy */}
        <blockquote className="mb-3.5">
          <p className="font-quran text-[1.6rem] font-bold text-[var(--text-primary)] sm:text-4xl md:text-[2.75rem]">
            ﴿وَاسْأَلُوا أَهْلَ الذِّكْرِ إِن كُنتُمْ لَا تَعْلَمُونَ﴾
          </p>
          <footer className="mt-2.5 text-xs text-[var(--text-muted)] sm:text-sm">
            <span>سورة النحل</span>
            <span className="mx-2 text-[var(--accent-gold)]" aria-hidden="true">
              ·
            </span>
            <span>الآية ٤٣</span>
            <span className="mx-2 text-[var(--accent-gold)]" aria-hidden="true">
              ·
            </span>
            <span>بصوت الشيخ ماهر المعيقلي</span>
          </footer>
        </blockquote>

        {/* Prominent, single-click iOS-safe Play/Pause toggle with gentle golden glow when awaiting first touch */}
        <div className="mt-4 flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={handleToggleAudio}
            aria-pressed={isPlaying}
            className={`inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border px-6 py-2 text-sm font-semibold transition-all whitespace-nowrap ${
              isPlaying
                ? "border-[var(--accent-danger)] bg-[var(--accent-danger)] text-white hover:bg-[var(--accent-danger-hover)]"
                : awaitingGesture
                  ? "animate-pulse border-[#E5C158] bg-[#0C263B] text-[#E5C158] shadow-[0_0_22px_rgba(212,175,55,0.42)] ring-2 ring-[#D4AF37]/45 hover:bg-[#10304B]"
                  : "border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--accent-primary)] hover:bg-[var(--bg-surface-alt)]"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>إيقاف التلاوة</span>
              </>
            ) : awaitingGesture ? (
              <>
                <Volume2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                <span>🔊 اضغط لسماع الآية</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>🔊 استمع للآية</span>
              </>
            )}
          </button>

          {awaitingGesture && !isPlaying && (
            <p className="mt-2 text-xs font-medium text-[#E5C158]/85">
              المس الشاشة لتشغيل صوت الآية
            </p>
          )}

          {audioError && !awaitingGesture && (
            <p role="alert" className="mt-2 text-xs text-[var(--accent-danger)]">
              {audioError}
            </p>
          )}
        </div>

        {/* Hairline divider */}
        <div className="mx-auto my-4 h-px w-28 bg-[var(--border-subtle)] sm:my-6" />

        {/* App Identity & Serene Purpose */}
        <h1 className="editorial-headline text-2xl font-bold text-[var(--accent-primary)] sm:text-3xl">
          ارح عقلك واستفتي قلبك
        </h1>

        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
          موسوعة ميسّرة تعرض آراء المذاهب الأربعة المعتبرة — الحنفي والمالكي
          والشافعي والحنبلي — في المسائل الخلافية مع الدليل الأساسي، لتوضيح أن
          اختلاف الفقهاء سعة ورحمة.
        </p>

        {/* Primary Enter CTA + Prominent Dedicated Bid'ah Section Entry */}
        <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:mt-7 sm:flex-row">
          <button
            type="button"
            onClick={handleEnter}
            className="inline-flex min-h-[48px] w-full max-w-xs cursor-pointer items-center justify-center gap-3 rounded-xl bg-[var(--accent-primary)] px-10 py-2.5 text-base font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap sm:w-auto"
          >
            <span>ابدأ</span>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleEnterBidah}
            className="inline-flex min-h-[48px] w-full max-w-xs cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#D4AF37]/80 bg-gradient-to-l from-[#0B2D38] via-[#0B2239] to-[#0D303A] px-5 py-2.5 text-sm font-bold text-[#E5C158] shadow-[0_4px_16px_rgba(0,0,0,0.3)] transition-all hover:border-[#E5C158] hover:brightness-110 whitespace-nowrap sm:w-auto"
          >
            <Shield
              className="h-4 w-4 shrink-0 text-[#D4AF37]"
              aria-hidden="true"
            />
            <span>البدع في عصرنا اليوم</span>
            {bidahCount > 0 && (
              <span className="rounded-md border border-[#D4AF37]/45 bg-[#081B2E]/75 px-2 py-0.5 text-[11px] font-bold text-[#E5C158] tabular-nums">
                {toArabicNumber(bidahCount)}
              </span>
            )}
          </button>
        </div>

        <p className="mt-4 text-xs text-[var(--text-muted)]">
          الحنفي · المالكي · الشافعي · الحنبلي
        </p>
      </div>

      {/* Immediate Golden Dedication Signature at bottom of Splash Screen */}
      <footer
        aria-label="الإهداء"
        className="relative z-10 mt-5 w-full max-w-xl border-t border-[var(--accent-gold)]/25 pt-3.5 text-center"
      >
        <p className="font-amiri text-[13px] font-bold leading-relaxed tracking-wide text-[var(--accent-gold-text)] sm:text-sm">
          <span className="text-[var(--accent-gold)]" aria-hidden="true">
            ❖{" "}
          </span>
          فكرة وإعداد: د/ محمد حسن
          <span className="mx-1.5 text-[var(--accent-gold)]" aria-hidden="true">
            •
          </span>
          صدقة جارية بإذن الله
          <span className="text-[var(--accent-gold)]" aria-hidden="true">
            {" "}
            ❖
          </span>
        </p>
        <p className="mt-1 text-[11px] font-medium tracking-wide text-[#E5C158]/75">
          {APP_VERSION_LABEL}
        </p>
      </footer>
    </main>
  );
}
