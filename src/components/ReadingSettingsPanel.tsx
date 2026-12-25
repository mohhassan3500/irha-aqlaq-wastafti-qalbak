import { BookOpen, Home, Moon, RotateCcw, Sun, Volume2, X } from "lucide-react";
import {
  AUDIO_SPEED_OPTIONS,
  TTS_VOICE_OPTIONS,
  type AudioSpeed,
  type LineSpacing,
  type ReadingPreferences,
  type ReadingTheme,
  type TtsVoiceId,
} from "../hooks/useReadingPreferences.ts";
import { toArabicNumber } from "../utils/issueThemes.ts";

interface ReadingSettingsPanelProps {
  isOpen: boolean;
  preferences: ReadingPreferences;
  canIncreaseFont: boolean;
  canDecreaseFont: boolean;
  onSelectTheme: (theme: ReadingTheme) => void;
  onSelectLineSpacing: (spacing: LineSpacing) => void;
  onSelectTtsVoice: (voice: TtsVoiceId) => void;
  onSelectAudioSpeed: (speed: AudioSpeed) => void;
  onIncreaseFont: () => void;
  onDecreaseFont: () => void;
  onReset: () => void;
  onGoHome?: () => void;
  onClose: () => void;
}

const THEME_OPTIONS: {
  id: ReadingTheme;
  label: string;
  subtitle: string;
  swatchBg: string;
  swatchBorder: string;
  swatchText: string;
  icon: "sun" | "book" | "moon";
}[] = [
  {
    id: "night",
    label: "ملكي ليلي",
    subtitle: "أزرق وذهبي (افتراضي)",
    swatchBg: "#0A1F33",
    swatchBorder: "#D4AF37",
    swatchText: "#E5C158",
    icon: "moon",
  },
  {
    id: "sepia",
    label: "ورقي مريح",
    subtitle: "ورق دافئ للفتاوى",
    swatchBg: "#F4ECD8",
    swatchBorder: "#C5B286",
    swatchText: "#2F2418",
    icon: "book",
  },
  {
    id: "light",
    label: "نهاري قياسي",
    subtitle: "صفحة بيضاء واضحة",
    swatchBg: "#FBF8F3",
    swatchBorder: "#D8CCB4",
    swatchText: "#1E1B18",
    icon: "sun",
  },
];

export function ReadingSettingsPanel({
  isOpen,
  preferences,
  canIncreaseFont,
  canDecreaseFont,
  onSelectTheme,
  onSelectLineSpacing,
  onSelectTtsVoice,
  onSelectAudioSpeed,
  onIncreaseFont,
  onDecreaseFont,
  onReset,
  onGoHome,
  onClose,
}: ReadingSettingsPanelProps) {
  if (!isOpen) return null;

  const fontPercent = Math.round(preferences.fontScale * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-settings-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--bg-overlay)] px-3 pb-3 pt-10 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-bottom max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 text-[var(--text-primary)] shadow-lg sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
          <div>
            <p className="text-xs font-bold text-[var(--accent-gold)]">
              ❖ راحة العين والقراءة
            </p>
            <h2
              id="reading-settings-title"
              className="editorial-headline mt-0.5 text-xl font-bold text-[var(--accent-primary)]"
            >
              أوضاع القراءة والخط
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق إعدادات القراءة"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Three Reading Themes for Fatwa & Issue Book Cards */}
        <div className="mt-4">
          <p className="mb-2.5 text-xs font-semibold text-[var(--text-muted)]">
            وضع ألوان بطاقات المسائل والفتاوى
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {THEME_OPTIONS.map((option) => {
              const isSelected = preferences.theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSelectTheme(option.id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[86px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2.5 text-center transition-colors ${
                    isSelected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span
                    style={{
                      backgroundColor: option.swatchBg,
                      borderColor: option.swatchBorder,
                      color: option.swatchText,
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-full border"
                  >
                    {option.icon === "sun" && (
                      <Sun className="h-4 w-4" aria-hidden="true" />
                    )}
                    {option.icon === "book" && (
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                    )}
                    {option.icon === "moon" && (
                      <Moon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {option.label}
                  </span>
                  <span className="text-[10px] leading-tight text-[var(--text-muted)]">
                    {option.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Font Size Controls (A- / A+) */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              حجم خط القراءة
            </p>
            <span className="text-xs font-bold text-[var(--accent-primary)] tabular-nums">
              {toArabicNumber(fontPercent)}٪
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onDecreaseFont}
              disabled={!canDecreaseFont}
              aria-label="تصغير حجم الخط"
              className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span dir="ltr">A-</span>
              <span>تصغير</span>
            </button>
            <button
              type="button"
              onClick={onIncreaseFont}
              disabled={!canIncreaseFont}
              aria-label="تكبير حجم الخط"
              className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] px-4 py-2 text-base font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span dir="ltr">A+</span>
              <span>تكبير</span>
            </button>
          </div>
        </div>

        {/* 3. Line Spacing Toggle (عادي / مريح) */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold text-[var(--text-muted)]">
            تباعد الأسطر
          </p>
          <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[var(--bg-tab-track)] p-1">
            {(
              [
                { value: "normal", label: "عادي" },
                { value: "relaxed", label: "مريح للعين" },
              ] as const
            ).map((opt) => {
              const active = preferences.lineSpacing === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSelectLineSpacing(opt.value)}
                  aria-pressed={active}
                  className={`min-h-[42px] cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Egyptian Neural TTS Voice & Speed Settings */}
        <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-[var(--accent-gold)]">
            <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>إعدادات القراءة الصوتية (صوت مصري طبيعي)</span>
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TTS_VOICE_OPTIONS.map((option) => {
              const isSelected = preferences.ttsVoice === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSelectTtsVoice(option.id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[54px] cursor-pointer flex-col items-start justify-center rounded-xl border-2 px-3 py-2 text-start transition-colors ${
                    isSelected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {option.label}
                  </span>
                  <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {option.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-3.5 mb-2 text-xs font-semibold text-[var(--text-muted)]">
            سرعة القراءة الصوتية
          </p>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-tab-track)] p-1">
            {AUDIO_SPEED_OPTIONS.map((opt) => {
              const active = preferences.audioSpeed === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSelectAudioSpeed(opt.value)}
                  aria-pressed={active}
                  className={`min-h-[40px] cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Typography & Contrast Preview (scoped to chosen fatwa reading theme) */}
        <div
          className="reading-scope mt-5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3"
          data-reading-theme={preferences.theme}
        >
          <p className="text-[11px] font-bold text-[var(--accent-gold)]">
            ❖ معاينة فورية لبطاقة الفتوى والخط
          </p>
          <p className="reading-body mt-1 text-[var(--text-body)]">
            اختلاف آراء الفقهاء رحمة، ولكل رأي دليله وبرهانه، وعلى المؤمن عند
            الحيرة أن يستفتي قلبه.
          </p>
        </div>

        {/* Footer actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-3.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>الوضع الافتراضي</span>
          </button>
          <div className="flex items-center gap-2">
            {onGoHome && (
              <button
                type="button"
                onClick={onGoHome}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-gold)]/55 bg-[var(--accent-gold-bg)] px-3.5 py-2 text-xs font-bold text-[var(--accent-gold-text)] transition-colors hover:border-[var(--accent-gold)]"
              >
                <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>العودة للرئيسية</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              تم
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
