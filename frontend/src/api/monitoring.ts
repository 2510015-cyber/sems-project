import { apiClient } from './client';

export interface MonitoringStatus {
  quiz_id: number;
  quiz_title: string;
  active_students: Array<{
    session_id: number;
    user_id: number;
    user_name: string;
    user_email: string;
    start_time: string;
    status: string;
    violations: number;
    answered_questions: number;
  }>;
  submitted_students: Array<{
    session_id: number;
    user_id: number;
    user_name: string;
    score: number;
    submitted_at: string;
  }>;
  total_active: number;
  total_submitted: number;
  timestamp: string;
}

export const monitoringAPI = {
  getMonitoringStatus: async (quizId: number): Promise<MonitoringStatus> => {
    const response = await apiClient.get(`/monitoring/${quizId}/status`);
    return response.data;
  },

  connectTeacher: (
    quizId: number,
    token: string,
    onMessage: (message: any) => void,
    onError?: (error: any) => void,
    onClose?: () => void
  ): WebSocket => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/v1/ws/monitor/${quizId}/${token}`;
    
    const ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      console.log('Connected to monitoring WebSocket');
    };
    
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        onMessage(message);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      if (onError) onError(error);
    };
    
    ws.onclose = () => {
      console.log('Disconnected from monitoring WebSocket');
      if (onClose) onClose();
    };
    
    return ws;
  },

  connectStudent: (
    sessionId: number,
    token: string,
    onMessage?: (message: any) => void,
    onError?: (error: any) => void,
    onClose?: () => void
  ): WebSocket => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/v1/ws/student/${sessionId}/${token}`;
    
    const ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      console.log('Connected to student WebSocket');
    };
    
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (onMessage) onMessage(message);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      if (onError) onError(error);
    };
    
    ws.onclose = () => {
      console.log('Disconnected from student WebSocket');
      if (onClose) onClose();
    };
    
    return ws;
  },

  sendHeartbeat: (ws: WebSocket) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'heartbeat' }));
    }
  },

  requestStudentsList: (ws: WebSocket) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'get_students' }));
    }
  },

  requestViolations: (ws: WebSocket, sessionId: number) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'get_violations', session_id: sessionId }));
    }
  },

  requestSubmissionStatus: (ws: WebSocket) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'get_submission_status' }));
    }
  },

  sendStudentActivity: (
    ws: WebSocket,
    activityType: string,
    details?: any
  ) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'activity',
          activity_type: activityType,
          details,
        })
      );
    }
  },

  sendViolation: (
    ws: WebSocket,
    violationType: string,
    description: string,
    severity: number = 1
  ) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'violation',
          violation_type: violationType,
          description,
          severity,
        })
      );
    }
  },

  closeConnection: (ws: WebSocket) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
  },
};
