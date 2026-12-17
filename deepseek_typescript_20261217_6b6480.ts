export interface Word {
  word: string;
  start: number;
  end: number;
  prob?: number;
}

export interface Segment {
  start: number;
  end: number;
  text: string;
  words?: Word[];
}

export interface Caption {
  id: string;
  start: number;
  end: number;
  text: string;
  words?: Word[];
}

export interface CaptionStyle {
  fontFamily: string;
  fontSize: number;       // px in preview scale
  color: string;          // hex
  outline: string;        // hex
  outlineWidth: number;
  background: string;     // hex
  backgroundOpacity: number;
  bold: boolean;
  positionY: number;      // 0..1 (0 = top, 1 = bottom)
  align: "left" | "center" | "right";
}

export interface VideoMeta {
  duration: number;
  width: number;
  height: number;
  fps?: number;
  hasAudio: boolean;
}

export interface TranscribeResponse {
  language?: string;
  duration?: number;
  model_used: string;
  segments: Segment[];
  warning?: string;
  error?: string;
}