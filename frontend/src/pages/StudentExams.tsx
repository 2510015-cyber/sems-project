import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import { quizAPI, Quiz } from '../api/quiz';
import { useExamStore } from '../store/examStore';

export default function StudentExams() {
  const navigate = useNavigate();
  const examStore = useExamStore();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadQuizzes = async () => {
      try {
        setLoading(true);
        const data = await quizAPI.getQuizzes();
        // Filter only published quizzes
        setQuizzes(data.filter(q => q.status === 'published'));
      } catch (err: any) {
        setError(err.message || 'Failed to load quizzes');
      } finally {
        setLoading(false);
      }
    };

    loadQuizzes();
  }, []);

  const handleStartExam = async (quizId: number) => {
    try {
      await examStore.startExam(quizId);
      if (examStore.currentSession) {
        navigate(`/exam/take/${examStore.currentSession.id}`);
      }
    } catch (error) {
      console.error('Failed to start exam:', error);
    }
  };

  const isQuizAvailable = (quiz: Quiz): boolean => {
    if (!quiz.start_date || !quiz.end_date) return true;
    const now = new Date();
    const start = new Date(quiz.start_date);
    const end = new Date(quiz.end_date);
    return now >= start && now <= end;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading exams...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900">Available Exams</h1>
          <p className="text-gray-600 mt-2">
            {quizzes.length} exam{quizzes.length !== 1 ? 's' : ''} available
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900">Error</h3>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}

        {quizzes.length === 0 ? (
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">No exams available at this time</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz) => {
              const available = isQuizAvailable(quiz);
              const startsSoon = quiz.start_date && new Date(quiz.start_date) > new Date();

              return (
                <div
                  key={quiz.id}
                  className={`bg-white rounded-lg shadow hover:shadow-lg transition-shadow overflow-hidden flex flex-col ${
                    !available ? 'opacity-75' : ''
                  }`}
                >
                  {/* Card Header */}
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
                    <h3 className="text-lg font-bold mb-2">{quiz.title}</h3>
                    <p className="text-blue-100 text-sm line-clamp-2">
                      {quiz.description || 'No description'}
                    </p>
                  </div>

                  {/* Card Body */}
                  <div className="flex-1 p-6 space-y-4">
                    {/* Quiz Info */}
                    <div className="space-y-3">
                      {quiz.time_limit && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Clock className="h-4 w-4" />
                          <span>{quiz.time_limit} minutes</span>
                        </div>
                      )}

                      {quiz.start_date && (
                        <div className="text-xs text-gray-600">
                          <p className="font-semibold">Starts: {formatDate(quiz.start_date)}</p>
                        </div>
                      )}

                      {quiz.end_date && (
                        <div className="text-xs text-gray-600">
                          <p className="font-semibold">Ends: {formatDate(quiz.end_date)}</p>
                        </div>
                      )}

                      <div className="text-xs text-gray-600">
                        <p>Attempts: {quiz.max_attempts}</p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    {!available && (
                      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                        {startsSoon
                          ? 'Exam not yet started'
                          : 'Exam period has ended'}
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="px-6 py-4 bg-gray-50 border-t">
                    <button
                      onClick={() => handleStartExam(quiz.id)}
                      disabled={!available || examStore.loading}
                      className={`w-full py-2 rounded font-semibold flex items-center justify-center gap-2 transition-colors ${
                        available && !examStore.loading
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-gray-300 text-gray-600 cursor-not-allowed'
                      }`}
                    >
                      <Play className="h-4 w-4" />
                      {examStore.loading ? 'Starting...' : 'Start Exam'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
