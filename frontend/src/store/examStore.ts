import { create } from 'zustand';
import { ExamSession, examAPI } from '../api/exam';

interface ExamState {
  currentSession: ExamSession | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  startExam: (quizId: number) => Promise<void>;
  getSession: (sessionId: number) => Promise<void>;
  autosaveAnswer: (sessionId: number, questionId: number, response: any) => Promise<void>;
  toggleFlag: (sessionId: number, questionId: number, flag: boolean) => Promise<void>;
  updatePage: (sessionId: number, page: number) => Promise<void>;
  submitExam: (sessionId: number, answers: Record<number, any>) => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

export const useExamStore = create<ExamState>((set, get) => ({
  currentSession: null,
  loading: false,
  error: null,

  startExam: async (quizId: number) => {
    set({ loading: true, error: null });
    try {
      const session = await examAPI.startSession(quizId);
      set({ currentSession: session, loading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to start exam', loading: false });
    }
  },

  getSession: async (sessionId: number) => {
    set({ loading: true, error: null });
    try {
      const session = await examAPI.getSession(sessionId);
      set({ currentSession: session, loading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to get session', loading: false });
    }
  },

  autosaveAnswer: async (sessionId: number, questionId: number, response: any) => {
    try {
      const result = await examAPI.autosaveAnswer(sessionId, questionId, response);
      if (result.session) {
        set({ currentSession: result.session });
      }
    } catch (error: any) {
      set({ error: error.message || 'Failed to save answer' });
    }
  },

  toggleFlag: async (sessionId: number, questionId: number, flag: boolean) => {
    try {
      const result = await examAPI.toggleFlag(sessionId, questionId, flag);
      if (result.session) {
        set({ currentSession: result.session });
      }
    } catch (error: any) {
      set({ error: error.message || 'Failed to toggle flag' });
    }
  },

  updatePage: async (sessionId: number, page: number) => {
    try {
      const result = await examAPI.updatePage(sessionId, page);
      if (result.session) {
        set({ currentSession: result.session });
      }
    } catch (error: any) {
      set({ error: error.message || 'Failed to update page' });
    }
  },

  submitExam: async (sessionId: number, answers: Record<number, any>) => {
    set({ loading: true, error: null });
    try {
      const session = await examAPI.submitExam(sessionId, answers);
      set({ currentSession: session, loading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to submit exam', loading: false });
    }
  },

  clearError: () => set({ error: null }),
  reset: () => set({ currentSession: null, loading: false, error: null }),
}));
