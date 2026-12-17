import { useEditor } from "../store/editor";

const SINHALA_FONTS = [
  "Noto Sans Sinhala",
  "Noto Serif Sinhala",
  "Abhaya Libre",
  "Iskoola Pota",
];
const ENGLISH_FONTS = ["Inter", "Poppins", "Montserrat", "Roboto"];

export function StylePanel() {
  const { style, setStyle } = useEditor();

  return (
    <div className="bg-panel border border-white/10 rounded-xl p-4 space-y-4">
      <h3 className="font-semibold text-sm">Style</h3>

      {/* Font */}
      <div>
        <label className="text-xs text-white/50 block mb-1">Font (Sinhala)</label>
        <select
          value={style.fontFamily}
          onChange={(e) => setStyle({ fontFamily: e.target.value })}
          className="w-full bg-panel2 rounded px-2 py-1.5 text-sm"
        >
          {SINHALA_FONTS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <div className="mt-1 text-xs text-white/40 sinhala">
          Preview: ආයුබෝවන් ලෝකය — ශ්‍රී ලංකා
        </div>
      </div>

      {/* Size */}
      <div>
        <label className="text-xs text-white/50 block mb-1">
          Font size — {style.fontSize}px
        </label>
        <input
          type="range"
          min={16} max={80} step={2}
          value={style.fontSize}
          onChange={(e) => setStyle({ fontSize: parseInt(e.target.value) })}
          className="w-full accent-accent"
        />
      </div>

      {/* Outline width */}
      <div>
        <label className="text-xs text-white/50 block mb-1">
          Outline — {style.outlineWidth}px
        </label>
        <input
          type="range"
          min={0} max={8} step={0.5}
          value={style.outlineWidth}
          onChange={(e) => setStyle({ outlineWidth: parseFloat(e.target.value) })}
          className="w-full accent-accent"
        />
      </div>

      {/* Position */}
      <div>
        <label className="text-xs text-white/50 block mb-1">
          Vertical position — {Math.round(style.positionY * 100)}%
        </label>
        <input
          type="range"
          min={0.1} max={0.95} step={0.01}
          value={style.positionY}
          onChange={(e) => setStyle({ positionY: parseFloat(e.target.value) })}
          className="w-full accent-accent"
        />
      </div>

      {/* Colors */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-white/50 block mb-1">Text colour</label>
          <input
            type="color"
            value={style.color}
            onChange={(e) => setStyle({ color: e.target.value })}
            className="w-full h-8 bg-panel2 rounded cursor-pointer"
          />
        </div>
        <div>
          <label className="text-xs text-white/50 block mb-1">Outline colour</label>
          <input
            type="color"
            value={style.outline}
            onChange={(e) => setStyle({ outline: e.target.value })}
            className="w-full h-8 bg-panel2 rounded cursor-pointer"
          />
        </div>
      </div>

      {/* Align */}
      <div>
        <label className="text-xs text-white/50 block mb-1">Alignment</label>
        <div className="grid grid-cols-3 gap-1">
          {(["left", "center", "right"] as const).map((a) => (
            <button
              key={a}
              onClick={() => setStyle({ align: a })}
              className={`text-xs py-1.5 rounded ${style.align === a ? "bg-accent" : "bg-panel2 hover:bg-panel2/70"}`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {/* Bold */}
      <div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={style.bold}
            onChange={(e) => setStyle({ bold: e.target.checked })}
            className="accent-accent"
          />
          <span className="text-sm">Bold</span>
        </label>
      </div>
    </div>
  );
}