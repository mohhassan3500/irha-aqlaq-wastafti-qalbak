import { useCallback, useEffect, useState } from "react";

export type ReadingTheme = "light" | "sepia" | "night";
export type LineSpacing = "normal" | "relaxed";
export type TtsVoiceId = "ar-EG-ShakirNeural" | "ar-EG-SalmaNeural";
export type AudioSpeed = 0.9 | 1.0 | 1.15;

export interface ReadingPreferences {
  theme: ReadingTheme;
  fontScale: number;
  lineSpacing: LineSpacing;
  ttsVoice: TtsVoiceId;
  audioSpeed: AudioSpeed;
}

const STORAGE_KEY = "arah_aqlak_reading_prefs_v2";

export const FONT_SCALE_STEPS = [0.9, 1.0, 1.12, 1.24, 1.36] as const;

export const TTS_VOICE_OPTIONS: readonly {
  id: TtsVoiceId;
  label: string;
  subtitle: string;
}[] = [
  {
    id: "ar-EG-ShakirNeural",
    label: "صوت مصري رجالي (شاكر)",
    subtitle: "افتراضي · نبرة هادئة واضحة",
  },
  {
    id: "ar-EG-SalmaNeural",
    label: "صوت مصري نسائي (سلمى)",
    subtitle: "بديل · نبرة طبيعية مريحة",
  },
];

export const AUDIO_SPEED_OPTIONS: readonly {
  value: AudioSpeed;
  label: string;
}[] = [
  { value: 0.9, label: "أهدأ (0.9)" },
  { value: 1.0, label: "عادي (1.0)" },
  { value: 1.15, label: "أسرع قليلاً (1.15)" },
];

const DEFAULT_PREFERENCES: ReadingPreferences = {
  theme: "night",
  fontScale: 1.0,
  lineSpacing: "normal",
  ttsVoice: "ar-EG-ShakirNeural",
  audioSpeed: 1.0,
};

const ROYAL_SHELL_META_COLOR = "#081B2E";

function readStoredPreferences(): ReadingPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<ReadingPreferences>;

    const theme: ReadingTheme =
      parsed.theme === "light" ||
      parsed.theme === "sepia" ||
      parsed.theme === "night"
        ? parsed.theme
        : DEFAULT_PREFERENCES.theme;

    const lineSpacing: LineSpacing =
      parsed.lineSpacing === "normal" || parsed.lineSpacing === "relaxed"
        ? parsed.lineSpacing
        : DEFAULT_PREFERENCES.lineSpacing;

    const parsedScale =
      typeof parsed.fontScale === "number" &&
      parsed.fontScale >= FONT_SCALE_STEPS[0] &&
      parsed.fontScale <= FONT_SCALE_STEPS[FONT_SCALE_STEPS.length - 1]
        ? parsed.fontScale
        : DEFAULT_PREFERENCES.fontScale;

    const ttsVoice: TtsVoiceId =
      parsed.ttsVoice === "ar-EG-ShakirNeural" ||
      parsed.ttsVoice === "ar-EG-SalmaNeural"
        ? parsed.ttsVoice
        : DEFAULT_PREFERENCES.ttsVoice;

    const audioSpeed: AudioSpeed =
      parsed.audioSpeed === 0.9 ||
      parsed.audioSpeed === 1.0 ||
      parsed.audioSpeed === 1.15
        ? parsed.audioSpeed
        : DEFAULT_PREFERENCES.audioSpeed;

    return {
      theme,
      fontScale: parsedScale,
      lineSpacing,
      ttsVoice,
      audioSpeed,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function applyPreferencesToDocument(prefs: ReadingPreferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-reading-theme", prefs.theme);
  root.style.setProperty("--reading-font-scale", String(prefs.fontScale));
  root.style.setProperty(
    "--reading-line-height",
    prefs.lineSpacing === "relaxed" ? "2.05" : "1.72"
  );

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", ROYAL_SHELL_META_COLOR);
  }
}

export function useReadingPreferences() {
  const [preferences, setPreferences] = useState<ReadingPreferences>(() => {
    const initial = readStoredPreferences();
    applyPreferencesToDocument(initial);
    return initial;
  });

  useEffect(() => {
    applyPreferencesToDocument(preferences);
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage errors in private browsing mode
    }
  }, [preferences]);

  const setTheme = useCallback((theme: ReadingTheme) => {
    setPreferences((prev) => ({ ...prev, theme }));
  }, []);

  const setLineSpacing = useCallback((lineSpacing: LineSpacing) => {
    setPreferences((prev) => ({ ...prev, lineSpacing }));
  }, []);

  const setTtsVoice = useCallback((ttsVoice: TtsVoiceId) => {
    setPreferences((prev) => ({ ...prev, ttsVoice }));
  }, []);

  const setAudioSpeed = useCallback((audioSpeed: AudioSpeed) => {
    setPreferences((prev) => ({ ...prev, audioSpeed }));
  }, []);

  const increaseFont = useCallback(() => {
    setPreferences((prev) => {
      const next = FONT_SCALE_STEPS.find((step) => step > prev.fontScale + 0.01);
      return next ? { ...prev, fontScale: next } : prev;
    });
  }, []);

  const decreaseFont = useCallback(() => {
    setPreferences((prev) => {
      const reversed = [...FONT_SCALE_STEPS].reverse();
      const next = reversed.find((step) => step < prev.fontScale - 0.01);
      return next ? { ...prev, fontScale: next } : prev;
    });
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  const canIncreaseFont =
    preferences.fontScale < FONT_SCALE_STEPS[FONT_SCALE_STEPS.length - 1] - 0.01;
  const canDecreaseFont = preferences.fontScale > FONT_SCALE_STEPS[0] + 0.01;

  return {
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
  };
}
