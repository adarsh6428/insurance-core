/**
 * KnowledgeBot API Service
 * Handles all API calls to KnowledgeBot_MS microservice
 */

import { apiClient, getApiBaseUrl } from '@/utils/apiClient';
import { API_ENDPOINTS } from '@/constants/api';
import { getUser, getSelectedConfig } from '@/store/authStore';
import type {
  ChatRequest,
  ChatResponse,
  ChatHistoryItem,
  ChunkDto,
  KnowledgeUnit,
  SaveKnowledgeUnitRequest,
  SearchKnowledgeRequest,
  KnowledgeSearchResult,
  Category,
  SaveCategoryRequest,
  UploadContentRequest,
  ProcessingStatus,
  KnowledgeHubStatistics,
  TranscriptionRequest,
  TranscriptionStatus,
  ExportRequest,
  ExportResult,
  ImportRequest,
  ImportResult,
  GetUploadUrlRequest,
  UploadUrlResponse,
  UploadSession,
  CursorPaginationRequest,
  CursorPaginationResponse,
  HealthCheckResponse,
  MetricsSummary,
  SuggestedQuestionAdmin,
  SaveSuggestedQuestionRequest,
  QueryTrend,
  FailedQuery,
  ProcessingQueueItem,
  TranscriptionListItem,
  AuditLogEntry,
  KnowledgeUnitRelationship,
  EditLock,
  Subscription,
  NotificationItem,
  PopularQuery,
  GenerateContentRequest,
  ContentStudioOutput,
  ContentStudioListItem,
  ContentTypeInfo,
  GitProcessingResult,
  GitAnalytics,
  GitApproveRejectRequest,
  KnowledgeGapItem,
  ExpertiseMapEntry,
} from '../types';

// Generic API Response type
interface ApiResponse<T> {
  statusCode: number;
  response: T;
  message: Array<{ key: string; value: string; type: string }>;
}

// Per-operation timeout constants (ms)
const TIMEOUTS = {
  CHAT: 120_000,         // 120s for chat messages (local LLM can be slow)
  SEARCH: 60_000,        // 60s for semantic search (embedding + vector search)
  UPLOAD: 300_000,       // 5min for file uploads
  BATCH: 600_000,        // 10min for batch operations (rebuild embeddings, bulk delete)
  EXPORT: 120_000,       // 2min for export operations
  IMPORT: 300_000,       // 5min for import operations
  HEALTH: 5_000,         // 5s for health checks
  DEFAULT: 30_000,       // 30s for standard CRUD
  LONG: 180_000,         // 3min for long-running operations (release notes, analytics)
} as const;

/**
 * Chat Services
 */
