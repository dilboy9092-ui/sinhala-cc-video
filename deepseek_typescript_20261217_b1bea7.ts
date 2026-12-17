export function segmentsToCaptions(segments: Segment[], mode: "sentence" | "word" = "sentence"): Caption[] {
  const out: Caption[] = [];
  for (const seg of segments) {
    if (mode === "word" && seg.words && seg.words.length > 0) {
      // one cue per word
      for (const w of seg.words) {
        out.push(makeCaption({
          start: w.start,
          end: w.end,
          text: w.word,
          words: [w],
        }));
      }
    } else {
      // split sentence by sentence
      const cues = splitSegmentIntoCues(seg);
      for (const c of cues) out.push(makeCaption(c));
    }
  }
  return out;
}