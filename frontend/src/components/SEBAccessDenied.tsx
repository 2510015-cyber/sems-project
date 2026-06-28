import React from 'react';
import { AlertTriangle, Download, ExternalLink, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface SEBAccessDeniedProps {
  reason?: string;
  quizTitle?: string;
  sebDownloadUrl?: string;
  sebConfigUrl?: string;
  allowedVersions?: string;
}

export const SEBAccessDenied: React.FC<SEBAccessDeniedProps> = ({
  reason,
  quizTitle,
  sebDownloadUrl = 'https://www.safeexambrowser.org/download',
  sebConfigUrl,
  allowedVersions,
}) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-xl p-8">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="bg-red-100 rounded-full p-4">
            <AlertTriangle className="h-8 w-8 text-red-600" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">
          Access Denied
        </h1>

        {/* Subtitle */}
        <p className="text-gray-600 text-center mb-6">
          This exam requires Safe Exam Browser (SEB) to take the test.
        </p>

        {/* Quiz Title */}
        {quizTitle && (
          <div className="bg-gray-50 rounded p-4 mb-6">
            <p className="text-sm text-gray-600">Exam:</p>
            <p className="text-lg font-semibold text-gray-900">{quizTitle}</p>
          </div>
        )}

        {/* Reason */}
        {reason && (
          <div className="bg-red-50 border border-red-200 rounded p-4 mb-6">
            <p className="text-sm text-red-800">
              <span className="font-semibold">Reason: </span>
              {reason}
            </p>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-blue-50 rounded p-4 mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">What to do:</h3>
          <ol className="space-y-2 text-sm text-gray-700">
            <li className="flex gap-2">
              <span className="font-semibold flex-shrink-0">1.</span>
              <span>Download Safe Exam Browser from the official website</span>
            </li>
            <li className="flex gap-2">
              <span className="font-semibold flex-shrink-0">2.</span>
              <span>Install SEB on your computer</span>
            </li>
            {sebConfigUrl && (
              <li className="flex gap-2">
                <span className="font-semibold flex-shrink-0">3.</span>
                <span>Download and open the exam configuration file</span>
              </li>
            )}
            <li className="flex gap-2">
              <span className="font-semibold flex-shrink-0">{sebConfigUrl ? '4' : '3'}.</span>
              <span>Open this exam in Safe Exam Browser</span>
            </li>
          </ol>
        </div>

        {/* Allowed Versions */}
        {allowedVersions && (
          <div className="bg-gray-50 rounded p-4 mb-6">
            <p className="text-sm text-gray-600">
              <span className="font-semibold">Allowed SEB versions: </span>
              {allowedVersions}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          {/* Download SEB Button */}
          <a
            href={sebDownloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
          >
            <Download className="h-5 w-5" />
            Download Safe Exam Browser
          </a>

          {/* Download Config Button */}
          {sebConfigUrl && (
            <a
              href={sebConfigUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
            >
              <Download className="h-5 w-5" />
              Download Exam Configuration
            </a>
          )}

          {/* Learn More Button */}
          <a
            href="https://www.safeexambrowser.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
          >
            <ExternalLink className="h-5 w-5" />
            Learn More About SEB
          </a>

          {/* Back Button */}
          <button
            onClick={() => navigate('/exams')}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 transition-colors font-semibold"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Exams
          </button>
        </div>

        {/* Footer */}
        <p className="text-xs text-gray-500 text-center mt-6">
          Safe Exam Browser is a free, open-source application that creates a secure testing environment.
        </p>
      </div>
    </div>
  );
};

export default SEBAccessDenied;
