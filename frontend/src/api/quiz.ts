import { apiClient } from './client';

export type QuestionType = 'mcq' | 'true_false' | 'numerical' | 'subjective';
export type QuizStatus = 'draft' | 'published' | 'archived';

export interface Question {
  id: number;
  quiz_id: number;
  question_text: string;
  question_type: QuestionType;
  content: any;
  points: number;
  order: number;
}

export interface Quiz {
  id: number;
  title: string;
  description?: string;
  teacher_id: number;
  status: QuizStatus;
  time_limit?: number;
  start_date?: string;
  end_date?: string;
  max_attempts: number;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  randomize_per_student: boolean;
  created_at: string;
  updated_at?: string;
}

export interface QuizDetail extends Quiz {
  questions: Question[];
}

export const quizAPI = {
  getQuizzes: async (): Promise<Quiz[]> => {
    const response = await apiClient.get('/quizzes/');
    return response.data;
  },

  getQuiz: async (id: number): Promise<QuizDetail> => {
    const response = await apiClient.get(`/quizzes/${id}`);
    return response.data;
  },

  createQuiz: async (payload: Partial<Quiz>): Promise<Quiz> => {
    const response = await apiClient.post('/quizzes/', payload);
    return response.data;
  },

  updateQuiz: async (id: number, payload: Partial<Quiz>): Promise<Quiz> => {
    const response = await apiClient.put(`/quizzes/${id}`, payload);
    return response.data;
  },

  deleteQuiz: async (id: number): Promise<void> => {
    await apiClient.delete(`/quizzes/${id}`);
  },

  addQuestion: async (quizId: number, payload: Partial<Question>): Promise<Question> => {
    const response = await apiClient.post(`/quizzes/${quizId}/questions`, payload);
    return response.data;
  },

  updateQuestion: async (questionId: number, payload: Partial<Question>): Promise<Question> => {
    const response = await apiClient.put(`/quizzes/questions/${questionId}`, payload);
    return response.data;
  },

  deleteQuestion: async (questionId: number): Promise<void> => {
    await apiClient.delete(`/quizzes/questions/${questionId}`);
  },
};
