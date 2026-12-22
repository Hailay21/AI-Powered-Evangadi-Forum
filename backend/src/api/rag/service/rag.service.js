import fs from "fs/promises";
import path from "path";
import { PDFParse } from "pdf-parse";
import { db, safeExecute } from "../../../../db/config.js";
import { BadRequestError, NotFoundError } from "../../../utils/errors/index.js";
import {
  calculateCosineSimilarity,
  generateQuestionEmbedding,
} from "../../question/services/vector.service.js";
import { getRagUploadRoot } from "../config/rag.upload.config.js";
import { answerFromRagChunksService } from "./ragGemini.service.js";

const PDF_MAGIC_BYTES = "%PDF-";
const EMBEDDING_BATCH_SIZE = 5;
const MAX_ERROR_MESSAGE_LENGTH = 500;

/** Reads a positive integer from the environment, falling back to a default. */
const intEnv = (name, fallback) => {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

/** Reads a bounded number from the environment (used by search threshold / k). */
const readNumberSetting = (name, fallback, min, max) => {
  const rawValue = process.env[name];
  if (rawValue === undefined || rawValue === "") return fallback;
  const value = Number(rawValue);
  return Number.isFinite(value) && value >= min && value <= max
    ? value
    : fallback;
};

const RAG_SEARCH_DEFAULT_K = intEnv("RAG_SEARCH_DEFAULT_K", 5);
const RAG_SIMILARITY_THRESHOLD = readNumberSetting(
  "RAG_SEARCH_THRESHOLD",
  0.45,
  0,
  1,
);
const DEFAULT_SEARCH_RESULTS = Math.floor(
  readNumberSetting("RAG_SEARCH_K", 10, 1, 20),
);

/**
 * Resolves a stored relative path to an absolute path on disk.
 * Returns null if the path would escape the upload directory.
 */
const resolveStoragePath = (storagePath) => {
  const uploadRoot = getRagUploadRoot();
  const absolutePath = path.resolve(uploadRoot, storagePath);
  const insideRoot = absolutePath.startsWith(uploadRoot + path.sep);
  return insideRoot ? absolutePath : null;
};

/** Best-effort file removal; a missing file is not an error. */
const removeFileQuietly = async (absolutePath) => {
  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    if (error?.code !== "ENOENT") {
      console.warn(`Could not remove file ${absolutePath}:`, error.message);
    }
  }
};

/**
 * Fetches a document and confirms it belongs to the given user.
 * Not-found and not-owned both return 404 so document ids are not leaked.
 *
 * @param {number} documentId
 * @param {number} userId
 * @param {{ requireReady?: boolean }} [options]
 * @returns {Promise<object>}
 * @throws {NotFoundError|BadRequestError}
 */
export const assertOwnedDocument = async (
  documentId,
  userId,
  { requireReady = false } = {},
) => {
  const rows = await safeExecute(
    `SELECT document_id AS id,
            document_id AS documentId,
            user_id AS userId,
            title,
            mime_type AS mimeType,
            storage_path AS storagePath,
            byte_size AS byteSize,
            status,
            error_message AS errorMessage,
            created_at AS createdAt,
            updated_at AS updatedAt
     FROM documents
     WHERE document_id = ? AND user_id = ?
     LIMIT 1`,
    [documentId, userId],
  );

  if (rows.length === 0) {
    throw new NotFoundError("Document not found");
  }

  if (requireReady && rows[0].status !== "ready") {
    throw new BadRequestError(
      `Document is not ready for use (status: ${rows[0].status}).`,
    );
  }

  return rows[0];
};

// ---------------------------------------------------------------------------
// T-22: Upload & process a PDF
// ---------------------------------------------------------------------------

/** Collapses all whitespace (including line breaks) into single spaces. */
const normalizeText = (value) => value.replace(/\s+/g, " ").trim();

