import type { ChatMessage } from '../../types';

export const STORAGE_KEY_PREFIX = 'knowledgebot_chat_';
export const SESSIONS_KEY = 'knowledgebot_chat_sessions';
export const SCOPE_REGISTRY_KEY = 'knowledgebot_scope_registry';
export const MAX_SESSIONS = 50;
export const FEEDBACK_DEBOUNCE_MS = 2000;
export const FEEDBACK_FLUSH_INTERVAL_MS = 30000;
export const FEEDBACK_FLUSH_THRESHOLD = 10;
export const TOKEN_FLUSH_INTERVAL_MS = 50;
export const STREAM_TIMEOUT_MS = 120_000;

export const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: "Hello! I'm your Knowledge Assistant. How can I help you today?",
  timestamp: new Date(),
};

export const DEFAULT_SUGGESTIONS = [
  'How do I configure a new product?',
  'What are the validation rules?',
  'How do I set up rate tables?',
];
