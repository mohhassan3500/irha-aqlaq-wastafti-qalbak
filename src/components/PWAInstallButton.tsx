import { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall.ts";

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState<boolean>(false);

  // Hide automatically when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop native install flow
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--accent-gold)]/60 bg-[var(--accent-gold-bg)] px-4 py-2 text-xs font-bold text-[var(--accent-gold-text)] transition-colors hover:border-[var(--accent-gold)] hover:opacity-90 whitespace-nowrap"
      >
        <Download className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
        <span>تثبيت التطبيق على جهازك</span>
      </button>
    );
  }

  // iOS Safari guided Add to Home Screen flow
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--accent-gold)]/55 bg-[var(--accent-gold-bg)] px-4 py-2 text-xs font-bold text-[var(--accent-gold-text)] transition-colors hover:border-[var(--accent-gold)] whitespace-nowrap"
        >
          <Share className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
          <span>إضافة التطبيق لشاشة الآيفون</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex h-[100dvh] items-end justify-center bg-[var(--bg-overlay)] px-4 pb-4 pt-10 sm:items-center"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="safe-bottom w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 text-start text-[var(--text-primary)] shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                <h3
                  id="ios-install-title"
                  className="editorial-headline text-lg font-bold text-[var(--accent-primary)]"
                >
                  تثبيت التطبيق على الآيفون
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق إرشادات التثبيت"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--text-body)]">
                <li>
                  ١. اضغط على زر{" "}
                  <strong className="text-[var(--accent-gold-text)]">
                    المشاركة (Share)
                  </strong>{" "}
                  في شريط متصفح Safari السفلي.
                </li>
                <li>
                  ٢. مرّر للأسفل واختر{" "}
                  <strong className="text-[var(--accent-gold-text)]">
                    إضافة إلى الشاشة الرئيسية (Add to Home Screen)
                  </strong>
                  .
                </li>
                <li>
                  ٣. اضغط{" "}
                  <strong className="text-[var(--accent-gold-text)]">
                    إضافة (Add)
                  </strong>{" "}
                  ليعمل التطبيق كبرنامج مستقل وبأيقونته الخاصة.
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full cursor-pointer rounded-xl bg-[var(--accent-primary)] py-2.5 text-sm font-bold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                فهمت
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
