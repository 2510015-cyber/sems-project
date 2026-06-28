import { create } from 'zustand';
import { quizAPI, Quiz, QuizDetail, Question } from '../api/quiz';

interface QuizState {
  quizzes: Quiz[];
  currentQuiz: QuizDetail | null;
  isLoading: boolean;
  error: string | null;

  fetchQuizzes: () => Promise<void>;
  fetchQuiz: (id: number) => Promise<void>;
  createQuiz: (payload: Partial<Quiz>) => Promise<Quiz>;
  updateQuiz: (id: number, payload: Partial<Quiz>) => Promise<void>;
  deleteQuiz: (id: number) => Promise<void>;
  
  addQuestion: (quizId: number, payload: Partial<Question>) => Promise<void>;
  updateQuestion: (questionId: number, payload: Partial<Question>) => Promise<void>;
  deleteQuestion: (questionId: number) => Promise<void>;
}

export const useQuizStore = create<QuizState>((set, get) => ({
  quizzes: [],
  currentQuiz: null,
  isLoading: false,
  error: null,

  fetchQuizzes: async () => {
    set({ isLoading: true });
    try {
      const quizzes = await quizAPI.getQuizzes();
      set({ quizzes, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  fetchQuiz: async (id: number) => {
    set({ isLoading: true });
    try {
      const currentQuiz = await quizAPI.getQuiz(id);
      set({ currentQuiz, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  createQuiz: async (payload: Partial<Quiz>) => {
    set({ isLoading: true });
    try {
      const newQuiz = await quizAPI.createQuiz(payload);
      set((state) => ({ quizzes: [...state.quizzes, newQuiz], isLoading: false }));
      return newQuiz;
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  updateQuiz: async (id: number, payload: Partial<Quiz>) => {
    set({ isLoading: true });
    try {
      const updatedQuiz = await quizAPI.updateQuiz(id, payload);
      set((state) => ({
        quizzes: state.quizzes.map((q) => (q.id === id ? updatedQuiz : q)),
        currentQuiz: state.currentQuiz?.id === id ? { ...state.currentQuiz, ...updatedQuiz } : state.currentQuiz,
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteQuiz: async (id: number) => {
    set({ isLoading: true });
    try {
      await quizAPI.deleteQuiz(id);
      set((state) => ({
        quizzes: state.quizzes.filter((q) => q.id !== id),
        currentQuiz: state.currentQuiz?.id === id ? null : state.currentQuiz,
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  addQuestion: async (quizId: number, payload: Partial<Question>) => {
    try {
      const newQuestion = await quizAPI.addQuestion(quizId, payload);
      const { currentQuiz } = get();
      if (currentQuiz && currentQuiz.id === quizId) {
        set({
          currentQuiz: {
            ...currentQuiz,
            questions: [...currentQuiz.questions, newQuestion],
          },
        });
      }
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  updateQuestion: async (questionId: number, payload: Partial<Question>) => {
    try {
      const updatedQuestion = await quizAPI.updateQuestion(questionId, payload);
      const { currentQuiz } = get();
      if (currentQuiz) {
        set({
          currentQuiz: {
            ...currentQuiz,
            questions: currentQuiz.questions.map((q) =>
              q.id === questionId ? updatedQuestion : q
            ),
          },
        });
      }
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  deleteQuestion: async (questionId: number) => {
    try {
      await quizAPI.deleteQuestion(questionId);
      const { currentQuiz } = get();
      if (currentQuiz) {
        set({
          currentQuiz: {
            ...currentQuiz,
            questions: currentQuiz.questions.filter((q) => q.id !== questionId),
          },
        });
      }
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },
}));