/**
 * Splits page texts into overlapping character windows and records which
 * pages each chunk came from.
 *
 * @param {Array<{ num: number, text: string }>} pages
 * @returns {{ fullTextLength: number, chunks: Array<{ content: string, pageStart: number, pageEnd: number }> }}
 */
export const buildChunks = (pages) => {
  const chunkSize = intEnv("RAG_CHUNK_CHARS", 900);
  const overlap = Math.min(
    intEnv("RAG_CHUNK_OVERLAP", 120),
    Math.floor(chunkSize / 2),
  );

  // Join all pages into one string while remembering where each page starts/ends.
  let fullText = "";
  const pageRanges = [];
  for (const page of pages) {
    const text = normalizeText(page.text || "");
    if (!text) continue;
    if (fullText) fullText += " ";
    const start = fullText.length;
    fullText += text;
    pageRanges.push({ num: page.num, start, end: fullText.length });
  }

  const chunks = [];
  let start = 0;
  while (start < fullText.length) {
    let end = Math.min(start + chunkSize, fullText.length);

    // Prefer ending on a word boundary instead of cutting a word in half.
    if (end < fullText.length) {
      const lastSpace = fullText.lastIndexOf(" ", end);
      if (lastSpace > start + chunkSize * 0.6) end = lastSpace;
    }

    const content = fullText.slice(start, end).trim();
    if (content) {
      const touchedPages = pageRanges.filter(
        (range) => range.start < end && range.end > start,
      );
      chunks.push({
        content,
        pageStart: touchedPages[0]?.num ?? null,
        pageEnd: touchedPages[touchedPages.length - 1]?.num ?? null,
      });
    }

    if (end >= fullText.length) break;
    // Step forward but keep `overlap` characters of context; always make progress.
    start = Math.max(end - overlap, start + 1);
  }

  return { fullTextLength: fullText.length, chunks };
};

/** Extracts text from a PDF buffer, page by page, using pdf-parse. */
const extractPdfPages = async (buffer) => {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return result.pages;
  } finally {
    await parser.destroy();
  }
};

/** Generates one Gemini embedding per chunk, a few at a time to respect rate limits. */
const embedChunks = async (chunks) => {
  const embeddings = [];
  for (let i = 0; i < chunks.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = chunks.slice(i, i + EMBEDDING_BATCH_SIZE);
    const results = await Promise.all(
      batch.map((chunk) =>
        generateQuestionEmbedding(chunk.content, {
          taskType: "RETRIEVAL_DOCUMENT",
        }),
      ),
    );
    embeddings.push(...results.map((result) => result.embedding));
  }
  return embeddings;
};