export const chatService = {
  /**
   * Send a chat message and get AI response with knowledge base context
   */
  async sendMessage(request: ChatRequest): Promise<ChatResponse> {
    const response = await apiClient.post<ApiResponse<ChatResponse>>(
      API_ENDPOINTS.KNOWLEDGEBOT.SEND_MESSAGE,
      request,
      { timeout: TIMEOUTS.CHAT }
    );
    return response.data.response;
  },

  /**
   * Send a chat message with streaming response (Server-Sent Events)
   * Returns an async generator that yields tokens as they arrive
   */
  async *sendMessageStream(
    request: ChatRequest,
    onToken?: (token: string) => void,
    signal?: AbortSignal
  ): AsyncGenerator<string, ChatResponse | null, unknown> {
    const config = getSelectedConfig();
    const user = getUser();

    // Use same base URL as apiClient (from auth store)
    const baseUrl = getApiBaseUrl();
    const endpoint = API_ENDPOINTS.KNOWLEDGEBOT.SEND_MESSAGE_STREAM;
    const streamUrl = `${baseUrl}${baseUrl.endsWith('/') ? '' : '/'}${endpoint.startsWith('/') ? endpoint.slice(1) : endpoint}`;

    const response = await fetch(
      streamUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
          'Accept-Encoding': 'identity', // Disable compression to prevent buffering
          'Cache-Control': 'no-cache',
          'companycode': config.companycode || 'DEFAULT',
          'regcode': config.regcode || 'DEFAULT',
          'userid': user?.id || '',
        },
        body: JSON.stringify(request),
        signal,
        keepalive: false,
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Stream request failed: ${response.status} - ${errorText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let fullResponse = '';
    let metadata: ChatResponse | null = null;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              continue;
            }
            try {
              const parsed = JSON.parse(data);
              // Use type discriminator for cleaner event handling
              switch (parsed.type) {
                case 'status':
                  yield { type: 'status', status: parsed.status } as unknown as string;
                  break;
                case 'token':
                  fullResponse += parsed.token;
                  onToken?.(parsed.token);
                  yield parsed.token;
                  break;
                case 'metadata':
                  metadata = { ...parsed, response: fullResponse };
                  yield { type: 'metadata', ...metadata } as unknown as string;
                  break;
                case 'error':
                  yield { type: 'error', error: parsed.error } as unknown as string;
                  break;
                default:
                  // Legacy format support
                  if (parsed.status) {
                    yield { type: 'status', status: parsed.status } as unknown as string;
                  } else if (parsed.token) {
                    fullResponse += parsed.token;
                    onToken?.(parsed.token);
                    yield parsed.token;
                  }
              }
            } catch {
              // Non-JSON data, treat as token
              if (data.trim()) {
                fullResponse += data;
                onToken?.(data);
                yield data;
              }
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return metadata;
  },

  /**
   * Get chat history for a session
   */
  async getChatHistory(
    sessionId: string,
    page: number = 1,
    pageSize: number = 50
  ): Promise<ChatHistoryItem[]> {
    const response = await apiClient.get<ApiResponse<ChatHistoryItem[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CHAT_HISTORY,
      {
        params: { sessionid: sessionId, startfrom: (page - 1) * pageSize + 1, noofrecords: pageSize },
      }
    );
    return response.data.response;
  },

  /**
   * Submit feedback for a chat response
   */
  async submitFeedback(
    chatHistoryId: number,
    feedback: 'helpful' | 'not_helpful',
    comment?: string
  ): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.SUBMIT_FEEDBACK,
      {
        chathistoryid: chatHistoryId,
        feedback,
        feedbackcomment: comment,
      }
    );
    return response.data.response;
  },

  /**
   * Get suggested questions based on category or recent context
   */
  async getSuggestedQuestions(
    category?: string,
    sessionId?: string
  ): Promise<string[]> {
    const response = await apiClient.get<ApiResponse<string[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_SUGGESTED_QUESTIONS,
      {
        params: { category, sessionid: sessionId },
      }
    );
    return response.data.response;
  },

  /**
   * Get popular queries for analytics
   */
  async getPopularQueries(
    limit: number = 10,
    companyCode?: string
  ): Promise<PopularQuery[]> {
    const response = await apiClient.get<ApiResponse<PopularQuery[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_POPULAR_QUERIES,
      { params: { limit, companycode: companyCode } }
    );
    return response.data.response;
  },

  /**
   * Get suggested questions with admin details
   */
  async getSuggestedQuestionsAdmin(
    category?: string,
    companyCode?: string
  ): Promise<SuggestedQuestionAdmin[]> {
    const response = await apiClient.get<ApiResponse<SuggestedQuestionAdmin[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_SUGGESTED_QUESTIONS_ADMIN,
      { params: { category, companycode: companyCode } }
    );
    return response.data.response;
  },

  /**
   * Save or update a suggested question
   */
  async saveSuggestedQuestion(
    request: SaveSuggestedQuestionRequest
  ): Promise<SuggestedQuestionAdmin> {
    const requestWithCompanyCode = {
      ...request,
      companycode: request.companycode || getSelectedConfig().companycode,
    };
    const response = await apiClient.post<ApiResponse<SuggestedQuestionAdmin>>(
      API_ENDPOINTS.KNOWLEDGEBOT.SAVE_SUGGESTED_QUESTION,
      requestWithCompanyCode
    );
    return response.data.response;
  },

  /**
   * Delete a suggested question
   */
  async deleteSuggestedQuestion(id: number): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.DELETE_SUGGESTED_QUESTION,
      null,
      { params: { id } }
    );
    return response.data.response;
  },

  /**
   * Get query volume trends
   */
  async getQueryTrends(
    days: number = 30,
    companyCode?: string
  ): Promise<QueryTrend[]> {
    const response = await apiClient.get<ApiResponse<QueryTrend[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_QUERY_TRENDS,
      { params: { days, companycode: companyCode } }
    );
    return response.data.response;
  },

  /**
   * Get failed queries with no results
   */
  async getFailedQueries(
    limit: number = 50,
    companyCode?: string
  ): Promise<FailedQuery[]> {
    const response = await apiClient.get<ApiResponse<FailedQuery[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_FAILED_QUERIES,
      { params: { limit, companycode: companyCode } }
    );
    return response.data.response;
  },
};

/**
 * Knowledge Services
 */
