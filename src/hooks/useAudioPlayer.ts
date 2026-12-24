import { useCallback, useEffect, useRef, useState } from "react";
import type { AudioPlaybackState, MadhabKey } from "../types/fiqh.ts";
import { getOpinionAudioFilename } from "../utils/audioExport.ts";

// Cache missing local /audio/*.mp3 paths in memory so subsequent taps fall back to speechSynthesis instantly
const missingLocalMp3Cache = new Set<string>();

function pickPreferredArabicVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const normalized = voices.map((voice) => ({
    voice,
    lang: voice.lang.toLowerCase().replace("_", "-"),
  }));

  // 1. Prefer Egyptian Arabic (ar-EG)
  const egyptian = normalized.find(
    (v) => v.lang === "ar-eg" || v.lang.startsWith("ar-eg-")
  );
  if (egyptian) return egyptian.voice;

  // 2. Fallback to Saudi Arabic (ar-SA)
  const saudi = normalized.find(
    (v) => v.lang === "ar-sa" || v.lang.startsWith("ar-sa-")
  );
  if (saudi) return saudi.voice;

  // 3. Fallback to any available Arabic voice
  const anyArabic = normalized.find(
    (v) => v.lang === "ar" || v.lang.startsWith("ar-")
  );
  return anyArabic ? anyArabic.voice : null;
}

