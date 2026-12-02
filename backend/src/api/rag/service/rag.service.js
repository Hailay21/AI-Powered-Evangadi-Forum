import fs from "fs/promises";
import path from "path";
import { safeExecute } from "../../../../db/config.js";
import { NotFoundError } from "../../../utils/errors/index.js";

/**
 * Absolute directory where RAG PDFs are stored.
 * `storage_path` values in the `documents` table are relative to this folder.
 */
const getUploadRoot = () =>
  path.resolve(process.cwd(), process.env.RAG_UPLOAD_DIR || "uploads/rag");

/**
 * Resolves a stored relative path to an absolute path on disk.
 * Returns null if the path would escape the upload directory.
 */
const resolveStoragePath = (storagePath) => {
  const uploadRoot = getUploadRoot();
  const absolutePath = path.resolve(uploadRoot, storagePath);
  const insideRoot = absolutePath.startsWith(uploadRoot + path.sep);
  return insideRoot ? absolutePath : null;
};

/**
 * Fetches a document and confirms it belongs to the given user.
 * Not-found and not-owned both return 404 so document ids are not leaked.
 *
 * @param {number} documentId
 * @param {number} userId
 * @returns {Promise<{ id: number, userId: number, storagePath: string }>}
 * @throws {NotFoundError}
 */
export const assertOwnedDocument = async (documentId, userId) => {
  const rows = await safeExecute(
    `SELECT document_id AS id, user_id AS userId, storage_path AS storagePath
     FROM documents
     WHERE document_id = ? AND user_id = ?
     LIMIT 1`,
    [documentId, userId],
  );

  if (rows.length === 0) {
    throw new NotFoundError("Document not found");
  }

  return rows[0];
};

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