export const knowledgeService = {
  /**
   * Upload and process content (audio/video/text/document)
   */
  async uploadContent(request: UploadContentRequest): Promise<ProcessingStatus> {
    const response = await apiClient.post<ApiResponse<ProcessingStatus>>(
      API_ENDPOINTS.KNOWLEDGEBOT.UPLOAD_CONTENT,
      request
    );
    return response.data.response;
  },

  /**
   * Upload file via multipart form
   * Note: categorycode and tags are sent as query params per backend API design
   * companycode must be added to FormData manually (interceptor doesn't handle FormData)
   */
  async uploadFile(
    file: File,
    categorycode?: string,
    tags?: string[],
    priority?: number
  ): Promise<ProcessingStatus> {
    const user = getUser();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('companycode', getSelectedConfig().companycode || 'DEFAULT');

    const response = await apiClient.post<ApiResponse<ProcessingStatus>>(
      API_ENDPOINTS.KNOWLEDGEBOT.UPLOAD_FILE,
      formData,
      {
        // Don't set Content-Type manually - axios will set it with proper boundary for FormData
        headers: { id: user?.id },
        timeout: TIMEOUTS.UPLOAD,
        params: {
          categorycode,
          tags: tags?.join(','),
          priority,
        },
      }
    );
    return response.data.response;
  },

  /**
   * Get pre-signed URL for direct S3 upload (for large files)
   * Use this for files > 10MB - upload directly to S3, then call confirmUpload
   */
  async getUploadUrl(request: GetUploadUrlRequest): Promise<UploadUrlResponse> {
    const response = await apiClient.post<ApiResponse<UploadUrlResponse>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_UPLOAD_URL,
      request
    );
    return response.data.response;
  },

  /**
   * Confirm upload completion after direct S3 upload
   * Call this after successfully uploading file to S3 using the pre-signed URL
   */
  async confirmUpload(
    uploadsessionid: string,
    actualfilesizebytes?: number,
    checksum?: string,
    checksumalgorithm?: string
  ): Promise<ProcessingStatus> {
    const response = await apiClient.post<ApiResponse<ProcessingStatus>>(
      API_ENDPOINTS.KNOWLEDGEBOT.CONFIRM_UPLOAD,
      {
        uploadsessionid,
        actualfilesizebytes,
        checksum,
        checksumalgorithm,
      }
    );
    return response.data.response;
  },

  /**
   * Get upload session status
   */
  async getUploadSession(sessionId: string): Promise<UploadSession> {
    const response = await apiClient.get<ApiResponse<UploadSession>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_UPLOAD_SESSION,
      {
        params: { sessionid: sessionId },
      }
    );
    return response.data.response;
  },

  /**
   * Get processing status for an upload
   */
  async getProcessingStatus(processingId: number): Promise<ProcessingStatus> {
    const response = await apiClient.get<ApiResponse<ProcessingStatus>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_PROCESSING_STATUS,
      {
        params: { processingid: processingId },
      }
    );
    return response.data.response;
  },

  /**
   * Get all knowledge units with optional filtering
   */
  async getKnowledgeUnits(
    categorycode?: string,
    searchTerm?: string,
    page: number = 1,
    pageSize: number = 20,
    companyCode?: string
  ): Promise<KnowledgeUnit[]> {
    const startfrom = (page - 1) * pageSize + 1;
    const response = await apiClient.get<ApiResponse<KnowledgeUnit[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_KNOWLEDGE_UNITS,
      {
        params: {
          categorycode,
          searchterm: searchTerm,
          startfrom,
          noofrecords: pageSize,
          companycode: companyCode,
        },
        timeout: TIMEOUTS.DEFAULT,
      }
    );
    return response.data.response;
  },

  /**
   * Get a specific knowledge unit by ID
   */
  async getKnowledgeUnitById(id: number, companyCode?: string): Promise<KnowledgeUnit> {
    const response = await apiClient.get<ApiResponse<KnowledgeUnit>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_KNOWLEDGE_UNIT,
      {
        params: { id, companycode: companyCode },
      }
    );
    return response.data.response;
  },

  /**
   * Create or update a knowledge unit
   */
  async saveKnowledgeUnit(
    request: SaveKnowledgeUnitRequest
  ): Promise<KnowledgeUnit> {
    const response = await apiClient.post<ApiResponse<KnowledgeUnit>>(
      API_ENDPOINTS.KNOWLEDGEBOT.SAVE_KNOWLEDGE_UNIT,
      request,
      { timeout: TIMEOUTS.SEARCH } // May trigger embedding generation
    );
    return response.data.response;
  },

  /**
   * Delete a knowledge unit
   */
  async deleteKnowledgeUnit(id: number, companyCode?: string): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.DELETE_KNOWLEDGE_UNIT,
      null,
      {
        params: { id, companycode: companyCode },
      }
    );
    return response.data.response;
  },

  /**
   * Regenerate embedding for a single knowledge unit
   * Also regenerates all chunk embeddings
   */
  async regenerateUnitEmbedding(unitId: number): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.REGENERATE_UNIT_EMBEDDING,
      null,
      {
        params: { unitid: unitId },
        timeout: TIMEOUTS.BATCH, // Use longer timeout for embedding generation
      }
    );
    return response.data.response;
  },

  /**
   * Get chunks for a knowledge unit
   */
  async getChunks(knowledgeunitid: number): Promise<ChunkDto[]> {
    const response = await apiClient.get<ApiResponse<ChunkDto[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CHUNKS,
      {
        params: { knowledgeunitid },
      }
    );
    return response.data.response;
  },

  /**
   * Search knowledge base with support for semantic, full-text, or hybrid modes
   */
  async searchKnowledge(
    request: SearchKnowledgeRequest
  ): Promise<KnowledgeSearchResult[]> {
    const response = await apiClient.post<ApiResponse<KnowledgeSearchResult[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.SEARCH_KNOWLEDGE,
      request,
      { timeout: TIMEOUTS.SEARCH }
    );
    return response.data.response;
  },

  /**
   * Get all categories
   */
  async getCategories(companyCode?: string): Promise<Category[]> {
    const response = await apiClient.get<ApiResponse<Category[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CATEGORIES,
      {
        params: { companycode: companyCode },
      }
    );
    return response.data.response;
  },

  /**
   * Create or update a category
   */
  async saveCategory(request: SaveCategoryRequest): Promise<Category> {
    const response = await apiClient.post<ApiResponse<Category>>(
      API_ENDPOINTS.KNOWLEDGEBOT.SAVE_CATEGORY,
      request
    );
    return response.data.response;
  },

  /**
   * Delete a category
   */
  async deleteCategory(id: number, companyCode?: string): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.DELETE_CATEGORY,
      null,
      {
        params: { id, companycode: companyCode },
      }
    );
    return response.data.response;
  },

  /**
   * Get knowledge hub statistics
   */
  async getStatistics(companyCode?: string): Promise<KnowledgeHubStatistics> {
    const response = await apiClient.get<ApiResponse<KnowledgeHubStatistics>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_STATISTICS,
      {
        params: { companycode: companyCode },
      }
    );
    return response.data.response;
  },

  /**
   * Rebuild embeddings for knowledge units (admin)
   * @param categorycode - Optional comma-separated category codes
   * @param unitids - Optional comma-separated unit IDs
   * @param onlymissing - If true, only rebuild for units without embeddings
   */
  async rebuildEmbeddings(categorycode?: string, unitids?: string, onlymissing?: boolean): Promise<{ processed: number; failed: number; total: number; processingdurationms: number }> {
    const response = await apiClient.post<ApiResponse<{ processed: number; failed: number; total: number; processingdurationms: number }>>(
      API_ENDPOINTS.KNOWLEDGEBOT.REBUILD_EMBEDDINGS,
      null,
      {
        params: { categorycode, unitids, onlymissing },
        timeout: TIMEOUTS.BATCH,
      }
    );
    return response.data.response;
  },

  /**
   * Get knowledge units with cursor-based pagination (efficient for large datasets)
   */
  async getKnowledgeUnitsCursor(
    request: CursorPaginationRequest
  ): Promise<CursorPaginationResponse<KnowledgeUnit>> {
    const response = await apiClient.get<ApiResponse<CursorPaginationResponse<KnowledgeUnit>>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_KNOWLEDGE_UNITS_CURSOR,
      {
        params: {
          cursor: request.cursor,
          pagesize: request.pagesize,
          sortdirection: request.sortdirection,
          categorycode: request.categorycode,
          searchterm: request.searchterm,
          companycode: request.companycode,
        },
      }
    );
    return response.data.response;
  },

  /**
   * Export knowledge units as CSV or JSON
   */
  async exportKnowledgeUnits(
    format: 'json' | 'csv' = 'json',
    categoryCode?: string,
    companyCode?: string
  ): Promise<Blob> {
    const response = await apiClient.get(
      API_ENDPOINTS.KNOWLEDGEBOT.EXPORT_KNOWLEDGE_UNITS,
      {
        params: {
          format,
          categorycode: categoryCode,
          companycode: companyCode,
        },
        responseType: 'blob',
        timeout: TIMEOUTS.EXPORT,
      }
    );
    return response.data;
  },

  /**
   * Get health status of KnowledgeBot services
   */
  async getHealthStatus(): Promise<HealthCheckResponse> {
    const response = await apiClient.get<ApiResponse<HealthCheckResponse>>(
      API_ENDPOINTS.KNOWLEDGEBOT.HEALTH_CHECK,
      { timeout: TIMEOUTS.HEALTH }
    );
    return response.data.response;
  },

  /**
   * Get metrics for monitoring
   */
  async getMetrics(): Promise<MetricsSummary> {
    const response = await apiClient.get<MetricsSummary>(
      API_ENDPOINTS.KNOWLEDGEBOT.METRICS
    );
    return response.data;
  },

  /**
   * Get processing queue items
   */
  async getProcessingQueue(
    status?: string,
    page: number = 1,
    pageSize: number = 50
  ): Promise<ProcessingQueueItem[]> {
    const response = await apiClient.get<ApiResponse<ProcessingQueueItem[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_PROCESSING_QUEUE,
      { params: { status, startfrom: (page - 1) * pageSize + 1, noofrecords: pageSize } }
    );
    return response.data.response;
  },

  /**
   * Retry a failed processing job
   */
  async retryProcessingJob(jobId: number): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.RETRY_PROCESSING_JOB,
      null,
      { params: { id: jobId }, timeout: TIMEOUTS.BATCH }
    );
    return response.data.response;
  },

  /**
   * Get relationships for a knowledge unit
   */
  async getRelationships(unitId: number): Promise<KnowledgeUnitRelationship[]> {
    const response = await apiClient.get<ApiResponse<KnowledgeUnitRelationship[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_RELATIONSHIPS,
      { params: { unitid: unitId } }
    );
    return response.data.response;
  },

  /**
   * Save a relationship between knowledge units
   */
  async saveRelationship(
    sourceunitid: number,
    targetunitid: number,
    relationshiptype: string,
    companyCode?: string
  ): Promise<KnowledgeUnitRelationship> {
    const response = await apiClient.post<ApiResponse<KnowledgeUnitRelationship>>(
      API_ENDPOINTS.KNOWLEDGEBOT.SAVE_RELATIONSHIP,
      { sourceunitid, targetunitid, relationshiptype, companycode: companyCode || getSelectedConfig().companycode }
    );
    return response.data.response;
  },

  /**
   * Delete a relationship
   */
  async deleteRelationship(id: number): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.DELETE_RELATIONSHIP,
      null,
      { params: { id } }
    );
    return response.data.response;
  },

  // ========== Content Studio Settings ==========

  /**
   * Get Content Studio settings
   */
  async getContentSettings(): Promise<{ runsynchronously: boolean }> {
    const response = await apiClient.get<ApiResponse<{ runsynchronously: boolean }>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CONTENT_SETTINGS
    );
    return response.data.response;
  },

  /**
   * Update Content Studio settings
   * @param runsynchronously - If true, runs content generation locally instead of via Hangfire
   */
  async updateContentSettings(runsynchronously: boolean, resetcircuitbreakers?: boolean): Promise<{ runsynchronously: boolean }> {
    const response = await apiClient.post<ApiResponse<{ runsynchronously: boolean }>>(
      API_ENDPOINTS.KNOWLEDGEBOT.UPDATE_CONTENT_SETTINGS,
      { runsynchronously, resetcircuitbreakers }
    );
    return response.data.response;
  },
};

