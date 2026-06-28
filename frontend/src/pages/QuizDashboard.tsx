import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuizStore } from '../store/quizStore';
import { useAuthStore } from '../store/authStore';
import { Plus, Edit2, Trash2, Eye, Calendar, Clock } from 'lucide-react';

const QuizDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { quizzes, isLoading, fetchQuizzes, deleteQuiz } = useQuizStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const handleCreateQuiz = () => {
    navigate('/quizzes/create');
  };

  const handleEditQuiz = (id: number) => {
    navigate(`/quizzes/${id}/edit`);
  };

  const handleDeleteQuiz = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this quiz?')) {
      await deleteQuiz(id);
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      draft: 'bg-yellow-100 text-yellow-800',
      published: 'bg-green-100 text-green-800',
      archived: 'bg-gray-100 text-gray-800',
    };
    return colors[status as keyof typeof colors] || colors.draft;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quiz Management</h1>
          <p className="text-gray-600 mt-1">Create and manage quizzes for your students</p>
        </div>
        <button
          onClick={handleCreateQuiz}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          <Plus className="w-5 h-5" />
          Create Quiz
        </button>
      </div>

      {/* Quizzes List */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="text-gray-600 mt-4">Loading quizzes...</p>
        </div>
      ) : quizzes.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 mb-4">No quizzes yet. Create your first quiz to get started!</p>
          <button
            onClick={handleCreateQuiz}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            Create Quiz
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {quizzes.map((quiz) => (
            <div key={quiz.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex-1">{quiz.title}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(quiz.status)}`}>
                    {quiz.status}
                  </span>
                </div>

                {quiz.description && (
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{quiz.description}</p>
                )}

                <div className="space-y-2 mb-6 text-sm text-gray-600">
                  {quiz.time_limit && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>{quiz.time_limit} minutes</span>
                    </div>
                  )}
                  {quiz.start_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(quiz.start_date).toLocaleDateString()}</span>
                    </div>
                  )}
                  <div className="text-xs text-gray-500">
                    Attempts: {quiz.max_attempts}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditQuiz(quiz.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 font-medium rounded transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => navigate(`/quizzes/${quiz.id}`)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    View
                  </button>
                  <button
                    onClick={() => handleDeleteQuiz(quiz.id)}
                    className="px-3 py-2 bg-red-100 hover:bg-red-200 text-red-700 font-medium rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuizDashboard;
