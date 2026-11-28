import api from "./api";

export type ExplanationMode = "beginner" | "intermediate" | "advanced";

export interface AiSource {
  citation: string;
  lecture_id: string;
  lecture_title: string;
  excerpt: string;
  similarity: number;
}

export interface AiChatSession {
  id: string;
  course_id: string;
  mode: ExplanationMode;
}

export interface AiChatMessage {
  id: string;
  sender: "user" | "ai";
  content: string;
  sources?: AiSource[];
}

export interface AiChatResponse {
  message: AiChatMessage;
  sources: AiSource[];
  mode: ExplanationMode;
}

export const aiService = {
  async createChatSession(courseId: string, mode: ExplanationMode) {
    const response = await api.post("/ai/chat/sessions", {
      course_id: courseId,
      mode,
    });

    return response.data;
  },

  async sendMessage(sessionId: string, message: string) {
    const response = await api.post(`/ai/chat/sessions/${sessionId}/messages`, {
      message,
    });

    return response.data;
  },

  async updateMode(sessionId: string, mode: ExplanationMode) {
    const response = await api.put(`/ai/chat/sessions/${sessionId}/mode`, {
      mode,
    });

    return response.data;
  },

  async summarizeLecture(lectureId: string) {
    const response = await api.post(`/ai/lectures/${lectureId}/summarize`);

    return response.data;
  },

  async generatePracticeQuiz(moduleId: string, questionCount = 5) {
    const response = await api.post(`/ai/modules/${moduleId}/practice-quiz`, {
      question_count: questionCount,
    });

    return response.data;
  },

  async generateStudyPlan() {
    const response = await api.post("/ai/study-plan");

    return response.data;
  },

  async getMastery() {
    const response = await api.get("/ai/mastery");

    return response.data;
  },

  async generateFlashcards(moduleId: string, cardCount = 5) {
    const response = await api.post(`/ai/modules/${moduleId}/flashcards`, {
      card_count: cardCount,
    });

    return response.data;
  },
};