/**
 * Transcription Services
 */
export const transcriptionService = {
  /**
   * Transcribe an audio file
   */
  async transcribeAudio(request: TranscriptionRequest): Promise<TranscriptionStatus> {
    const response = await apiClient.post<ApiResponse<TranscriptionStatus>>(
      API_ENDPOINTS.KNOWLEDGEBOT.TRANSCRIBE_AUDIO,
      request,
      { timeout: TIMEOUTS.BATCH }
    );
    return response.data.response;
  },

  /**
   * Transcribe audio file via multipart form
   */
  async transcribeAudioFile(
    file: File,
    language?: string,
    includeSegments: boolean = false
  ): Promise<TranscriptionStatus> {
    const formData = new FormData();
    formData.append('file', file);
    if (language) formData.append('language', language);
    formData.append('includesegments', String(includeSegments));

    const response = await apiClient.post<ApiResponse<TranscriptionStatus>>(
      API_ENDPOINTS.KNOWLEDGEBOT.TRANSCRIBE_AUDIO_FILE,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: TIMEOUTS.UPLOAD,
      }
    );
    return response.data.response;
  },

  /**
   * Transcribe a video file
   */
  async transcribeVideo(request: TranscriptionRequest): Promise<TranscriptionStatus> {
    const response = await apiClient.post<ApiResponse<TranscriptionStatus>>(
      API_ENDPOINTS.KNOWLEDGEBOT.TRANSCRIBE_VIDEO,
      request,
      { timeout: TIMEOUTS.BATCH }
    );
    return response.data.response;
  },

  /**
   * Get transcription result by ID or UID
   */
  async getTranscription(id?: number, uid?: string): Promise<TranscriptionStatus> {
    const response = await apiClient.get<ApiResponse<TranscriptionStatus>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_TRANSCRIPTION,
      {
        params: { id, uid },
      }
    );
    return response.data.response;
  },

  /**
   * Get list of all transcription jobs
   */
  async getTranscriptions(
    page: number = 1,
    pageSize: number = 50,
    status?: string
  ): Promise<TranscriptionListItem[]> {
    const response = await apiClient.get<ApiResponse<TranscriptionListItem[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_TRANSCRIPTIONS,
      { params: { startfrom: (page - 1) * pageSize + 1, noofrecords: pageSize, status } }
    );
    return response.data.response;
  },
};

