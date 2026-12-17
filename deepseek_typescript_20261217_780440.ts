import type { Caption, CaptionStyle } from "../types";

/**
 * Build an ASS subtitle file. Uses libass which does HarfBuzz shaping —
 * the ONLY reliable way to render Sinhala conjuncts (ශ්‍රී, ක්‍රි, ප්‍ර).
 */
export function buildAss(
  captions: Caption[],
  style: CaptionStyle,
  width: number,
  height: number,
): string {
  const lines: string[] = [];

  lines.push("[Script Info]");
  lines.push("ScriptType: v4.00+");
  lines.push(`PlayResX: ${width}`);
  lines.push(`PlayResY: ${height}`);
  lines.push("WrapStyle: 0");
  lines.push("ScaledBorderAndShadow: yes");
  lines.push("YCbCr Matrix: TV.709");
  lines.push("");

  // Vertical position from 0..1 → ASS \an + MarginV
  const alignCode = style.align === "left" ? 1 : style.align === "right" ? 3 : 2;
  const marginV = Math.round((1 - style.positionY) * height);

  const primary = hexToAss(style.color);
  const outline = hexToAss(style.outline);
  const back = hexToAssWithOpacity(style.background, style.backgroundOpacity);

  lines.push("[V4+ Styles]");
  lines.push(
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, " +
      "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, " +
      "Alignment, MarginL, MarginR, MarginV, Encoding",
  );
  lines.push(
    `Style: Default,${escapeStyleField(style.fontFamily)},${Math.round(style.fontSize)},` +
      `${primary},&H000000FF,${outline},${back},` +
      `${style.bold ? -1 : 0},0,0,0,100,100,0,0,1,${style.outlineWidth},0,` +
      `${alignCode},20,20,${marginV},1`,
  );
  lines.push("");

  lines.push("[Events]");
  lines.push(
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  );

  for (const c of captions) {
    const start = fmtAssTime(c.start);
    const end = fmtAssTime(c.end);
    const text = escapeAssText(c.text);
    lines.push(`Dialogue: 0,${start},${end},Default,,0,0,0,,${text}`);
  }

  return lines.join("\n");
}

function fmtAssTime(sec: number): string {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const secs = Math.floor(s % 60);
  const cs = Math.round((s - Math.floor(s)) * 100);
  return `${h}:${pad(m)}:${pad(secs)}.${pad(cs)}`;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function hexToAss(hex: string): string {
  // #RRGGBB → &H00BBGGRR (ASS is BGR)
  const h = hex.replace("#", "");
  const r = h.slice(0, 2);
  const g = h.slice(2, 4);
  const b = h.slice(4, 6);
  return `&H00${b}${g}${r}`.toUpperCase();
}

function hexToAssWithOpacity(hex: string, opacity: number): string {
  // opacity 0..1 → ASS alpha 0..255 (0 = opaque)
  const alpha = Math.round((1 - opacity) * 255);
  const h = hex.replace("#", "");
  const r = h.slice(0, 2);
  const g = h.slice(2, 4);
  const b = h.slice(4, 6);
  return `&H${alpha.toString(16).padStart(2, "0").toUpperCase()}${b}${g}${r}`.toUpperCase();
}

function escapeAssText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\{/g, "\\{")
    .replace(/\}/g, "\\}")
    .replace(/\n/g, "\\N");
}

function escapeStyleField(v: string): string {
  // Commas inside a style break the CSV — replace
  return v.replace(/,/g, " ");
}