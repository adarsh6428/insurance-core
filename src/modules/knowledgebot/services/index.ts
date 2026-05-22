export {
  chatService,
  knowledgeService,
  transcriptionService,
  adminService,
  gitService,
} from './knowledgeBotService';

// Re-export knowledgeService as knowledgeBotService for compatibility
export { knowledgeService as knowledgeBotService } from './knowledgeBotService';