/**
 * Admin Services
 */
export const adminService = {
  /**
   * Export knowledge base to JSON file
   */
  async exportKnowledgeBase(request: ExportRequest): Promise<ExportResult> {
    const response = await apiClient.post<ApiResponse<ExportResult>>(
      API_ENDPOINTS.KNOWLEDGEBOT.EXPORT_KNOWLEDGE_BASE,
      request,
      { timeout: TIMEOUTS.EXPORT }
    );
    return response.data.response;
  },

  /**
   * Export knowledge base with query parameters
   */
  async exportKnowledgeBaseGet(
    categoryCode?: string,
    companyCode?: string,
    includeCategories: boolean = true,
    includeKnowledgeUnits: boolean = true,
    includeEmbeddings: boolean = false
  ): Promise<ExportResult> {
    const response = await apiClient.get<ApiResponse<ExportResult>>(
      API_ENDPOINTS.KNOWLEDGEBOT.EXPORT_KNOWLEDGE_BASE,
      {
        params: {
          categorycode: categoryCode,
          companycode: companyCode,
          includecategories: includeCategories,
          includeknowledgeunits: includeKnowledgeUnits,
          includeembeddings: includeEmbeddings,
        },
        timeout: TIMEOUTS.EXPORT,
      }
    );
    return response.data.response;
  },

  /**
   * Import knowledge base from JSON
   */
  async importKnowledgeBase(request: ImportRequest): Promise<ImportResult> {
    const response = await apiClient.post<ApiResponse<ImportResult>>(
      API_ENDPOINTS.KNOWLEDGEBOT.IMPORT_KNOWLEDGE_BASE,
      request,
      { timeout: TIMEOUTS.IMPORT }
    );
    return response.data.response;
  },

  /**
   * Import knowledge base from uploaded file
   */
  async importKnowledgeBaseFile(
    file: File,
    companyCode?: string,
    overwriteExisting: boolean = false,
    importCategories: boolean = true,
    importKnowledgeUnits: boolean = true,
    regenerateEmbeddings: boolean = true
  ): Promise<ImportResult> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<ApiResponse<ImportResult>>(
      API_ENDPOINTS.KNOWLEDGEBOT.IMPORT_KNOWLEDGE_BASE_FILE,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: TIMEOUTS.UPLOAD,
        params: {
          companycode: companyCode,
          overwriteexisting: overwriteExisting,
          importcategories: importCategories,
          importknowledgeunits: importKnowledgeUnits,
          regenerateembeddings: regenerateEmbeddings,
        },
      }
    );
    return response.data.response;
  },

  /**
   * Get import status by import ID
   */
  async getImportStatus(importId: string): Promise<ImportResult> {
    const response = await apiClient.get<ApiResponse<ImportResult>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_IMPORT_STATUS,
      {
        params: { importid: importId },
      }
    );
    return response.data.response;
  },

  /**
   * Get audit log entries
   */
  async getAuditLog(
    page: number = 1,
    pageSize: number = 50,
    action?: string,
    entityType?: string,
    dateFrom?: string,
    dateTo?: string
  ): Promise<AuditLogEntry[]> {
    const response = await apiClient.get<ApiResponse<AuditLogEntry[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_AUDIT_LOG,
      { params: { startfrom: (page - 1) * pageSize + 1, noofrecords: pageSize, action, entitytype: entityType, datefrom: dateFrom, dateto: dateTo } }
    );
    return response.data.response;
  },

  /**
   * Acquire edit lock
   */
  async acquireLock(entityType: string, entityId: string, companyCode?: string): Promise<EditLock> {
    const response = await apiClient.post<ApiResponse<EditLock>>(
      API_ENDPOINTS.KNOWLEDGEBOT.ACQUIRE_LOCK,
      { entitytype: entityType, entityid: entityId, companycode: companyCode || getSelectedConfig().companycode }
    );
    return response.data.response;
  },

  /**
   * Release edit lock
   */
  async releaseLock(entityType: string, entityId: string): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.RELEASE_LOCK,
      { entitytype: entityType, entityid: entityId }
    );
    return response.data.response;
  },

  /**
   * Get current lock status
   */
  async getLock(entityType: string, entityId: string, companyCode?: string): Promise<EditLock | null> {
    const response = await apiClient.get<ApiResponse<EditLock | null>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_LOCK,
      { params: { entitytype: entityType, entityid: entityId, companycode: companyCode || getSelectedConfig().companycode } }
    );
    return response.data.response;
  },

  /**
   * Get user subscriptions
   */
  async getSubscriptions(): Promise<Subscription[]> {
    const user = getUser();
    const response = await apiClient.get<ApiResponse<Subscription[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_SUBSCRIPTIONS,
      { headers: { id: user?.id } }
    );
    return response.data.response;
  },

  /**
   * Subscribe to a category
   */
  async saveSubscription(categoryCode: string, companyCode?: string): Promise<Subscription> {
    const user = getUser();
    const response = await apiClient.post<ApiResponse<Subscription>>(
      API_ENDPOINTS.KNOWLEDGEBOT.SAVE_SUBSCRIPTION,
      { categorycode: categoryCode, companycode: companyCode || getSelectedConfig().companycode },
      { headers: { id: user?.id } }
    );
    return response.data.response;
  },

  /**
   * Unsubscribe from a category
   */
  async deleteSubscription(id: number): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.DELETE_SUBSCRIPTION,
      null,
      { params: { id } }
    );
    return response.data.response;
  },

  /**
   * Get notifications
   */
  async getNotifications(unreadOnly: boolean = false): Promise<NotificationItem[]> {
    const response = await apiClient.get<ApiResponse<NotificationItem[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_NOTIFICATIONS,
      { params: { unreadonly: unreadOnly } }
    );
    return response.data.response;
  },

  /**
   * Mark notification as read
   */
  async markNotificationRead(id: number): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.MARK_NOTIFICATION_READ,
      null,
      { params: { id } }
    );
    return response.data.response;
  },

  /**
   * Mark all notifications as read
   */
  async markAllNotificationsRead(): Promise<number> {
    const response = await apiClient.post<ApiResponse<number>>(
      API_ENDPOINTS.KNOWLEDGEBOT.MARK_ALL_NOTIFICATIONS_READ
    );
    return response.data.response;
  },

  /**
   * Unsubscribe from a category by category code
   */
  async deleteSubscriptionByCategory(categoryCode: string): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.DELETE_SUBSCRIPTION_BY_CATEGORY,
      null,
      { params: { categorycode: categoryCode } }
    );
    return response.data.response;
  },

  /**
   * Cleanup old notifications (admin only)
   */
  async cleanupNotifications(retentionDays: number = 30): Promise<number> {
    const response = await apiClient.post<ApiResponse<number>>(
      API_ENDPOINTS.KNOWLEDGEBOT.CLEANUP_NOTIFICATIONS,
      null,
      { params: { retentionDays } }
    );
    return response.data.response;
  },
};

