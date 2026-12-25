import { Mic, Search, Square, X } from "lucide-react";
import { VOICE_UNSUPPORTED_MESSAGE } from "../hooks/useVoiceInput.ts";
import type { VoiceSearchState } from "../types/fiqh.ts";
import { toArabicNumber } from "../utils/issueThemes.ts";

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  isVoiceSupported: boolean;
  voiceState: VoiceSearchState;
  interimTranscript: string;
  voiceError: string | null;
  resultsCount: number;
  totalCount: number;
  onToggleVoice: () => void;
  onStopVoice: () => void;
  onClearVoiceError: () => void;
  quickSuggestions: string[];
  placeholder?: string;
  inputId?: string;
}

export function SearchBar({
  query,
  onQueryChange,
  isVoiceSupported,
  voiceState,
  interimTranscript,
  voiceError,
  resultsCount,
  totalCount,
  onToggleVoice,
  onStopVoice,
  onClearVoiceError,
  quickSuggestions,
  placeholder,
  inputId,
}: SearchBarProps) {
  const isListening = voiceState === "listening";
  const isSearching = voiceState === "searching";
  const hasQuery = query.trim().length > 0;

  return (
    <div className="w-full">
      {/* Mobile-first side-by-side search field (>=16px font to prevent iOS Safari zoom) + mic button */}
      <div className="flex flex-row items-center gap-2 sm:gap-2.5">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 start-3.5 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)] sm:start-4"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => {
              onQueryChange(e.target.value);
              if (voiceError) onClearVoiceError();
            }}
            placeholder={
              isListening
                ? "تحدث الآن..."
                : (placeholder ??
                  "ابحث عن مسألة فقهية... مثل: البنوك، المصافحة، الشراب")
            }
            aria-label={placeholder ?? "ابحث عن مسألة فقهية"}
            className="min-h-[52px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] ps-11 pe-10 text-[16px] leading-normal text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 transition-colors focus:border-[var(--accent-primary)] focus:outline-none sm:min-h-[54px] sm:ps-12 sm:pe-11"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                if (voiceError) onClearVoiceError();
              }}
              aria-label="مسح عبارة البحث"
              className="absolute top-1/2 end-2.5 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Hide mic button gracefully when browser does not support SpeechRecognition */}
        {isVoiceSupported && (
          <button
            type="button"
            onClick={onToggleVoice}
            aria-pressed={isListening}
            aria-label={
              isListening
                ? "إيقاف البحث الصوتي"
                : "ابدأ البحث الصوتي باللهجة المصرية"
            }
            className={`inline-flex min-h-[52px] min-w-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 sm:min-h-[54px] sm:px-5 ${
              isListening
                ? "bg-[var(--accent-danger)] text-white hover:bg-[var(--accent-danger-hover)]"
                : "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)]"
            }`}
          >
            {isListening ? (
              <>
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>إيقاف</span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="hidden sm:inline">🎤 بحث صوتي</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Clear Live Voice Status Row (Listening / Searching + Manual Stop + Interim Text) */}
      {(isListening || isSearching) && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-soft)] px-3.5 py-2.5 text-start"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[var(--accent-primary)]">
              {isListening ? "🎙️ جاري الاستماع..." : "🔎 جاري البحث..."}
            </span>
            {isListening && (
              <button
                type="button"
                onClick={onStopVoice}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-danger-border)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-danger)] transition-colors hover:bg-[var(--accent-danger)] hover:text-white"
              >
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>إيقاف الاستماع</span>
              </button>
            )}
          </div>

          {isListening && interimTranscript && (
            <p className="mt-1.5 text-sm italic text-[var(--text-muted)]">
              «{interimTranscript}»
            </p>
          )}
        </div>
      )}

      {/* Fallback notice when SpeechRecognition is unsupported */}
      {!isVoiceSupported && (
        <p className="mt-2.5 text-xs text-[var(--text-muted)]">
          {VOICE_UNSUPPORTED_MESSAGE}
        </p>
      )}

      {/* Friendly Arabic error feedback (permission denied, no speech, etc.) */}
      {voiceError && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-[var(--accent-danger-border)] bg-[var(--accent-danger-bg)] px-3.5 py-2 text-sm text-[var(--accent-danger)]"
        >
          {voiceError}
        </p>
      )}

      {/* Live Search Result Count Indicator */}
      {hasQuery && !isListening && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2.5 text-xs font-medium text-[var(--accent-primary)]"
        >
          {resultsCount > 0
            ? `🔎 تم العثور على ${toArabicNumber(resultsCount)} من أصل ${toArabicNumber(totalCount)} مسألة مطابقة لعبارة «${query.trim()}»`
            : `لا توجد نتائج مطابقة لعبارة «${query.trim()}»`}
        </p>
      )}

      {/* Quick suggestions as clean unboxed typographic links */}
      {!query && !isListening && quickSuggestions.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[var(--text-muted)]">
          <span className="font-medium text-[var(--text-primary)]/85">
            مسائل شائعة:
          </span>
          {quickSuggestions.map((suggestion, index) => (
            <span key={suggestion} className="inline-flex items-center gap-3">
              {index > 0 && (
                <span aria-hidden="true" className="text-[var(--accent-gold)]/75">
                  ·
                </span>
              )}
              <button
                type="button"
                onClick={() => onQueryChange(suggestion)}
                className="cursor-pointer py-1 underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--accent-primary)] hover:decoration-[var(--accent-primary)]"
              >
                {suggestion}
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
