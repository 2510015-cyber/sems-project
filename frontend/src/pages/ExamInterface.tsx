import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, Flag, ChevronLeft, ChevronRight, Send, AlertCircle } from 'lucide-react';
import { useExamStore } from '../store/examStore';
import { quizAPI, QuizDetail, Question } from '../api/quiz';
import ExamSecurity from '../components/ExamSecurity';
import ViolationIndicator from '../components/ViolationIndicator';

interface QuestionResponse {
  [key: string]: any;
}

export default function ExamInterface() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const examStore = useExamStore();
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [questionsPerPage] = useState(1);
  const [responses, setResponses] = useState<QuestionResponse>({});
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [totalViolations, setTotalViolations] = useState(0);
  const [maxViolations, setMaxViolations] = useState(5);
  const [inactivityWarning, setInactivityWarning] = useState(false);
  const autosaveTimeoutRef = useRef<NodeJS.Timeout>();
  const pageUnloadRef = useRef(false);

  const session = examStore.currentSession;

  // Load session and quiz on mount
  useEffect(() => {
    if (sessionId) {
      examStore.getSession(parseInt(sessionId));
    }
  }, [sessionId, examStore]);

  // Load quiz details when session is loaded
  useEffect(() => {
    if (session) {
      quizAPI.getQuiz(session.quiz_id).then(setQuiz).catch(console.error);
      // Restore previous state
      if (session.current_state?.answers) {
        setResponses(session.current_state.answers);
      }
      if (session.current_state?.current_page) {
        setCurrentPage(session.current_state.current_page);
      }
    }
  }, [session?.id]);

  // Load max violations from config
  useEffect(() => {
    const loadMaxViolations = async () => {
      try {
        const { securityAPI } = await import('../api/security');
        const config = await securityAPI.getSecurityConfig();
        setMaxViolations(config.auto_submit_after_violations);
      } catch (error) {
        console.error('Failed to load security config:', error);
      }
    };
    loadMaxViolations();
  }, []);

  // Calculate time remaining
  useEffect(() => {
    if (!session || !quiz || session.status !== 'active') return;

    const calculateTime = () => {
      const startTime = new Date(session.start_time).getTime();
      const timeLimitMs = (quiz.time_limit || 60) * 60 * 1000;
      const elapsedMs = Date.now() - startTime;
      const remaining = Math.max(0, timeLimitMs - elapsedMs);
      setTimeRemaining(remaining);

      if (remaining === 0) {
        handleTimeUp();
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [session, quiz]);

  // Autosave answers
  useEffect(() => {
    if (!session || !hasUnsavedChanges) return;

    if (autosaveTimeoutRef.current) {
      clearTimeout(autosaveTimeoutRef.current);
    }

    autosaveTimeoutRef.current = setTimeout(() => {
      const currentQuestion = getCurrentQuestion();
      if (currentQuestion && responses[currentQuestion.id]) {
        examStore.autosaveAnswer(
          session.id,
          currentQuestion.id,
          responses[currentQuestion.id]
        );
        setHasUnsavedChanges(false);
      }
    }, 2000);

    return () => {
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current);
      }
    };
  }, [responses, hasUnsavedChanges, session, currentPage]);

  // Anti-refresh protection
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (session?.status === 'active' && hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden && session?.status === 'active') {
        console.warn('User left the exam tab');
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [session, hasUnsavedChanges]);

  // Auto-submit when violations exceed limit
  useEffect(() => {
    if (totalViolations >= maxViolations && session?.status === 'active') {
      handleAutoSubmit();
    }
  }, [totalViolations, maxViolations, session?.status]);

  const handleTimeUp = async () => {
    if (session) {
      await examStore.submitExam(session.id, responses);
      navigate(`/exam/review/${session.id}`);
    }
  };

  const handleViolation = (violationType: string, count: number) => {
    setTotalViolations(count);
    if (violationType === 'inactivity') {
      setInactivityWarning(true);
    }
  };

  const handleAutoSubmit = async () => {
    if (session && !isSubmitting) {
      setIsSubmitting(true);
      try {
        await examStore.submitExam(session.id, responses);
        navigate(`/exam/review/${session.id}`);
      } catch (error) {
        console.error('Auto-submit failed:', error);
        setIsSubmitting(false);
      }
    }
  };

  const getCurrentQuestion = (): Question | null => {
    if (!quiz || !quiz.questions) return null;
    const index = (currentPage - 1) * questionsPerPage;
    return quiz.questions[index] || null;
  };

  const handleResponseChange = (questionId: number, value: any) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
    setHasUnsavedChanges(true);
  };

  const handleToggleFlag = async (questionId: number) => {
    if (!session) return;
    const isFlagged = session.current_state?.flags?.includes(questionId);
    await examStore.toggleFlag(session.id, questionId, !isFlagged);
  };

  const handlePageChange = async (newPage: number) => {
    if (!session) return;
    setCurrentPage(newPage);
    await examStore.updatePage(session.id, newPage);
  };

  const handleSubmit = async () => {
    if (!session) return;
    setIsSubmitting(true);
    try {
      await examStore.submitExam(session.id, responses);
      navigate(`/exam/review/${session.id}`);
    } catch (error) {
      console.error('Failed to submit exam:', error);
    } finally {
      setIsSubmitting(false);
      setShowSubmitConfirm(false);
    }
  };

  const formatTime = (ms: number | null) => {
    if (ms === null) return '--:--';
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const currentQuestion = getCurrentQuestion();
  const totalQuestions = quiz?.questions?.length || 0;
  const isFlagged = session?.current_state?.flags?.includes(currentQuestion?.id || 0);
  const isTimeWarning = timeRemaining !== null && timeRemaining < 5 * 60 * 1000; // 5 minutes

  if (examStore.loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading exam...</p>
        </div>
      </div>
    );
  }

  if (!session || !quiz || !currentQuestion) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <p className="text-gray-600">Failed to load exam. {examStore.error}</p>
          <button
            onClick={() => navigate('/exams')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Back to Exams
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Security Monitoring */}
      {sessionId && (
        <ExamSecurity
          sessionId={parseInt(sessionId)}
          onViolation={handleViolation}
          onAutoSubmit={handleAutoSubmit}
        />
      )}

      {/* Header */}
      <div className={`${isTimeWarning ? 'bg-red-50 border-b-2 border-red-600' : 'bg-white border-b'} shadow-sm`}>
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{quiz.title}</h1>
              <p className="text-sm text-gray-600 mt-1">Question {currentPage} of {totalQuestions}</p>
            </div>
            <div className="flex items-center gap-6">
              <ViolationIndicator
                totalViolations={totalViolations}
                maxViolations={maxViolations}
                inactivityWarning={inactivityWarning}
              />
              <div className={`flex items-center gap-2 text-2xl font-mono font-bold ${isTimeWarning ? 'text-red-600' : 'text-gray-900'}`}>
                <Clock className="h-6 w-6" />
                {formatTime(timeRemaining)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Question Display */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-md p-8">
              <div className="flex items-start justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 flex-1">
                  {currentQuestion.question_text}
                </h2>
                <button
                  onClick={() => handleToggleFlag(currentQuestion.id)}
                  className={`ml-4 p-2 rounded transition-colors ${
                    isFlagged
                      ? 'bg-yellow-100 text-yellow-600'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  title={isFlagged ? 'Unflag question' : 'Flag question'}
                >
                  <Flag className="h-5 w-5" />
                </button>
              </div>

              <div className="mb-8">
                <p className="text-sm text-gray-600 mb-4">Points: {currentQuestion.points}</p>
                <QuestionRenderer
                  question={currentQuestion}
                  response={responses[currentQuestion.id]}
                  onChange={(value) => handleResponseChange(currentQuestion.id, value)}
                />
              </div>

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between mt-8 pt-8 border-t">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-800 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <button
                  onClick={() => setShowSubmitConfirm(true)}
                  className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center gap-2"
                >
                  <Send className="h-4 w-4" />
                  Submit Exam
                </button>

                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalQuestions}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Sidebar - Question Navigator */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-4 sticky top-4">
              <h3 className="font-semibold text-gray-900 mb-4">Questions</h3>
              <div className="grid grid-cols-4 gap-2 max-h-96 overflow-y-auto">
                {quiz.questions?.map((q, idx) => (
                  <button
                    key={q.id}
                    onClick={() => handlePageChange(idx + 1)}
                    className={`aspect-square rounded text-sm font-medium transition-colors ${
                      currentPage === idx + 1
                        ? 'bg-blue-600 text-white'
                        : responses[q.id]
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    } ${
                      session.current_state?.flags?.includes(q.id)
                        ? 'ring-2 ring-yellow-400'
                        : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <div className="mt-4 text-xs text-gray-600 space-y-1">
                <p>
                  <span className="inline-block w-3 h-3 bg-green-100 rounded mr-2"></span>
                  Answered
                </p>
                <p>
                  <span className="inline-block w-3 h-3 bg-gray-100 rounded mr-2"></span>
                  Not Answered
                </p>
                <p>
                  <span className="inline-block w-3 h-3 border-2 border-yellow-400 rounded mr-2"></span>
                  Flagged
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-sm mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Submit Exam?</h3>
            <p className="text-gray-600 mb-6">
              You have answered {Object.keys(responses).length} of {totalQuestions} questions.
              {Object.keys(responses).length < totalQuestions && (
                <span className="block mt-2 text-sm text-yellow-600">
                  Some questions are not answered. They will be marked as incorrect.
                </span>
              )}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Question Renderer Component
function QuestionRenderer({
  question,
  response,
  onChange,
}: {
  question: Question;
  response: any;
  onChange: (value: any) => void;
}) {
  switch (question.question_type) {
    case 'mcq':
      return (
        <div className="space-y-3">
          {question.content.options?.map((option: string, idx: number) => (
            <label key={idx} className="flex items-center p-3 border rounded cursor-pointer hover:bg-blue-50">
              <input
                type="radio"
                name={`question-${question.id}`}
                value={idx}
                checked={response === idx}
                onChange={(e) => onChange(parseInt(e.target.value))}
                className="mr-3"
              />
              <span className="text-gray-700">{option}</span>
            </label>
          ))}
        </div>
      );

    case 'true_false':
      return (
        <div className="space-y-3">
          <label className="flex items-center p-3 border rounded cursor-pointer hover:bg-blue-50">
            <input
              type="radio"
              name={`question-${question.id}`}
              value="true"
              checked={response === true}
              onChange={() => onChange(true)}
              className="mr-3"
            />
            <span className="text-gray-700">True</span>
          </label>
          <label className="flex items-center p-3 border rounded cursor-pointer hover:bg-blue-50">
            <input
              type="radio"
              name={`question-${question.id}`}
              value="false"
              checked={response === false}
              onChange={() => onChange(false)}
              className="mr-3"
            />
            <span className="text-gray-700">False</span>
          </label>
        </div>
      );

    case 'numerical':
      return (
        <input
          type="number"
          step="any"
          value={response || ''}
          onChange={(e) => onChange(e.target.value ? parseFloat(e.target.value) : null)}
          placeholder="Enter your answer"
          className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );

    case 'subjective':
      return (
        <textarea
          value={response || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter your answer"
          rows={6}
          className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );

    default:
      return <p className="text-gray-600">Unknown question type</p>;
  }
}