/**
 * Content Studio Services - Generate consumable content from knowledge units
 */
export const contentStudioService = {
  /**
   * Generate content from knowledge units
   */
  async generateContent(request: GenerateContentRequest): Promise<ContentStudioOutput> {
    const response = await apiClient.post<ApiResponse<ContentStudioOutput>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GENERATE_CONTENT,
      request,
      { timeout: TIMEOUTS.BATCH } // Long timeout for sync mode
    );
    return response.data.response;
  },

  /**
   * Get content output by ID
   */
  async getOutputById(id: number): Promise<ContentStudioOutput> {
    const response = await apiClient.get<ApiResponse<ContentStudioOutput>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CONTENT_OUTPUT,
      { params: { id } }
    );
    return response.data.response;
  },

  /**
   * Get content output by UID
   */
  async getOutputByUid(uid: string): Promise<ContentStudioOutput> {
    const response = await apiClient.get<ApiResponse<ContentStudioOutput>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CONTENT_OUTPUT_BY_UID,
      { params: { uid } }
    );
    return response.data.response;
  },

  /**
   * Get list of content outputs with filters
   */
  async getOutputs(
    contenttype?: string,
    status?: string,
    page: number = 1,
    pagesize: number = 20,
    unitid?: number,
    categorycode?: string,
    companycode?: string
  ): Promise<ContentStudioListItem[]> {
    const response = await apiClient.get<ApiResponse<ContentStudioListItem[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CONTENT_OUTPUTS,
      { params: { contenttype, status, unitid, categorycode, startfrom: (page - 1) * pagesize + 1, noofrecords: pagesize, companycode } }
    );
    return response.data.response || [];
  },

  /**
   * Delete content output (soft delete)
   */
  async deleteOutput(id: number): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.DELETE_CONTENT_OUTPUT,
      null,
      { params: { id } }
    );
    return response.data.response;
  },

  /**
   * Retry a failed content output
   */
  async retryOutput(id: number): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
      API_ENDPOINTS.KNOWLEDGEBOT.RETRY_CONTENT_OUTPUT,
      null,
      { params: { id }, timeout: TIMEOUTS.BATCH } // Long timeout for sync mode
    );
    return response.data.response;
  },

  /**
   * Get download URL for file outputs
   */
  async getDownloadUrl(id: number): Promise<string> {
    const response = await apiClient.get<ApiResponse<string>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CONTENT_DOWNLOAD_URL,
      { params: { id } }
    );
    return response.data.response;
  },

  /**
   * Get status counts for dashboard
   */
  async getStatusCounts(companycode?: string): Promise<Record<string, number>> {
    const response = await apiClient.get<ApiResponse<Record<string, number>>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CONTENT_STATUS_COUNTS,
      { params: { companycode } }
    );
    return response.data.response;
  },

  /**
   * Get available content types
   */
  async getContentTypes(): Promise<ContentTypeInfo[]> {
    const response = await apiClient.get<ApiResponse<ContentTypeInfo[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_CONTENT_TYPES
    );
    return response.data.response;
  },

  /**
   * Preview a voice with sample text (TTS)
   * Returns audio blob for playback
   */
  async previewVoice(voice: string, text?: string): Promise<Blob> {
    const response = await apiClient.post(
      API_ENDPOINTS.KNOWLEDGEBOT.PREVIEW_VOICE,
      { voice, text: text || `Hello, this is a preview of the ${voice} voice.` },
      { responseType: 'blob', timeout: 30000 }
    );
    return response.data;
  },

  /**
   * Get available voices for a language
   */
  async getAvailableVoices(language?: string): Promise<{ voice: string; label: string; gender: string }[]> {
    const response = await apiClient.get<ApiResponse<{ voice: string; label: string; gender: string }[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GET_AVAILABLE_VOICES,
      { params: { language } }
    );
    return response.data.response || [];
  },
};

