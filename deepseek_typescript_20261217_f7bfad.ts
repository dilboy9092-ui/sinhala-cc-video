import { useState } from "react";
import { Download, Film } from "lucide-react";
import { useEditor } from "../store/editor";
import { buildAss } from "../lib/ass";
import { buildSrt, downloadText } from "../lib/srt";
import { renderInBrowser, FONT_URLS } from "../lib/export";

export function ExportPanel() {
  const { videoFile, videoMeta, captions, style } = useEditor();
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [log, setLog] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const width = videoMeta?.width ?? 1920;
  const height = videoMeta?.height ?? 1080;

  const downloadAss = () => {
    const ass = buildAss(captions, style, width, height);
    downloadText("captions.ass", ass, "text/plain");
  };

  const downloadSrt = () => {
    const srt = buildSrt(captions);
    downloadText("captions.srt", srt, "text/plain");
  };

  const renderNow = async () => {
    if (!videoFile || rendering) return;
    setError(null);
    setRendering(true);
    setProgress(0);
    setLog("");

    try {
      const duration = videoMeta?.duration ?? 0;
      if (duration > 120) {
        const proceed = confirm(
          `This video is ${Math.round(duration)}s long. Browser rendering is slow for long videos and may fail on large files. ` +
            `For best results, download the .ass file and use desktop ffmpeg:\n\n` +
            `  ffmpeg -i input.mp4 -vf ass=captions.ass:fontsdir=. out.mp4\n\n` +
            `Continue rendering in browser anyway?`,
        );
        if (!proceed) { setRendering(false); return; }
      }

      const fontUrl = FONT_URLS[style.fontFamily];
      const blob = await renderInBrowser(
        videoFile,
        captions,
        style,
        {
          width,
          height,
          crf: 20,
          fontFamily: style.fontFamily,
          fontUrl,
        },
        (m) => setLog(m),
        (p) => setProgress(p),
      );

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sinhala-cc-export.mp4";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRendering(false);
    }
  };

  return (
    <div className="bg-panel border border-white/10 rounded-xl p-4 space-y-3">
      <h3 className="font-semibold text-sm">Export</h3>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={downloadSrt}
          disabled={captions.length === 0}
          className="flex items-center justify-center gap-2 text-xs py-2 bg-panel2 hover:bg-panel2/70 disabled:opacity-40 rounded transition"
        >
          <Download className="w-3.5 h-3.5" /> SRT
        </button>
        <button
          onClick={downloadAss}
          disabled={captions.length === 0}
          className="flex items-center justify-center gap-2 text-xs py-2 bg-panel2 hover:bg-panel2/70 disabled:opacity-40 rounded transition"
        >
          <Download className="w-3.5 h-3.5" /> ASS
        </button>
      </div>

      <button
        onClick={renderNow}
        disabled={!videoFile || captions.length === 0 || rendering}
        className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-accent to-accent2 hover:opacity-90 disabled:opacity-40 rounded-lg text-sm font-medium transition"
      >
        <Film className="w-4 h-4" />
        {rendering ? `Rendering… ${progress}%` : "Render MP4 in browser"}
      </button>

      {rendering && (
        <div className="w-full h-1.5 bg-panel2 rounded overflow-hidden">
          <div
            className="h-full bg-accent transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {log && rendering && (
        <div className="text-[10px] text-white/40 font-mono max-h-20 overflow-y-auto">
          {log}
        </div>
      )}

      {error && (
        <div className="text-xs text-red-300 bg-red-500/10 rounded p-2 break-words">
          {error}
        </div>
      )}

      <div className="text-[10px] text-white/40 space-y-1 leading-relaxed">
        <p>
          <strong>Browser render:</strong> short clips (&lt;2 min). Uses libass for correct Sinhala shaping.
        </p>
        <p>
          <strong>Long / 4K:</strong> download the ASS file and run desktop ffmpeg:
        </p>
        <code className="block bg-panel2 p-1.5 rounded text-accent text-[10px] break-all">
          ffmpeg -i in.mp4 -vf ass=captions.ass:fontsdir=. out.mp4
        </code>
      </div>
    </div>
  );
}