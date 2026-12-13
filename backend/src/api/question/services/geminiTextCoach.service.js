// Gemini initialization and configuration
import { GoogleGenAI } from "@google/genai";
import {
  BadRequestError,
  ServiceUnavailableError,
} from "../../../utils/errors/index.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_TEXT_MODEL =
  process.env.GEMINI_TEXT_MODEL || "gemini-2.5-flash-lite";

if (!GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY environment variable is required");
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// JSON response parser
function parseJsonObjectFromGeminiText(raw) {
  if (!raw || typeof raw !== "string") return null;
  let t = raw.trim();
  if (t.startsWith("```")) {
    t = t.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "");
  }
  try {
    const v = JSON.parse(t);
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

// Gemini API request function

async function fetchGeminiJsonTextResponse(userPrompt, maxOutputTokens = 300) {
  const response = await ai.models.generateContent({
    model: GEMINI_TEXT_MODEL,
    contents: userPrompt,
    config: {
      maxOutputTokens,
    },
  });

  const text = response?.text;
  return typeof text === "string" ? text : "";
}

// Gemini AI service
/**
 * Improves a question draft (grammar, clarity) and returns rewrite + tips.
 * @param {{ title: string; content: string }} param
 * @returns {Promise<{
 *   summary: string,
 *   improvedTitle: string,
 *   improvedContent: string,
 *   tips: string[]
 * }>}
 */
export const generateQuestionDraftCoachService = async ({ title, content }) => {
  const userPrompt = `You help learners write clearer technical forum questions.

Question TITLE:
${title}

Question BODY (markdown allowed):
${content}

Rewrite the draft so grammar, spelling, punctuation, and sentence flow are correct, and the ask is clearer for classmates and mentors. Keep the learner's meaning and technical details. Do not invent facts they did not write. Do not solve the problem or write an answer.

Reply with ONLY valid JSON (no markdown fences), exactly this shape:
{
  "summary":"one short sentence about what you improved",
  "improvedTitle":"clearer title",
  "improvedContent":"clearer body text",
  "tips":["...","..."]
}
Rules:
- improvedTitle: one clear question-style title, under 120 characters, fixed grammar.
- improvedContent: rewritten details with better grammar and structure; keep useful code/errors if present; markdown ok; under 2500 characters.
- tips: 2 to 4 short strings (each under 120 characters) on what still helps (context, expected vs actual, reproducibility).
- Do not claim the question is "correct" or grade homework.`;

  try {
    const raw = await fetchGeminiJsonTextResponse(userPrompt, 1200);
    const parsed = parseJsonObjectFromGeminiText(raw);

    const summary =
      typeof parsed?.summary === "string" && parsed.summary.trim()
        ? parsed.summary.trim().slice(0, 280)
        : "Improved grammar and clarity for your title and details.";

    const improvedTitle =
      typeof parsed?.improvedTitle === "string" && parsed.improvedTitle.trim()
        ? parsed.improvedTitle.trim().slice(0, 200)
        : title.trim();

    const improvedContent =
      typeof parsed?.improvedContent === "string" &&
      parsed.improvedContent.trim()
        ? parsed.improvedContent.trim().slice(0, 4000)
        : content.trim();

    let tips = Array.isArray(parsed?.tips)
      ? parsed.tips
          .filter((t) => typeof t === "string" && t.trim())
          .map((t) => t.trim().slice(0, 160))
      : [];
    tips = tips.slice(0, 4);
    if (tips.length === 0) {
      tips = [
        "Add any error messages or exact behavior you see.",
        "Say what you already tried and what you expected instead.",
      ];
    }

    return { summary, improvedTitle, improvedContent, tips };
  } catch (error) {
    console.error("generateQuestionDraftCoachService:", error);
    throw new ServiceUnavailableError(
      "AI draft suggestions are temporarily unavailable. Please try again later.",
    );
  }
};
const TRANSLATE_TARGETS = {
  amharic: { label: "Amharic", promptName: "Amharic (አማርኛ)" },
  tigrinya: { label: "Tigrigna", promptName: "Tigrinya / Tigrigna (ትግርኛ)" },
};

/**
 * Translate a question draft into Amharic or Tigrigna for review before posting.
 * @param {{ title: string; content: string; language: string }} param
 * @returns {Promise<{
 *   language: string,
 *   languageLabel: string,
 *   translatedTitle: string,
 *   translatedContent: string,
 *   note: string
 * }>}
 */
export const translateQuestionDraftService = async ({
  title,
  content,
  language,
}) => {
  const target = TRANSLATE_TARGETS[language];
  if (!target) {
    throw new BadRequestError(
      "Supported languages are Amharic and Tigrigna.",
    );
  }

  const userPrompt = `You translate technical forum questions for Evangadi learners.

Target language: ${target.promptName}

Question TITLE:
${title}

Question BODY (markdown allowed):
${content}

Translate the title and body into the target language. Keep the learner's meaning. Keep code, error messages, URLs, library names, and file paths in the original language (usually English). Do not answer the question.

Reply with ONLY valid JSON (no markdown fences), exactly this shape:
{
  "translatedTitle":"...",
  "translatedContent":"...",
  "note":"one short sentence about the translation"
}
Rules:
- translatedTitle: under 255 characters.
- translatedContent: full translation of the body; under 8000 characters; markdown ok.
- note: under 200 characters, plain language.`;

  try {
    const raw = await fetchGeminiJsonTextResponse(userPrompt, 4096);
    const parsed = parseJsonObjectFromGeminiText(raw);

    const translatedTitle =
      typeof parsed?.translatedTitle === "string" &&
      parsed.translatedTitle.trim()
        ? parsed.translatedTitle.trim().slice(0, 255)
        : title.trim();

    const translatedContent =
      typeof parsed?.translatedContent === "string" &&
      parsed.translatedContent.trim()
        ? parsed.translatedContent.trim().slice(0, 8000)
        : content.trim();

    const note =
      typeof parsed?.note === "string" && parsed.note.trim()
        ? parsed.note.trim().slice(0, 280)
        : `Translated to ${target.label}. Review carefully before posting.`;

    return {
      language,
      languageLabel: target.label,
      translatedTitle,
      translatedContent,
      note,
    };
  } catch (error) {
    console.error("translateQuestionDraftService:", error);
    throw new ServiceUnavailableError(
      "AI translation is temporarily unavailable. Please try again later.",
    );
  }
};

/**
 * Generate a helpful AI answer draft for a forum question (study aid, not graded).
 * @param {{ questionTitle: string; questionContent: string }} param
 * @returns {Promise<{ answer: string; note: string }>}
 */
export const generateAiAnswerForQuestionService = async ({
  questionTitle,
  questionContent,
}) => {
  const userPrompt = `You are a helpful teaching assistant for Evangadi Forum learners.

QUESTION TITLE:
${questionTitle}

QUESTION BODY:
${questionContent}

Write a clear, practical answer that helps the learner understand the topic.
Use markdown (short headings, bullets, or fenced code when useful).
Keep it educational: explain concepts, give examples when helpful, and note what to try next.
Do not claim to grade homework. If the question is vague, answer what you can and say what details would help.

Reply with ONLY valid JSON (no markdown fences around the JSON), exactly this shape:
{
  "answer":"markdown answer text",
  "note":"one short disclaimer sentence"
}
Rules:
- answer: under 3500 characters.
- note: under 180 characters, plain language (e.g. verify with docs/mentors).`;

  try {
    const raw = await fetchGeminiJsonTextResponse(userPrompt, 4096);
    const parsed = parseJsonObjectFromGeminiText(raw);

    const answer =
      typeof parsed?.answer === "string" && parsed.answer.trim()
        ? parsed.answer.trim().slice(0, 4000)
        : "";

    if (!answer) {
      throw new Error("Empty AI answer payload");
    }

    const note =
      typeof parsed?.note === "string" && parsed.note.trim()
        ? parsed.note.trim().slice(0, 200)
        : "AI study aid — verify important details with course materials or mentors.";

    return { answer, note };
  } catch (error) {
    console.error("generateAiAnswerForQuestionService:", error);
    throw new ServiceUnavailableError(
      "AI answer is temporarily unavailable. Please try again later.",
    );
  }
};

// Gemini evaluation and response parsing//T-18 start here
/**
 * Whether a draft answer seems to address the question (relevance, not correctness).
 * @param {{ questionTitle: string; questionContent: string; answerText: string }} param
 * @returns {Promise<{ level: string; note: string }>}
 */

export const assessAnswerAgainstQuestionService = async ({
  questionTitle,
  questionContent,
  answerText,
}) => {
  const userPrompt = `You review whether a forum ANSWER draft addresses the QUESTION (relevance and completeness of engagement – not whether the answer is factually correct).

QUESTION TITLE:
${questionTitle}

QUESTION BODY:
${questionContent}

ANSWER DRAFT:
${answerText}

Reply with ONLY valid JSON (no markdown fences), exactly this shape:
{
    "level":"strong"|"partial"|"weak",
    "note":"one short sentence"
}
Rules:
- level: "strong" if the draft clearly engages with the question; "partial" if somewhat related but missing key parts of the ask; "weak" if mostly off-topic or too vague.
- note: one sentence, plain language, no markdown, under 200 characters. Frame as fit/relevance, not grading.`;

  try {
    const raw = await fetchGeminiJsonTextResponse(userPrompt);
    const parsed = parseJsonObjectFromGeminiText(raw);
    const levelRaw = parsed?.level;
    const noteRaw = parsed?.note;
    const level =
      levelRaw === "strong" || levelRaw === "partial" || levelRaw === "weak"
        ? levelRaw
        : "partial";
    const note =
      typeof noteRaw === "string" && noteRaw.trim()
        ? noteRaw.trim().slice(0, 280)
        : "Could not summarize fit; treat this as a partial match.";
    return { level, note };
  } catch (error) {
    console.error("assessAnswerAgainstQuestionService:", error);
    throw new ServiceUnavailableError(
      "AI fit check is temporarily unavailable. Please try again later.",
    );
  }
};
// T-18 end here
