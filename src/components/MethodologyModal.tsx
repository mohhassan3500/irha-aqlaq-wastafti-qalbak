import { useCallback, useEffect, useRef, useState } from "react";
import { Check, FileAudio, Home, X } from "lucide-react";
import type { FiqhIssue } from "../types/fiqh.ts";
import {
  copyTextToClipboard,
  formatAllIssuesAudioExport,
} from "../utils/audioExport.ts";
import { toArabicNumber } from "../utils/issueThemes.ts";

export const METHODOLOGY_STATEMENT =
  "اختلاف آراء الفقهاء رحمة، ولكل رأي دليله وبرهانه. هذا التطبيق للعرض العلمي المبسط ولا يُلزم أحداً برأي بعينه، وعلى المؤمن عند الحيرة أن يستفتي قلبه ويعمل بأي رأي منها ما لم يلزم قانون الدولة أو جهة الفتوى الرسمية بخلافه، وليس معنى اتباع المذاهب الأربعة اختيار الأيسر منها على سبيل التشهي.";

interface MethodologyModalProps {
  isOpen: boolean;
  sourceLabel: string;
  issues: FiqhIssue[];
  onGoHome: () => void;
  onClose: () => void;
  onRevisitSplash: () => void;
}

export function MethodologyModal({
  isOpen,
  sourceLabel,
  issues,
  onGoHome,
  onClose,
  onRevisitSplash,
}: MethodologyModalProps) {
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyAllAudioScripts = useCallback(async () => {
    const manifest = formatAllIssuesAudioExport(issues);
    const copied = await copyTextToClipboard(manifest);
    if (copied) {
      setCopiedAll(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopiedAll(false);
      }, 2800);
    }
  }, [issues]);

  if (!isOpen) return null;

  const totalOpinions = issues.reduce(
    (sum, item) => sum + item.opinions.length,
    0
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="methodology-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-overlay)] px-4 py-6"
      onClick={onClose}
    >
      <div
        className="safe-bottom max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p className="text-xs font-bold text-[var(--accent-gold)]">
              ❖ المنهج والتنبيه الشرعي
            </p>
            <h2
              id="methodology-title"
              className="editorial-headline mt-1 text-2xl font-bold text-[var(--accent-primary)]"
            >
              ارح عقلك واستفتي قلبك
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
              aria-label="إغلاق نافذة المنهج والتنبيه"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {/* Exact Verbatim Statement */}
          <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-4 sm:p-5">
            <p className="reading-body font-medium text-[var(--text-primary)]">
              «{METHODOLOGY_STATEMENT}»
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            يعرض هذا التطبيق أقوال المذاهب الأربعة المتبوعة (الحنفي، المالكي،
            الشافعي، الحنبلي) بإيجاز وأمانة علمية مع الدليل الأساسي لكل رأي،
            لتقريب الفهم وتخفيف حدة الخلاف.
          </p>

          {/* Dedicated Dedication Section */}
          <section
            aria-labelledby="dedication-heading"
            className="rounded-xl border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-bg)] px-4 py-4 text-center"
          >
            <div className="mb-2 flex items-center justify-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-px w-10 bg-gradient-to-l from-[var(--accent-gold)]/55 to-transparent"
              />
              <h3
                id="dedication-heading"
                className="text-xs font-bold text-[var(--accent-gold-text)]"
              >
                ❖ الإهداء ❖
              </h3>
              <span
                aria-hidden="true"
                className="h-px w-10 bg-gradient-to-r from-[var(--accent-gold)]/55 to-transparent"
              />
            </div>
            <p className="font-amiri text-base font-bold text-[var(--accent-gold-text)]">
              فكرة وإعداد: د/ محمد حسن
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--accent-gold)]/90">
              صدقة جارية بإذن الله
            </p>
          </section>

          {/* Audio Script Export Utility for Future MP3 Batch Generation */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] p-4">
            <p className="text-xs font-bold text-[var(--accent-primary)]">
              ❖ تصدير نصوص القراءة الصوتية (لتوليد ملفات MP3)
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              يمكنك نسخ أسماء الملفات المقترحة بصيغة{" "}
              <code
                dir="ltr"
                className="rounded bg-[var(--bg-surface-alt)] px-1.5 py-0.5 text-[11px] text-[var(--text-primary)]"
              >
                /audio/issueId-madhhab.mp3
              </code>{" "}
              مع نصوص جميع الآراء والأدلة ({toArabicNumber(issues.length)} مسألة ·{" "}
              {toArabicNumber(totalOpinions)} مقطعاً صوتياً) لتجهيز ملفات MP3
              مستقبلاً.
            </p>
            <button
              type="button"
              onClick={() => void handleCopyAllAudioScripts()}
              className={`mt-3 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                copiedAll
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--accent-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-alt)]"
              }`}
            >
              {copiedAll ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>تم نسخ جميع نصوص القراءة الصوتية</span>
                </>
              ) : (
                <>
                  <FileAudio className="h-4 w-4" aria-hidden="true" />
                  <span>نسخ نص القراءة الصوتية لجميع المسائل</span>
                </>
              )}
            </button>
          </div>

          {sourceLabel && (
            <p className="border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
              مصدر البيانات: {sourceLabel}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onRevisitSplash();
            }}
            className="min-h-[44px] cursor-pointer text-xs font-medium text-[var(--accent-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-[var(--accent-primary)] sm:text-sm"
          >
            الشاشة الافتتاحية
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-bold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>العودة للرئيسية</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface-soft)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-gold)] hover:text-[var(--accent-gold-text)]"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
