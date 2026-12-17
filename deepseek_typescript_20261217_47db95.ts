import type { Caption, Segment, Word } from "../types";

const MAX_CHARS_PER_CUE = 84;   // ~2 lines × 42 chars for Sinhala
const MIN_CUE_DURATION = 0.6;
const MAX_CUE_DURATION = 7.0;

/** Turn raw segments from the backend into editable captions. */
export function segmentsToCaptions(segments: Segment[]): Caption[] {
  const out: Caption[] = [];

  for (const seg of segments) {
    const text = seg.text.trim();
    if (!text) continue;

    if (text.length <= MAX_CHARS_PER_CUE) {
      out.push(makeCaption(seg.start, seg.end, text, seg.words));
      continue;
    }

    // Sentence-split first
    const sentences = splitSentences(text);

    // If we have word timestamps, use them for precise timing
    if (seg.words && seg.words.length > 0) {
      const cues = wordsToCues(seg.words);
      for (const c of cues) out.push(makeCaption(c.start, c.end, c.text, c.words));
      continue;
    }

    // Else: distribute time proportionally by character count
    const totalChars = text.length;
    let cursor = seg.start;
    for (const sentence of sentences) {
      const pieces = sentence.length <= MAX_CHARS_PER_CUE
        ? [sentence]
        : splitLongSentence(sentence, MAX_CHARS_PER_CUE);

      for (const piece of pieces) {
        const dur = ((seg.end - seg.start) * piece.length) / totalChars;
        out.push(makeCaption(cursor, cursor + dur, piece, undefined));
        cursor += dur;
      }
    }
  }

  return enforceNonOverlap(out);
}

function makeCaption(start: number, end: number, text: string, words?: Word[]): Caption {
  return {
    id: crypto.randomUUID(),
    start: Math.max(0, start),
    end: Math.max(start + MIN_CUE_DURATION, end),
    text,
    words,
  };
}

function splitSentences(text: string): string[] {
  // Supports English . ! ? and Sinhala ។
  return text
    .split(/(?<=[.!?។])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitLongSentence(sentence: string, maxChars: number): string[] {
  const words = sentence.split(/\s+/);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length <= maxChars) {
      cur = cur ? cur + " " + w : w;
    } else {
      if (cur) out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function wordsToCues(words: Word[]): { start: number; end: number; text: string; words: Word[] }[] {
  const cues: { start: number; end: number; text: string; words: Word[] }[] = [];
  let cur: Word[] = [];
  let curChars = 0;

  const flush = () => {
    if (cur.length === 0) return;
    const start = cur[0].start;
    const end = Math.max(cur[cur.length - 1].end, start + MIN_CUE_DURATION);
    cues.push({
      start,
      end: Math.min(end, start + MAX_CUE_DURATION),
      text: cur.map((w) => w.word).join(" "),
      words: [...cur],
    });
    cur = [];
    curChars = 0;
  };

  for (const w of words) {
    const wlen = w.word.length + 1;
    if (curChars + wlen > MAX_CHARS_PER_CUE && cur.length > 0) flush();
    cur.push(w);
    curChars += wlen;
  }
  flush();

  return cues;
}

function enforceNonOverlap(captions: Caption[]): Caption[] {
  captions.sort((a, b) => a.start - b.start);
  for (let i = 0; i < captions.length - 1; i++) {
    const cur = captions[i];
    const next = captions[i + 1];
    if (cur.end > next.start) {
      cur.end = Math.max(cur.start + MIN_CUE_DURATION, next.start - 0.02);
    }
  }
  return captions;
}

/** Convert captions to word-by-word (one cue per word, chunked). */
export function captionsToWordByWord(captions: Caption[], wordsPerCue = 3): Caption[] {
  const out: Caption[] = [];
  for (const c of captions) {
    if (!c.words || c.words.length === 0) {
      out.push({ ...c });
      continue;
    }
    let i = 0;
    while (i < c.words.length) {
      const slice = c.words.slice(i, i + wordsPerCue);
      const start = slice[0].start;
      const end = Math.max(slice[slice.length - 1].end, start + 0.15);
      out.push({
        id: crypto.randomUUID(),
        start,
        end,
        text: slice.map((w) => w.word).join(" "),
        words: slice,
      });
      i += wordsPerCue;
    }
  }
  return enforceNonOverlap(out);
}