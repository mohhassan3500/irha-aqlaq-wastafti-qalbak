/**
 * Single App-Wide Audio Manager
 * Ensures strictly one audio playback at a time (including stopping the splash verse)
 * and caches generated Neural TTS MP3 Object URLs in memory by (voice + text).
 */

const MAX_CACHE_ENTRIES = 100;

let sharedAudioElement: HTMLAudioElement | null = null;
const objectUrlCache = new Map<string, string>();
const externalStoppers = new Set<() => void>();

export function getSharedAudioElement(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioElement) {
    const el = new Audio();
    el.setAttribute("playsinline", "true");
    el.preload = "auto";
    sharedAudioElement = el;
  }
  return sharedAudioElement;
}

export function registerExternalAudioStopper(stopper: () => void): () => void {
  externalStoppers.add(stopper);
  return () => {
    externalStoppers.delete(stopper);
  };
}

export function stopExternalAudioSources(): void {
  for (const stopper of externalStoppers) {
    try {
      stopper();
    } catch {
      // Ignore cleanup errors from detached elements
    }
  }
}

export function stopSharedAudioElement(): void {
  if (sharedAudioElement) {
    sharedAudioElement.onplaying = null;
    sharedAudioElement.onended = null;
    sharedAudioElement.onerror = null;
    try {
      sharedAudioElement.pause();
      sharedAudioElement.currentTime = 0;
    } catch {
      // Ignore pause/seek errors on unready media
    }
  }

  if (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined"
  ) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech cancellation errors
    }
  }
}

export function stopAllManagedAudio(): void {
  stopExternalAudioSources();
  stopSharedAudioElement();
}

export function buildTtsCacheKey(voice: string, text: string): string {
  return `${voice}::${text}`;
}

export function getCachedAudioUrl(key: string): string | undefined {
  const existing = objectUrlCache.get(key);
  if (existing) {
    // Refresh insertion order (LRU)
    objectUrlCache.delete(key);
    objectUrlCache.set(key, existing);
  }
  return existing;
}

export function setCachedAudioUrl(key: string, objectUrl: string): void {
  if (objectUrlCache.has(key)) {
    const prev = objectUrlCache.get(key);
    if (prev && prev !== objectUrl) {
      URL.revokeObjectURL(prev);
    }
    objectUrlCache.delete(key);
  }

  objectUrlCache.set(key, objectUrl);

  if (objectUrlCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = objectUrlCache.keys().next().value;
    if (oldestKey !== undefined) {
      const oldestUrl = objectUrlCache.get(oldestKey);
      if (oldestUrl) {
        URL.revokeObjectURL(oldestUrl);
      }
      objectUrlCache.delete(oldestKey);
    }
  }
}

export function applySharedPlaybackRate(rate: number): void {
  if (sharedAudioElement) {
    try {
      sharedAudioElement.playbackRate = rate;
    } catch {
      // Ignore unsupported rate values
    }
  }
}
