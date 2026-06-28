import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  Eye,
  Loader,
  LogOut,
  RefreshCw,
  Users,
  Zap,
} from 'lucide-react';
import { useMonitoringStore } from '../store/monitoringStore';
import { monitoringAPI } from '../api/monitoring';
import { useAuthStore } from '../store/authStore';

export default function LiveMonitoring() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const authStore = useAuthStore();
  const monitoringStore = useMonitoringStore();
  
  const wsRef = useRef<WebSocket | null>(null);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout>();
  const refreshIntervalRef = useRef<NodeJS.Timeout>();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<number | null>(null);

  // Connect to WebSocket on mount
  useEffect(() => {
    if (!quizId || !authStore.accessToken) {
      navigate('/quizzes');
      return;
    }

    const connectWebSocket = async () => {
      try {
        setLoading(true);
        
        // Get initial monitoring status
        const status = await monitoringAPI.getMonitoringStatus(parseInt(quizId));
        monitoringStore.setQuizId(parseInt(quizId));
        monitoringStore.setActiveStudents(status.active_students);
        monitoringStore.setSubmittedStudents(status.submitted_students.map((s: any) => ({ ...s, status: s.status || 'submitted' })));
        
        // Connect WebSocket
        wsRef.current = monitoringAPI.connectTeacher(
          parseInt(quizId),
          authStore.accessToken || '',
          handleWebSocketMessage,
          handleWebSocketError,
          handleWebSocketClose
        );
        
        monitoringStore.setConnected(true);
        setLoading(false);
      } catch (err: any) {
        const errorMsg = err.message || 'Failed to connect to monitoring';
        setError(errorMsg);
        setLoading(false);
      }
    };

    connectWebSocket();

    // Set up heartbeat
    heartbeatIntervalRef.current = setInterval(() => {
      if (wsRef.current) {
        monitoringAPI.sendHeartbeat(wsRef.current);
      }
    }, 30000); // Every 30 seconds

    // Set up periodic refresh
    refreshIntervalRef.current = setInterval(() => {
      if (wsRef.current && monitoringStore.autoRefresh) {
        monitoringAPI.requestStudentsList(wsRef.current);
        monitoringAPI.requestSubmissionStatus(wsRef.current);
      }
    }, monitoringStore.refreshInterval);

    return () => {
      if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
      if (wsRef.current) monitoringAPI.closeConnection(wsRef.current);
      monitoringStore.reset();
    };
  }, [quizId, authStore.accessToken, navigate, monitoringStore]);

  const handleWebSocketMessage = (message: any) => {
    switch (message.type) {
      case 'connected':
        console.log('Connected to monitoring:', message.connection_id);
        monitoringStore.setConnected(true);
        // Request initial data
        if (wsRef.current) {
          monitoringAPI.requestStudentsList(wsRef.current);
          monitoringAPI.requestSubmissionStatus(wsRef.current);
        }
        break;

      case 'students_list':
        monitoringStore.setActiveStudents(message.students);
        break;

      case 'submission_status':
        monitoringStore.setSubmittedStudents(message.submissions);
        break;

      case 'violations_list':
        monitoringStore.setViolations(message.session_id, message.violations);
        break;

      case 'student_connected':
        console.log('Student connected:', message.user_name);
        break;

      case 'student_disconnected':
        monitoringStore.removeStudent(message.session_id);
        monitoringStore.updateStudentConnection(message.session_id, 'offline');
        break;

      case 'student_activity':
        monitoringStore.updateStudentActivity(message.session_id, message.activity);
        monitoringStore.updateStudentConnection(message.session_id, 'online');
        break;

      case 'violation_detected':
        monitoringStore.addViolation(message.session_id, {
          id: Date.now(),
          type: message.violation_type,
          description: message.description,
          severity: message.severity,
          timestamp: message.timestamp,
        });
        // Update violation count
        const student = monitoringStore.activeStudents.find(
          (s) => s.session_id === message.session_id
        );
        if (student) {
          monitoringStore.updateStudent({
            ...student,
            violations: student.violations + 1,
          });
        }
        break;

      case 'heartbeat_ack':
        // Heartbeat acknowledged
        break;

      default:
        console.log('Unknown message type:', message.type);
    }
  };

  const handleWebSocketError = (error: any) => {
    console.error('WebSocket error:', error);
    setError('Connection error. Please refresh the page.');
  };

  const handleWebSocketClose = () => {
    monitoringStore.setConnected(false);
    setError('Connection closed. Attempting to reconnect...');
  };

  const handleRefresh = async () => {
    if (wsRef.current) {
      monitoringAPI.requestStudentsList(wsRef.current);
      monitoringAPI.requestSubmissionStatus(wsRef.current);
    }
  };

  const handleSelectStudent = (sessionId: number) => {
    setSelectedStudent(selectedStudent === sessionId ? null : sessionId);
    if (wsRef.current) {
      monitoringAPI.requestViolations(wsRef.current, sessionId);
    }
  };

  const handleExitMonitoring = () => {
    if (wsRef.current) {
      monitoringAPI.closeConnection(wsRef.current);
    }
    navigate(`/quizzes/${quizId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Connecting to live monitoring...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Live Exam Monitoring</h1>
            <p className="text-sm text-gray-600 mt-1">
              Real-time tracking of student activity and exam progress
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${
              monitoringStore.isConnected
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}>
              <div className={`w-2 h-2 rounded-full ${
                monitoringStore.isConnected ? 'bg-green-600' : 'bg-red-600'
              }`} />
              {monitoringStore.isConnected ? 'Connected' : 'Disconnected'}
            </div>
            <button
              onClick={handleRefresh}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Refresh data"
            >
              <RefreshCw className="h-5 w-5 text-gray-600" />
            </button>
            <button
              onClick={handleExitMonitoring}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              Exit
            </button>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900">Error</p>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Students List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              {/* Header */}
              <div className="border-b px-6 py-4 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">
                  Active Students ({monitoringStore.totalActive})
                </h2>
              </div>

              {/* Students List */}
              <div className="divide-y max-h-96 overflow-y-auto">
                {monitoringStore.activeStudents.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    No active students
                  </div>
                ) : (
                  monitoringStore.activeStudents.map((student) => (
                    <div
                      key={student.session_id}
                      onClick={() => handleSelectStudent(student.session_id)}
                      className={`p-4 cursor-pointer transition-colors ${
                        selectedStudent === student.session_id
                          ? 'bg-blue-50'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">
                            {student.user_name}
                          </p>
                          <p className="text-sm text-gray-600">{student.user_email}</p>
                          <div className="flex gap-4 mt-2 text-sm">
                            <span className="flex items-center gap-1 text-gray-700">
                              <Clock className="h-4 w-4" />
                              Started: {new Date(student.start_time).toLocaleTimeString()}
                            </span>
                            <span className="flex items-center gap-1 text-gray-700">
                              <CheckCircle className="h-4 w-4" />
                              Answered: {student.answered_questions}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {student.violations > 0 && (
                            <div className={`flex items-center gap-1 px-3 py-1 rounded-full ${
                              student.violations > 2
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              <Zap className="h-4 w-4" />
                              {student.violations}
                            </div>
                          )}
                          <div className={`w-3 h-3 rounded-full ${
                            student.connection_status === 'online'
                              ? 'bg-green-600'
                              : 'bg-gray-400'
                          }`} />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Submitted Students */}
            <div className="bg-white rounded-lg shadow mt-6">
              <div className="border-b px-6 py-4 flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <h2 className="text-lg font-semibold text-gray-900">
                  Submitted ({monitoringStore.totalSubmitted})
                </h2>
              </div>

              <div className="divide-y max-h-48 overflow-y-auto">
                {monitoringStore.submittedStudents.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    No submissions yet
                  </div>
                ) : (
                  monitoringStore.submittedStudents.map((student) => (
                    <div key={student.session_id} className="p-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {student.user_name}
                          </p>
                          <p className="text-sm text-gray-600">
                            Submitted: {new Date(student.submitted_at || '').toLocaleTimeString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-gray-900">
                            {student.score}%
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Violations & Details */}
          <div className="lg:col-span-1">
            {selectedStudent ? (
              <div className="bg-white rounded-lg shadow">
                <div className="border-b px-6 py-4 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <h2 className="text-lg font-semibold text-gray-900">
                    Violations
                  </h2>
                </div>

                <div className="divide-y max-h-96 overflow-y-auto">
                  {(monitoringStore.studentViolations[selectedStudent] || []).length === 0 ? (
                    <div className="p-6 text-center text-gray-500">
                      No violations
                    </div>
                  ) : (
                    (monitoringStore.studentViolations[selectedStudent] || []).map(
                      (violation) => (
                        <div key={violation.id} className="p-4">
                          <div className="flex items-start gap-3">
                            <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                              violation.severity >= 3
                                ? 'bg-red-600'
                                : violation.severity === 2
                                ? 'bg-yellow-600'
                                : 'bg-blue-600'
                            }`} />
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900 text-sm">
                                {violation.type}
                              </p>
                              <p className="text-xs text-gray-600 mt-1">
                                {violation.description}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(violation.timestamp).toLocaleTimeString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">
                <Eye className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Select a student to view violations</p>
              </div>
            )}

            {/* Statistics */}
            <div className="bg-white rounded-lg shadow mt-6 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Statistics</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Active Students</span>
                  <span className="font-bold text-gray-900">
                    {monitoringStore.totalActive}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Submitted</span>
                  <span className="font-bold text-gray-900">
                    {monitoringStore.totalSubmitted}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Connection</span>
                  <span className={`font-bold ${
                    monitoringStore.isConnected
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}>
                    {monitoringStore.isConnected ? 'Active' : 'Offline'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