/** Saves all chunks and their vectors atomically (all or nothing). */
const storeChunksAndVectors = async (documentId, chunks, embeddings) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    for (let index = 0; index < chunks.length; index++) {
      const chunk = chunks[index];
      const [chunkResult] = await connection.execute(
        `INSERT INTO document_chunks (document_id, chunk_index, content, page_start, page_end)
         VALUES (?, ?, ?, ?, ?)`,
        [documentId, index, chunk.content, chunk.pageStart, chunk.pageEnd],
      );

      await connection.execute(
        `INSERT INTO document_chunk_vectors (chunk_id, source_text, embedding, status)
         VALUES (?, ?, ?, 'ready')`,
        [
          chunkResult.insertId,
          chunk.content,
          JSON.stringify(embeddings[index]),
        ],
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/** Runs the parse -> chunk -> embed -> store pipeline for a saved document. */
const processDocument = async ({ documentId, absolutePath }) => {
  const buffer = await fs.readFile(absolutePath);

  const pages = await extractPdfPages(buffer);
  const { fullTextLength, chunks } = buildChunks(pages);

  const minTextChars = intEnv("RAG_MIN_TEXT_CHARS", 50);
  if (fullTextLength < minTextChars) {
    throw new Error(
      "No readable text found in this PDF. Scanned or image-only PDFs are not supported.",
    );
  }

  const maxChunks = intEnv("RAG_MAX_CHUNKS_PER_DOC", 1000);
  if (chunks.length > maxChunks) {
    throw new Error(
      `PDF is too large to index (${chunks.length} chunks, maximum ${maxChunks}).`,
    );
  }

  const embeddings = await embedChunks(chunks);
  await storeChunksAndVectors(documentId, chunks, embeddings);
};

/** Loads a document row in the API response shape. */
const getDocumentRecord = async (documentId) => {
  const rows = await safeExecute(
    `SELECT document_id, title, mime_type, byte_size, status, error_message,
            created_at, updated_at, user_id, storage_path
     FROM documents
     WHERE document_id = ?`,
    [documentId],
  );

  if (!Array.isArray(rows) || rows.length === 0) {
    throw new NotFoundError("Document not found");
  }

  // BIGINT columns (byte_size, and sometimes ids) come back as strings from mysql2.
  return { ...rows[0], byte_size: Number(rows[0].byte_size) };
};

/**
 * T-22: Creates a document from an uploaded PDF and indexes it for search.
 *
 * Flow: quota check -> insert row as 'processing' -> parse PDF -> chunk ->
 * embed -> store chunks/vectors -> mark 'ready'. If indexing fails, the row is
 * marked 'failed' with an error message (the upload itself is still recorded).
 *
 * @param {{ file: Express.Multer.File, userId: number }} params
 * @returns {Promise<object>} The saved document record
 */
export const createDocumentFromUploadService = async ({ file, userId }) => {
  const absolutePath = file.path;

  try {
    // Reject files that only pretend to be PDFs.
    const handle = await fs.open(absolutePath, "r");
    const header = Buffer.alloc(PDF_MAGIC_BYTES.length);
    try {
      await handle.read(header, 0, header.length, 0);
    } finally {
      await handle.close();
    }
    if (header.toString("latin1") !== PDF_MAGIC_BYTES) {
      throw new BadRequestError("The uploaded file is not a valid PDF");
    }

    const maxPdfsPerUser = intEnv("RAG_MAX_PDFS_PER_USER", 20);
    const countRows = await safeExecute(
      "SELECT COUNT(*) AS total FROM documents WHERE user_id = ?",
      [userId],
    );
    const total = Number(countRows[0]?.total ?? 0);
    if (total >= maxPdfsPerUser) {
      throw new BadRequestError(
        `Document limit reached (${maxPdfsPerUser}). Delete a document before uploading another.`,
      );
    }
  } catch (error) {
    // Nothing was recorded yet, so do not leave the file behind.
    await removeFileQuietly(absolutePath);
    throw error;
  }

  const storagePath = path
    .relative(getRagUploadRoot(), absolutePath)
    .split(path.sep)
    .join("/");

  const insertResult = await safeExecute(
    `INSERT INTO documents (user_id, title, mime_type, storage_path, byte_size, status)
     VALUES (?, ?, ?, ?, ?, 'processing')`,
    [
      userId,
      file.originalname.slice(0, 512),
      file.mimetype,
      storagePath,
      file.size,
    ],
  );
  // mysql2 may return insertId as a number or a BigInt depending on config.
  const documentId = Number(insertResult.insertId);
  if (!Number.isInteger(documentId) || documentId < 1) {
    throw new Error("Failed to create document record");
  }

  try {
    await processDocument({ documentId, absolutePath });
    await safeExecute(
      "UPDATE documents SET status = 'ready' WHERE document_id = ?",
      [documentId],
    );
  } catch (error) {
    console.error(`RAG processing failed for document ${documentId}:`, error);
    await safeExecute(
      "UPDATE documents SET status = 'failed', error_message = ? WHERE document_id = ?",
      [
        String(error?.message || "Processing failed").slice(
          0,
          MAX_ERROR_MESSAGE_LENGTH,
        ),
        documentId,
      ],
    );
  }

  return getDocumentRecord(documentId);
};

// ---------------------------------------------------------------------------
// T-24: Get document metadata
// ---------------------------------------------------------------------------

/**
 * T-24: Returns processing status and metadata for one of the user's documents.
 * A document that does not exist and one owned by someone else both return 404,
 * so document ids are not leaked.
 *
 * @param {{ documentId: number, userId: number }} params
 * @returns {Promise<object>} The document record
 * @throws {NotFoundError}
 */
export const getDocumentMetaService = async ({ documentId, userId }) => {
  const rows = await safeExecute(
    `SELECT document_id, title, mime_type, byte_size, status, error_message,
            created_at, updated_at, user_id, storage_path
     FROM documents
     WHERE document_id = ? AND user_id = ?
     LIMIT 1`,
    [documentId, userId],
  );

  if (rows.length === 0) {
    throw new NotFoundError("Document not found");
  }

  // BIGINT columns come back as strings from mysql2.
  return { ...rows[0], byte_size: Number(rows[0].byte_size) };
};

// ---------------------------------------------------------------------------
// T-24: Delete a document
// ---------------------------------------------------------------------------

/**
 * T-24: Deletes a user's RAG document.
 * 1. Verify ownership
 * 2. Remove the PDF from disk (a missing file is fine)
 * 3. Delete the DB row; FK ON DELETE CASCADE removes chunks and vectors
 *
 * @param {{ documentId: number, userId: number }} params
 * @returns {Promise<{ id: number }>}
 */
export const deleteDocumentService = async ({ documentId, userId }) => {
  const document = await assertOwnedDocument(documentId, userId);

  const absolutePath = resolveStoragePath(document.storagePath);
  if (absolutePath) {
    try {
      await fs.unlink(absolutePath);
    } catch (error) {
      // File already gone: continue and clean up the database record.
      // Any other failure (permissions, file in use) stops here so the record
      // is kept and the user can retry instead of leaving an orphaned file.
      if (error?.code !== "ENOENT") {
        throw error;
      }
    }
  } else {
    console.warn(
      `Skipping file delete for document ${documentId}: storage path is outside the upload directory.`,
    );
  }

  await safeExecute(
    "DELETE FROM documents WHERE document_id = ? AND user_id = ?",
    [documentId, userId],
  );

  return { id: document.id };
};

// ---------------------------------------------------------------------------
// T-24: Stream document PDF file
// ---------------------------------------------------------------------------

/**
 * T-24: Resolves the absolute path of a user's PDF for streaming.
 * Uses assertOwnedDocument for ownership, then checks the file exists on disk.
 *
 * @param {{ documentId: number, userId: number }} params
 * @returns {Promise<{ absolutePath: string, title: string }>}
 * @throws {NotFoundError}
 */
export const getDocumentFilePathService = async ({ documentId, userId }) => {
  const document = await assertOwnedDocument(documentId, userId);
  const absolutePath = resolveStoragePath(document.storagePath);

  if (!absolutePath) {
    throw new NotFoundError("Document file not found");
  }

  try {
    await fs.access(absolutePath);
  } catch {
    throw new NotFoundError("Document file not found");
  }

  return { absolutePath, title: document.title };
};

// ---------------------------------------------------------------------------
// List documents for the authenticated user
// ---------------------------------------------------------------------------

/**
 * T-24: GET /api/rag/documents
 * Returns the authenticated user's PDFs, newest first.
 * Response fields match list-documents.md (snake_case API shape).
 *
 * @param {number} userId
 * @returns {Promise<object[]>}
 */
export const listDocumentsForUserService = async (userId) => {
  const rows = await safeExecute(
    `SELECT document_id, title, mime_type, byte_size, status, error_message,
            created_at, updated_at
     FROM documents
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId],
  );

  return rows.map((row) => ({
    document_id: row.document_id,
    title: row.title,
    mime_type: row.mime_type,
    byte_size: Number(row.byte_size),
    status: row.status,
    error_message: row.error_message,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
};

// ---------------------------------------------------------------------------
// T-23: Semantic search in a document
// ---------------------------------------------------------------------------

/**
 * GET /api/rag/documents/:documentId/search
 * Finds the most relevant chunks for a query inside one owned, ready PDF.
 *
 * @param {{ documentId: number, userId: number, query: string, k?: number }} params
 * @returns {Promise<{ query: string, results: Array<{ chunkId, chunkIndex, score, excerpt }> }>}
 */
export const searchInDocumentService = async ({
  documentId,
  userId,
  query,
  k = DEFAULT_SEARCH_RESULTS,
}) => {
  await assertOwnedDocument(documentId, userId, { requireReady: true });

  const queryEmbedding = await generateQuestionEmbedding(query, {
    taskType: "RETRIEVAL_QUERY",
  });

  const rows = await safeExecute(
    `SELECT
       c.chunk_id AS chunkId,
       c.chunk_index AS chunkIndex,
       c.content,
       c.page_start AS pageStart,
       c.page_end AS pageEnd,
       v.embedding
     FROM document_chunks c
     JOIN document_chunk_vectors v ON v.chunk_id = c.chunk_id
     WHERE c.document_id = ? AND v.status = 'ready'`,
    [documentId],
  );

  const rankedChunks = [];
  for (const row of rows) {
    try {
      const embedding =
        typeof row.embedding === "string"
          ? JSON.parse(row.embedding)
          : row.embedding;
      const score = calculateCosineSimilarity(
        queryEmbedding.embedding,
        embedding,
      );
      if (score >= RAG_SIMILARITY_THRESHOLD) {
        rankedChunks.push({ ...row, score });
      }
    } catch (error) {
      console.warn(`Skipping invalid vector for chunk ${row.chunkId}:`, error);
    }
  }

  rankedChunks.sort((a, b) => b.score - a.score);
  const limit = Math.min(Number(k) || DEFAULT_SEARCH_RESULTS, 20);

  return {
    query,
    results: rankedChunks.slice(0, limit).map((row) => ({
      chunkId: row.chunkId,
      chunkIndex: row.chunkIndex,
      score: Number(row.score.toFixed(6)),
      excerpt: row.content,
      // Also expose snake_case fields used by the grounded query / Gemini prompt.
      chunk_id: row.chunkId,
      chunk_index: row.chunkIndex,
      page_start: row.pageStart,
      page_end: row.pageEnd,
    })),
  };
};

// -----------------------------------------------------------------------------
// Grounded AI query (reuses searchInDocumentService)
// -----------------------------------------------------------------------------

export const RAG_QUERY_CONTEXT_K = RAG_SEARCH_DEFAULT_K;

export const RAG_NOT_FOUND_ANSWER =
  "I could not find information about this in the document.";

/**
 * POST /api/rag/documents/:documentId/query
 *
 * 1. Semantic search (ownership, ready status, RETRIEVAL_QUERY embedding).
 * 2. No relevant chunk → fixed "not found" answer, Gemini is not asked.
 * 3. Otherwise Gemini answers from the retrieved excerpts only.
 *
 * @param {number|string} userId
 * @param {number|string} documentId
 * @param {{ query: string }} options
 */
export async function queryDocumentService(userId, documentId, { query }) {
  const { query: question, results } = await searchInDocumentService({
    userId,
    documentId,
    query,
    k: RAG_QUERY_CONTEXT_K,
  });

  if (results.length === 0) {
    return { answer: RAG_NOT_FOUND_ANSWER, citations: [], chunks_used: [] };
  }

  const { answer, refs } = await answerFromRagChunksService(question, results);

  return {
    answer,
    citations: refs.map((ref) => {
      const source = results[ref - 1];
      return {
        ref,
        chunk_index: source.chunk_index,
        chunkIndex: source.chunkIndex,
        chunk_id: source.chunk_id,
        page_start: source.page_start,
        page_end: source.page_end,
      };
    }),
    chunks_used: results.map((result) => result.chunk_id),
  };
}
