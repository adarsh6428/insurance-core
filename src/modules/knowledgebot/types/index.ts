/**
 * KnowledgeBot Module Types
 * Aligned with backend DTOs in Nvest.Common.CoreApp.DTOs.KnowledgeBot_MSDTOs
 */

// Chat Types
export interface ChatMessage {
    id: string
    role: 'user' | 'assistant' | 'system'
    content: string
    timestamp: Date
    sources?: SourceReference[]
    isStreaming?: boolean
    chathistoryid?: number
    feedbackSubmitted?: boolean
}

export interface SourceReference {
    knowledgeunitid: number
    title: string
    sourcetype?: string
    sourcefilename?: string
    sourcetimestamp?: string
    relevancescore?: number
    similarity: number
}

export interface ChatRequest {
    query: string
    sessionid?: string
    categories?: string[] // scope search to specific categories
    sourceunitids?: number[] // scope search to specific units
    maxresults?: number
    minsimilarity?: number
    companycode?: string
}

export interface ChatResponse {
    response: string
    sessionid: string
    confidence: number
    sources: SourceReference[]
    chathistoryid: number
    suggestedfollowups?: string[]
    responsetimems?: number
    model?: string
    provider?: string
}

export interface ChatHistoryItem {
    id: number
    sessionid: string
    userid: string
    query: string
    response: string
    sourceunitids: number[]
    responsetimems?: number
    feedback?: string
    feedbackcomment?: string
    createdat: string
}

// Knowledge Unit Types
export interface KnowledgeUnit {
    id: number
    title: string
    summary: string
    content: string
    sourcetype: string
    categorycode?: string
    questions?: string[]
    tags?: string[]
    keywords?: string[]
    applicablewhen?: string[]
    notapplicablewhen?: string[]
    prerequisites?: string[]
    transcript?: string
    transcriptlanguage?: string
    originalfilename?: string
    contenttype?: string
    filesizebytes?: number
    confidencescore?: number
    status: string
    processingqueueid?: number
    companycode?: string
    isdeleted: boolean
    addedby?: string
    addeddate?: string
    updatedby?: string
    updateddate?: string
}

export interface SaveKnowledgeUnitRequest {
    id?: number
    title: string
    summary: string
    content: string
    sourcetype?: string
    categorycode?: string
    questions?: string[]
    tags?: string[]
    keywords?: string[]
    applicablewhen?: string[]
    notapplicablewhen?: string[]
    prerequisites?: string[]
    status?: string
    companycode?: string
}

export interface SearchKnowledgeRequest {
    query: string
    searchmode?: 'semantic' | 'fulltext' | 'hybrid'
    categorycode?: string
    tags?: string[]
    maxresults?: number
    minsimilarity?: number
    includecontent?: boolean
    companycode?: string
}

export interface KnowledgeSearchResult {
    knowledgeunitid: number
    title: string
    summary: string
    content: string
    snippet?: string
    categorycode?: string
    sourcetype?: string
    s3url?: string
    similarity: number
    matchtype: string
    isverified: boolean
    matchingchunks?: ChunkDto[]
}

// Chunk Types - For precise RAG retrieval
export interface ChunkDto {
    id: number
    knowledgeunitid: number
    chunkindex: number
    chunktext: string
    chunktokens: number
    similarity?: number
}

export interface ChunkSearchResultDto {
    knowledgeunitid: number
    title: string
    matchingchunks: ChunkDto[]
    maxsimilarity: number
    aggregatescore: number
}

// Category Types - Matches backend categorydto
export interface Category {
    id: number
    code: string
    categorycode?: string // Alias for code - used in some contexts
    name: string
    displayname: string
    description?: string
    parentid?: number
    parentcode?: string
    level?: number
    path?: string
    icon?: string
    color?: string
    sortorder?: number
    isactive: boolean
    companycode?: string
    knowledgeunitcount: number
    children?: Category[]
    // Domain config for AI extraction (from metadata JSONB)
    domaincontext?: string
    extractionrules?: string[]
    highimpactpatterns?: string[]
}

export interface SaveCategoryRequest {
    id?: number
    code: string
    name: string
    displayname: string
    description?: string
    parentid?: number
    icon?: string
    color?: string
    sortorder?: number
    isactive?: boolean
    companycode?: string
    // Domain config for AI extraction
    domaincontext?: string
    extractionrules?: string[]
    highimpactpatterns?: string[]
}

// Processing status enum constants
export const ProcessingStatusValue = {
    QUEUED: 'queued',
    UPLOADING: 'uploading',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
} as const

