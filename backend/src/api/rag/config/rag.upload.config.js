import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { BadRequestError } from "../../../utils/errors/index.js";

const DEFAULT_MAX_UPLOAD_MB = 10;

/**
 * Absolute directory where RAG PDFs are stored.
 * `storage_path` values in the `documents` table are relative to this folder
 * (for example "1/1717000000000-ab12cd34.pdf").
 */
export const getRagUploadRoot = () =>
  path.resolve(process.cwd(), process.env.RAG_UPLOAD_DIR || "uploads/rag");

/** Maximum allowed upload size in megabytes. */
export const getMaxUploadMb = () => {
  const value = Number(process.env.RAG_MAX_UPLOAD_MB);
  return value > 0 ? value : DEFAULT_MAX_UPLOAD_MB;
};

/**
 * Files are saved as <uploadRoot>/<userId>/<timestamp>-<random>.pdf.
 * The original name is never used on disk, so uploads cannot overwrite each
 * other or escape the upload folder.
 */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userDir = path.join(getRagUploadRoot(), String(req.user.id));
    fs.mkdir(userDir, { recursive: true }, (error) => cb(error, userDir));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.pdf`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === "application/pdf";
  const isPdfExtension = path.extname(file.originalname).toLowerCase() === ".pdf";

  if (!isPdfMime || !isPdfExtension) {
    return cb(new BadRequestError("Only PDF files are allowed"));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: getMaxUploadMb() * 1024 * 1024,
    files: 1,
  },
});

/** Accepts one PDF in the multipart field named `file`. */
export const uploadSinglePdf = upload.single("file");

/**
 * Turns Multer errors (file too large, wrong field name, ...) into 400 responses.
 * Must be registered right after `uploadSinglePdf` in the route.
 */
export const createDocumentMulterErrorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(
        new BadRequestError(`File is too large. Maximum size is ${getMaxUploadMb()}MB`),
      );
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return next(
        new BadRequestError('Upload exactly one PDF in the form field named "file"'),
      );
    }
    return next(new BadRequestError(err.message));
  }
  next(err);
};
