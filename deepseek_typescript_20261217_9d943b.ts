// src/lib/captions.ts
export function segmentsToCaptions(segments: Segment[]): Caption[] {
  const out: Caption[] = [];
  for (const seg of segments) {
    const lines = splitIntoCues(seg);
    for (const line of lines) {
      out.push({
        id: crypto.randomUUID(),
        start: line.start,
        end: line.end,
        text: line.text,
        words: line.words,
        ...defaultStyle(),
      });
    }
  }
  return out;
}

function splitIntoCues(seg: Segment, maxChars = 84): { start: number; end: number; text: string; words?: Word[] }[] {
  // If fits, return as one
  if (seg.text.length <= maxChars) {
    return [{ start: seg.start, end: seg.end, text: seg.text, words: seg.words }];
  }
  // Split by sentence first
  const sentences = seg.text.split(/(?<=[.!?។])\s+/).filter(Boolean);
  const out = [];
  let cursor = 0; // relative to seg start
  for (const s of sentences) {
    // Could split further if too long
    const subSegs = s.length <= maxChars ? [s] : splitLongSentence(s, maxChars);
    for (const sub of subSegs) {
      const wordCount = sub.split(/\s+/).filter(Boolean).length;
      const totalWords = seg.text.split(/\s+/).filter(Boolean).length;
      // distribute time proportionally to word count
      const dur = (seg.end - seg.start) * (wordCount / totalWords);
      out.push({
        start: seg.start + cursor,
        end: seg.start + cursor + dur,
        text: sub,
        words: undefined, // simpler
      });
      cursor += dur;
    }
  }
  return out;
}