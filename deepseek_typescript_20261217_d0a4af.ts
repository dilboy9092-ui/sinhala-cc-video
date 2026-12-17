// src/lib/transcript.ts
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
  // styling
  fontFamily: string;
  fontSize: number;
  color: string;
  // ...
}