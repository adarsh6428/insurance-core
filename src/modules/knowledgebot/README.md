# KnowledgeBot Frontend Skill

React module for KnowledgeBot RAG chatbot.

## Path
`src/modules/knowledgebot/`

## Structure
```
components/          # Reusable UI
  CategoryTree/      # Hierarchical category selector
  ChunkVisualization/# Show matched chunks
  ConfirmDialog/     # Delete confirmations
  DragDropZone/      # File upload drop zone
  EmptyState/        # No results state
  ErrorBoundary/     # Error handling
  KnowledgeBotWidget/# Floating chat widget
  ProcessingPipeline/# Upload progress
  Skeleton/          # Loading states
  TranscriptionViewer/# Audio/video transcript

pages/
  Chat/              # Main chat (ChatMessage, ChatSidebar, SuggestedQuestions)
  KnowledgeHub/      # Dashboard with stats
  KnowledgeUnits/    # List + detail + save forms
  Upload/            # File upload page
  Categories/        # Category management
  Search/            # Semantic search
  Transcriptions/    # Audio/video jobs
  Processing/        # Queue monitor
  Analytics/         # Query analytics
  Admin/             # Import/export
  Metrics/           # System metrics

hooks/
  useChat            # Chat state, messages, sendMessage()
  useCategories      # Category CRUD + tree building
  useKnowledgeUnits  # Unit list, filters, pagination
  useS3Upload        # Pre-signed URL upload flow
  useUploadSessions  # Track upload sessions
  useTranscription   # Transcription polling
  useStatistics      # Dashboard stats
  useHealthCheck     # Service health
  useImportStatus    # Import job polling
  useSavedSearches   # localStorage saved searches
  useFocusTrap       # Modal accessibility
  useKeyboardShortcuts # Keyboard nav

services/
  knowledgeBotService.ts  # All API calls

types/
  index.ts           # All TypeScript interfaces

utils/
  constants.ts       # Status enums, defaults
  formatting.ts      # Date, size formatters
  csvParser.ts       # CSV parsing
  pdfExport.ts       # Export to PDF

config/
  index.ts           # Feature flags
  colors.ts          # Category colors
```

## API Services (`services/knowledgeBotService.ts`)

### chatService
| Method | Purpose |
|--------|---------|
| sendMessage(request) | Send chat, get RAG response |
| getChatHistory(sessionId) | Get session messages |
| submitFeedback(chatHistoryId, feedback) | Helpful/not helpful |
| getSuggestedQuestions(category?) | Get suggestions |
| getSuggestedQuestionsAdmin() | Admin list with IDs |
| saveSuggestedQuestion(request) | Create/update |
| deleteSuggestedQuestion(id) | Delete |
| getQueryTrends(days) | Volume over time |
| getFailedQueries() | Zero-result queries |

### knowledgeService
| Method | Purpose |
|--------|---------|
| uploadFile(file, categorycode?, tags?) | Upload via multipart |
| getUploadUrl(request) | Get pre-signed S3 URL |
| confirmUpload(sessionId) | Confirm S3 upload done |
| getUploadSession(sessionId) | Check session status |
| getProcessingStatus(id) | Check job progress |
| getKnowledgeUnits(category?, search?, page) | List units |
| getKnowledgeUnitById(id) | Get single unit |
| saveKnowledgeUnit(request) | Create/update |
| deleteKnowledgeUnit(id) | Soft delete |
| searchKnowledge(request) | Semantic/hybrid search |
| getCategories() | Get category tree |
| saveCategory(request) | Create/update |
| deleteCategory(id) | Delete |
| getStatistics() | Hub stats |
| getProcessingQueue(status?) | Queue items |
| retryProcessingJob(jobId) | Retry failed |
| getRelationships(unitId) | Unit relationships |
| saveRelationship(...) | Create relationship |

### transcriptionService
| Method | Purpose |
|--------|---------|
| transcribeAudioFile(file) | Upload + transcribe |
| getTranscription(id) | Get result |
| getTranscriptions(page) | List jobs |

### adminService
| Method | Purpose |
|--------|---------|
| exportKnowledgeBase(request) | Export JSON |
| importKnowledgeBase(request) | Import JSON |
| importKnowledgeBaseFile(file) | Import from file |
| getImportStatus(importId) | Check import progress |
| getAuditLog(page, action?) | Audit entries |
| acquireLock(entityType, entityId) | Get edit lock |
| releaseLock(entityType, entityId) | Release lock |
| getSubscriptions() | User subscriptions |
| getNotifications(unreadOnly?) | Notifications |

