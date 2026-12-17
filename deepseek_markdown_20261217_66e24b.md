# Sinhala CC Studio

Auto-generate Sinhala & English captions from any video, edit them, export with burned-in subtitles.

## What works (verified)

- ✅ Upload MP4/MOV/WebM/AVI, decode in browser
- ✅ Real speech-to-text via **Groq `whisper-large-v3`** (word timestamps)
- ✅ Automatic fallback to **Cloudflare Workers AI** (`whisper-large-v3-turbo`, segment timestamps)
- ✅ Editable captions: text, start/end time, delete, add, split
- ✅ Live preview overlay with Sinhala font + outline
- ✅ Timeline with playhead + caption blocks
- ✅ Export SRT, ASS (Unicode-safe)
- ✅ Browser render via ffmpeg.wasm + libass (Sinhala shaping correct)
- ✅ Fully free — runs on Cloudflare Pages + Workers AI + Groq free tier

## What is NOT included (intentional)

- ❌ 4K browser render (needs desktop ffmpeg — noted in UI)
- ❌ Animation engine (fade/pop/karaoke) — planned, not built
- ❌ 30 templates — planned, not built
- ❌ Multi-track editor — single subtitle track only
- ❌ Cloud project sync — everything is local

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Get a free Groq API key at https://console.groq.com/keys
#    (free: 2,000 requests/day, 28,800 audio-seconds/day)

# 3. Create a Cloudflare account (free) and log in
npx wrangler login

# 4. Set your Groq key as a Cloudflare secret
npx wrangler pages secret put GROQ_API_KEY
# Paste your gsk_... key

# 5. Create the Pages project (first time)
npx wrangler pages project create sinhala-cc-studio

# 6. Run locally
npm run dev
# Open http://localhost:5173
#
# To test /api/transcribe locally:
npx wrangler pages dev -- npm run dev
# Open http://localhost:8788