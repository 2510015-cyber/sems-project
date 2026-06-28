import React, { useState } from 'react';
import { useQuizStore } from '../store/quizStore';
import { X, Plus } from 'lucide-react';

interface QuestionEditorProps {
  quizId: number;
  onClose: () => void;
}

const QuestionEditor: React.FC<QuestionEditorProps> = ({ quizId, onClose }) => {
  const { addQuestion, isLoading } = useQuizStore();

  const [questionType, setQuestionType] = useState<'mcq' | 'true_false' | 'numerical' | 'subjective'>('mcq');
  const [questionText, setQuestionText] = useState('');
  const [points, setPoints] = useState(1);

  // MCQ specific
  const [mcqOptions, setMcqOptions] = useState(['', '', '', '']);
  const [mcqCorrectIndex, setMcqCorrectIndex] = useState(0);

  // True/False specific
  const [tfCorrectAnswer, setTfCorrectAnswer] = useState(true);

  // Numerical specific
  const [numericalAnswer, setNumericalAnswer] = useState(0);
  const [numericalTolerance, setNumericalTolerance] = useState(0.1);

  const handleAddQuestion = async () => {
    if (!questionText.trim()) {
      alert('Please enter a question');
      return;
    }

    let content = {};

    switch (questionType) {
      case 'mcq':
        if (mcqOptions.some((opt) => !opt.trim())) {
          alert('Please fill all MCQ options');
          return;
        }
        content = { options: mcqOptions, correct_index: mcqCorrectIndex };
        break;
      case 'true_false':
        content = { correct_answer: tfCorrectAnswer };
        break;
      case 'numerical':
        content = { correct_answer: numericalAnswer, tolerance: numericalTolerance };
        break;
      case 'subjective':
        content = { rubric: '' };
        break;
    }

    try {
      await addQuestion(quizId, {
        question_text: questionText,
        question_type: questionType,
        content,
        points,
      });
      onClose();
    } catch (error) {
      console.error('Error adding question:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">Add Question</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Question Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Question Type
            </label>
            <select
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value as any)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            >
              <option value="mcq">Multiple Choice (MCQ)</option>
              <option value="true_false">True/False</option>
              <option value="numerical">Numerical</option>
              <option value="subjective">Subjective</option>
            </select>
          </div>

          {/* Question Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Question *
            </label>
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="Enter your question"
            />
          </div>

          {/* Points */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Points
            </label>
            <input
              type="number"
              value={points}
              onChange={(e) => setPoints(parseInt(e.target.value) || 1)}
              min="1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          {/* Question Type Specific Fields */}
          {questionType === 'mcq' && (
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">
                Options
              </label>
              {mcqOptions.map((option, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => {
                      const newOptions = [...mcqOptions];
                      newOptions[index] = e.target.value;
                      setMcqOptions(newOptions);
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder={`Option ${String.fromCharCode(65 + index)}`}
                  />
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={mcqCorrectIndex === index}
                      onChange={() => setMcqCorrectIndex(index)}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">Correct</span>
                  </label>
                </div>
              ))}
            </div>
          )}

          {questionType === 'true_false' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Correct Answer
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={tfCorrectAnswer === true}
                    onChange={() => setTfCorrectAnswer(true)}
                    className="w-4 h-4"
                  />
                  <span>True</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={tfCorrectAnswer === false}
                    onChange={() => setTfCorrectAnswer(false)}
                    className="w-4 h-4"
                  />
                  <span>False</span>
                </label>
              </div>
            </div>
          )}

          {questionType === 'numerical' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Correct Answer
                </label>
                <input
                  type="number"
                  value={numericalAnswer}
                  onChange={(e) => setNumericalAnswer(parseFloat(e.target.value) || 0)}
                  step="0.01"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tolerance
                </label>
                <input
                  type="number"
                  value={numericalTolerance}
                  onChange={(e) => setNumericalTolerance(parseFloat(e.target.value) || 0.1)}
                  step="0.01"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
          )}

          {questionType === 'subjective' && (
            <div>
              <p className="text-sm text-gray-600">
                Subjective questions will be manually graded by teachers.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-4 p-6 border-t bg-gray-50">
          <button
            onClick={handleAddQuestion}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            {isLoading ? 'Adding...' : 'Add Question'}
          </button>
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 hover:border-gray-400 text-gray-700 font-medium rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuestionEditor;
