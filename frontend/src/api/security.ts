import { apiClient } from './client';

export interface Violation {
  id: number;
  session_id: number;
  violation_type: string;
  description?: string;
  ip_address?: string;
  user_agent?: string;
  timestamp: string;
  severity: number;
  triggered_submission: boolean;
  created_at: string;
}

export interface SecurityConfig {
  id: number;
  max_violations: number;
  max_tab_switches: number;
  max_fullscreen_exits: number;
  max_copy_paste_attempts: number;
  max_devtools_detections: number;
  inactivity_timeout_minutes: number;
  inactivity_warning_minutes: number;
  enforce_fullscreen: boolean;
  detect_tab_switch: boolean;
  detect_window_blur: boolean;
  block_copy_paste: boolean;
  block_right_click: boolean;
  detect_devtools: boolean;
  block_keyboard_shortcuts: boolean;
  track_inactivity: boolean;
  auto_submit_on_violation: boolean;
  auto_submit_after_violations: number;
  log_all_violations: boolean;
  log_mouse_movements: boolean;
  log_keystrokes: boolean;
}

export interface ViolationStats {
  total_violations: number;
  violations_by_type: Record<string, number>;
  last_violation?: string;
  should_auto_submit: boolean;
}

export const securityAPI = {
  logViolation: async (
    sessionId: number,
    violationType: string,
    description?: string,
    severity: number = 1
  ): Promise<Violation> => {
    const response = await apiClient.post(`/security/violations`, {
      session_id: sessionId,
      violation_type: violationType,
      description,
      severity,
    });
    return response.data;
  },

  getViolations: async (sessionId: number): Promise<Violation[]> => {
    const response = await apiClient.get(`/security/violations/${sessionId}`);
    return response.data;
  },

  getViolationStats: async (sessionId: number): Promise<ViolationStats> => {
    const response = await apiClient.get(`/security/violations/${sessionId}/stats`);
    return response.data;
  },

  getViolationsByType: async (
    sessionId: number,
    violationType: string
  ): Promise<Violation[]> => {
    const response = await apiClient.get(
      `/security/violations/${sessionId}/type/${violationType}`
    );
    return response.data;
  },

  getSecurityConfig: async (): Promise<SecurityConfig> => {
    const response = await apiClient.get('/security/security-config');
    return response.data;
  },

  updateSecurityConfig: async (config: Partial<SecurityConfig>): Promise<SecurityConfig> => {
    const response = await apiClient.put('/security/security-config', config);
    return response.data;
  },
};
