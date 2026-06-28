import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuizStore } from '../store/quizStore';
import { Plus, Save, X } from 'lucide-react';
import { QuizStatus } from '../api/quiz';
import QuestionEditor from '../components/QuestionEditor';

const QuizCreator: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { currentQuiz, fetchQuiz, createQuiz, updateQuiz, isLoading } = useQuizStore();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    time_limit: undefined as number | undefined,
    max_attempts: 1,
    shuffle_questions: false,
    shuffle_options: false,
    randomize_per_student: false,
    start_date: '',
    end_date: '',
    status: 'draft' as QuizStatus,
  });

  const [showQuestionEditor, setShowQuestionEditor] = useState(false);

  useEffect(() => {
    if (id) {
      fetchQuiz(parseInt(id));
    }
  }, [id]);

  useEffect(() => {
    if (currentQuiz && id) {
      setFormData({
        title: currentQuiz.title,
        description: currentQuiz.description || '',
        time_limit: currentQuiz.time_limit,
        max_attempts: currentQuiz.max_attempts,
        shuffle_questions: currentQuiz.shuffle_questions,
        start_date: currentQuiz.start_date ? currentQuiz.start_date.split('T')[0] : '',
        end_date: currentQuiz.end_date ? currentQuiz.end_date.split('T')[0] : '',
        status: currentQuiz.status,
        shuffle_options: currentQuiz.shuffle_options,
        randomize_per_student: currentQuiz.randomize_per_student,
      });
    }
  }, [currentQuiz, id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSave = async () => {
    try {
      if (id) {
        await updateQuiz(parseInt(id), formData);
      } else {
        await createQuiz(formData);
      }
      navigate('/quizzes');
    } catch (error) {
      console.error('Error saving quiz:', error);
    }
  };

  if (isLoading && id) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">
          {id ? 'Edit Quiz' : 'Create Quiz'}
        </h1>
        <button
          onClick={() => navigate('/quizzes')}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Quiz Title *
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            placeholder="Enter quiz title"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            placeholder="Enter quiz description"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Time Limit (minutes)
            </label>
            <input
              type="number"
              name="time_limit"
              value={formData.time_limit || ''}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="e.g., 60"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Attempts
            </label>
            <input
              type="number"
              name="max_attempts"
              value={formData.max_attempts}
              onChange={handleInputChange}
              min="1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="date"
              name="start_date"
              value={formData.start_date}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="date"
              name="end_date"
              value={formData.end_date}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="flex items-center gap-2 cursor-pointer p-3 bg-gray-50 rounded-lg">
            <input
              type="checkbox"
              name="shuffle_questions"
              checked={formData.shuffle_questions}
              onChange={handleInputChange}
              className="w-4 h-4 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">Shuffle Questions</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer p-3 bg-gray-50 rounded-lg">
            <input
              type="checkbox"
              name="shuffle_options"
              checked={formData.shuffle_options}
              onChange={handleInputChange}
              className="w-4 h-4 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">Shuffle Options</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer p-3 bg-gray-50 rounded-lg">
            <input
              type="checkbox"
              name="randomize_per_student"
              checked={formData.randomize_per_student}
              onChange={handleInputChange}
              className="w-4 h-4 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">Randomize Per Student</span>
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </label>
          <select
            name="status"
            value={formData.status}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleSave}
            disabled={!formData.title || isLoading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium rounded-lg transition-colors"
          >
            <Save className="w-5 h-5" />
            {isLoading ? 'Saving...' : 'Save Quiz'}
          </button>
          <button
            onClick={() => navigate('/quizzes')}
            className="flex-1 px-4 py-2 border border-gray-300 hover:border-gray-400 text-gray-700 font-medium rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>

      {/* Questions Section */}
      {id && currentQuiz && (
        <div className="bg-white rounded-lg shadow p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Questions</h2>
            <button
              onClick={() => setShowQuestionEditor(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Question
            </button>
          </div>

          {showQuestionEditor && (
            <QuestionEditor
              quizId={parseInt(id)}
              onClose={() => setShowQuestionEditor(false)}
            />
          )}

          {currentQuiz.questions.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No questions yet. Add your first question!</p>
          ) : (
            <div className="space-y-4">
              {currentQuiz.questions.map((question, index) => (
                <div key={question.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        Q{index + 1}: {question.question_text}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        Type: {question.question_type} | Points: {question.points}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuizCreator;
