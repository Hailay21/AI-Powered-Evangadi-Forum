import { GoogleGenAI, Type } from "@google/genai";
import { ServiceUnavailableError } from "../../../utils/errors/index.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_TEXT_MODEL =
  process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite";

export const RAG_EMBEDDING_DIMENSIONS = 768;
export const RAG_EMBEDDING_BATCH_SIZE = 50;
export const RAG_ANSWER_MAX_CHARS = 8000;

const INVALID_ANSWER_MESSAGE =
  "Gemini returned an invalid answer. Please try again later.";

const RAG_ANSWER_SYSTEM_INSTRUCTION = `You answer questions using ONLY the numbered document excerpts provided.
If the excerpts do not contain enough information, set found to false and say you could not find the answer in the document.
When found is true, cite excerpt numbers in the citations array (1-based indexes into the excerpt list).
Do not invent facts that are not in the excerpts.`;

const RAG_ANSWER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answer: { type: Type.STRING },
    found: { type: Type.BOOLEAN },
    citations: {
      type: Type.ARRAY,
      items: { type: Type.INTEGER },
    },
  },
  required: ["answer", "found", "citations"],
};

const redactApiKey = (message) =>
  String(message || "").replace(/key=[^&\s]+/gi, "key=REDACTED");

const parseJsonObject = (raw) => {
  if (raw && typeof raw === "object") return raw;
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
};

const buildRagAnswerPrompt = (question, chunks) => {
  const excerpts = chunks
    .map((chunk, index) => {
      const pages =
        chunk.page_start != null
          ? ` (pages ${chunk.page_start}${
              chunk.page_end != null && chunk.page_end !== chunk.page_start
                ? `-${chunk.page_end}`
                : ""
            })`
          : "";
      return `[${index + 1}]${pages}\n${chunk.excerpt || chunk.content || ""}`;
    })
    .join("\n\n");

  return `Document excerpts:\n${excerpts}\n\nQuestion: ${question}\n\nRespond with JSON only.`;
};

const getAi = () => {
  if (!GEMINI_API_KEY) {
    throw new ServiceUnavailableError(
      "GEMINI_API_KEY is not configured on the server.",
    );
  }
  return new GoogleGenAI({ apiKey: GEMINI_API_KEY });
};

const geminiTextTransport = {
  async generateJson({ systemInstruction, prompt, responseSchema }) {
    const ai = getAi();
    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema,
      },
    });
    return response.text;
  },
};

/**
 * Ask Gemini to answer `question` using only `chunks`.
 * @param {string} question
 * @param {Array<{ chunk_index?: number, page_start?: number|null, page_end?: number|null, excerpt: string }>} chunks
 * @param {{ generateJson?: Function }} [options]
 * @returns {Promise<{ answer: string, found: boolean, refs: number[] }>}
 */
export async function answerFromRagChunksService(
  question,
  chunks,
  { generateJson = geminiTextTransport.generateJson } = {},
) {
  let raw;
  try {
    raw = await generateJson({
      systemInstruction: RAG_ANSWER_SYSTEM_INSTRUCTION,
      prompt: buildRagAnswerPrompt(question, chunks),
      responseSchema: RAG_ANSWER_SCHEMA,
    });
  } catch (error) {
    if (error instanceof ServiceUnavailableError) throw error;
    const status = error?.status ?? error?.statusCode ?? error?.code;
    console.error("Gemini RAG answer generation failed:", {
      model: GEMINI_TEXT_MODEL,
      status,
      message: redactApiKey(error?.message),
    });
    throw new ServiceUnavailableError(
      status === 429 || status === "RESOURCE_EXHAUSTED"
        ? "Gemini is rate limited or over quota. Please try again later."
        : "Gemini answer generation is temporarily unavailable. Please try again later.",
    );
  }

  const parsed = parseJsonObject(raw);
  const answer = typeof parsed?.answer === "string" ? parsed.answer.trim() : "";
  if (
    !parsed ||
    !answer ||
    answer.length > RAG_ANSWER_MAX_CHARS ||
    typeof parsed.found !== "boolean" ||
    !Array.isArray(parsed.citations)
  ) {
    console.error("Gemini RAG answer had an unexpected shape.");
    throw new ServiceUnavailableError(INVALID_ANSWER_MESSAGE);
  }

  const refs = parsed.found
    ? [...new Set(parsed.citations)]
        .filter(
          (ref) => Number.isInteger(ref) && ref >= 1 && ref <= chunks.length,
        )
        .sort((a, b) => a - b)
    : [];

  return { answer, found: parsed.found, refs };
}
