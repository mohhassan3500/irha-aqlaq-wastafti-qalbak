import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookMarked,
  BookOpen,
  Check,
  FileAudio,
  Loader2,
  Scale,
  ScrollText,
  Square,
  Volume2,
} from "lucide-react";
import type { ReadingTheme } from "../hooks/useReadingPreferences.ts";
import type {
  AudioPlaybackState,
  MadhabKey,
  MadhabOpinion,
} from "../types/fiqh.ts";
import {
  buildOpinionReadingText,
  copyTextToClipboard,
  formatSingleOpinionAudioExport,
} from "../utils/audioExport.ts";
import {
  getMadhabVisuals,
  type MadhabVisualIdentity,
} from "../utils/issueThemes.ts";
import { HighlightText } from "./HighlightText.tsx";

interface MadhabCardProps {
  issueId: string;
  issueTitle: string;
  opinion: MadhabOpinion;
  indexNumber: number;
  readingTheme: ReadingTheme;
  highlightQuery?: string;
  isActiveCard: boolean;
  audioStatus: AudioPlaybackState;
  audioError: string | null;
  onPlayOpinionAudio: (
    issueId: string,
    madhhab: MadhabKey,
    text: string,
    audioUrl?: string | null
  ) => void;
  onStopAudio: () => void;
}

function MadhabIcon({
  iconName,
  color,
}: {
  iconName: MadhabVisualIdentity["iconName"];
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
    case "bookMarked":
      return <BookMarked {...props} />;
    case "scrollText":
      return <ScrollText {...props} />;
    default:
      return <BookOpen {...props} />;
  }
}

export function MadhabCard({
  issueId,
  issueTitle,
  opinion,
  readingTheme,
  highlightQuery = "",
  isActiveCard,
  audioStatus,
  audioError,
  onPlayOpinionAudio,
  onStopAudio,
}: MadhabCardProps) {
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const cardId = `${issueId}:${opinion.madhabKey}`;
  const isLoadingAudio = isActiveCard && audioStatus === "loading";
  const isPlaying = isActiveCard && audioStatus === "playing";
  const hasError =
    isActiveCard && audioStatus === "error" && Boolean(audioError);

  const visual = getMadhabVisuals(opinion.madhabKey, readingTheme);
  const textToRead = buildOpinionReadingText(opinion);

  const handleCopyVoiceScript = useCallback(async () => {
    const exportText = formatSingleOpinionAudioExport(
      issueId,
      issueTitle,
      opinion
    );
    const copied = await copyTextToClipboard(exportText);
    if (copied) {
      setCopiedScript(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedScript(false);
      }, 2200);
    }
  }, [issueId, issueTitle, opinion]);

  return (
    <section
      aria-labelledby={`madhab-heading-${cardId}`}
      style={{
        borderColor:
          isPlaying || isLoadingAudio ? visual.accentColor : visual.cardBorder,
      }}
      className="flex h-full flex-col justify-between overflow-hidden rounded-xl border bg-[var(--bg-surface)] transition-colors"
    >
      {/* Top colored identity strip for each of the four madhabs */}
      <div
        style={{
          backgroundColor: visual.badgeBg,
          borderBottomColor: visual.badgeBorder,
        }}
        className="flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-3 sm:px-5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            style={{
              borderColor: visual.badgeBorder,
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-[var(--bg-surface)]"
          >
            <MadhabIcon
              iconName={visual.iconName}
              color={visual.accentColor}
            />
          </span>
          <div className="min-w-0">
            <h3
              id={`madhab-heading-${cardId}`}
              style={{ color: visual.badgeText }}
              className="editorial-headline text-lg font-bold leading-tight sm:text-xl"
            >
              {opinion.madhabName}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {opinion.imamName}
            </p>
          </div>
        </div>

        {/* Always-visible, iOS-safe Listen button with loading + stop states */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (isPlaying || isLoadingAudio) {
              onStopAudio();
            } else {
              onPlayOpinionAudio(
                issueId,
                opinion.madhabKey,
                textToRead,
                opinion.audioUrl
              );
            }
          }}
          aria-pressed={isPlaying || isLoadingAudio}
          aria-label={
            isPlaying
              ? `إيقاف قراءة ${opinion.madhabName}`
              : isLoadingAudio
                ? `جارٍ تحميل صوت ${opinion.madhabName}`
                : `استمع لرأي ${opinion.madhabName} والدليل`
          }
          style={
            isPlaying
              ? {
                  backgroundColor: "var(--accent-danger)",
                  color: "#FAF6F2",
                }
              : {
                  backgroundColor: visual.buttonBg,
                  color: visual.buttonText,
                }
          }
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 sm:text-sm"
        >
          {isLoadingAudio ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>⏳ جاري تجهيز الصوت...</span>
            </>
          ) : isPlaying ? (
            <>
              <Square
                className="h-3.5 w-3.5 fill-current"
                aria-hidden="true"
              />
              <span>⏹️ إيقاف</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>🔊 استمع</span>
            </>
          )}
        </button>
      </div>

      {/* Manuscript Body: Ruling + Ornamental Divider + Evidence */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <p
            style={{ color: visual.accentColor }}
            className="reading-ruling font-bold"
          >
            <HighlightText text={opinion.rulingSummary} query={highlightQuery} />
          </p>

          <p className="reading-body mt-2.5 text-[var(--text-body)]">
            <HighlightText text={opinion.explanation} query={highlightQuery} />
          </p>
        </div>

        {/* Ornamental Islamic separator (❖) between Opinion and Evidence */}
        <div className="mt-5">
          <div className="mb-3.5 flex items-center gap-3" aria-hidden="true">
            <span
              style={{ backgroundColor: visual.dividerColor }}
              className="h-px flex-1"
            />
            <span
              style={{ color: visual.accentColor }}
              className="text-xs leading-none"
            >
              ❖
            </span>
            <span
              style={{ backgroundColor: visual.dividerColor }}
              className="h-px flex-1"
            />
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] px-3.5 py-3">
            <h4 className="text-xs font-bold text-[var(--accent-gold)]">
              ❖ الدليل الأساسي
            </h4>
            <p className="reading-evidence mt-1.5 text-[var(--text-body)]">
              <HighlightText text={opinion.evidenceText} query={highlightQuery} />
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-divider)] pt-2">
              <p className="text-xs text-[var(--text-muted)]">
                المصدر: {opinion.evidenceSource}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleCopyVoiceScript();
                }}
                title="نسخ اسم ملف MP3 المقترح ونص القراءة الصوتية لهذا المذهب"
                className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  copiedScript
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                }`}
              >
                {copiedScript ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <FileAudio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>نسخ نص القراءة الصوتية</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {hasError && (
          <p
            role="alert"
            className="mt-3.5 rounded-lg border border-[var(--accent-danger-border)] bg-[var(--accent-danger-bg)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--accent-danger)]"
          >
            {audioError}
          </p>
        )}
      </div>
    </section>
  );
}
