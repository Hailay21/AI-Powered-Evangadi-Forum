import { GoogleGenAI, Type } from "@google/genai";

// Same model and dimensionality as the Milestone 2 question embeddings
// (src/api/question/service/vector.service.js), so all vectors are comparable.
const GEMINI_EMBEDDING_MODEL =
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2";
export const RAG_EMBEDDING_DIMENSIONS = 768;

// Texts per Gemini batchEmbedContents request (API allows up to 100).
export const RAG_EMBEDDING_BATCH_SIZE = 50;

// guy's add  your task in this  between

const INVALID_ANSWER_MESSAGE =
  "Gemini returned an invalid answer. Please try again later.";

/**
 * Ask Gemini to answer `question` using only `chunks` (query-document.md:
 * answerFromRagChunksService). The reply is validated; citation numbers are
 * kept only if they point at one of the provided excerpts.
 * @param {string} question
 * @param {Array<{ chunk_index: number, page_start: number|null, page_end: number|null, excerpt: string }>} chunks
 *   excerpts in prompt order (ref 1 = chunks[0])
 * @param {{ generateJson?: Function }} [options] test seam
 * @returns {Promise<{ answer: string, found: boolean, refs: number[] }>}
 * @throws {ServiceUnavailableError} Gemini failure or an unusable reply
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

  // Keep only real excerpt numbers, once each, in ascending order.
  const refs = parsed.found
    ? [...new Set(parsed.citations)]
        .filter(
          (ref) => Number.isInteger(ref) && ref >= 1 && ref <= chunks.length,
        )
        .sort((a, b) => a - b)
    : [];

  return { answer, found: parsed.found, refs };
}
