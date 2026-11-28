// src/utils/constants.js
export const APP_NAME = 'ClinicalQA';
export const APP_VERSION = '1.0.0';

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    PROFILE: '/auth/profile',
  },
  UPLOAD: {
    FILES: '/upload',
    STATUS: '/upload/status',
    HISTORY: '/upload/history',
  },
  CHAT: {
    SEND: '/chat',
    HISTORY: '/chat/history',
    SUGGESTIONS: '/chat/suggestions',
  },
  EVIDENCE: {
    SEARCH: '/evidence/search',
    DOCUMENT: '/evidence/document',
    TIMELINE: '/evidence/timeline',
  },
  REPORTS: {
    GENERATE: '/reports',
    DOWNLOAD: '/reports/download',
  },
};

export const FILE_TYPES = {
  PDF: 'application/pdf',
  DOC: 'application/msword',
  DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  TXT: 'text/plain',
  JPG: 'image/jpeg',
  PNG: 'image/png',
};

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export const CONFIDENCE_THRESHOLDS = {
  HIGH: 80,
  MEDIUM: 60,
  LOW: 0,
};

export const QUERY_TYPES = {
  DIAGNOSIS: 'diagnosis',
  MEDICATION: 'medication',
  LAB: 'lab',
  PROCEDURE: 'procedure',
  OTHER: 'other',
};