import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface ActiveStudent {
  session_id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  start_time: string;
  status: string;
  violations: number;
  answered_questions: number;
  last_activity?: string;
  connection_status?: 'online' | 'offline';
}

export interface StudentViolation {
  id: number;
  type: string;
  description: string;
  severity: number;
  timestamp: string;
}

export interface SubmissionStatus {
  session_id: number;
  user_id: number;
  user_name: string;
  status: string;
  start_time?: string;
  end_time?: string;
  score?: number;
  submitted_at?: string;
}

export interface MonitoringState {
  // Connection state
  isConnected: boolean;
  connectionId?: string;
  quizId?: number;
  
  // Students and violations
  activeStudents: ActiveStudent[];
  studentViolations: { [sessionId: number]: StudentViolation[] };
  submittedStudents: SubmissionStatus[];
  
  // Statistics
  totalActive: number;
  totalSubmitted: number;
  
  // UI state
  selectedSessionId?: number;
  autoRefresh: boolean;
  refreshInterval: number;
  
  // Actions
  setConnected: (connected: boolean, connectionId?: string) => void;
  setQuizId: (quizId: number) => void;
  setActiveStudents: (students: ActiveStudent[]) => void;
  updateStudent: (student: ActiveStudent) => void;
  removeStudent: (sessionId: number) => void;
  addViolation: (sessionId: number, violation: StudentViolation) => void;
  setViolations: (sessionId: number, violations: StudentViolation[]) => void;
  setSubmittedStudents: (students: SubmissionStatus[]) => void;
  addSubmittedStudent: (student: SubmissionStatus) => void;
  setSelectedSession: (sessionId?: number) => void;
  setAutoRefresh: (enabled: boolean) => void;
  setRefreshInterval: (interval: number) => void;
  updateStudentActivity: (sessionId: number, activity: string) => void;
  updateStudentConnection: (sessionId: number, status: 'online' | 'offline') => void;
  reset: () => void;
}

export const useMonitoringStore = create<MonitoringState>()(
  devtools((set, get) => ({
    // Initial state
    isConnected: false,
    activeStudents: [],
    studentViolations: {},
    submittedStudents: [],
    totalActive: 0,
    totalSubmitted: 0,
    selectedSessionId: undefined,
    autoRefresh: true,
    refreshInterval: 5000,
    
    // Actions
    setConnected: (connected, connectionId) =>
      set({ isConnected: connected, connectionId }),
    
    setQuizId: (quizId) =>
      set({ quizId }),
    
    setActiveStudents: (students) =>
      set({
        activeStudents: students,
        totalActive: students.length,
      }),
    
    updateStudent: (student) =>
      set((state) => {
        const index = state.activeStudents.findIndex(
          (s) => s.session_id === student.session_id
        );
        
        if (index >= 0) {
          const updated = [...state.activeStudents];
          updated[index] = { ...updated[index], ...student };
          return { activeStudents: updated };
        }
        
        return { activeStudents: [...state.activeStudents, student] };
      }),
    
    removeStudent: (sessionId) =>
      set((state) => ({
        activeStudents: state.activeStudents.filter(
          (s) => s.session_id !== sessionId
        ),
        totalActive: state.totalActive - 1,
      })),
    
    addViolation: (sessionId, violation) =>
      set((state) => {
        const violations = state.studentViolations[sessionId] || [];
        return {
          studentViolations: {
            ...state.studentViolations,
            [sessionId]: [...violations, violation],
          },
        };
      }),
    
    setViolations: (sessionId, violations) =>
      set((state) => ({
        studentViolations: {
          ...state.studentViolations,
          [sessionId]: violations,
        },
      })),
    
    setSubmittedStudents: (students) =>
      set({
        submittedStudents: students,
        totalSubmitted: students.length,
      }),
    
    addSubmittedStudent: (student) =>
      set((state) => ({
        submittedStudents: [...state.submittedStudents, student],
        totalSubmitted: state.totalSubmitted + 1,
      })),
    
    setSelectedSession: (sessionId) =>
      set({ selectedSessionId: sessionId }),
    
    setAutoRefresh: (enabled) =>
      set({ autoRefresh: enabled }),
    
    setRefreshInterval: (interval) =>
      set({ refreshInterval: interval }),
    
    updateStudentActivity: (sessionId, activity) =>
      set((state) => {
        const student = state.activeStudents.find(
          (s) => s.session_id === sessionId
        );
        if (student) {
          return {
            activeStudents: state.activeStudents.map((s) =>
              s.session_id === sessionId
                ? { ...s, last_activity: activity }
                : s
            ),
          };
        }
        return state;
      }),
    
    updateStudentConnection: (sessionId, status) =>
      set((state) => ({
        activeStudents: state.activeStudents.map((s) =>
          s.session_id === sessionId
            ? { ...s, connection_status: status }
            : s
        ),
      })),
    
    reset: () =>
      set({
        isConnected: false,
        connectionId: undefined,
        quizId: undefined,
        activeStudents: [],
        studentViolations: {},
        submittedStudents: [],
        totalActive: 0,
        totalSubmitted: 0,
        selectedSessionId: undefined,
      }),
  }))
);
