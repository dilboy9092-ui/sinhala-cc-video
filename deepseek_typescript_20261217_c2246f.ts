import { Trash2, Plus, Scissors } from "lucide-react";
import { useEditor } from "../store/editor";

export function CaptionList() {
  const {
    captions, selectedId, selectCaption, updateCaption,
    deleteCaption, addCaption, currentTime, setCurrentTime,
  } = useEditor();

  return (
    <div className="bg-panel border border-white/10 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <h3 className="font-semibold text-sm">Captions ({captions.length})</h3>
        <button
          onClick={() => addCaption()}
          className="text-xs flex items-center gap-1 px-2 py-1 bg-accent/20 hover:bg-accent/30 text-accent rounded"
        >
          <Plus className="w-3 h-3" /> Add
        </button>
      </div>

      <div className="max-h-[400px] overflow-y-auto">
        {captions.length === 0 && (
          <div className="p-6 text-center text-white/40 text-sm">
            No captions yet. Click <strong>Generate Captions</strong>.
          </div>
        )}

        {captions.map((c) => {
          const selected = c.id === selectedId;
          const active = currentTime >= c.start && currentTime < c.end;

          return (
            <div
              key={c.id}
              onClick={() => {
                selectCaption(c.id);
                setCurrentTime(c.start);
              }}
              className={`p-3 border-b border-white/5 cursor-pointer transition
                ${selected ? "bg-accent/10" : "hover:bg-white/5"}
                ${active ? "border-l-2 border-l-accent2" : ""}`}
            >
              <div className="flex items-center gap-2 text-xs text-white/40 mb-1">
                <span className="tabular-nums">
                  {fmt(c.start)} → {fmt(c.end)}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    splitAtPlayhead(c);
                  }}
                  className="ml-auto p-1 hover:bg-white/10 rounded"
                  title="Split at playhead"
                >
                  <Scissors className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteCaption(c.id);
                  }}
                  className="p-1 hover:bg-red-500/20 rounded text-red-400"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              <textarea
                value={c.text}
                onChange={(e) => updateCaption(c.id, { text: e.target.value })}
                onClick={(e) => e.stopPropagation()}
                className="sinhala w-full bg-transparent text-sm resize-none outline-none focus:bg-white/5 rounded px-2 py-1"
                rows={Math.max(1, Math.ceil(c.text.length / 40))}
              />

              {selected && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <label className="text-white/50">Start</label>
                  <input
                    type="number"
                    step={0.1}
                    value={c.start.toFixed(2)}
                    onChange={(e) =>
                      updateCaption(c.id, { start: parseFloat(e.target.value) || 0 })
                    }
                    className="w-20 bg-panel2 rounded px-2 py-1"
                  />
                  <label className="text-white/50">End</label>
                  <input
                    type="number"
                    step={0.1}
                    value={c.end.toFixed(2)}
                    onChange={(e) =>
                      updateCaption(c.id, { end: parseFloat(e.target.value) || c.start + 1 })
                    }
                    className="w-20 bg-panel2 rounded px-2 py-1"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  function splitAtPlayhead(c: (typeof captions)[number]) {
    if (currentTime <= c.start + 0.2 || currentTime >= c.end - 0.2) return;
    const left: typeof c = {
      ...c,
      id: crypto.randomUUID(),
      end: currentTime,
      text: c.text.slice(0, Math.floor(c.text.length / 2)).trim(),
    };
    const right: typeof c = {
      ...c,
      id: crypto.randomUUID(),
      start: currentTime,
      text: c.text.slice(Math.floor(c.text.length / 2)).trim(),
    };
    useEditor.setState((s) => ({
      captions: s.captions.flatMap((x) => (x.id === c.id ? [left, right] : [x])),
    }));
  }
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}