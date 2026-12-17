// src/lib/export.ts
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import { buildAss } from "./ass";

export async function exportVideo(
  videoFile: File,
  captions: Caption[],
  opts: { width: number; height: number; crf?: number; fontUrl?: string },
  onProgress?: (p: number) => void,
): Promise<Blob> {
  const ffmpeg = new FFmpeg();
  ffmpeg.on("log", ({ message }) => console.log(message));
  ffmpeg.on("progress", ({ progress }) => onProgress?.(progress));

  const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
  });

  await ffmpeg.writeFile("input.mp4", await fetchFile(videoFile));
  await ffmpeg.writeFile("subs.ass", buildAss(captions, opts.width, opts.height));

  // Font — fetch from fontsource CDN
  if (opts.fontUrl) {
    const fontRes = await fetch(opts.fontUrl);
    await ffmpeg.writeFile("font.ttf", new Uint8Array(await fontRes.arrayBuffer()));
  }

  await ffmpeg.exec([
    "-i", "input.mp4",
    "-vf", `ass=subs.ass:fontsdir=.`,
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", String(opts.crf ?? 20),
    "-c:a", "aac",
    "-b:a", "192k",
    "-movflags", "+faststart",
    "output.mp4",
  ]);

  const data = await ffmpeg.readFile("output.mp4");
  ffmpeg.terminate();
  return new Blob([data as Uint8Array], { type: "video/mp4" });
}