export function useAudioPlayer() {
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [status, setStatus] = useState<AudioPlaybackState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  // Single reusable <audio> element via ref so opinion MP3s can never overlap
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionIdRef = useRef<number>(0);

  const getOrCreateAudioElement = useCallback((): HTMLAudioElement | null => {
    if (typeof window === "undefined") return null;
    if (!audioRef.current) {
      const el = new Audio();
      el.setAttribute("playsinline", "true");
      el.preload = "auto";
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const stopAll = useCallback(() => {
    sessionIdRef.current += 1;

    if (audioRef.current) {
      const audio = audioRef.current;
      audio.onplaying = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }

    if (
      typeof window !== "undefined" &&
      typeof window.speechSynthesis !== "undefined"
    ) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    activeUtteranceRef.current = null;
    setActiveCardId(null);
    setStatus("idle");
    setErrorMessage(null);
  }, []);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.speechSynthesis === "undefined"
    ) {
      return;
    }

    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list.length > 0) {
          voicesRef.current = list;
        }
      } catch {
        // Ignore browser voice enumeration errors
      }
    };

    loadVoices();

    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    } else {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof window.speechSynthesis.removeEventListener === "function") {
        window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = null;
      }
      stopAll();
    };
  }, [stopAll]);

  const speakWithBrowserFallback = useCallback(
    (cardId: string, text: string, mySession: number) => {
      if (sessionIdRef.current !== mySession) return;

      if (
        typeof window === "undefined" ||
        typeof window.speechSynthesis === "undefined" ||
        typeof window.SpeechSynthesisUtterance === "undefined"
      ) {
        setActiveCardId(cardId);
        setStatus("error");
        setErrorMessage(
          "عذراً، القراءة الصوتية غير مدعومة على هذا المتصفح أو الجهاز حالياً."
        );
        return;
      }

      try {
        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        // ignore
      }
      activeUtteranceRef.current = null;

      let availableVoices: SpeechSynthesisVoice[] = [];
      try {
        availableVoices = window.speechSynthesis.getVoices();
      } catch {
        availableVoices = voicesRef.current;
      }
      if (availableVoices.length > 0) {
        voicesRef.current = availableVoices;
      } else {
        availableVoices = voicesRef.current;
      }

      const selectedVoice = pickPreferredArabicVoice(availableVoices);
      const utterance = new SpeechSynthesisUtterance(text);

      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.lang = selectedVoice.lang;
      } else {
        utterance.lang = "ar-EG";
      }

      utterance.rate = 0.95;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        if (sessionIdRef.current !== mySession) return;
        setActiveCardId(cardId);
        setStatus("playing");
        setErrorMessage(null);
      };

      utterance.onend = () => {
        if (
          sessionIdRef.current === mySession &&
          activeUtteranceRef.current === utterance
        ) {
          activeUtteranceRef.current = null;
          setActiveCardId(null);
          setStatus("idle");
        }
      };

      utterance.onerror = (event) => {
        if (event.error === "canceled" || event.error === "interrupted") {
          return;
        }
        if (
          sessionIdRef.current === mySession &&
          activeUtteranceRef.current === utterance
        ) {
          activeUtteranceRef.current = null;
          setActiveCardId(cardId);
          setStatus("error");
          setErrorMessage(
            "تعذّر تشغيل الصوت على هذا الجهاز. تأكد من إلغاء الوضع الصامت وتفعيل الصوت العربي في إعدادات الجهاز."
          );
        }
      };

      activeUtteranceRef.current = utterance;
      setActiveCardId(cardId);
      setStatus("playing");
      setErrorMessage(null);

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        activeUtteranceRef.current = null;
        setActiveCardId(cardId);
        setStatus("error");
        setErrorMessage(
          "عذراً، القراءة الصوتية غير مدعومة على هذا الجهاز حالياً."
        );
      }
    },
    []
  );

  /**
   * Unified opinion audio player:
   * 1. Checks opinion.audioUrl first, or local path `/audio/${issueId}-${madhhab}.mp3`.
   *    If MP3 exists and plays, streams via a single reusable <audio> element.
   * 2. If MP3 does not exist or fails to load, seamlessly falls back to browser
   *    window.speechSynthesis (preferring ar-EG, then ar-SA).
   */
  const playOpinionAudio = useCallback(
    (
      issueId: string,
      madhhab: MadhabKey,
      text: string,
      audioUrl?: string | null
    ) => {
      const cardId = `${issueId}:${madhhab}`;

      // Clicking an active loading/playing card stops playback immediately
      if (
        activeCardId === cardId &&
        (status === "playing" || status === "loading")
      ) {
        stopAll();
        return;
      }

      // Stop any prior MP3 or speechSynthesis before starting
      stopAll();
      const mySession = sessionIdRef.current;

      const explicitUrl = audioUrl && audioUrl.trim() ? audioUrl.trim() : null;
      const localMp3Path = getOpinionAudioFilename(issueId, madhhab);
      const candidateMp3Url = explicitUrl || localMp3Path;
      const isLocalCandidate = !explicitUrl;

      // If we already know this local MP3 isn't uploaded yet, speak synchronously (best for iOS Safari)
      if (isLocalCandidate && missingLocalMp3Cache.has(localMp3Path)) {
        speakWithBrowserFallback(cardId, text, mySession);
        return;
      }

      const audio = getOrCreateAudioElement();
      if (!audio) {
        speakWithBrowserFallback(cardId, text, mySession);
        return;
      }

      setActiveCardId(cardId);
      setStatus("loading");
      setErrorMessage(null);

      let fallbackTriggered = false;
      const triggerFallback = () => {
        if (fallbackTriggered || sessionIdRef.current !== mySession) return;
        fallbackTriggered = true;
        audio.onplaying = null;
        audio.onended = null;
        audio.onerror = null;
        if (isLocalCandidate) {
          missingLocalMp3Cache.add(localMp3Path);
        }
        speakWithBrowserFallback(cardId, text, mySession);
      };

      audio.onplaying = () => {
        if (sessionIdRef.current !== mySession) {
          audio.pause();
          audio.currentTime = 0;
          return;
        }
        setActiveCardId(cardId);
        setStatus("playing");
        setErrorMessage(null);
      };

      audio.onended = () => {
        if (sessionIdRef.current === mySession) {
          setActiveCardId(null);
          setStatus("idle");
        }
      };

      audio.onerror = () => {
        triggerFallback();
      };

      audio.src = candidateMp3Url;
      audio.currentTime = 0;

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          triggerFallback();
        });
      }
    },
    [
      activeCardId,
      status,
      stopAll,
      getOrCreateAudioElement,
      speakWithBrowserFallback,
    ]
  );

  return {
    activeCardId,
    audioStatus: status,
    audioError: errorMessage,
    playOpinionAudio,
    stopAllAudio: stopAll,
  };
}