export const ImportStatusValue = {
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    COMPLETED_WITH_ERRORS: 'completed_with_errors',
    FAILED: 'failed',
} as const

export const UploadSessionStatusValue = {
    PENDING: 'pending',
    UPLOADED: 'uploaded',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    EXPIRED: 'expired',
    FAILED: 'failed',
} as const

// Upload/Processing Types
export interface UploadContentRequest {
    sourcetype: string
    filecontentbase64?: string
    textcontent?: string
    filename?: string
    contenttype?: string
    s3key?: string
    categorycode?: string
    tags?: string[]
    companycode?: string
    /** Processing priority: 0=low, 1=normal (default), 2=high, 3=critical */
    priority?: number
}

export interface ProcessingStatus {
    id: number
    sourcetype: string
    originalfilename?: string
    contenttype?: string
    s3key?: string
    filesizebytes?: number
    status: 'queued' | 'uploading' | 'processing' | 'completed' | 'failed'
    progress: number
    currentstep?: string
    errormessage?: string
    createdunitids?: number[]
    queueddate?: string
    starteddate?: string
    completeddate?: string
}

// Statistics Types - Matches backend knowledgehubstatistics
export interface KnowledgeHubStatistics {
    totalknowledgeunits: number
    totalcategories: number
    totalchatsessions: number
    totalqueries: number
    averageresponsetimems: number
    helpfulresponserate: number
    totalverified: number
    totalpending: number
    totalstoragebytes: number
    unitsbycategory: Record<string, number>
    unitsbysourcetype: Record<string, number>
    unitsbystatus: Record<string, number>
}

// Chat Widget Configuration
export interface KnowledgeBotWidgetConfig {
    position?: 'bottom-right' | 'bottom-left'
    persistConversation?: boolean
    showSuggestions?: boolean
    suggestedQuestions?: string[]
    headerTitle?: string
    placeholder?: string
    welcomeMessage?: string
}

// Transcription Types
export interface TranscriptionRequest {
    filecontentbase64: string
    filename: string
    contenttype?: string
    language?: string
    includesegments?: boolean
    detectspeakers?: boolean
}

export interface TranscriptionResult {
    text: string
    segments?: TranscriptionSegment[]
    language?: string
    duration?: number
    confidence?: number
}

export interface TranscriptionSegment {
    startseconds: number
    endseconds: number
    text: string
    confidence?: number
    speaker?: string
}

export interface TranscriptionStatus {
    id: number
    uid: string
    status: 'pending' | 'processing' | 'completed' | 'failed'
    progress: number
    filename?: string
    contenttype?: string
    filesizebytes?: number
    result?: TranscriptionResult
    errormessage?: string
    queueddate?: string
    starteddate?: string
    completeddate?: string
    processingdurationms?: number
}

// Admin Types
export interface ExportRequest {
    categorycode?: string
    companycode?: string
    includecategories?: boolean
    includeknowledgeunits?: boolean
    includeembeddings?: boolean
    format?: string
}

export interface ExportResult {
    exportid: string
    filename: string
    s3url?: string
    presignedurl?: string
    filesizebytes: number
    totalcategories: number
    totalknowledgeunits: number
    exporteddate: string
    expiryminutes: number
}

export interface ImportRequest {
    filecontentbase64?: string
    s3key?: string
    companycode?: string
    overwriteexisting?: boolean
    importcategories?: boolean
    importknowledgeunits?: boolean
    regenerateembeddings?: boolean
}

export interface ImportResult {
    importid: string
    status: 'processing' | 'completed' | 'completed_with_errors' | 'failed'
    categoriesimported: number
    categoriesskipped: number
    knowledgeunitsimported: number
    knowledgeunitsskipped: number
    embeddingsgenerated: number
    warnings: string[]
    errors: string[]
    importeddate: string
    processingdurationms: number
}

// Health Check Types - Matches ASP.NET Core Health Check response
export interface HealthCheckDependency {
    status: 'healthy' | 'degraded' | 'unhealthy'
    description?: string
    durationMs?: number
    data?: Record<string, unknown>
    error?: string
}

export interface HealthCheckResponse {
    service: string
    status: 'healthy' | 'degraded' | 'unhealthy'
    timestamp: string
    totalDurationMs: number
    dependencies: Record<string, HealthCheckDependency>
}

// Popular Query Types - matches backend popularquerydto
export interface PopularQuery {
    query: string
    count: number
    averagehelpfulrate?: number
}

