import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "../hooks/useOnlineStatus.ts";

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="safe-bottom fixed bottom-3 start-3 z-40 inline-flex items-center gap-2 rounded-xl border border-[var(--accent-gold)]/60 bg-[var(--bg-header)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-gold-text)] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
      <span>وضع عدم الاتصال — تعمل المسائل المحفوظة محلياً</span>
    </div>
  );
}
