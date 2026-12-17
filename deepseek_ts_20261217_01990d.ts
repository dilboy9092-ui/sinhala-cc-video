// functions/api/transcribe.ts
interface Env {
  GROQ_API_KEY?: string;
  AI: Ai;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  // parse formdata, try Groq then Workers AI
}