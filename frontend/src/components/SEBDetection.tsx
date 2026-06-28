import React, { useEffect, useState } from 'react';
import { sebAPI, SEBVerificationResult } from '../api/seb';

interface SEBDetectionProps {
  sessionId: number;
  quizId: number;
  onVerified?: (result: SEBVerificationResult) => void;
  onDenied?: (reason: string) => void;
}

export const SEBDetection: React.FC<SEBDetectionProps> = ({
  sessionId,
  quizId,
  onVerified,
  onDenied,
}) => {
  const [isDetecting, setIsDetecting] = useState(true);

  useEffect(() => {
    const detectSEB = async () => {
      try {
        // Collect SEB information
        const sebData = {
          seb_version: (window as any).SafeExamBrowser?.version,
          seb_user_agent: navigator.userAgent,
          seb_machine_identifier: (window as any).SafeExamBrowser?.machineIdentifier,
          seb_session_identifier: (window as any).SafeExamBrowser?.sessionIdentifier,
          seb_headers: {
            'x-safeexambrowser-requesthash': (window as any).SafeExamBrowser?.requestHash,
            'x-safeexambrowser-servercommonname': (window as any).SafeExamBrowser?.serverCommonName,
          },
        };

        // Send detection request to backend
        const result = await sebAPI.detectSEB(sessionId, sebData);

        if (result.is_verified) {
          if (onVerified) {
            onVerified(result);
          }
        } else {
          if (onDenied) {
            onDenied(result.error || result.message);
          }
        }
      } catch (error) {
        console.error('SEB detection failed:', error);
        if (onDenied) {
          onDenied('Failed to verify SEB browser');
        }
      } finally {
        setIsDetecting(false);
      }
    };

    detectSEB();
  }, [sessionId, quizId, onVerified, onDenied]);

  if (isDetecting) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying Safe Exam Browser...</p>
        </div>
      </div>
    );
  }

  return null;
};

export default SEBDetection;
