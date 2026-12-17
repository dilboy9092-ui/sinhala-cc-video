/// <reference types="@cloudflare/workers-types" />

interface Env {
  GROQ_API_KEY?: string;
  AI: Ai;
}

interface Word {
  word: string;
  start: number;
  end: number;
  prob?: number;
}
interface Segment {
  start: number;
  end: number;
  text: string;
  words?: Word[];
}
interface TranscribeResult {
  language?: string;
  duration?: number;
  model_used: string;
  segments: Segment[];
  warning?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "invalid_form" }, 400);
  }

  const file = form.get("file");
  const language = String(form.get("language") ?? "si");
  const wantWords = String(form.get("words") ?? "true") === "true";

  if (!(file instanceof File)) return json({ error: "missing_file" }, 400);
  if (file.size < 100) return json({ error: "file_empty" }, 400);
  if (file.size > 24 * 1024 * 1024)
    return json({ error: "chunk_too_large", max_mb: 24 }, 413);

  const errors: string[] = [];

  // ── Tier 1: Groq (whisper-large-v3, word timestamps) ────────────
  if (env.GROQ_API_KEY) {
    try {
      const result = await transcribeGroq(env.GROQ_API_KEY, file, language, wantWords);
      return json(result);
    } catch (e) {
      errors.push(`groq: ${e instanceof Error ? e.message : String(e)}`);
    }
  } else {
    errors.push("groq: GROQ_API_KEY not configured");
  }

  // ── Tier 2: Cloudflare Workers AI (segment timestamps only) ─────
  try {
    const result = await transcribeWorkersAI(env, file, language);
    return json(result);
  } catch (e) {
    errors.push(`workers-ai: ${e instanceof Error ? e.message : String(e)}`);
  }

  return json({ error: "all_backends_failed", detail: errors }, 502);
};

// ────────────────────────────────────────────────────────────────
async function transcribeGroq(
  apiKey: string,
  file: File,
  language: string,
  wantWords: boolean,
): Promise<TranscribeResult> {
  const fd = new FormData();
  fd.append("file", file, "audio.wav");
  fd.append("model", "whisper-large-v3");
  if (language !== "auto") fd.append("language", language);
  fd.append("response_format", "verbose_json");
  if (wantWords) fd.append("timestamp_granularities[]", "word");
  fd.append("timestamp_granularities[]", "segment");
  fd.append("temperature", "0");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: fd,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${text.slice(0, 300)}`);
  }

  const data: any = await res.json();
  const words: Word[] = (data.words ?? []).map((w: any) => ({
    word: String(w.word ?? "").trim(),
    start: Number(w.start ?? 0),
    end: Number(w.end ?? 0),
    prob: typeof w.probability === "number" ? w.probability : undefined,
  }));

  const segments: Segment[] = (data.segments ?? []).map((s: any) => ({
    start: Number(s.start ?? 0),
    end: Number(s.end ?? 0),
    text: String(s.text ?? "").trim(),
    words: words.length
      ? words.filter(
          (w) => w.start >= Number(s.start) - 0.05 && w.end <= Number(s.end) + 0.05,
        )
      : undefined,
  }));

  // Fallback if segments missing
  if (segments.length === 0 && data.text) {
    segments.push({
      start: 0,
      end: Number(data.duration ?? 0),
      text: String(data.text).trim(),
      words: words.length ? words : undefined,
    });
  }

  return {
    language: data.language,
    duration: data.duration,
    model_used: "groq/whisper-large-v3",
    segments,
  };
}

// ────────────────────────────────────────────────────────────────
async function transcribeWorkersAI(
  env: Env,
  file: File,
  language: string,
): Promise<TranscribeResult> {
  const buf = await file.arrayBuffer();
  const bytes = Array.from(new Uint8Array(buf));

  const input: Record<string, unknown> = {
    audio: bytes,
    task: "transcribe",
  };
  if (language !== "auto") input.language = language;

  const out: any = await env.AI.run("@cf/openai/whisper-large-v3-turbo", input);

  const segments: Segment[] = (out.segments ?? []).map((s: any) => ({
    start: Number(s.start ?? 0),
    end: Number(s.end ?? 0),
    text: String(s.text ?? "").trim(),
  }));

  if (segments.length === 0 && out.text) {
    segments.push({ start: 0, end: 0, text: String(out.text).trim() });
  }

  return {
    language: out.transcription_info?.language ?? language,
    model_used: "cf/whisper-large-v3-turbo",
    segments,
    warning: "segment timestamps only — word-level unavailable on this tier",
  };
}

// Reject non-POST
export const onRequestGet: PagesFunction = () =>
  new Response("POST only", { status: 405 });