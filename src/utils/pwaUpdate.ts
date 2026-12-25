import { registerSW } from "virtual:pwa-register";
import { APP_VERSION, APP_VERSION_STORAGE_KEY } from "../config/version.ts";

export type UpdateCheckOutcome = "reloading" | "up-to-date" | "offline";

interface PwaUpdateState {
  hasPendingUpdate: boolean;
  isChecking: boolean;
}

const HTML_CACHE_NAME = "html-pages-cache";
const SW_RELOAD_GUARD_KEY = "fiqh_sw_reloaded_for_version";

let state: PwaUpdateState = {
  hasPendingUpdate: false,
  isChecking: false,
};

let initialized = false;
let registrationRef: ServiceWorkerRegistration | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

const listeners = new Set<() => void>();

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

function setState(partial: Partial<PwaUpdateState>): void {
  state = { ...state, ...partial };
  emitChange();
}

export function subscribePwaUpdate(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPwaUpdateSnapshot(): PwaUpdateState {
  return state;
}

async function clearHtmlCacheSafely(): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;
  try {
    await window.caches.delete(HTML_CACHE_NAME);
  } catch {
    // Ignore cache storage errors on restricted Safari/private sessions
  }
}

function syncStoredVersion(): void {
  if (typeof window === "undefined") return;
  try {
    const previousVersion = window.localStorage.getItem(
      APP_VERSION_STORAGE_KEY
    );
    if (previousVersion && previousVersion !== APP_VERSION) {
      // Clear cached HTML from older version so iOS PWA serves fresh markup
      void clearHtmlCacheSafely();
    }
    window.localStorage.setItem(APP_VERSION_STORAGE_KEY, APP_VERSION);
  } catch {
    // Ignore storage access errors in private browsing mode
  }
}

function reloadOnceSafely(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SW_RELOAD_GUARD_KEY, APP_VERSION);
  } catch {
    // ignore
  }
  window.location.reload();
}

export function initPwaUpdater(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  syncStoredVersion();

  const hadExistingController = Boolean(
    "serviceWorker" in navigator && navigator.serviceWorker.controller
  );

  // When a new Service Worker takes control after an update, reload once cleanly
  if ("serviceWorker" in navigator) {
    let reloadingOnControllerChange = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadExistingController || reloadingOnControllerChange) return;
      try {
        if (window.sessionStorage.getItem(SW_RELOAD_GUARD_KEY) === APP_VERSION) {
          return;
        }
      } catch {
        // ignore
      }
      reloadingOnControllerChange = true;
      reloadOnceSafely();
    });
  }

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      setState({ hasPendingUpdate: true });
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      registrationRef = registration;

      if (registration.waiting) {
        setState({ hasPendingUpdate: true });
      }

      const checkSilently = () => {
        if (!navigator.onLine) return;
        registration.update().catch(() => {
          // Ignore transient offline/network update errors
        });
      };

      // Check immediately on app startup
      checkSilently();

      // Re-check whenever user returns to the standalone iOS PWA from background
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          checkSilently();
        }
      });
    },
    onRegisterError() {
      // Keep app fully operational even if SW registration fails in restricted contexts
    },
  });
}

export async function applyAppUpdate(): Promise<void> {
  setState({ isChecking: true, hasPendingUpdate: false });
  await clearHtmlCacheSafely();

  try {
    if (updateSWFn) {
      await updateSWFn(true);
      // Fallback reload in case waiting SW had already activated silently
      window.setTimeout(() => {
        reloadOnceSafely();
      }, 650);
      return;
    }
  } catch {
    // Fall through to clean reload
  }

  reloadOnceSafely();
}

export async function checkForAppUpdate(): Promise<UpdateCheckOutcome> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "offline";
  }

  if (state.hasPendingUpdate) {
    await applyAppUpdate();
    return "reloading";
  }

  setState({ isChecking: true });

  try {
    let reg = registrationRef;
    if (!reg && "serviceWorker" in navigator) {
      reg = (await navigator.serviceWorker.getRegistration()) ?? null;
      registrationRef = reg;
    }

    if (reg) {
      await reg.update();

      if (reg.waiting) {
        await applyAppUpdate();
        return "reloading";
      }

      if (reg.installing) {
        const installingWorker = reg.installing;
        const becameWaiting = await new Promise<boolean>((resolve) => {
          const timeoutId = window.setTimeout(() => resolve(false), 3500);
          installingWorker.addEventListener("statechange", () => {
            if (installingWorker.state === "installed") {
              window.clearTimeout(timeoutId);
              resolve(Boolean(reg?.waiting));
            } else if (installingWorker.state === "redundant") {
              window.clearTimeout(timeoutId);
              resolve(false);
            }
          });
        });

        if (becameWaiting) {
          await applyAppUpdate();
          return "reloading";
        }
      }
    }

    return "up-to-date";
  } catch {
    return "up-to-date";
  } finally {
    setState({ isChecking: false });
  }
}

export async function forceRefreshApp(): Promise<void> {
  setState({ isChecking: true });
  await clearHtmlCacheSafely();
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(SW_RELOAD_GUARD_KEY);
    } catch {
      // ignore
    }
    window.location.reload();
  }
}
