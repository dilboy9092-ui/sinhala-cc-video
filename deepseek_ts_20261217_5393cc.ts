// src/store/editor.ts
import { create } from "zustand";
import type { Caption, VideoMeta } from "../types";

interface EditorState {
  videoFile: File | null;
  videoUrl: string | null;
  videoMeta: VideoMeta | null;
  captions: Caption[];
  currentTime: number;
  isPlaying: boolean;
  selectedId: string | null;
  isTranscribing: boolean;
  transcriptionProgress: string;
  transcriptionError: string | null;
  language: "si" | "en" | "auto";
  style: CaptionStyle;
  
  // actions
  setVideo: (f: File) => void;
  setCaptions: (c: Caption[]) => void;
  updateCaption: (id: string, patch: Partial<Caption>) => void;
  addCaption: () => void;
  deleteCaption: (id: string) => void;
  selectCaption: (id: string | null) => void;
  setCurrentTime: (t: number) => void;
  setPlaying: (p: boolean) => void;
  setLanguage: (l: "si" | "en" | "auto") => void;
  setStyle: (s: Partial<CaptionStyle>) => void;
  // transcribe
  setTranscribing: (b: boolean) => void;
  setProgress: (s: string) => void;
  setError: (s: string | null) => void;
}