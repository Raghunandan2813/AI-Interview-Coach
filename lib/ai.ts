import { createGroq } from "@ai-sdk/groq";

/**
 * The one Groq model every feature uses.
 *
 * Groq retires models outright: llama-3.3-70b-versatile was withdrawn, and
 * every call that still named it failed with "model does not exist", which
 * broke interview creation, feedback scoring and quizzes all at once. With the
 * id in one place, the next retirement is a one-line change.
 */
export const GROQ_MODEL_ID = "openai/gpt-oss-120b";

export function groqModel() {
  const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });
  return groq(GROQ_MODEL_ID);
}

/**
 * Pulls the question list out of a model reply. Models sometimes wrap the
 * array in a code fence or a sentence of preamble despite being told not to,
 * so a bare JSON.parse on the raw text is not enough.
 */
export function parseQuestionList(text: string): string[] {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const attempts = [cleaned];
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start !== -1 && end > start) attempts.push(cleaned.slice(start, end + 1));

  for (const candidate of attempts) {
    try {
      const parsed = JSON.parse(candidate);
      if (Array.isArray(parsed)) {
        return parsed.map((q) => String(q).trim()).filter(Boolean);
      }
    } catch {
      // try the next candidate
    }
  }
  return [];
}
