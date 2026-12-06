import { body, param, query } from "express-validator";
import { validationErrorHandler } from "../../../middleware/validation-handler.js";

/**
 * Validates the `:documentId` path param shared by all single-document RAG routes.
 */
export const documentIdParamValidation = [
  param("documentId")
    .isInt({ min: 1 })
    .withMessage("Document ID must be a positive integer")
    .toInt(),
  validationErrorHandler,
];

export const searchDocumentValidation = [
  //...documentIdParamValidation.slice(0, -1),
  param("documentId").notEmpty().withMessage("Document ID is required"),

  query("query")
    .trim()
    .notEmpty()
    .withMessage("Search query is required")
    .isLength({ max: 2000 })
    .withMessage("Search query must not exceed 2000 characters"),
  query("k")
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage("k must be between 1 and 20")
    .toInt(),
  validationErrorHandler,
];

// POST /api/rag/documents/:documentId/query
// Body: { "query": "..." }

export const queryDocumentBodyValidation = [
  param("documentId")
    .isInt({ min: 1 })
    .withMessage("Document ID must be a positive integer")
    .toInt(),

  body("query")
    .isString()
    .withMessage("query must be a string")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("query is required")
    .bail()
    .isLength({ max: 2000 })
    .withMessage("query must be at most 2000 characters"),

  validationErrorHandler,
];
