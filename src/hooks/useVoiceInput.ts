import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { VoiceSearchState } from "../types/fiqh.ts";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence?: number;
}

interface BrowserSpeechRecognitionResult {
  [index: number]: BrowserSpeechRecognitionAlternative;
  isFinal?: boolean;
  length: number;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex?: number;
  results: {
    [index: number]: BrowserSpeechRecognitionResult;
    length: number;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

export const VOICE_UNSUPPORTED_MESSAGE =
  "البحث الصوتي غير مدعوم في هذا المتصفح، استخدم الكتابة";

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface UseVoiceInputOptions {
  onTranscript: (text: string) => void;
}

export function useVoiceInput({ onTranscript }: UseVoiceInputOptions) {
  const isVoiceSupported = useMemo(
    () => Boolean(getSpeechRecognitionCtor()),
    []
  );

  const [voiceState, setVoiceState] = useState<VoiceSearchState>("idle");
  const [interimTranscript, setInterimTranscript] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const sessionIdRef = useRef<number>(0);
  const latestTranscriptRef = useRef<string>("");
  const committedRef = useRef<boolean>(false);
  const searchingTimerRef = useRef<number | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const clearSearchingTimer = useCallback(() => {
    if (searchingTimerRef.current !== null) {
      window.clearTimeout(searchingTimerRef.current);
      searchingTimerRef.current = null;
    }
  }, []);

  const detachAndClearRecognition = useCallback(
    (rec: BrowserSpeechRecognition | null) => {
      if (!rec) return;
      rec.onstart = null;
      rec.onresult = null;
      rec.onspeechend = null;
      rec.onerror = null;
      rec.onend = null;
      if (recognitionRef.current === rec) {
        recognitionRef.current = null;
      }
    },
    []
  );

  const commitFinalTranscript = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned || committedRef.current) return;

      committedRef.current = true;
      latestTranscriptRef.current = "";
      setInterimTranscript("");
      setErrorMessage(null);
      setVoiceState("searching");

      // Immediately update searchQuery & trigger instant filtering
      onTranscriptRef.current(cleaned);

      clearSearchingTimer();
      searchingTimerRef.current = window.setTimeout(() => {
        setVoiceState((prev) => (prev === "searching" ? "idle" : prev));
        searchingTimerRef.current = null;
      }, 650);
    },
    [clearSearchingTimer]
  );

  const stopVoiceInput = useCallback(() => {
    const active = recognitionRef.current;
    if (active) {
      try {
        active.stop();
      } catch {
        detachAndClearRecognition(active);
        setInterimTranscript("");
        setVoiceState("idle");
      }
    } else {
      setInterimTranscript("");
      setVoiceState("idle");
    }
  }, [detachAndClearRecognition]);

  /**
   * Starts or stops SpeechRecognition synchronously inside a direct user onClick
   * handler (strictly required by iOS Safari).
   */
  const toggleVoiceInput = useCallback(() => {
    setErrorMessage(null);

    // If currently listening, stop cleanly (onend will commit any captured speech)
    if (recognitionRef.current || voiceState === "listening") {
      stopVoiceInput();
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionCtor();
    if (!SpeechRecognitionCtor) {
      setVoiceState("error");
      setErrorMessage(VOICE_UNSUPPORTED_MESSAGE);
      return;
    }

    clearSearchingTimer();
    sessionIdRef.current += 1;
    const currentSession = sessionIdRef.current;
    latestTranscriptRef.current = "";
    committedRef.current = false;
    setInterimTranscript("");

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = "ar-EG";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        if (sessionIdRef.current !== currentSession) return;
        setVoiceState("listening");
        setErrorMessage(null);
      };

      recognition.onresult = (event) => {
        if (sessionIdRef.current !== currentSession) return;
        const results = event.results;
        if (!results || results.length === 0) return;

        const latestResult = results[results.length - 1];
        const latestText = (latestResult?.[0]?.transcript || "").trim();

        if (!latestText) return;
        latestTranscriptRef.current = latestText;

        if (latestResult.isFinal) {
          commitFinalTranscript(latestText);
          try {
            recognition.stop();
          } catch {
            // Ignore if browser already stopped on final result
          }
        } else {
          // Show lightweight interim text live while the user is speaking
          setInterimTranscript(latestText);
        }
      };

      // Crucial for iOS Safari: explicitly stop when speech ends so recognition finalizes cleanly
      recognition.onspeechend = () => {
        if (sessionIdRef.current !== currentSession) return;
        try {
          recognition.stop();
        } catch {
          // Ignore if already stopping
        }
      };

      recognition.onerror = (event) => {
        if (sessionIdRef.current !== currentSession) return;
        detachAndClearRecognition(recognition);
        setInterimTranscript("");

        if (event.error === "aborted") {
          setVoiceState("idle");
          return;
        }

        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          setVoiceState("error");
          setErrorMessage(
            "تم رفض صلاحية الميكروفون. يرجى السماح للمتصفح باستخدام الميكروفون ثم المحاولة مجدداً."
          );
          return;
        }

        if (event.error === "no-speech") {
          setVoiceState("error");
          setErrorMessage(
            "لم يُسمع صوت واضح. اضغط على زر المايك وتحدث بوضوح باسم المسألة."
          );
          return;
        }

        if (event.error === "audio-capture") {
          setVoiceState("error");
          setErrorMessage(
            "تعذّر الوصول إلى الميكروفون. تأكد من توفر الميكروفون وعدم استخدامه في تطبيق آخر."
          );
          return;
        }

        if (event.error === "network") {
          setVoiceState("error");
          setErrorMessage(
            "تعذّر الاتصال بخدمة التعرف الصوتي. تحقق من اتصال الإنترنت أو استخدم الكتابة."
          );
          return;
        }

        setVoiceState("error");
        setErrorMessage(
          "حدث خطأ أثناء البحث الصوتي. يمكنك المحاولة مرة أخرى أو استخدام الكتابة."
        );
      };

      recognition.onend = () => {
        if (sessionIdRef.current !== currentSession) return;
        detachAndClearRecognition(recognition);

        // On iOS Safari, onend sometimes fires without marking the last result isFinal=true.
        // Commit any captured interim transcript immediately so the search always runs.
        const pendingText = latestTranscriptRef.current.trim();
        if (pendingText && !committedRef.current) {
          commitFinalTranscript(pendingText);
          return;
        }

        setInterimTranscript("");
        setVoiceState((prev) =>
          prev === "listening" ? "idle" : prev
        );
      };

      recognitionRef.current = recognition;
      // Set listening immediately for crisp UI feedback, then invoke start() synchronously
      setVoiceState("listening");
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setInterimTranscript("");
      setVoiceState("error");
      setErrorMessage(
        "تعذّر بدء البحث الصوتي. اضغط مرة أخرى للمحاولة أو استخدم الكتابة."
      );
    }
  }, [
    voiceState,
    stopVoiceInput,
    clearSearchingTimer,
    commitFinalTranscript,
    detachAndClearRecognition,
  ]);

  useEffect(() => {
    return () => {
      clearSearchingTimer();
      sessionIdRef.current += 1;
      const active = recognitionRef.current;
      if (active) {
        detachAndClearRecognition(active);
        try {
          active.abort();
        } catch {
          // Ignore unmount abort errors
        }
      }
    };
  }, [clearSearchingTimer, detachAndClearRecognition]);

  return {
    isVoiceSupported,
    voiceState,
    interimTranscript,
    voiceError: errorMessage,
    toggleVoiceInput,
    stopVoiceInput,
    clearVoiceError: () => {
      setErrorMessage(null);
      setVoiceState((prev) => (prev === "error" ? "idle" : prev));
    },
  };
}
