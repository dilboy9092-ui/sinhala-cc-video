import { useEffect, useRef, useState } from "react";
import { Play, Pause, Volume2, VolumeX, Sparkles } from "lucide-react";
import { useEditor } from "../store/editor";
import { extractAudioChunks } from "../lib/audio";
import { segmentsToCaptions } from "../lib/captions";
import type { TranscribeResponse } from "../types";

export function Preview() {
  const {
    videoUrl, videoFile, videoMeta, captions, style, currentTime,
    isPlaying, setCurrentTime, setPlaying,
    language, isTranscribing, setTranscribing, setTranscribeProgress,
    setTranscribeError, setCaptions, setModelUsed, setTranscribeWarning,
  } = useEditor();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);

  // Sync time
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => setCurrentTime(v.currentTime);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
    };
  }, [setCurrentTime, setPlaying]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  };

  const seek = (t: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = t;
    setCurrentTime(t);
  };

  const currentCaption = captions.find(
    (c) => currentTime >= c.start && currentTime < c.end,
  );

  const transcribe = async () => {
    if (!videoFile || isTranscribing) return;
    setTranscribing(true);
    setTranscribeError(null);
    setTranscribeWarning(null);
    setModelUsed(null);

    try {
      setTranscribeProgress("Extracting audio…");
      const chunks = await extractAudioChunks(videoFile, (m) => setTranscribeProgress(m));

      if (chunks.length === 0) throw new Error("No audio data could be extracted.");

      const allSegments: TranscribeResponse["segments"] = [];
      let modelUsed: string | null = null;
      let warning: string | null = null;

      for (let i = 0; i < chunks.length; i++) {
        setTranscribeProgress(
          `Transcribing chunk ${i + 1}/${chunks.length} — sending to AI…`,
        );

        const fd = new FormData();
        fd.append("file", chunks[i].blob, `chunk-${i}.wav`);
        fd.append("language", language);
        fd.append("words", "true");

        const res = await fetch("/api/transcribe", { method: "POST", body: fd });

        if (!res.ok) {
          const body = await res.json().catch(() => ({ error: res.statusText }));
          throw new Error(
            body.error === "all_backends_failed"
              ? `All transcription backends failed: ${JSON.stringify(body.detail)}`
              : `${body.error}${body.detail ? ": " + JSON.stringify(body.detail) : ""}`,
          );
        }

        const data: TranscribeResponse = await res.json();
        if (data.error) throw new Error(data.error);
        modelUsed = data.model_used;
        if (data.warning) warning = data.warning;

        // Offset timestamps by chunk start
        const offset = chunks[i].offsetSec;
        for (const seg of data.segments) {
          allSegments.push({
            start: seg.start + offset,
            end: seg.end + offset,
            text: seg.text,
            words: seg.words?.map((w) => ({
              ...w,
              start: w.start + offset,
              end: w.end + offset,
            })),
          });
        }
      }

      setTranscribeProgress("Building captions…");
      const captions = segmentsToCaptions(allSegments);
      if (captions.length === 0) throw new Error("No speech detected in the audio.");

      setCaptions(captions);
      setModelUsed(modelUsed);
      if (warning) setTranscribeWarning(warning);

      setTranscribeProgress(`Done — ${captions.length} captions generated`);
    } catch (e) {
      setTranscribeError(e instanceof Error ? e.message : String(e));
    } finally {
      setTranscribing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative bg-black rounded-xl overflow-hidden">
        <video
          ref={videoRef}
          src={videoUrl ?? undefined}
          className="w-full block"
          onClick={togglePlay}
        />

        {/* Caption overlay */}
        {currentCaption && (
          <div
            className="absolute inset-x-0 pointer-events-none px-4 flex"
            style={{
              top: `${style.positionY * 100}%`,
              transform: "translateY(-50%)",
              justifyContent:
                style.align === "left"
                  ? "flex-start"
                  : style.align === "right"
                    ? "flex-end"
                    : "center",
            }}
          >
            <span
              className="sinhala inline-block px-3 py-1 rounded"
              style={{
                fontFamily: `"${style.fontFamily}", sans-serif`,
                fontSize: `${Math.max(14, style.fontSize * 0.55)}px`,
                fontWeight: style.bold ? 700 : 400,
                color: style.color,
                backgroundColor:
                  style.backgroundOpacity > 0
                    ? hexToRgba(style.background, style.backgroundOpacity)
                    : "transparent",
                textShadow: buildOutline(style.outline, style.outlineWidth),
                WebkitTextStroke: `${style.outlineWidth * 0.5}px ${style.outline}`,
                paintOrder: "stroke fill",
                whiteSpace: "pre-wrap",
                textAlign: style.align,
                maxWidth: "90%",
              }}
            >
              {currentCaption.text}
            </span>
          </div>
        )}
      </div>

      {/* Transport */}
      <div className="flex items-center gap-3 bg-panel border border-white/10 rounded-lg p-3">
        <button
          onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-accent hover:bg-accent/80 grid place-items-center transition"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>

        <input
          type="range"
          min={0}
          max={videoMeta?.duration ?? 0}
          step={0.01}
          value={currentTime}
          onChange={(e) => seek(parseFloat(e.target.value))}
          className="flex-1 accent-accent"
        />

        <span className="text-sm tabular-nums text-white/70">
          {fmtTime(currentTime)} / {fmtTime(videoMeta?.duration ?? 0)}
        </span>

        <button
          onClick={() => {
            setMuted((m) => !m);
            if (videoRef.current) videoRef.current.muted = !muted;
          }}
          className="p-2 hover:bg-white/5 rounded"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          onClick={transcribe}
          disabled={isTranscribing || !videoFile}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-accent to-accent2 hover:opacity-90 disabled:opacity-40 rounded-lg text-sm font-medium transition"
        >
          <Sparkles className="w-4 h-4" />
          {isTranscribing ? "Transcribing…" : captions.length > 0 ? "Regenerate" : "Generate Captions"}
        </button>
      </div>
    </div>
  );
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec - Math.floor(sec)) * 100);
  return `${m}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function hexToRgba(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function buildOutline(color: string, width: number): string {
  const w = width;
  return [
    `${-w}px ${-w}px 0 ${color}`,
    `${w}px ${-w}px 0 ${color}`,
    `${-w}px ${w}px 0 ${color}`,
    `${w}px ${w}px 0 ${color}`,
    `0 ${w}px 0 ${color}`,
    `0 ${-w}px 0 ${color}`,
    `${w}px 0 0 ${color}`,
    `${-w}px 0 0 ${color}`,
  ].join(", ");
}