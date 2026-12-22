import { StatusCodes } from "http-status-codes";
import {
  createQuestionWithVectorService,
  getQuestionsService,
  getSingleQuestionService,
  searchQuestionsSemanticService,
  getSimilarQuestionsService,
  updateQuestionService,
} from "../services/question.service.js";
import {
  generateQuestionDraftCoachService,
  translateQuestionDraftService,
  generateAiAnswerForQuestionService,
  assessAnswerAgainstQuestionService,
} from "../services/geminiTextCoach.service.js";

/**
 * Handles creating a new question.
 *
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} res - The Express response object.
 * @param {import('express').NextFunction} next - The Express next function.
 * @returns {Promise<void>}
 */
export const createQuestionController = async (req, res, next) => {
  try {
    const { title, content } = req.body;
    const result = await createQuestionWithVectorService({
      userId: req.user?.id, // author id (authenticated user)
      title,
      content,
    });

    res.status(StatusCodes.CREATED).json({
      success: true,
      message: "Question posted successfully.",
      data: result.question,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Handles AI coaching for a question draft (title + body).
 */
export const generateQuestionDraftCoachController = async (req, res, next) => {
  try {
    const { title, content } = req.body;
    const data = await generateQuestionDraftCoachService({ title, content });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Draft suggestions generated.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Handles AI translation of a question draft (Amharic / Tigrigna).
 */
export const translateQuestionDraftController = async (req, res, next) => {
  try {
    const { title, content, language } = req.body;
    const data = await translateQuestionDraftService({
      title,
      content,
      language,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Draft translation generated.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const searchQuestionsSemanticController = async (req, res, next) => {
  try {
    const result = await searchQuestionsSemanticService({
      query: req.query.query,
      k: req.query.k ? Number(req.query.k) : 5,
      threshold:
        req.query.threshold !== undefined
          ? Number(req.query.threshold)
          : undefined,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Semantic search completed successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// task-1 GET /api/questions
export const getQuestionsController = async (req, res, next) => {
  try {
    const filters = {
      search: req.query.search,
      mine: req.query.mine,
      userId: req.user?.id, // Pass the authenticated user's ID
    };

    const result = await getQuestionsService(filters);

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Questions fetched successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getSimilarQuestionsController = async (req, res, next) => {
  try {
    const result = await getSimilarQuestionsService({
      questionHash: req.params.questionHash,
      k: req.query.k ? Number(req.query.k) : 5,
      threshold:
        req.query.threshold !== undefined
          ? Number(req.query.threshold)
          : undefined,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Similar questions fetched successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// task 2 GET /api/questions/:questionHash
export const getSingleQuestionController = async (req, res, next) => {
  try {
    const { questionHash } = req.params;

    const result = await getSingleQuestionService({
      questionHash,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Question fetched successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

<<<<<<< HEAD
// Answer fit controller // T-18 start here
=======
/**
 * Handles AI-generated answer draft for a question.
 */
export const generateAiAnswerForQuestionController = async (req, res, next) => {
  try {
    const { questionHash } = req.params;
    const { question } = await getSingleQuestionService({ questionHash });
    const data = await generateAiAnswerForQuestionService({
      questionTitle: question.title,
      questionContent: question.content,
    });
    res.status(StatusCodes.OK).json({
      success: true,
      message: "AI answer generated.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Answer fit controller//T-18 start here
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
/**
 * Handles AI relevance assessment of an answer draft against a question.
 */
export const assessAnswerAgainstQuestionController = async (req, res, next) => {
  try {
    const { questionHash } = req.params;
    const { answerText } = req.body;
    const { question } = await getSingleQuestionService({ questionHash });
    const data = await assessAnswerAgainstQuestionService({
      questionTitle: question.title,
      questionContent: question.content,
      answerText,
    });
    res.status(StatusCodes.OK).json({
      success: true,
      message: "Answer fit assessed.",
      data,
    });
  } catch (error) {
    next(error);
  }
};
<<<<<<< HEAD
// T-18 end here
=======
// T-18 end here
// added code
// PUT /api/questions/:questionHash
export const updateQuestionController = async (req, res, next) => {
  try {
    const { questionHash } = req.params;
    const { title, content } = req.body;

    const result = await updateQuestionService({
      questionHash,
      userId: req.user?.id,
      title,
      content,
    });

    res.status(StatusCodes.OK).json({
      success: true,
      message: "Question updated successfully.",
      data: result.question,
    });
  } catch (error) {
    next(error);
  }
};
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
