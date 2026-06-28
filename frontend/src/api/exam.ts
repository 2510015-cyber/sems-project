import { apiClient } from './client';

export interface ExamSession {
  id: number;
  quiz_id: number;
  user_id: number;
  variant_id: number;
  status: 'active' | 'submitted' | 'timed_out';
  start_time: string;
  end_time?: string;
  current_state: {
    answers: Record<number, any>;
    flags: number[];
    current_page: number;
  };
}

export interface Submission {
  id: number;
  session_id: number;
  question_id: number;
  response: any;
  is_correct?: boolean;
  score: number;
  feedback?: string;
}

export const examAPI = {
  startSession: async (quizId: number): Promise<ExamSession> => {
    const response = await apiClient.post(`/exam/sessions/${quizId}/start`);
    return response.data;
  },

  getSession: async (sessionId: number): Promise<ExamSession> => {
    const response = await apiClient.get(`/exam/sessions/${sessionId}`);
    return response.data;
  },

  autosaveAnswer: async (
    sessionId: number,
    questionId: number,
    response: any
  ): Promise<any> => {
    const params = new URLSearchParams();
    params.append('question_id', questionId.toString());
    const config = {
      params: {
        question_id: questionId,
      },
    };
    const response_data = await apiClient.post(
      `/exam/sessions/${sessionId}/autosave`,
      response,
      config
    );
    return response_data.data;
  },

  toggleFlag: async (
    sessionId: number,
    questionId: number,
    flag: boolean
  ): Promise<any> => {
    const response = await apiClient.post(
      `/exam/sessions/${sessionId}/flag`,
      {},
      {
        params: {
          question_id: questionId,
          flag: flag,
        },
      }
    );
    return response.data;
  },

  updatePage: async (sessionId: number, page: number): Promise<any> => {
    const response = await apiClient.post(
      `/exam/sessions/${sessionId}/page`,
      {},
      {
        params: {
          page: page,
        },
      }
    );
    return response.data;
  },

  submitExam: async (sessionId: number, answers: Record<number, any>): Promise<ExamSession> => {
    const response = await apiClient.post(`/exam/sessions/${sessionId}/submit`, answers);
    return response.data;
  },

  getSubmissions: async (sessionId: number): Promise<Submission[]> => {
    const response = await apiClient.get(`/exam/sessions/${sessionId}/submissions`);
    return response.data;
  },
};
