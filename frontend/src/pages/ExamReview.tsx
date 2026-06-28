import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { examAPI, ExamSession, Submission } from '../api/exam';
import { quizAPI, QuizDetail, Question } from '../api/quiz';

export default function ExamReview() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<ExamSession | null>(null);
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(null);

  useEffect(() => {
    const loadReviewData = async () => {
      if (!sessionId) return;

      try {
        setLoading(true);
        const sessionData = await examAPI.getSession(parseInt(sessionId));
        setSession(sessionData);

        const quizData = await quizAPI.getQuiz(sessionData.quiz_id);
        setQuiz(quizData);

        const submissionsData = await examAPI.getSubmissions(parseInt(sessionId));
        setSubmissions(submissionsData);
      } catch (err: any) {
        setError(err.message || 'Failed to load review data');
      } finally {
        setLoading(false);
      }
    };

    loadReviewData();
  }, [sessionId]);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const calculateDuration = () => {
    if (!session?.start_time || !session?.end_time) return 'N/A';
    const start = new Date(session.start_time).getTime();
    const end = new Date(session.end_time).getTime();
    const durationMs = end - start;
    const minutes = Math.floor(durationMs / 60000);
    const seconds = Math.floor((durationMs % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const calculateScore = () => {
    if (!submissions.length) return 0;
    return submissions.reduce((sum, sub) => sum + (sub.score || 0), 0);
  };

  const getTotalPoints = () => {
    if (!quiz?.questions) return 0;
    return quiz.questions.reduce((sum, q) => sum + q.points, 0);
  };

  const getQuestionById = (id: number): Question | undefined => {
    return quiz?.questions?.find(q => q.id === id);
  };

  const getSubmissionForQuestion = (questionId: number): Submission | undefined => {
    return submissions.find(s => s.question_id === questionId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading review...</p>
        </div>
      </div>
    );
  }

  if (error || !session || !quiz) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <p className="text-gray-600">{error || 'Failed to load review'}</p>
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

  const score = calculateScore();
  const totalPoints = getTotalPoints();
  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{quiz.title}</h1>
          <p className="text-gray-600">Exam Review</p>
        </div>
      </div>

      {/* Score Summary */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-600 mb-2">Score</div>
            <div className="text-3xl font-bold text-blue-600">
              {score}/{totalPoints}
            </div>
            <div className="text-sm text-gray-600 mt-2">{percentage}%</div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-600 mb-2">Duration</div>
            <div className="text-2xl font-bold text-gray-900">
              {calculateDuration()}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-600 mb-2">Submitted</div>
            <div className="text-sm text-gray-900 font-mono">
              {formatTime(session.end_time || session.start_time)}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm text-gray-600 mb-2">Status</div>
            <div className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
              session.status === 'submitted'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
            </div>
          </div>
        </div>

        {/* Questions Review */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Question Review</h2>

          {quiz.questions?.map((question, idx) => {
            const submission = getSubmissionForQuestion(question.id);
            const isExpanded = expandedQuestion === question.id;
            const isCorrect = submission?.is_correct;

            return (
              <div
                key={question.id}
                className="bg-white rounded-lg shadow overflow-hidden"
              >
                <button
                  onClick={() => setExpandedQuestion(isExpanded ? null : question.id)}
                  className="w-full px-6 py-4 flex items-start justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-4 flex-1 text-left">
                    <div className="flex-shrink-0 mt-1">
                      {isCorrect === true ? (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      ) : isCorrect === false ? (
                        <XCircle className="h-6 w-6 text-red-600" />
                      ) : (
                        <div className="h-6 w-6 rounded-full border-2 border-gray-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">
                          Question {idx + 1}
                        </span>
                        <span className="text-sm text-gray-600">
                          ({question.points} points)
                        </span>
                        {submission && (
                          <span className="text-sm font-semibold">
                            {submission.score}/{question.points}
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700">{question.question_text}</p>
                    </div>
                  </div>
                  <div className="flex-shrink-0 ml-4">
                    <svg
                      className={`h-5 w-5 text-gray-400 transition-transform ${
                        isExpanded ? 'transform rotate-180' : ''
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 14l-7 7m0 0l-7-7m7 7V3"
                      />
                    </svg>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t px-6 py-4 bg-gray-50">
                    <QuestionReviewDetail
                      question={question}
                      submission={submission}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex gap-4 justify-center">
          <button
            onClick={() => navigate('/exams')}
            className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-semibold"
          >
            Back to Exams
          </button>
          <button
            onClick={() => window.print()}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
          >
            Print Review
          </button>
        </div>
      </div>
    </div>
  );
}

function QuestionReviewDetail({
  question,
  submission,
}: {
  question: Question;
  submission?: Submission;
}) {
  const renderAnswer = () => {
    if (!submission) {
      return <p className="text-gray-600 italic">Not answered</p>;
    }

    switch (question.question_type) {
      case 'mcq':
        const optionIndex = submission.response;
        const selectedOption = question.content.options?.[optionIndex];
        const correctIndex = question.content.correct_index;
        const correctOption = question.content.options?.[correctIndex];

        return (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-gray-600 mb-1">Your Answer:</p>
              <p className={`text-gray-900 ${optionIndex === correctIndex ? 'text-green-600' : 'text-red-600'}`}>
                {selectedOption || 'No answer'}
              </p>
            </div>
            {optionIndex !== correctIndex && (
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Correct Answer:</p>
                <p className="text-green-600">{correctOption}</p>
              </div>
            )}
          </div>
        );

      case 'true_false':
        const userAnswer = submission.response ? 'True' : 'False';
        const correctAnswer = question.content.correct_answer ? 'True' : 'False';

        return (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-gray-600 mb-1">Your Answer:</p>
              <p className={submission.is_correct ? 'text-green-600' : 'text-red-600'}>
                {userAnswer}
              </p>
            </div>
            {!submission.is_correct && (
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Correct Answer:</p>
                <p className="text-green-600">{correctAnswer}</p>
              </div>
            )}
          </div>
        );

      case 'numerical':
        const userNum = submission.response;
        const correctNum = question.content.correct_answer;

        return (
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-gray-600 mb-1">Your Answer:</p>
              <p className={submission.is_correct ? 'text-green-600' : 'text-red-600'}>
                {userNum}
              </p>
            </div>
            {!submission.is_correct && (
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Correct Answer:</p>
                <p className="text-green-600">{correctNum}</p>
              </div>
            )}
          </div>
        );

      case 'subjective':
        return (
          <div>
            <p className="text-sm font-semibold text-gray-600 mb-2">Your Answer:</p>
            <div className="bg-white p-3 rounded border border-gray-300 text-gray-900 whitespace-pre-wrap">
              {submission.response}
            </div>
            {submission.feedback && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-gray-600 mb-2">Feedback:</p>
                <p className="text-gray-700">{submission.feedback}</p>
              </div>
            )}
          </div>
        );

      default:
        return <p className="text-gray-600">Unknown question type</p>;
    }
  };

  return <div>{renderAnswer()}</div>;
}
