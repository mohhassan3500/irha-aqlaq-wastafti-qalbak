import { useCallback, useEffect, useRef, useState } from "react";
import type { AudioSpeed, TtsVoiceId } from "./useReadingPreferences.ts";
import type { AudioPlaybackState, MadhabKey } from "../types/fiqh.ts";
import {
  applySharedPlaybackRate,
  buildTtsCacheKey,
  getCachedAudioUrl,
  getSharedAudioElement,
  setCachedAudioUrl,
  stopAllManagedAudio,
} from "../utils/audioManager.ts";

interface UseAudioPlayerOptions {
  voice: TtsVoiceId;
  playbackRate: AudioSpeed;
}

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

export function useAudioPlayer({ voice, playbackRate }: UseAudioPlayerOptions) {
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [status, setStatus] = useState<AudioPlaybackState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef<number>(0);

  // Sync audio playback speed live if the user adjusts speed while listening
  useEffect(() => {
    applySharedPlaybackRate(playbackRate);
  }, [playbackRate]);

  const stopAll = useCallback(() => {
    sessionIdRef.current += 1;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    stopAllManagedAudio();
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
        setActiveCardId(null);
        setStatus("idle");
        setErrorMessage(null);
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

      utterance.rate = playbackRate;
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

      utterance.onerror = () => {
        if (
          sessionIdRef.current === mySession &&
          activeUtteranceRef.current === utterance
        ) {
          activeUtteranceRef.current = null;
          setActiveCardId(null);
          setStatus("idle");
          setErrorMessage(null);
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
        setActiveCardId(null);
        setStatus("idle");
        setErrorMessage(null);
      }
    },
    [playbackRate]
  );

  const playUrlOnSharedElement = useCallback(
    (
      audio: HTMLAudioElement,
      url: string,
      cardId: string,
      text: string,
      mySession: number
    ) => {
      if (sessionIdRef.current !== mySession) return;

      let fallbackTriggered = false;
      const triggerFallback = () => {
        if (fallbackTriggered || sessionIdRef.current !== mySession) return;
        fallbackTriggered = true;
        audio.onplaying = null;
        audio.onended = null;
        audio.onerror = null;
        speakWithBrowserFallback(cardId, text, mySession);
      };

      audio.onplaying = () => {
        if (sessionIdRef.current !== mySession) {
          audio.pause();
          audio.currentTime = 0;
          return;
        }
        try {
          audio.playbackRate = playbackRate;
        } catch {
          // ignore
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

      audio.src = url;
      try {
        audio.currentTime = 0;
        audio.playbackRate = playbackRate;
      } catch {
        // ignore
      }

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          triggerFallback();
        });
      }
    },
    [playbackRate, speakWithBrowserFallback]
  );

  /**
   * Unified Single-Audio-Manager player:
   * 1. Stops any currently playing audio (including Splash verse).
   * 2. Plays explicit opinion.audioUrl if configured, OR serves from in-memory Object URL cache (voice + text).
   * 3. Otherwise requests POST /api/tts with { text, voice } -> caches MP3 blob URL -> plays with audio.playbackRate.
   * 4. Silently falls back to window.speechSynthesis (ar-EG -> ar-SA) if /api/tts is unavailable.
   */
  const playOpinionAudio = useCallback(
    (
      issueId: string,
      madhhab: MadhabKey,
      text: string,
      audioUrl?: string | null
    ) => {
      const cardId = `${issueId}:${madhhab}`;

      // Tapping an active loading/playing button stops playback immediately
      if (
        activeCardId === cardId &&
        (status === "playing" || status === "loading")
      ) {
        stopAll();
        return;
      }

      // Stop every running audio source (including splash verse & previous fetches)
      stopAll();
      const mySession = sessionIdRef.current;

      const audio = getSharedAudioElement();
      if (!audio) {
        speakWithBrowserFallback(cardId, text, mySession);
        return;
      }

      // 1. Direct pre-hosted MP3 URL if explicitly configured
      const explicitUrl = audioUrl && audioUrl.trim() ? audioUrl.trim() : null;
      if (explicitUrl) {
        setActiveCardId(cardId);
        setStatus("loading");
        setErrorMessage(null);
        playUrlOnSharedElement(audio, explicitUrl, cardId, text, mySession);
        return;
      }

      // 2. Instant playback from in-memory Object URL cache (keyed by voice + text)
      const cacheKey = buildTtsCacheKey(voice, text);
      const cachedUrl = getCachedAudioUrl(cacheKey);
      if (cachedUrl) {
        setActiveCardId(cardId);
        setStatus("loading");
        setErrorMessage(null);
        playUrlOnSharedElement(audio, cachedUrl, cardId, text, mySession);
        return;
      }

      // 3. Request Natural Egyptian Neural MP3 from POST /api/tts
      setActiveCardId(cardId);
      setStatus("loading");
      setErrorMessage(null);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      void (async () => {
        try {
          const response = await fetch("/api/tts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ text, voice }),
            signal: controller.signal,
          });

          if (sessionIdRef.current !== mySession) return;

          const contentType = response.headers.get("content-type") || "";
          if (!response.ok || !contentType.toLowerCase().includes("audio")) {
            throw new Error(`TTS endpoint unavailable (${response.status})`);
          }

          const blob = await response.blob();
          if (sessionIdRef.current !== mySession) return;

          if (!blob || blob.size === 0) {
            throw new Error("Empty audio blob received");
          }

          const objectUrl = URL.createObjectURL(blob);
          setCachedAudioUrl(cacheKey, objectUrl);
          playUrlOnSharedElement(audio, objectUrl, cardId, text, mySession);
        } catch (err) {
          if (
            controller.signal.aborted ||
            sessionIdRef.current !== mySession ||
            (err instanceof DOMException && err.name === "AbortError")
          ) {
            return;
          }
          // Seamless silent fallback to browser speechSynthesis (ar-EG -> ar-SA)
          speakWithBrowserFallback(cardId, text, mySession);
        } finally {
          if (abortControllerRef.current === controller) {
            abortControllerRef.current = null;
          }
        }
      })();
    },
    [
      activeCardId,
      status,
      voice,
      stopAll,
      playUrlOnSharedElement,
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
