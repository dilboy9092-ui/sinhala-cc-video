// src/lib/audio.ts
import toWav from "audiobuffer-to-wav";

export interface AudioChunk {
  blob: Blob;
  offsetSec: number;
  durationSec: number;
}

const SAMPLE_RATE = 16000;
const CHUNK_SECONDS = 480; // 8 minutes
const MAX_BYTES = 20 * 1024 * 1024; // 20 MB safety margin under Groq 25 MB limit

export async function extractAudioChunks(file: File): Promise<AudioChunk[]> {
  const ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(await file.arrayBuffer());
  } finally {
    await ctx.close();
  }

  // Mono
  const mono = decoded.numberOfChannels > 1
    ? mixToMono(decoded)
    : decoded.getChannelData(0);

  const chunks: AudioChunk[] = [];
  const samplesPerChunk = CHUNK_SECONDS * SAMPLE_RATE;

  for (let start = 0; start < mono.length; start += samplesPerChunk) {
    const end = Math.min(start + samplesPerChunk, mono.length);
    const slice = mono.slice(start, end);
    const ab = new AudioBuffer({
      length: slice.length,
      numberOfChannels: 1,
      sampleRate: SAMPLE_RATE,
    });
    ab.copyToChannel(slice, 0);
    const wav = toWav(ab); // ArrayBuffer
    // size check
    if (wav.byteLength > MAX_BYTES) {
      throw new Error("Chunk too large — reduce CHUNK_SECONDS");
    }
    chunks.push({
      blob: new Blob([wav], { type: "audio/wav" }),
      offsetSec: start / SAMPLE_RATE,
      durationSec: slice.length / SAMPLE_RATE,
    });
  }
  return chunks;
}

function mixToMono(buf: AudioBuffer): Float32Array {
  const out = new Float32Array(buf.length);
  const n = buf.numberOfChannels;
  for (let c = 0; c < n; c++) {
    const data = buf.getChannelData(c);
    for (let i = 0; i < buf.length; i++) out[i] += data[i] / n;
  }
  return out;
}