// Upload URL Types (for large file uploads via pre-signed S3 URL)
export interface GetUploadUrlRequest {
    filename: string
    contenttype: string
    filesizebytes: number
    sourcetype: string
    categoryid?: number
    categorycode?: string
    companycode?: string
    tags?: string[]
    priority?: number
}

export interface UploadUrlResponse {
    uploadsessionid: string
    uploadurl: string
    httpmethod: string
    requiredheaders: Record<string, string>
    s3key: string
    expiryminutes: number
    maxfilesizebytes: number
    expiresat: string
    instructions: UploadInstructions
}

export interface UploadInstructions {
    step1: string
    step2: string
    step3: string
    step4: string
    note: string
}

// Upload Session Types
export interface UploadSession {
    id: number
    sessionid: string
    status:
        | 'pending'
        | 'uploaded'
        | 'processing'
        | 'completed'
        | 'expired'
        | 'failed'
    filename: string
    contenttype: string
    filesizebytes: number
    sourcetype: string
    categoryid?: number
    categorycode?: string
    companycode?: string
    tags?: string[]
    priority?: number
    s3key: string
    createdat: string
    expiresat: string
    uploadedat?: string
    processingjobid?: number
    errormessage?: string
    addedby?: string
}

// Cursor-based Pagination Types
export interface CursorPaginationRequest {
    cursor?: number
    pagesize?: number
    sortdirection?: 'asc' | 'desc'
    categorycode?: string
    searchterm?: string
    companycode?: string
}

export interface CursorPaginationResponse<T> {
    items: T[]
    nextcursor?: number
    hasnext: boolean
    totalcount: number
}

// Export Types
export interface ExportKnowledgeUnitsRequest {
    format: 'json' | 'csv'
    categorycode?: string
    companycode?: string
}

// Advanced Filter State for Knowledge Units page
export interface KnowledgeUnitsFilterState {
    sourceType: string
    status: string
    confidenceMin: number
    confidenceMax: number
    dateFrom: string
    dateTo: string
    verifiedOnly: boolean
}

// Metrics Types - Matches backend MetricsSummary/LatencySummary
export interface LatencySummary {
    count: number
    sum: number
    min: number
    max: number
    avg: number
    p50: number
    p95: number
    p99: number
}

export interface MetricsSummary {
    timestamp: string
    uptimeSeconds: number
    counters: Record<string, number>
    gauges: Record<string, number>
    latencies: Record<string, LatencySummary>
    derivedMetrics: Record<string, number>
}

// Saved Search Types (sessionStorage-backed)
export interface SavedSearch {
    id: string
    name: string
    query: string
    filters: {
        searchmode?: 'semantic' | 'fulltext' | 'hybrid'
        categorycode?: string
        tags?: string[]
        maxresults?: number
        minsimilarity?: number
    }
    timestamp: string
}

// Suggested Question Admin Types
export interface SuggestedQuestionAdmin {
    id: number
    question: string
    categorycode?: string
    sortorder?: number
    isactive?: boolean
    clickcount?: number
    addeddate?: string
    addedby?: string
}

export interface SaveSuggestedQuestionRequest {
    id?: number
    question: string
    categorycode?: string
    sortorder?: number
    isactive?: boolean
    companycode?: string
}

// Query Analytics Types
export interface QueryTrend {
    date: string
    count: number
}

export interface FailedQuery {
    query: string
    timestamp: string
    resultcount: number
    sessionid?: string
}

// Processing Queue Types
export interface ProcessingQueueItem {
    id: number
    sourcetype: string
    originalfilename?: string
    contenttype?: string
    filesizebytes?: number
    status: 'queued' | 'processing' | 'completed' | 'failed'
    progress: number
    currentstep?: string
    errormessage?: string
    retrycount?: number
    maxretries?: number
    queueddate?: string
    starteddate?: string
    completeddate?: string
    processingdurationms?: number
}

// Transcription List Types
export interface TranscriptionListItem {
    id: number
    uid: string
    status: 'pending' | 'processing' | 'completed' | 'failed'
    progress: number
    filename?: string
    contenttype?: string
    filesizebytes?: number
    language?: string
    duration?: number
    confidence?: number
    errormessage?: string
    queueddate?: string
    starteddate?: string
    completeddate?: string
    processingdurationms?: number
}

// Audit Log Types
export interface AuditLogEntry {
    id: number
    action: string
    entitytype: string
    entityid?: string
    userid?: string
    username?: string
    details?: Record<string, unknown>
    timestamp: string
}

