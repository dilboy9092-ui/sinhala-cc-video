import { useRef, useState, DragEvent } from "react";
import { Upload, Loader2 } from "lucide-react";
import { useEditor } from "../store/editor";
import { readVideoMeta } from "../lib/audio";

export function UploadZone() {
  const { setVideo } = useEditor();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handle = async (file: File) => {
    setError(null);
    if (!file.type.startsWith("video/")) {
      setError("Please choose a video file (MP4, MOV, WebM, AVI).");
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      setError("File is over 500 MB. Compress it first.");
      return;
    }
    setBusy(true);
    try {
      const meta = await readVideoMeta(file);
      const url = URL.createObjectURL(file);
      setVideo(file, url, { ...meta });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handle(f);
  };

  return (
    <div className="max-w-xl mx-auto mt-16">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition
          ${dragOver ? "border-accent bg-accent/10" : "border-white/15 bg-panel hover:border-white/30"}`}
      >
        {busy ? (
          <Loader2 className="w-10 h-10 mx-auto animate-spin text-accent" />
        ) : (
          <Upload className="w-10 h-10 mx-auto text-accent" />
        )}
        <h2 className="mt-4 text-lg font-semibold">Upload a video</h2>
        <p className="text-white/50 text-sm mt-1">
          Drag & drop or click — MP4, MOV, WebM, AVI
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handle(e.target.files[0])}
        />
      </div>

      {error && (
        <div className="mt-4 bg-red-500/10 border border-red-500/40 text-red-200 rounded-lg p-3 text-sm">
          {error}
        </div>
      )}

      <div className="mt-6 text-xs text-white/40 space-y-1 text-center">
        <p>Uploads stay on your device. Only audio (16 kHz mono) is sent for transcription.</p>
        <p>Sinhala model accuracy ≈ 84% word-level — edit captions after auto-generation.</p>
      </div>
    </div>
  );
}