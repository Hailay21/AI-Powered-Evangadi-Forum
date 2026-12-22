import { apiClient } from "../core/api.client.js";

export const questionService = {
  async getQuestions({ search, mine } = {}) {
    const response = await apiClient.get("/api/questions", {
      params: { search: search || undefined, mine: mine || undefined },
    });
    return response.data;
  },
  // this is old code
  // async getSingleQuestion(questionHash) {
  //   const response = await apiClient.get(`/api/questions/${questionHash}`);
  //   return response.data;
  // },
  // fix: new code
  async getSingleQuestion(questionHash) {
    if (!questionHash) {
      throw new Error("Question hash is missing.");
    }

    const response = await apiClient.get(
      `/api/questions/${encodeURIComponent(questionHash)}`,
    );

    return response.data;
  },

  async createQuestion(payload) {
    const response = await apiClient.post("/api/questions", payload);
    return response.data;
  },
  async searchQuestionsSemantic(query, k = 5) {
    const response = await apiClient.get("/api/questions/search", {
      params: { query, k },
    });
    return response.data;
  },
  async getSimilarQuestions(questionHash, k = 5) {
    const response = await apiClient.get(
      `/api/questions/${questionHash}/similar`,
      { params: { k } },
    );
    return response.data;
  },
  async generateQuestionDraftCoach(payload) {
    const response = await apiClient.post(
      "/api/questions/draft-coach",
      payload,
      { timeout: 45000 },
    );
    return response.data;
  },
  async translateQuestionDraft(payload) {
    const response = await apiClient.post(
      "/api/questions/translate-draft",
      payload,
      { timeout: 45000 },
    );
    return response.data;
  },
  async assessAnswerFit(questionHash, answerText) {
    const response = await apiClient.post(
      `/api/questions/${questionHash}/answer-fit`,
      { answerText },
    );
    return response.data;
  },
  async generateAiAnswer(questionHash) {
    const response = await apiClient.post(
      `/api/questions/${encodeURIComponent(questionHash)}/ai-answer`,
      {},
      { timeout: 60000 },
    );
    return response.data;
  },
};
