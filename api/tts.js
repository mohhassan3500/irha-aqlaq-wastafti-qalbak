import { EdgeTTS } from "@andresaya/edge-tts";

const ALLOWED_VOICES = new Set([
  "ar-EG-ShakirNeural",
  "ar-EG-SalmaNeural",
]);
const DEFAULT_VOICE = "ar-EG-ShakirNeural";
const MAX_TEXT_LENGTH = 2000;
const GOOGLE_TTS_CHUNK_LIMIT = 180;

function sanitizeText(rawText) {
  if (typeof rawText !== "string") return "";
  return rawText
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitTextForGoogleTts(text, maxLen = GOOGLE_TTS_CHUNK_LIMIT) {
  if (text.length <= maxLen) return [text];

  const chunks = [];
  let remaining = text;

  while (remaining.length > maxLen) {
    let splitAt = -1;
    const slice = remaining.slice(0, maxLen);

    for (const sep of [". ", "، ", "؛ ", ": ", " "]) {
      const idx = slice.lastIndexOf(sep);
      if (idx > Math.floor(maxLen * 0.4)) {
        splitAt = idx + sep.length;
        break;
      }
    }

    if (splitAt === -1) {
      splitAt = maxLen;
    }

    const part = remaining.slice(0, splitAt).trim();
    if (part) chunks.push(part);
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) {
    chunks.push(remaining);
  }
  return chunks;
}

async function synthesizeWithEdgeTts(text, voice) {
  const tts = new EdgeTTS();
  const result = await tts.generate(text, voice);
  const buffer = Buffer.isBuffer(result?.audio)
    ? result.audio
    : tts.toBuffer();

  if (!buffer || buffer.length === 0) {
    throw new Error("EdgeTTS returned an empty audio buffer.");
  }
  return buffer;
}

async function synthesizeWithGoogleTranslateProxy(text) {
  const chunks = splitTextForGoogleTts(text);
  const buffers = [];

  for (const chunk of chunks) {
    const params = new URLSearchParams({
      ie: "UTF-8",
      client: "tw-ob",
      tl: "ar",
      q: chunk,
    });
    const url = `https://translate.google.com/translate_tts?${params.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.5",
        Referer: "https://translate.google.com/",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`Google Translate TTS responded with HTTP ${response.status}`);
    }

    const arrayBuf = await response.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    if (buf.length === 0) {
      throw new Error("Google Translate TTS returned empty audio.");
    }
    buffers.push(buf);
  }

  return Buffer.concat(buffers);
}

function parseRequestBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return typeof req.body === "object" ? req.body : {};
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "POST, OPTIONS");
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    res.status(405).json({ error: "الطريقة غير مسموح بها. يرجى استخدام POST." });
    return;
  }

  const body = parseRequestBody(req);
  const text = sanitizeText(body.text);

  if (!text) {
    res.status(400).json({ error: "النص المطلوب تحويله إلى صوت غير صالح." });
    return;
  }

  if (text.length > MAX_TEXT_LENGTH) {
    res.status(400).json({
      error: "النص المطلوب أطول من الحد المسموح لتوليد الصوت.",
    });
    return;
  }

  const requestedVoice =
    typeof body.voice === "string" ? body.voice.trim() : DEFAULT_VOICE;
  const safeVoice = ALLOWED_VOICES.has(requestedVoice)
    ? requestedVoice
    : DEFAULT_VOICE;

  let audioBuffer = null;

  // 1. Primary: Natural Egyptian Neural TTS via @andresaya/edge-tts (in-memory Buffer, no disk writes)
  try {
    audioBuffer = await synthesizeWithEdgeTts(text, safeVoice);
  } catch (edgeErr) {
    console.warn(
      "EdgeTTS failed, trying Google Translate TTS proxy fallback:",
      edgeErr instanceof Error ? edgeErr.message : String(edgeErr)
    );

    // 2. Fallback: Google Translate Arabic TTS proxy
    try {
      audioBuffer = await synthesizeWithGoogleTranslateProxy(text);
    } catch (proxyErr) {
      console.error(
        "Both EdgeTTS and Google Translate TTS fallback failed:",
        proxyErr instanceof Error ? proxyErr.message : String(proxyErr)
      );
      res.status(500).json({
        error: "تعذّر توليد الصوت حالياً من الخادم. يرجى المحاولة مرة أخرى.",
      });
      return;
    }
  }

  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader(
    "Cache-Control",
    "public, max-age=31536000, s-maxage=31536000"
  );
  res.setHeader("Content-Length", String(audioBuffer.length));
  res.status(200).send(audioBuffer);
}
