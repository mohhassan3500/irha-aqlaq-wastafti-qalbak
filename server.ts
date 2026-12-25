import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import ttsHandler from "./api/tts.js";
import { transcribeArabicAudio } from "./server/geminiAudio.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_AUDIO_MIME_PREFIXES = [
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/ogg",
];

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "6mb" }));

  // POST /api/tts — Natural Egyptian Arabic Neural TTS via @andresaya/edge-tts (+ Google Translate proxy fallback)
  app.all("/api/tts", (req, res) => {
    void ttsHandler(req, res);
  });

  // POST /api/transcribe — fallback speech-to-text for browsers without native Web Speech API
  app.post("/api/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body ?? {};
      if (typeof audioBase64 !== "string" || !audioBase64.trim()) {
        res.status(400).json({ error: "لم يتم استلام مقطع صوتي صالح." });
        return;
      }

      const rawMime =
        typeof mimeType === "string"
          ? mimeType.split(";")[0].trim()
          : "audio/webm";
      const normalizedMime = ALLOWED_AUDIO_MIME_PREFIXES.includes(rawMime)
        ? rawMime
        : "audio/webm";

      const transcript = await transcribeArabicAudio(audioBase64, normalizedMime);
      res.json({ transcript });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Audio transcription error:", message);
      res.status(502).json({
        error: "تعذّر فهم التسجيل الصوتي حالياً. يرجى المحاولة مجدداً أو الكتابة.",
      });
    }
  });

  const httpServer = http.createServer(app);

  // Serve local MP3 audio files under /audio and return a clean 404 when absent
  // so client-side MP3 -> speechSynthesis fallback triggers immediately without downloading SPA HTML.
  const audioDir =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "dist", "audio")
      : path.resolve(__dirname, "public", "audio");
  app.use("/audio", express.static(audioDir));
  app.use("/audio", (_req, res) => {
    res.status(404).end();
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
