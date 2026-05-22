/**
 * Shared constants for the KnowledgeBot module
 * Centralizes magic numbers and configuration values
 */

// File upload limits
export const MAX_UPLOAD_FILE_SIZE_BYTES = 50 * 1024 * 1024 // 50MB
export const MAX_S3_FILE_SIZE_BYTES = 100 * 1024 * 1024 // 100MB (S3 direct upload threshold: 10MB)
export const S3_UPLOAD_THRESHOLD_BYTES = 10 * 1024 * 1024 // 10MB - files larger use S3 direct upload
export const MAX_UPLOAD_FILES = 10

// Polling
export const PROCESSING_POLL_INTERVAL_MS = 3000
export const IMPORT_INITIAL_POLL_INTERVAL_MS = 2000
export const IMPORT_MAX_POLL_INTERVAL_MS = 15000
export const MAX_POLL_ATTEMPTS = 200
export const MAX_CONSECUTIVE_POLL_ERRORS = 10

// Pagination
export const DEFAULT_PAGE_SIZE = 25
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]
export const MAX_PAGE_SIZE = 100

// Chat
export const CHAT_MESSAGE_COLLAPSE_LENGTH = 500
export const FEEDBACK_DEBOUNCE_MS = 2000
export const MAX_CHAT_RESULTS = 5
export const MIN_CHAT_SIMILARITY = 0.7

// Search
export const SEARCH_DEBOUNCE_MS = 300
export const DEFAULT_SEARCH_MAX_RESULTS = 10
export const DEFAULT_SEARCH_MIN_SIMILARITY = 0.5

// Timeouts (ms)
export const TIMEOUT_CHAT = 30_000
export const TIMEOUT_UPLOAD = 300_000
export const TIMEOUT_HEALTH = 5_000
export const TIMEOUT_DEFAULT = 15_000

// sessionStorage keys
export const STORAGE_KEY_PREFIX = 'knowledgebot_chat_'
export const SESSIONS_STORAGE_KEY = 'knowledgebot_chat_sessions'
