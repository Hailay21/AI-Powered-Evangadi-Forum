import { apiClient } from "../core/api.client.js";

export const answerService = {
  async postAnswer(questionId, content) {
    const response = await apiClient.post("/api/answers", {
      questionId,
      content,
    });
    return response.data;
  },

  // added code for update answer
  async updateAnswer(answerId, content) {
    const response = await apiClient.patch(`/api/answers/${answerId}`, {
      content: content.trim(),
    });

    return response.data;
  },
};

// added code for update answer
