import React, { useState, useEffect } from 'react';
import { AlertTriangle, AlertCircle, Clock } from 'lucide-react';

interface ViolationIndicatorProps {
  totalViolations: number;
  maxViolations: number;
  inactivityWarning?: boolean;
  lastViolationType?: string;
}

export const ViolationIndicator: React.FC<ViolationIndicatorProps> = ({
  totalViolations,
  maxViolations,
  inactivityWarning,
  lastViolationType,
}) => {
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    if (totalViolations > 0) {
      setShowAlert(true);
      const violationPercentage = Math.round((totalViolations / maxViolations) * 100);
      setAlertMessage(
        `Security violation detected. ${totalViolations}/${maxViolations} violations (${violationPercentage}%)`
      );

      const timer = setTimeout(() => setShowAlert(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [totalViolations, maxViolations]);

  const violationPercentage = (totalViolations / maxViolations) * 100;
  const isWarning = violationPercentage >= 50 && violationPercentage < 100;
  const isCritical = violationPercentage >= 100;

  return (
    <>
      {/* Violation Counter in Header */}
      <div className="flex items-center gap-2">
        {isCritical ? (
          <AlertTriangle className="h-5 w-5 text-red-600 animate-pulse" />
        ) : isWarning ? (
          <AlertCircle className="h-5 w-5 text-yellow-600" />
        ) : totalViolations > 0 ? (
          <AlertCircle className="h-5 w-5 text-orange-600" />
        ) : null}

        {totalViolations > 0 && (
          <span
            className={`text-sm font-semibold ${
              isCritical
                ? 'text-red-600'
                : isWarning
                ? 'text-yellow-600'
                : 'text-orange-600'
            }`}
          >
            {totalViolations}/{maxViolations}
          </span>
        )}
      </div>

      {/* Violation Progress Bar */}
      {totalViolations > 0 && (
        <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              isCritical
                ? 'bg-red-600'
                : isWarning
                ? 'bg-yellow-600'
                : 'bg-orange-600'
            }`}
            style={{ width: `${Math.min(violationPercentage, 100)}%` }}
          ></div>
        </div>
      )}

      {/* Inactivity Warning */}
      {inactivityWarning && (
        <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded flex items-start gap-2">
          <Clock className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-yellow-800">Inactivity Warning</p>
            <p className="text-xs text-yellow-700">
              You have been inactive. Please continue the exam to avoid auto-submission.
            </p>
          </div>
        </div>
      )}

      {/* Violation Alert Toast */}
      {showAlert && (
        <div
          className={`fixed bottom-4 right-4 p-4 rounded-lg shadow-lg text-white z-50 animate-fade-in ${
            isCritical
              ? 'bg-red-600'
              : isWarning
              ? 'bg-yellow-600'
              : 'bg-orange-600'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            <span>{alertMessage}</span>
          </div>
        </div>
      )}
    </>
  );
};

export default ViolationIndicator;