// Knowledge Unit Relationship Types
export interface KnowledgeUnitRelationship {
    id: number
    sourceunitid: number
    targetunitid: number
    relationshiptype:
        | 'related'
        | 'prerequisite'
        | 'supersedes'
        | 'same_document'
    sourceunittitle?: string
    targetunittitle?: string
    addedby?: string
    addeddate?: string
}

// Edit Lock Types
export interface EditLock {
    entitytype: string
    entityid: string
    userid: string
    username: string
    lockedat: string
    expiresat: string
}

// Notification Types
export interface Subscription {
    id: number
    categorycode: string
    userid: string
    addeddate: string
}

export interface NotificationItem {
    id: number
    userid: string
    title: string
    message: string
    entitytype: string
    entityid?: string
    categorycode?: string
    isread: boolean
    createdat: string
}

// Content Studio Types - Generate consumable content from knowledge units
export const ContentTypeValue = {
    FLASHCARDS: 'flashcards',
    STUDY_GUIDE: 'study_guide',
    FAQ: 'faq',
    MIND_MAP: 'mind_map',
    TIMELINE: 'timeline',
    DATA_TABLE: 'data_table',
    REPORT: 'report',
    AUDIO_OVERVIEW: 'audio_overview',
    VIDEO_OVERVIEW: 'video_overview',
} as const

export type ContentType =
    (typeof ContentTypeValue)[keyof typeof ContentTypeValue]

export interface GenerateContentRequest {
    knowledgeunitids: number[]
    contenttype: ContentType
    categoryid?: number
    categorycode?: string
    title?: string
    description?: string
    priority?: number
    config?: {
        provider?: string
        model?: string
        temperature?: number
        maxtokens?: number
        language?: string
        voice?: string
        voiceB?: string // Second voice for two-host audio/video content
        flashcardcount?: number
        faqcount?: number
        customprompt?: string
    }
    regcode?: string
    companycode?: string
}

export interface ContentStudioOutput {
    id: number
    uid: string
    knowledgeunitids: number[]
    categoryid?: number
    categorycode?: string
    contenttype: ContentType
    outputformat: string
    title?: string
    description?: string
    s3url?: string
    filesizebytes?: number
    durationms?: number
    status: 'queued' | 'processing' | 'completed' | 'failed'
    progress: number
    currentstep?: string
    errorcode?: string
    errormessage?: string
    queueddate?: string
    starteddate?: string
    completeddate?: string
    processingdurationms?: number
    requestedby?: string
    companycode?: string
    addeddate?: string
    // Typed content outputs
    flashcards?: FlashcardSet
    studyguide?: StudyGuide
    faq?: FAQSet
    mindmap?: MindMap
    timeline?: Timeline
    datatable?: DataTable
    report?: Report
    audiooverview?: AudioOverview
}

export interface ContentStudioListItem {
    id: number
    uid: string
    contenttype: ContentType
    outputformat: string
    title?: string
    knowledgeunitids?: number[]
    knowledgeunitcount: number
    categorycode?: string
    status: string
    progress: number
    currentstep?: string
    errormessage?: string
    completeddate?: string
    addeddate?: string
    requestedby?: string
    language?: string
    voice?: string
}

export interface ContentTypeInfo {
    type: ContentType
    name: string
    description: string
    outputformat: string
    icon: string
    isenabled: boolean
    requirestts?: boolean
}

// Flashcard types
export interface FlashcardSet {
    title: string
    description?: string
    cards: Flashcard[]
    tags?: string[]
}

export interface Flashcard {
    id: number
    question: string
    answer: string
    difficulty?: 'easy' | 'medium' | 'hard'
    topic?: string
}

// Study Guide types
export interface StudyGuide {
    title: string
    overview: string
    objectives?: string[]
    sections: StudyGuideSection[]
    keyterms?: KeyTerm[]
    summary?: string
    reviewquestions?: string[]
}

export interface StudyGuideSection {
    heading: string
    content: string
    bulletpoints?: string[]
    order: number
}

export interface KeyTerm {
    term: string
    definition: string
    category?: string
}

// FAQ types
export interface FAQSet {
    title: string
    introduction?: string
    items: FAQItem[]
    categories?: string[]
}

export interface FAQItem {
    id: number
    question: string
    answer: string
    category?: string
}

// Mind Map types
export interface MindMap {
    title: string
    rootid: string
    nodes: MindMapNode[]
    edges: MindMapEdge[]
    layout?: string
}

