import express from "express";
import authRoutes from "./auth/routes/auth.routes.js";
import questionRoutes from "./question/routes/question.routes.js";
import answerRoutes from "./answer/routes/answer.routes.js";
import ragRoutes from "./rag/routes/rag.routes.js";

export const mainRouter = express.Router();

// Authentication routes
mainRouter.use("/auth", authRoutes);

// Question routes
<<<<<<< HEAD
mainRouter.use('/questions', questionRoutes);
=======
mainRouter.use("/questions", questionRoutes);
//  /api/answer
mainRouter.use("/answers", answerRoutes);

// RAG document routes (Milestone 3)
mainRouter.use("/rag", ragRoutes);
>>>>>>> 523c077b265eefd1058f33f781879a741b126bd6
