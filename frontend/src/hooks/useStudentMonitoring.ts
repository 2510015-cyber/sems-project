import { useEffect, useRef, useCallback } from 'react';
import { monitoringAPI } from '../api/monitoring';
import { useAuthStore } from '../store/authStore';

export interface UseStudentMonitoringOptions {
  sessionId: number;
  enabled?: boolean;
  onError?: (error: any) => void;
}

export const useStudentMonitoring = ({
  sessionId,
  enabled = true,
  onError,
}: UseStudentMonitoringOptions) => {
  const authStore = useAuthStore();
  const wsRef = useRef<WebSocket | null>(null);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout>();

  // Connect to WebSocket
  useEffect(() => {
    if (!enabled || !authStore.accessToken) return;

    try {
      wsRef.current = monitoringAPI.connectStudent(
        sessionId,
        authStore.accessToken || '',
        undefined,
        (error) => {
          console.error('Student monitoring error:', error);
          if (onError) onError(error);
        },
        () => {
          console.log('Student monitoring disconnected');
        }
      );

      // Set up heartbeat
      heartbeatIntervalRef.current = setInterval(() => {
        if (wsRef.current) {
          monitoringAPI.sendHeartbeat(wsRef.current);
        }
      }, 30000); // Every 30 seconds
    } catch (error) {
      console.error('Failed to connect student monitoring:', error);
      if (onError) onError(error);
    }

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
      if (wsRef.current) {
        monitoringAPI.closeConnection(wsRef.current);
      }
    };
  }, [sessionId, authStore.accessToken, enabled, onError]);

  // Send activity
  const sendActivity = useCallback((activityType: string, details?: any) => {
    if (wsRef.current) {
      monitoringAPI.sendStudentActivity(wsRef.current, activityType, details);
    }
  }, []);

  // Send violation
  const sendViolation = useCallback(
    (violationType: string, description: string, severity?: number) => {
      if (wsRef.current) {
        monitoringAPI.sendViolation(wsRef.current, violationType, description, severity);
      }
    },
    []
  );

  return {
    isConnected: wsRef.current?.readyState === WebSocket.OPEN,
    sendActivity,
    sendViolation,
  };
};
