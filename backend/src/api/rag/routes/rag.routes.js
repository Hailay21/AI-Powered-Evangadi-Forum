import express from "express";
import { authenticateUser } from "../../../middleware/authentication.js";
import {
  documentIdParamValidation,
  queryDocumentBodyValidation,
  searchDocumentValidation,
} from "../validations/rag.validation.js";
import {
  createDocumentController,
  deleteDocumentController,
  getDocumentFileController,
  getDocumentMetaController,
  searchInDocumentController,
  queryDocumentController,
} from "../controller/rag.controller.js";
import {
  uploadSinglePdf,
  createDocumentMulterErrorHandler,
} from "../config/rag.upload.config.js";

const router = express.Router();

/**
 * @route POST /api/rag/documents
 * @desc Upload a PDF, extract its text, chunk it and store Gemini embeddings
 * @access Private
 */
router.post(
  "/documents",
  authenticateUser, // authenticate first so anonymous requests never write files
  uploadSinglePdf,
  createDocumentMulterErrorHandler,
  createDocumentController,
);

router.get(
  "/documents/:documentId/search",
  authenticateUser,
  searchDocumentValidation,
  searchInDocumentController,
);

/**
 * @route GET /api/rag/documents/:documentId
 * @desc Get processing status and metadata for one of your documents
 * @access Private
 */
router.get(
  "/documents/:documentId",
  authenticateUser,
  documentIdParamValidation,
  getDocumentMetaController,
);

/**
 * @route GET /api/rag/documents/:documentId/file
 * @desc Stream the owned PDF file (Content-Type: application/pdf)
 * @access Private
 */
router.get(
  "/documents/:documentId/file",
  authenticateUser,
  documentIdParamValidation,
  getDocumentFileController,
);

/**
 * @route DELETE /api/rag/documents/:documentId
 * @desc Delete a PDF from disk and cascade-delete its chunks and vectors
 * @access Private
 */
router.delete(
  "/documents/:documentId",
  authenticateUser,
  documentIdParamValidation,
  deleteDocumentController,
);

/**
 * @route POST /api/rag/documents/:documentId/query
 */
router.post(
  "/documents/:documentId/query",
  authenticateUser,
  queryDocumentBodyValidation,
  queryDocumentController,
);

export default router;
