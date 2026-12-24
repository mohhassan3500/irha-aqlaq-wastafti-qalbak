import { GoogleGenAI } from "@google/genai";

// Audio transcription and TTS require v1beta on @google/genai.
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface CachedAudioEntry {
  audioBase64: string;
  mimeType: string;
}

const MAX_CACHE_ENTRIES = 64;
const ttsCache = new Map<string, CachedAudioEntry>();

function getCachedAudio(key: string): CachedAudioEntry | undefined {
  const entry = ttsCache.get(key);
  if (!entry) return undefined;
  // Refresh LRU order
  ttsCache.delete(key);
  ttsCache.set(key, entry);
  return entry;
}

function setCachedAudio(key: string, value: CachedAudioEntry): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, value);
}

export async function generateEgyptianSpeech(
  text: string,
  cacheKey?: string
): Promise<{ audioBase64: string; mimeType: string; cached: boolean }> {
  const effectiveKey = cacheKey || text;
  const cached = getCachedAudio(effectiveKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }

  const interaction = await audioAi.interactions.create({
    model: "gemini-3.8-flash-lite-tts",
    input: [
      {
        type: "text",
        text,
        annotations: [
          {
            type: "speech_metadata",
            style:
              "Warm, serene, educated Egyptian Arabic speaker explaining Islamic jurisprudence gently and clearly in natural Egyptian dialect, while pronouncing quoted Quranic verses and Hadith accurately.",
          },
        ],
      },
    ],
    response_format: { type: "audio" },
    generation_config: {
      speech_config: [
        {
          language: "ar-EG",
          voice: "Charon",
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error("لم يتمكن الخادم من توليد المقطع الصوتي.");
  }

  const entry: CachedAudioEntry = {
    audioBase64: audio.data,
    mimeType: audio.mime_type || "audio/wav",
  };
  setCachedAudio(effectiveKey, entry);

  return { ...entry, cached: false };
}

export async function transcribeArabicAudio(
  audioBase64: string,
  mimeType: string
): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }

  const interaction = await audioAi.interactions.create({
    model: "gemini-3.5-transcribe",
    input: [
      {
        type: "audio",
        data: audioBase64,
        mime_type: mimeType,
      },
      {
        type: "text",
        text: "فرّغ هذا التسجيل الصوتي باللغة العربية (سواء بالفصحى أو باللهجة المصرية) إلى عبارة بحث قصيرة ونقية فقط دون أي شرح إضافي أو علامات ترقيم زائدة.",
      },
    ],
    store: false,
  });

  return (interaction.output_text ?? "").trim();
}