export interface MindMapNode {
    id: string
    label: string
    type: 'root' | 'topic' | 'detail'
    description?: string
}

export interface MindMapEdge {
    id: string
    source: string
    target: string
    label?: string
}

// Timeline types
export interface Timeline {
    title: string
    description?: string
    events: TimelineEvent[]
    scale?: 'years' | 'months' | 'days'
}

export interface TimelineEvent {
    id: number
    title: string
    description?: string
    date: string
    category?: string
    importance?: 'low' | 'medium' | 'high'
    order: number
}

// Data Table types
export interface DataTable {
    title: string
    description?: string
    columns: DataTableColumn[]
    rows: Record<string, unknown>[]
    sourcenotes?: string
}

export interface DataTableColumn {
    key: string
    header: string
    datatype?: 'string' | 'number' | 'date'
    sortable?: boolean
}

// Report types
export interface Report {
    title: string
    subtitle?: string
    generateddate?: string
    executivesummary?: string
    sections: ReportSection[]
    conclusion?: string
    recommendations?: string[]
}

export interface ReportSection {
    id: string
    title: string
    level: number
    content: string
    order: number
}

// Audio Overview types
export interface AudioOverview {
    title: string
    description?: string
    language?: string
    speakers?: AudioSpeaker[]
    script?: AudioScript
    durationms?: number // Total duration in milliseconds
    thumbnailurl?: string // Preview thumbnail for video
    sections?: AudioSection[] // Chapter/section markers
    segmenttimings?: SegmentTiming[] // Actual TTS timings for accurate transcript sync
}

export interface SegmentTiming {
    type: 'introduction' | 'line' | 'conclusion'
    order?: number // For lines, matches AudioLine.order
    speakerid?: string
    starttimems: number
    endtimems: number
    durationms: number
}

export interface AudioSection {
    id: string
    title: string
    starttimems: number
    endtimems?: number
}

export interface AudioSpeaker {
    id: string
    name: string
    role?: string
}

export interface AudioScript {
    introduction?: string
    lines: AudioLine[]
    conclusion?: string
}

export interface AudioLine {
    order: number
    speakerid: string
    text: string
    type?: 'dialogue' | 'narration'
}

// Git Integration Types
export interface GitProcessingResult {
    commitsreceived: number
    commitsfiltered: number
    commitsprocessed: number
    unitscreated: number
    unitsupdated: number
    unitsskipped: number
    breakingchangesdetected: number
    processedcommitshas: string[]
    processingdurationms: number
    processedat?: string
    repository?: string
    branch?: string
}

export interface GitPendingReviewRequest {
    categorycode?: string
    page?: number
    pagesize?: number
}

export interface GitApproveRejectRequest {
    knowledgeunitid: number
    action: 'approve' | 'reject'
    reason?: string
}

export interface GitBulkApproveRequest {
    unitids: number[]
}

export interface GitReprocessRequest {
    fromsha: string
    tosha: string
}

export interface GitAnalytics {
    pipelinehealth: GitPipelineHealth
    knowledgequality: GitKnowledgeQuality
    teamcoverage: GitTeamCoverage
}

export interface GitPipelineHealth {
    commitsreceivedweekly: number
    commitsprocessedweekly: number
    commitsskippedweekly: number
    unitscreatedweekly: number
    unitsupdatedweekly: number
    unitsrejectedweekly: number
    avgprocessingtimems: number
    breakingchangesweekly: number
    pipelineerrors: number
}

export interface GitKnowledgeQuality {
    approvalrate: number
    avgconfidencescore: number
    staleunitcount: number
}

export interface GitTeamCoverage {
    unitsbycategory: Record<string, number>
    categorieswithzerokunits: string[]
    topcontributors: Record<string, string[]>
}

export interface GitStaleUnit {
    knowledgeunitid: number
    title: string
    categorycode?: string
    stalenessscore: number
    changedfiles: string[]
    lastupdated: string
    lastverified?: string
}

// Knowledge Gap Detection
export interface KnowledgeGapItem {
    query: string
    count: number
    avgconfidence: number
    suggestedcategory?: string
    suggestedexpert?: string
    firstseenat: string
    lastseenat: string
}

// Developer Expertise Map
export interface ExpertiseMapEntry {
    developer: string
    email: string
    categories: ExpertiseCategoryScore[]
    totalcommits: number
    lastactive: string
}

export interface ExpertiseCategoryScore {
    categorycode: string
    score: number
    recentcommits: number
    lineschanged: number
    filesbreadth: number
    knowledgeauthored: number
}
