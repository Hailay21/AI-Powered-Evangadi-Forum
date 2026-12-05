import { StatusCodes } from "http-status-codes";
import { BadRequestError } from "../../../utils/errors/index.js";
import {
  createDocumentFromUploadService,
  deleteDocumentService,
  getDocumentMetaService,
  queryDocumentService,
} from "../service/rag.service.js";

/**
 * POST /api/rag/documents
 * Accepts a PDF (multipart field "file"), then parses, chunks and embeds it.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const createDocumentController = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new BadRequestError(
        'A PDF file is required in the form field "file"',
      );
    }

    const document = await createDocumentFromUploadService({
      file: req.file,
      userId: req.user.id,
    });

    res.status(StatusCodes.CREATED).json({
      success: true,
      message:
        document.status === "ready"
          ? "Document uploaded and processed."
          : "Document uploaded, but processing failed.",
      data: document,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/rag/documents/:documentId
 * Returns processing status and metadata for the authenticated user's document.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const getDocumentMetaController = async (req, res, next) => {
  try {
    const data = await getDocumentMetaService({
      documentId: req.params.documentId,
      userId: req.user?.id,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Document fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/rag/documents/:documentId
 * Deletes the authenticated user's PDF and its chunks/vectors.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const deleteDocumentController = async (req, res, next) => {
  try {
    const data = await deleteDocumentService({
      documentId: req.params.documentId,
      userId: req.user?.id,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Document deleted successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/rag/documents/:documentId/query { "query": "..." } (Task 3):
 * an answer grounded in the owner's document, with citations.
 */
export const queryDocumentController = async (req, res, next) => {
  try {
    const data = await queryDocumentService(
      req.user.id,
      req.params.documentId,
      { query: String(req.body.query).trim() },
    );
    res.status(StatusCodes.OK).json({
      success: true,
      message: "Answer and citations",
      data,
    });
  } catch (error) {
    next(error);
  }
};
// T-24: Get RAG Document Metadata
export const getDocumentMetaController = async (req, res, next) => {
  try {
    const data = await getDocumentMetaService({
      documentId: req.params.documentId,
      userId: req.user?.id,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Document fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};