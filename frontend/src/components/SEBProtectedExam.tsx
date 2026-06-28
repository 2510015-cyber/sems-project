import React, { useEffect, useState } from 'react';
import { sebAPI, SEBVerificationResult } from '../api/seb';
import SEBAccessDenied from './SEBAccessDenied';
import SEBDetection from './SEBDetection';

interface SEBProtectedExamProps {
  sessionId: number;
  quizId: number;
  quizTitle?: string;
  requireSEB: boolean;
  sebConfigUrl?: string;
  sebAllowedVersions?: string;
  children: React.ReactNode;
}

export const SEBProtectedExam: React.FC<SEBProtectedExamProps> = ({
  sessionId,
  quizId,
  quizTitle,
  requireSEB,
  sebConfigUrl,
  sebAllowedVersions,
  children,
}) => {
  const [sebStatus, setSEBStatus] = useState<'checking' | 'verified' | 'denied'>('checking');
  const [sebError, setSEBError] = useState<string | null>(null);
  const [sebResult, setSEBResult] = useState<SEBVerificationResult | null>(null);

  // Skip SEB check if not required
  if (!requireSEB) {
    return <>{children}</>;
  }

  const handleSEBVerified = (result: SEBVerificationResult) => {
    if (result.is_verified) {
      setSEBStatus('verified');
    } else {
      setSEBStatus('denied');
      setSEBError(result.error || result.message);
      setSEBResult(result);
    }
  };

  const handleSEBDenied = (reason: string) => {
    setSEBStatus('denied');
    setSEBError(reason);
  };

  if (sebStatus === 'checking') {
    return (
      <SEBDetection
        sessionId={sessionId}
        quizId={quizId}
        onVerified={handleSEBVerified}
        onDenied={handleSEBDenied}
      />
    );
  }

  if (sebStatus === 'denied') {
    return (
      <SEBAccessDenied
        reason={sebError || 'Safe Exam Browser not detected'}
        quizTitle={quizTitle}
        sebConfigUrl={sebConfigUrl}
        allowedVersions={sebAllowedVersions}
      />
    );
  }

  return <>{children}</>;
};

export default SEBProtectedExam;
