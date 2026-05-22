# KnowledgeBot Frontend

**Path:** `src/modules/knowledgebot/`
**Stack:** React + RAG chatbot + TypeScript

## Structure
- **components/** - CategoryTree, ChunkVisualization, DragDropZone, KnowledgeBotWidget, ProcessingPipeline, TranscriptionViewer
- **pages/** - Chat, KnowledgeHub, KnowledgeUnits, Upload, Categories, Search, Transcriptions, Processing, Analytics, Admin, Metrics
- **hooks/** - useChat, useCategories, useKnowledgeUnits, useS3Upload, useUploadSessions, useTranscription, useStatistics, useHealthCheck, useImportStatus
- **services/** - knowledgeBotService.ts (chatService, knowledgeService, transcriptionService, adminService, contentStudioService)
- **utils/** - constants, formatting, csvParser, pdfExport

## API Services

**chatService:** sendMessage, getChatHistory, submitFeedback, getSuggestedQuestions, getSuggestedQuestionsAdmin, saveSuggestedQuestion, deleteSuggestedQuestion, getQueryTrends, getFailedQueries

**knowledgeService:** uploadFile, getUploadUrl, confirmUpload, getUploadSession, getProcessingStatus, getKnowledgeUnits, getKnowledgeUnitById, saveKnowledgeUnit, deleteKnowledgeUnit, searchKnowledge, getCategories, saveCategory, deleteCategory, getStatistics, getProcessingQueue, retryProcessingJob, rebuildEmbeddings

**transcriptionService:** transcribeAudioFile, getTranscription, getTranscriptions

**adminService:** exportKnowledgeBase, importKnowledgeBase, importKnowledgeBaseFile, getImportStatus, getAuditLog, acquireLock, releaseLock, getSubscriptions, getNotifications

**contentStudioService:** generateContent, getContentOutput, getContentOutputByUid, getContentOutputs, deleteContentOutput, getContentDownloadUrl, getContentTypes

## Key Types

**CRITICAL:** Use `category` NOT `categorycode` in ChatRequest (backend mismatch causes errors)

```ts
ChatRequest { query, sessionid?, category, maxresults?, minsimilarity? }
ChatResponse { response, sessionid, confidence, sources[], chathistoryid, suggestedfollowups[] }
KnowledgeUnit { id, title, summary, content, sourcetype, categorycode, status, questions[], tags[] }
SearchKnowledgeRequest { query, searchmode?, categorycode?, maxresults?, minsimilarity? }
Category { id, code, name, displayname, parentid?, level, path, children[] }
ProcessingStatus { id, status, progress, currentstep, errormessage, createdunitids[] }
GenerateContentRequest { contentType, knowledgeUnitIds[], categoryid?, title?, config?, companycode? }
ContentStudioOutput { id, uid, contenttype, status, progress, currentstep?, filesizebytes?, durationms? }
```

**Enums:**
- ProcessingStatus: `'queued' | 'uploading' | 'processing' | 'completed' | 'failed'`
- SearchMode: `'semantic' | 'fulltext' | 'hybrid'`
- ImportStatus: `'processing' | 'completed' | 'completed_with_errors' | 'failed'`
- ContentType: `'flashcards' | 'study_guide' | 'faq' | 'mind_map' | 'timeline' | 'data_table' | 'report' | 'audio_overview' | 'video_overview'`

## Patterns

**Chat:**
```tsx
const { messages, sendMessage, submitFeedback } = useChat();
await sendMessage({ query: 'text', sessionid });
await submitFeedback(chatHistoryId, 'helpful');
```

**Large file upload (>10MB):**
```tsx
const { uploadToS3, progress } = useS3Upload();
await uploadToS3(file, { categorycode: 'CODE' });
```

**Search:**
```tsx
await knowledgeService.searchKnowledge({
  query: 'text', searchmode: 'hybrid', categorycode: 'CODE',
  maxresults: 10, minsimilarity: 0.7
});
```

**Content Studio:**
```tsx
// Generate audio
const result = await contentStudioService.generateContent({
  contentType: 'audio_overview',
  knowledgeUnitIds: [1151],
  companycode: 'COMPANY'
});
// Poll status, then download
const output = await contentStudioService.getContentOutput(result.id);
if (output.status === 'completed') {
  const url = await contentStudioService.getContentDownloadUrl(output.id);
}
```

**Widget:**
```tsx
import { KnowledgeBotWidget } from '@/modules/knowledgebot/components/KnowledgeBotWidget';
window.showKnowledgeBot(); // window.hideKnowledgeBot();
```

**Endpoints:** `API_ENDPOINTS.KNOWLEDGEBOT.*` in `@/constants/api`
