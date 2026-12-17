import { create } from "zustand";
import type { Caption, CaptionStyle, VideoMeta } from "../types";

const DEFAULT_STYLE: CaptionStyle = {
  fontFamily: "Noto Sans Sinhala",
  fontSize: 42,
  color: "#ffffff",
  outline: "#000000",
  outlineWidth: 3,
  background: "#000000",
  backgroundOpacity: 0,
  bold: true,
  positionY: 0.85,
  align: "center",
};

interface EditorState {
  // media
  videoFile: File | null;
  videoUrl: string | null;
  videoMeta: VideoMeta | null;

  // captions
  captions: Caption[];
  selectedId: string | null;

  // playback
  currentTime: number;
  isPlaying: boolean;

  // style
  style: CaptionStyle;

  // transcription
  language: "si" | "en" | "auto";
  isTranscribing: boolean;
  transcribeProgress: string;
  transcribeError: string | null;
  modelUsed: string | null;
  transcribeWarning: string | null;

  // actions
  setVideo: (file: File, url: string, meta: VideoMeta) => void;
  clearVideo: () => void;
  setCaptions: (c: Caption[]) => void;
  updateCaption: (id: string, patch: Partial<Caption>) => void;
  addCaption: (after?: string) => void;
  deleteCaption: (id: string) => void;
  selectCaption: (id: string | null) => void;
  setCurrentTime: (t: number) => void;
  setPlaying: (p: boolean) => void;
  setStyle: (patch: Partial<CaptionStyle>) => void;
  setLanguage: (l: "si" | "en" | "auto") => void;
  setTranscribing: (b: boolean) => void;
  setTranscribeProgress: (s: string) => void;
  setTranscribeError: (s: string | null) => void;
  setModelUsed: (s: string | null) => void;
  setTranscribeWarning: (s: string | null) => void;
}

export const useEditor = create<EditorState>((set, get) => ({
  videoFile: null,
  videoUrl: null,
  videoMeta: null,
  captions: [],
  selectedId: null,
  currentTime: 0,
  isPlaying: false,
  style: DEFAULT_STYLE,
  language: "si",
  isTranscribing: false,
  transcribeProgress: "",
  transcribeError: null,
  modelUsed: null,
  transcribeWarning: null,

  setVideo: (file, url, meta) =>
    set({
      videoFile: file,
      videoUrl: url,
      videoMeta: meta,
      captions: [],
      selectedId: null,
      currentTime: 0,
      transcribeError: null,
      transcribeWarning: null,
      modelUsed: null,
    }),
  clearVideo: () =>
    set({
      videoFile: null,
      videoUrl: null,
      videoMeta: null,
      captions: [],
      selectedId: null,
    }),
  setCaptions: (c) => set({ captions: c }),
  updateCaption: (id, patch) =>
    set((s) => ({
      captions: s.captions.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })),
  addCaption: (after) =>
    set((s) => {
      const idx = after ? s.captions.findIndex((c) => c.id === after) : -1;
      const prev = idx >= 0 ? s.captions[idx] : s.captions[s.captions.length - 1];
      const start = prev ? prev.end + 0.1 : 0;
      const end = start + 2;
      const newCap: Caption = {
        id: crypto.randomUUID(),
        start,
        end,
        text: "New caption",
      };
      const next = [...s.captions];
      if (idx >= 0) next.splice(idx + 1, 0, newCap);
      else next.push(newCap);
      return { captions: next, selectedId: newCap.id };
    }),
  deleteCaption: (id) =>
    set((s) => ({
      captions: s.captions.filter((c) => c.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),
  selectCaption: (id) => set({ selectedId: id }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setPlaying: (p) => set({ isPlaying: p }),
  setStyle: (patch) => set((s) => ({ style: { ...s.style, ...patch } })),
  setLanguage: (l) => set({ language: l }),
  setTranscribing: (b) => set({ isTranscribing: b }),
  setTranscribeProgress: (s) => set({ transcribeProgress: s }),
  setTranscribeError: (s) => set({ transcribeError: s }),
  setModelUsed: (s) => set({ modelUsed: s }),
  setTranscribeWarning: (s) => set({ transcribeWarning: s }),
}));