import { useRef } from "react";
import { useEditor } from "../store/editor";

export function Timeline() {
  const { captions, videoMeta, currentTime, setCurrentTime, selectedId, selectCaption } = useEditor();
  const trackRef = useRef<HTMLDivElement>(null);
  const duration = videoMeta?.duration ?? 0;

  const onTrackClick = (e: React.MouseEvent) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    setCurrentTime(ratio * duration);
  };

  return (
    <div className="bg-panel border border-white/10 rounded-xl p-3">
      <div className="text-xs text-white/50 mb-2">Timeline</div>

      <div
        ref={trackRef}
        onClick={onTrackClick}
        className="relative h-20 bg-panel2 rounded-lg cursor-pointer overflow-hidden"
      >
        {/* Captions */}
        {captions.map((c) => {
          const left = (c.start / duration) * 100;
          const width = ((c.end - c.start) / duration) * 100;
          const selected = c.id === selectedId;
          const active = currentTime >= c.start && currentTime < c.end;

          return (
            <div
              key={c.id}
              onClick={(e) => { e.stopPropagation(); selectCaption(c.id); setCurrentTime(c.start); }}
              className={`absolute top-2 h-8 rounded text-[10px] px-2 truncate sinhala cursor-pointer transition
                ${selected ? "bg-accent text-white" : active ? "bg-accent2 text-black" : "bg-accent/40 text-white"}`}
              style={{ left: `${left}%`, width: `${Math.max(width, 1)}%` }}
              title={c.text}
            >
              {c.text}
            </div>
          );
        })}

        {/* Playhead */}
        {duration > 0 && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 pointer-events-none"
            style={{ left: `${(currentTime / duration) * 100}%` }}
          />
        )}
      </div>

      <div className="flex justify-between text-[10px] text-white/40 mt-1 tabular-nums">
        <span>0:00</span>
        <span>{fmt(duration)}</span>
      </div>
    </div>
  );
}

function fmt(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}