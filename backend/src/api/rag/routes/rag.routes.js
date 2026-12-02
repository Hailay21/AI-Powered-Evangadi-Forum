import express from "express";
import { authenticateUser } from "../../../middleware/authentication.js";
import { documentIdParamValidation } from "../validations/rag.validation.js";
import { deleteDocumentController } from "../controller/rag.controller.js";

const router = express.Router();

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

export default router;