/**
 * Git Integration Services
 */
export const gitService = {
  async getPendingReview(categorycode?: string, page = 1, pagesize = 20): Promise<KnowledgeUnit[]> {
    const response = await apiClient.get<ApiResponse<KnowledgeUnit[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_PENDING_REVIEW,
      { params: { categorycode, page, pagesize }, timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response || [];
  },

  async approve(knowledgeunitid: number): Promise<KnowledgeUnit> {
    const response = await apiClient.post<ApiResponse<KnowledgeUnit>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_APPROVE,
      { knowledgeunitid, action: 'approve' } as GitApproveRejectRequest,
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response;
  },

  async reject(knowledgeunitid: number, reason: string): Promise<KnowledgeUnit> {
    const response = await apiClient.post<ApiResponse<KnowledgeUnit>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_REJECT,
      { knowledgeunitid, action: 'reject', reason } as GitApproveRejectRequest,
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response;
  },

  async bulkApprove(unitids: number[]): Promise<KnowledgeUnit[]> {
    const response = await apiClient.post<ApiResponse<KnowledgeUnit[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_BULK_APPROVE,
      { unitids },
      { timeout: TIMEOUTS.BATCH }
    );
    return response.data.response || [];
  },

  async getProcessingStatus(): Promise<GitProcessingResult[]> {
    const response = await apiClient.get<ApiResponse<GitProcessingResult[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_PROCESSING_STATUS,
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response || [];
  },

  async reprocess(fromsha: string, tosha: string): Promise<GitProcessingResult> {
    const response = await apiClient.post<ApiResponse<GitProcessingResult>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_REPROCESS,
      { fromsha, tosha },
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response;
  },

  async getStaleUnits(): Promise<KnowledgeUnit[]> {
    const response = await apiClient.get<ApiResponse<KnowledgeUnit[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_STALE_UNITS,
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response || [];
  },

  async getAnalytics(): Promise<GitAnalytics> {
    const response = await apiClient.get<ApiResponse<GitAnalytics>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_ANALYTICS,
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response;
  },

  async editAndApprove(knowledgeunitid: number, content: string, summary: string): Promise<KnowledgeUnit> {
    const response = await apiClient.post<ApiResponse<KnowledgeUnit>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_APPROVE,
      { knowledgeunitid, action: 'approve', content, summary },
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response;
  },

  async getReleaseNotes(fromDate?: string, toDate?: string, categories?: string[]): Promise<string> {
    const response = await apiClient.get<ApiResponse<string>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_RELEASE_NOTES,
      { params: { fromDate, toDate, categories: categories?.join(',') }, timeout: TIMEOUTS.LONG }
    );
    return response.data.response;
  },

  async getKnowledgeGaps(): Promise<KnowledgeGapItem[]> {
    const response = await apiClient.get<ApiResponse<KnowledgeGapItem[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_KNOWLEDGE_GAPS,
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response || [];
  },

  async getExpertiseMap(): Promise<ExpertiseMapEntry[]> {
    const response = await apiClient.get<ApiResponse<ExpertiseMapEntry[]>>(
      API_ENDPOINTS.KNOWLEDGEBOT.GIT_EXPERTISE_MAP,
      { timeout: TIMEOUTS.DEFAULT }
    );
    return response.data.response || [];
  },
};
