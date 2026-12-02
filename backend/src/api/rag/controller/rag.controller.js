import { StatusCodes } from "http-status-codes";
import { deleteDocumentService } from "../service/rag.service.js";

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
