import toWav from "audiobuffer-to-wav";

export interface AudioChunk {
  blob: Blob;
  offsetSec: number;
  durationSec: number;
}

const SAMPLE_RATE = 16000;
const CHUNK_SECONDS = 480;                    // 8 min
const MAX_BYTES = 20 * 1024 * 1024;           // safety margin under Groq's 25 MB

export async function extractAudioChunks(
  file: File,
  onProgress?: (msg: string) => void,
): Promise<AudioChunk[]> {
  onProgress?.("Decoding audio…");
  const ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
  let decoded: AudioBuffer;
  try {
    const arrayBuf = await file.arrayBuffer();
    decoded = await ctx.decodeAudioData(arrayBuf);
  } catch (e) {
    await ctx.close();
    throw new Error(
      "Could not decode audio from this video. The codec may be unsupported by your browser. " +
        "Try converting to MP4 (H.264/AAC) first.",
    );
  } finally {
    await ctx.close();
  }

  onProgress?.("Mixing to mono…");
  const mono =
    decoded.numberOfChannels > 1
      ? mixToMono(decoded)
      : decoded.getChannelData(0).slice();

  const chunks: AudioChunk[] = [];
  const samplesPerChunk = CHUNK_SECONDS * SAMPLE_RATE;
  const totalChunks = Math.ceil(mono.length / samplesPerChunk);

  for (let i = 0; i < totalChunks; i++) {
    const start = i * samplesPerChunk;
    const end = Math.min(start + samplesPerChunk, mono.length);
    const slice = mono.subarray(start, end);

    const ab = new AudioBuffer({
      length: slice.length,
      numberOfChannels: 1,
      sampleRate: SAMPLE_RATE,
    });
    ab.copyToChannel(slice, 0);

    const wav = toWav(ab);
    if (wav.byteLength > MAX_BYTES) {
      throw new Error(
        `Audio chunk too large (${(wav.byteLength / 1024 / 1024).toFixed(1)} MB). ` +
          `Reduce CHUNK_SECONDS in src/lib/audio.ts.`,
      );
    }

    chunks.push({
      blob: new Blob([wav], { type: "audio/wav" }),
      offsetSec: start / SAMPLE_RATE,
      durationSec: slice.length / SAMPLE_RATE,
    });

    onProgress?.(`Prepared chunk ${i + 1}/${totalChunks}`);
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

export async function readVideoMeta(file: File): Promise<{
  duration: number;
  width: number;
  height: number;
  hasAudio: boolean;
}> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.src = url;
    const cleanup = () => URL.revokeObjectURL(url);
    v.onloadedmetadata = () => {
      const meta = {
        duration: v.duration || 0,
        width: v.videoWidth,
        height: v.videoHeight,
        hasAudio: true, // best-effort; browser can't reliably detect
      };
      cleanup();
      resolve(meta);
    };
    v.onerror = () => {
      cleanup();
      reject(new Error("Could not read video metadata"));
    };
  });
}