## Key Types (Must Match Backend DTOs)

**CRITICAL: KnowledgeBot is in development - no backward compatibility. Fix root cause.**

```typescript
// Chat - NOTE: use 'category' NOT 'categorycode' to match backend
interface ChatRequest { query, sessionid?, category?, maxresults?, minsimilarity?, companycode? }
interface ChatResponse { response, sessionid, confidence, sources[], chathistoryid, suggestedfollowups[], responsetimems?, model?, provider? }
interface SourceReference { knowledgeunitid, title, sourcetype?, sourcefilename?, sourcetimestamp?, relevancescore?, similarity }
interface ChatHistoryItem { id, sessionid, userid, query, response, sourceunitids[], responsetimems?, feedback?, feedbackcomment?, createdat }
interface PopularQuery { query, count, averagehelpfulrate? }

// Knowledge
interface KnowledgeUnit { id, title, summary, content, sourcetype, categorycode, status, questions[], tags[] }
interface SaveKnowledgeUnitRequest { id?, title, summary, content, categorycode?, questions[], tags[] }
interface SearchKnowledgeRequest { query, searchmode?, categorycode?, maxresults?, minsimilarity? }
interface KnowledgeSearchResult { knowledgeunitid, title, summary, snippet, similarity, matchtype, matchingchunks[] }

// Category
interface Category { id, code, name, displayname, parentid?, level, path, icon, color, children[] }

// Upload
interface ProcessingStatus { id, status, progress, currentstep, errormessage, createdunitids[] }
interface UploadUrlResponse { uploadsessionid, uploadurl, requiredheaders, expiryminutes }
interface UploadSession { id, sessionid, status, filename, s3key, expiresat }

// Stats
interface KnowledgeHubStatistics { totalknowledgeunits, totalcategories, totalqueries, helpfulresponserate, unitsbycategory }
```

### Backend ↔ Frontend Field Alignment
| Backend Field | Frontend Field | Notes |
|---------------|----------------|-------|
| `category` | `category` | NOT `categorycode` in ChatRequest |
| `chathistoryid` | `chathistoryid` | Required for feedback API |
| `responsetimems` | `responsetimems` | Response timing |
| `averagehelpfulrate` | `averagehelpfulrate` | In PopularQuery |

## API Endpoints
Defined in `@/constants/api` → `API_ENDPOINTS.KNOWLEDGEBOT.*`

## Common Patterns

**Chat with feedback:**
```tsx
const { messages, sendMessage, submitFeedback } = useChat();

// Send message
await sendMessage({ query: 'How to configure...', sessionid });

// Submit feedback
await submitFeedback(chatHistoryId, 'helpful');
```

**Upload large file (>10MB):**
```tsx
const { uploadToS3, isUploading, progress } = useS3Upload();

// 1. Get pre-signed URL, 2. Upload to S3, 3. Confirm
const result = await uploadToS3(file, { categorycode: 'PRODUCTS' });
```

**Search with filters:**
```tsx
const results = await knowledgeService.searchKnowledge({
  query: 'premium calculation',
  searchmode: 'hybrid',
  categorycode: 'BILLING',
  maxresults: 10,
  minsimilarity: 0.7
});
```

**Category tree:**
```tsx
const { categories, isLoading, saveCategory, deleteCategory } = useCategories();
// categories is already hierarchical with children[]
```

**Processing status polling:**
```tsx
const { status, isProcessing } = useProcessingStatus(processingId);
// Auto-polls until completed/failed
```

## Widget Integration

```tsx
// Floating chat widget (hidden by default)
import { KnowledgeBotWidget } from '@/modules/knowledgebot/components/KnowledgeBotWidget';

// Show via console
window.showKnowledgeBot();
window.hideKnowledgeBot();
```

## Status Enums
```typescript
ProcessingStatus: 'queued' | 'uploading' | 'processing' | 'completed' | 'failed'
UploadSessionStatus: 'pending' | 'uploaded' | 'processing' | 'completed' | 'expired' | 'failed'
ImportStatus: 'processing' | 'completed' | 'completed_with_errors' | 'failed'
SearchMode: 'semantic' | 'fulltext' | 'hybrid'
RelationshipType: 'related' | 'prerequisite' | 'supersedes'
```
