import { apiClient } from './client';

export interface SEBDetectionRequest {
  seb_version?: string;
  seb_user_agent?: string;
  seb_machine_identifier?: string;
  seb_session_identifier?: string;
  seb_headers?: Record<string, string>;
  config_key?: string;
}

export interface SEBVerificationResult {
  is_seb: boolean;
  is_verified: boolean;
  seb_version?: string;
  verification_method?: string;
  config_verified: boolean;
  integrity_verified: boolean;
  message: string;
  error?: string;
}

export interface SEBSession {
  id: number;
  exam_session_id: number;
  user_id: number;
  quiz_id: number;
  seb_version?: string;
  is_seb_verified: boolean;
  verification_timestamp?: string;
  config_verified: boolean;
  integrity_verified: boolean;
  created_at: string;
}

export interface SEBViolation {
  id: number;
  exam_session_id: number;
  user_id: number;
  quiz_id: number;
  violation_type: string;
  description?: string;
  severity: number;
  detected_browser?: string;
  action_taken?: string;
  created_at: string;
}

export interface QuizSEBSettings {
  require_seb: boolean;
  seb_config_url?: string;
  seb_allowed_versions?: string;
  seb_require_integrity: boolean;
  seb_require_config_key: boolean;
}

export interface SEBConfig {
  id: number;
  quiz_id: number;
  config_name: string;
  config_url?: string;
  is_active: boolean;
  allow_download: boolean;
  created_at: string;
}

export interface WhitelistedVersion {
  version: string;
  security_level: string;
  notes?: string;
}

export const sebAPI = {
  detectSEB: async (
    sessionId: number,
    detectionData: SEBDetectionRequest
  ): Promise<SEBVerificationResult> => {
    const response = await apiClient.post(`/seb/detect`, {
      session_id: sessionId,
      ...detectionData,
    });
    return response.data;
  },

  getSEBSession: async (sessionId: number): Promise<SEBSession> => {
    const response = await apiClient.get(`/seb/session/${sessionId}`);
    return response.data;
  },

  getSEBViolations: async (sessionId: number): Promise<SEBViolation[]> => {
    const response = await apiClient.get(`/seb/violations/${sessionId}`);
    return response.data;
  },

  getQuizSEBSettings: async (quizId: number): Promise<QuizSEBSettings> => {
    const response = await apiClient.get(`/seb/quiz/${quizId}/settings`);
    return response.data;
  },

  updateQuizSEBSettings: async (
    quizId: number,
    settings: Partial<QuizSEBSettings>
  ): Promise<QuizSEBSettings> => {
    const response = await apiClient.put(`/seb/quiz/${quizId}/settings`, settings);
    return response.data;
  },

  getSEBConfigs: async (quizId: number): Promise<SEBConfig[]> => {
    const response = await apiClient.get(`/seb/config/${quizId}`);
    return response.data;
  },

  createSEBConfig: async (
    quizId: number,
    config: {
      config_name: string;
      config_data: Record<string, any>;
      config_key?: string;
      allow_download?: boolean;
    }
  ): Promise<SEBConfig> => {
    const response = await apiClient.post(`/seb/config/${quizId}`, config);
    return response.data;
  },

  getWhitelistedVersions: async (): Promise<WhitelistedVersion[]> => {
    const response = await apiClient.get(`/seb/whitelist`);
    return response.data;
  },
};
