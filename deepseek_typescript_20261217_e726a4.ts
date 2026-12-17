import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import type { Caption, CaptionStyle } from "../types";
import { buildAss } from "./ass";

const CORE_BASE = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";

export interface ExportOptions {
  width: number;
  height: number;
  crf: number;
  fontFamily: string;
  fontUrl?: string;   // .ttf URL, must be accessible (CORS-enabled)
}

/**
 * Render video with burned-in subtitles using ffmpeg.wasm.
 * Works for short/medium clips (≤ ~2 min). For long or 4K videos,
 * download the ASS file and use desktop ffmpeg:
 *
 *   ffmpeg -i input.mp4 -vf ass=captions.ass:fontsdir=. out.mp4
 */
export async function renderInBrowser(
  videoFile: File,
  captions: Caption[],
  style: CaptionStyle,
  opts: ExportOptions,
  onLog?: (msg: string) => void,
  onProgress?: (pct: number) => void,
): Promise<Blob> {
  const ffmpeg = new FFmpeg();
  ffmpeg.on("log", ({ message }) => onLog?.(message));
  ffmpeg.on("progress", ({ progress }) => {
    onProgress?.(Math.max(0, Math.min(100, Math.round(progress * 100))));
  });

  onLog?.("Loading ffmpeg core…");
  await ffmpeg.load({
    coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, "application/wasm"),
  });

  onLog?.("Writing input video…");
  await ffmpeg.writeFile("input.mp4", await fetchFile(videoFile));

  onLog?.("Writing subtitle file…");
  const ass = buildAss(captions, style, opts.width, opts.height);
  await ffmpeg.writeFile("subs.ass", ass);

  // Font: fetch .ttf into wasm filesystem
  if (opts.fontUrl) {
    try {
      onLog?.(`Fetching font: ${opts.fontUrl}`);
      const res = await fetch(opts.fontUrl);
      if (!res.ok) throw new Error(`${res.status}`);
      const buf = new Uint8Array(await res.arrayBuffer());
      await ffmpeg.writeFile("font.ttf", buf);
    } catch (e) {
      onLog?.(`Font fetch failed — Sinhala may not shape correctly: ${e}`);
    }
  } else {
    onLog?.("No font URL provided — using fallback font");
  }

  onLog?.("Encoding (this can take a while)…");
  const exit = await ffmpeg.exec([
    "-i", "input.mp4",
    "-vf", `ass=subs.ass:fontsdir=.`,
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", String(opts.crf),
    "-c:a", "aac",
    "-b:a", "192k",
    "-movflags", "+faststart",
    "output.mp4",
  ]);

  if (exit !== 0) throw new Error(`ffmpeg exited with code ${exit}`);

  onLog?.("Reading output…");
  const data = await ffmpeg.readFile("output.mp4");
  await ffmpeg.terminate();

  return new Blob([data as Uint8Array], { type: "video/mp4" });
}

/** Recommended .ttf URLs for common Sinhala fonts (CORS-friendly CDN). */
export const FONT_URLS: Record<string, string> = {
  "Noto Sans Sinhala":
    "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansSinhala/NotoSansSinhala-Regular.ttf",
  "Noto Serif Sinhala":
    "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSerifSinhala/NotoSerifSinhala-Regular.ttf",
  "Abhaya Libre":
    "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/abhayalibre/AbhayaLibre-Regular.ttf",
};