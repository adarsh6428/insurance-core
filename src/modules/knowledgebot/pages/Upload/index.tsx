/**
 * Upload Content Page - Mission Control UX
 *
 * Information Architecture:
 * 1. Primary Zone - Large drag-drop area front and center
 * 2. Progress Visualization - Pipeline steps
 * 3. Insight Zone - Files ready, category, est. processing
 * 4. Action Zone - Quick templates
 */
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Select, SectionLoader, Breadcrumb } from '@/components/ui'
import { Input } from '@/components/ui/form-inputs/Input'
import { Textarea } from '@/components/ui/form-inputs/Textarea'
import { useTranslation } from '@/context/LanguageContext'
import {
    DragDropZone,
    ErrorBoundary,
    ProcessingPipeline,
    PageHeader,
    InsightGrid,
    type InsightGridItem,
    type SystemStatus,
} from '@/modules/knowledgebot/components'
import { getStatusColor } from '@/modules/knowledgebot/config'
import {
    useCategories,
    useS3Upload,
    useUploadSessions,
} from '@/modules/knowledgebot/hooks'
import { knowledgeBotService } from '@/modules/knowledgebot/services'
import type { ProcessingStatus } from '@/modules/knowledgebot/types'
import { formatFileSize } from '@/modules/knowledgebot/utils/formatting'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { clsx } from 'clsx'
import {
    AlertCircle,
    CheckCircle,
    Clock,
    Download,
    Eye,
    File,
    FileAudio,
    FileText,
    FileType,
    FileVideo,
    FolderOpen,
    Loader2,
    Mic,
    RefreshCw,
    Sparkles,
    Upload,
    Video,
    X,
    FileUp,
} from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

type ContentType = 'text' | 'document' | 'audio' | 'video'

interface UploadFile {
    file: File
    status: 'pending' | 'uploading' | 'processing' | 'completed' | 'failed'
    progress: number
    processingId?: number
    error?: string
    previewUrl?: string
}

const ACCEPTED_TYPES: Record<ContentType, string[]> = {
    text: ['.txt', '.md'],
    document: ['.pdf', '.doc', '.docx', '.txt'],
    audio: ['.mp3', '.wav', '.m4a', '.ogg'],
    video: ['.mp4', '.webm', '.mov'],
}

const CONTENT_TYPE_CONFIG: Record<
    ContentType,
    { icon: React.ReactNode; maxSize: number }
> = {
    text: { icon: <FileText className="w-5 h-5" />, maxSize: 10 * 1024 * 1024 },
    document: { icon: <File className="w-5 h-5" />, maxSize: 50 * 1024 * 1024 },
    audio: { icon: <Mic className="w-5 h-5" />, maxSize: 100 * 1024 * 1024 },
    video: { icon: <Video className="w-5 h-5" />, maxSize: 500 * 1024 * 1024 },
}

const getFileTypeIcon = (type: string | undefined, className: string) => {
    if (type?.startsWith('audio/'))
        return (
            <FileAudio
                className={clsx(
                    className,
                    'text-amber-500 dark:text-amber-400'
                )}
            />
        )
    if (type?.startsWith('video/'))
        return (
            <FileVideo
                className={clsx(className, 'text-rose-500 dark:text-rose-400')}
            />
        )
    if (type === 'application/pdf')
        return (
            <FileType
                className={clsx(className, 'text-rose-500 dark:text-rose-400')}
            />
        )
    if (
        type?.includes('word') ||
        type?.includes('document') ||
        type?.startsWith('text/')
    )
        return (
            <FileText
                className={clsx(
                    className,
                    'text-primary-500 dark:text-primary-400'
                )}
            />
        )
    return (
        <File
            className={clsx(className, 'text-slate-500 dark:text-slate-400')}
        />
    )
}

const UploadContentPage: React.FC = () => {
    const { t } = useTranslation()

    // State
    const [contentType, setContentType] = useState<ContentType>('document')
    const [selectedCategory, setSelectedCategory] = useState('')
    const [files, setFiles] = useState<UploadFile[]>([])
    const [textContent, setTextContent] = useState('')
    const [textTitle, setTextTitle] = useState('')
    const [uploading, setUploading] = useState(false)
    const [activeTab, setActiveTab] = useState<'upload' | 'history'>('upload')
    const [processingStatuses, setProcessingStatuses] = useState<
        Map<number, ProcessingStatus>
    >(new Map())

    // Hooks
    const { data: categories = [] } = useCategories()
    const s3Upload = useS3Upload()
    const {
        sessions: uploadSessions,
        loading: sessionsLoading,
        addSession,
        refreshSessions,
    } = useUploadSessions()

    const S3_THRESHOLD = 10 * 1024 * 1024
    const filesRef = useRef(files)
    filesRef.current = files

    useEffect(() => {
        return () => {
            filesRef.current.forEach((f) => {
                if (f.previewUrl) URL.revokeObjectURL(f.previewUrl)
            })
        }
    }, [])

    // Computed values
    const pendingFilesCount = useMemo(
        () => files.filter((f) => f.status === 'pending').length,
        [files]
    )
    const completedFilesCount = useMemo(
        () => files.filter((f) => f.status === 'completed').length,
        [files]
    )
    const failedFilesCount = useMemo(
        () => files.filter((f) => f.status === 'failed').length,
        [files]
    )
    const processingFilesCount = useMemo(
        () =>
            files.filter(
                (f) => f.status === 'processing' || f.status === 'uploading'
            ).length,
        [files]
    )
    const totalFileSize = useMemo(
        () => files.reduce((acc, f) => acc + f.file.size, 0),
        [files]
    )

    // Upload health status
    const uploadHealth: SystemStatus = useMemo(() => {
        if (failedFilesCount > 0) return 'degraded'
        if (processingFilesCount > 0) return 'loading'
        if (completedFilesCount > 0 && pendingFilesCount === 0) return 'healthy'
        return 'healthy'
    }, [
        failedFilesCount,
        processingFilesCount,
        completedFilesCount,
        pendingFilesCount,
    ])

    const healthLabel = useMemo(() => {
        if (uploading) return t('knowledgehub.upload.uploading', 'Uploading...')
        if (failedFilesCount > 0)
            return t(
                'knowledgehub.upload.someFailedHealth',
                '{{count}} failed',
                { count: failedFilesCount }
            )
        if (completedFilesCount > 0)
            return t(
                'knowledgehub.upload.completedHealth',
                '{{count}} completed',
                { count: completedFilesCount }
            )
        return t('knowledgehub.upload.readyHealth', 'Ready')
    }, [t, uploading, failedFilesCount, completedFilesCount])

    // Category display
    const selectedCategoryDisplay = useMemo(() => {
        if (!selectedCategory)
            return t('knowledgehub.upload.noCategory', 'Not selected')
        const cat = categories.find((c) => c.code === selectedCategory)
        return cat?.displayname || selectedCategory
    }, [selectedCategory, categories, t])

    // Estimated processing time (rough estimate)
    const estProcessingTime = useMemo(() => {
        if (files.length === 0) return '-'
        const avgTimePerMB =
            contentType === 'audio' || contentType === 'video' ? 30 : 5 // seconds
        const totalMB = totalFileSize / (1024 * 1024)
        const totalSeconds = Math.ceil(totalMB * avgTimePerMB)
        if (totalSeconds < 60) return `~${totalSeconds}s`
        return `~${Math.ceil(totalSeconds / 60)}m`
    }, [files.length, totalFileSize, contentType])

    // Insight Cards
    const insights: InsightGridItem[] = useMemo(
        () => [
            {
                label: t('knowledgehub.upload.filesReady', 'Files Ready'),
                value: pendingFilesCount,
                subtext:
                    files.length > 0
                        ? formatFileSize(totalFileSize)
                        : t('knowledgehub.upload.noFiles', 'No files'),
                icon: <FileUp className="w-5 h-5" />,
                status: pendingFilesCount > 0 ? 'good' : 'neutral',
            },
            {
                label: t('knowledgehub.upload.category', 'Category'),
                value: selectedCategoryDisplay,
                subtext:
                    categories.length > 0
                        ? t(
                              'knowledgehub.upload.categoriesAvailable',
                              '{{count}} available',
                              { count: categories.length }
                          )
                        : '',
                icon: <FolderOpen className="w-5 h-5" />,
                status: selectedCategory ? 'good' : 'warning',
            },
            {
                label: t('knowledgehub.upload.estTime', 'Est. Time'),
                value: estProcessingTime,
                subtext: t(
                    'knowledgehub.upload.processingTime',
                    'Processing time'
                ),
                icon: <Clock className="w-5 h-5" />,
                status: 'neutral',
            },
            {
                label: t('knowledgehub.upload.completed', 'Completed'),
                value: completedFilesCount,
                subtext:
                    failedFilesCount > 0
                        ? t(
                              'knowledgehub.upload.someFailed',
                              '{{count}} failed',
                              { count: failedFilesCount }
                          )
                        : t('knowledgehub.upload.noFailures', 'No failures'),
                icon: <CheckCircle className="w-5 h-5" />,
                status:
                    failedFilesCount > 0
                        ? 'error'
                        : completedFilesCount > 0
                          ? 'good'
                          : 'neutral',
            },
        ],
        [
            t,
            pendingFilesCount,
            totalFileSize,
            selectedCategoryDisplay,
            selectedCategory,
            categories.length,
            estProcessingTime,
            completedFilesCount,
            failedFilesCount,
            files.length,
        ]
    )

    // Handlers
    const handleFilesSelected = useCallback((selectedFiles: File[]) => {
        const newFiles: UploadFile[] = selectedFiles.map((file) => ({
            file,
            status: 'pending',
            progress: 0,
            previewUrl: URL.createObjectURL(file),
        }))
        setFiles((prev) => [...prev, ...newFiles])
    }, [])

    const removeFile = useCallback((index: number) => {
        setFiles((prev) => {
            const file = prev[index]
            if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl)
            return prev.filter((_, i) => i !== index)
        })
    }, [])

    const clearAllFiles = useCallback(() => {
        files.forEach((f) => {
            if (f.previewUrl) URL.revokeObjectURL(f.previewUrl)
        })
        setFiles([])
    }, [files])

    const handleViewFile = useCallback((file: UploadFile) => {
        if (file.previewUrl) window.open(file.previewUrl, '_blank')
    }, [])

    const handleDownloadFile = useCallback((file: UploadFile) => {
        const link = document.createElement('a')
        link.href = file.previewUrl || URL.createObjectURL(file.file)
        link.download = file.file.name
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }, [])

    const retryFile = useCallback((index: number) => {
        setFiles((prev) => {
            const updated = [...prev]
            updated[index] = {
                ...updated[index],
                status: 'pending',
                error: undefined,
                progress: 0,
            }
            return updated
        })
    }, [])

    const uploadTextContent = useCallback(async () => {
        if (!textContent.trim() || !textTitle.trim() || !selectedCategory) {
            toast.warning(
                t(
                    'knowledgehub.upload.requiredFields',
                    'Title, content and category are required'
                )
            )
            return
        }

        setUploading(true)
        try {
            const result = await knowledgeBotService.uploadContent({
                sourcetype: 'text',
                textcontent: textContent,
                filename: textTitle,
                categorycode: selectedCategory || undefined,
            })

            if (result?.id) {
                const maxAttempts = 360 // 12 min (backend timeout is 10 min)
                let attempts = 0
                while (attempts < maxAttempts) {
                    try {
                        const status =
                            await knowledgeBotService.getProcessingStatus(
                                result.id
                            )
                        if (status.status === 'completed') {
                            setTextContent('')
                            setTextTitle('')
                            toast.success(
                                t(
                                    'knowledgehub.upload.success',
                                    'Content uploaded and processed successfully!'
                                )
                            )
                            return
                        } else if (status.status === 'failed') {
                            toast.error(
                                status.errormessage ||
                                    t(
                                        'knowledgehub.upload.processingFailed',
                                        'Processing failed'
                                    )
                            )
                            return
                        }
                        await new Promise((resolve) =>
                            setTimeout(resolve, 2000)
                        )
                        attempts++
                    } catch (err) {
                        logger.error('Upload', 'Status check failed:', err)
                        attempts++
                    }
                }
                setTextContent('')
                setTextTitle('')
                toast.warning(
                    t(
                        'knowledgehub.upload.processingTimeout',
                        'Content uploaded but processing is taking longer than expected'
                    )
                )
            } else {
                setTextContent('')
                setTextTitle('')
                toast.success(
                    t(
                        'knowledgehub.upload.success',
                        'Content uploaded successfully!'
                    )
                )
            }
        } catch (err) {
            logger.error('Upload', 'Upload failed:', err)
            toast.error(
                t(
                    'knowledgehub.upload.failed',
                    'Failed to upload content. Please try again.'
                )
            )
        } finally {
            setUploading(false)
        }
    }, [textContent, textTitle, selectedCategory, t])

    const pollProcessingStatus = useCallback(
        async (
            index: number,
            processingId: number,
            filesArray: UploadFile[]
        ) => {
            const maxAttempts = 360 // 12 min (backend timeout is 10 min)
            let attempts = 0
            while (attempts < maxAttempts) {
                try {
                    const status =
                        await knowledgeBotService.getProcessingStatus(
                            processingId
                        )
                    filesArray[index].progress = status.progress
                    setFiles([...filesArray])
                    if (status.status === 'completed') {
                        filesArray[index].status = 'completed'
                        filesArray[index].progress = 100
                        setFiles([...filesArray])
                        toast.success(
                            t(
                                'knowledgehub.upload.fileProcessed',
                                '{{filename}} processed successfully!',
                                { filename: filesArray[index].file.name }
                            )
                        )
                        return
                    } else if (status.status === 'failed') {
                        filesArray[index].status = 'failed'
                        filesArray[index].error =
                            status.errormessage ||
                            t(
                                'knowledgehub.upload.processingFailed',
                                'Processing failed'
                            )
                        setFiles([...filesArray])
                        return
                    }
                    await new Promise((resolve) => setTimeout(resolve, 2000))
                    attempts++
                } catch (err) {
                    logger.error('Upload', 'Status check failed:', err)
                    attempts++
                }
            }
            filesArray[index].status = 'failed'
            filesArray[index].error = t(
                'knowledgehub.upload.processingTimeout',
                'Processing timeout'
            )
            setFiles([...filesArray])
        },
        [t]
    )

    const uploadFiles = useCallback(async () => {
        if (files.length === 0) return
        if (!selectedCategory) {
            toast.warning(
                t(
                    'knowledgehub.upload.categoryRequired',
                    'Please select a category'
                )
            )
            return
        }

        setUploading(true)
        const updatedFiles = [...files]

        for (let i = 0; i < updatedFiles.length; i++) {
            if (updatedFiles[i].status !== 'pending') continue
            updatedFiles[i].status = 'uploading'
            setFiles([...updatedFiles])

            try {
                let result: ProcessingStatus
                if (updatedFiles[i].file.size > S3_THRESHOLD) {
                    const s3Result = await s3Upload.uploadToS3(
                        updatedFiles[i].file,
                        contentType,
                        selectedCategory || undefined
                    )
                    if (!s3Result) throw new Error('S3 upload failed')
                    result = s3Result
                    if (s3Upload.sessionId)
                        addSession(
                            s3Upload.sessionId,
                            updatedFiles[i].file.name
                        )
                } else {
                    result = await knowledgeBotService.uploadFile(
                        updatedFiles[i].file,
                        selectedCategory || undefined
                    )
                }

                updatedFiles[i].status = 'processing'
                updatedFiles[i].processingId = result.id
                updatedFiles[i].progress = 50
                setProcessingStatuses((prev) =>
                    new Map(prev).set(result.id, result)
                )
                setFiles([...updatedFiles])
                await pollProcessingStatus(i, result.id, updatedFiles)
            } catch (err) {
                logger.error('Upload', 'Upload failed:', err)
                updatedFiles[i].status = 'failed'
                updatedFiles[i].error = 'Upload failed'
                if (updatedFiles[i].previewUrl) {
                    URL.revokeObjectURL(updatedFiles[i].previewUrl!)
                    updatedFiles[i].previewUrl = undefined
                }
                setFiles([...updatedFiles])
            }
        }
        setUploading(false)
    }, [
        files,
        selectedCategory,
        contentType,
        pollProcessingStatus,
        s3Upload,
        addSession,
        t,
    ])

    const handleUpload = useCallback(async () => {
        if (contentType === 'text') await uploadTextContent()
        else await uploadFiles()
    }, [contentType, uploadTextContent, uploadFiles])

    const config = CONTENT_TYPE_CONFIG[contentType]

    const contentTypeLabels: Record<ContentType, string> = {
        text: t('knowledgehub.upload.types.text', 'Text'),
        document: t('knowledgehub.upload.types.document', 'Document'),
        audio: t('knowledgehub.upload.types.audio', 'Audio'),
        video: t('knowledgehub.upload.types.video', 'Video'),
    }

    const contentTypeColors: Record<
        ContentType,
        { gradient: string; light: string; text: string }
    > = {
        text: {
            gradient: 'from-primary-500 to-primary-600',
            light: 'bg-primary-100 dark:bg-primary-900/30',
            text: 'text-primary-600 dark:text-primary-400',
        },
        document: {
            gradient: 'from-violet-500 to-violet-600',
            light: 'bg-violet-100 dark:bg-violet-900/30',
            text: 'text-violet-600 dark:text-violet-400',
        },
        audio: {
            gradient: 'from-amber-500 to-amber-600',
            light: 'bg-amber-100 dark:bg-amber-900/30',
            text: 'text-amber-600 dark:text-amber-400',
        },
        video: {
            gradient: 'from-rose-500 to-rose-600',
            light: 'bg-rose-100 dark:bg-rose-900/30',
            text: 'text-rose-600 dark:text-rose-400',
        },
    }

    return (
        <div
            className="space-y-6"
            role="main"
            aria-label={t('knowledgehub.upload.pageTitle', 'Upload Content')}
        >
            <Breadcrumb className="mb-2" />

            {/* Header with Status */}
            <PageHeader
                title={t('knowledgehub.upload.title', 'Upload Content')}
                subtitle={t(
                    'knowledgehub.upload.subtitle',
                    'Add documents, audio, or video to the knowledge base'
                )}
                icon={<Upload className="w-7 h-7 text-white" />}
                gradient="from-amber-600 via-amber-700 to-orange-800"
                status={{ type: uploadHealth, label: healthLabel }}
            />

            {/* Insight Zone */}
            <InsightGrid insights={insights} columns={4} />

            {/* Tab Navigation */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <button
                    type="button"
                    onClick={() => setActiveTab('upload')}
                    className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'upload' ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                >
                    <Upload className="w-4 h-4 mr-2" />
                    {t('knowledgehub.upload.uploadTab', 'Upload')}
                    {pendingFilesCount > 0 && (
                        <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400">
                            {pendingFilesCount}
                        </span>
                    )}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        setActiveTab('history')
                        refreshSessions()
                    }}
                    className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === 'history' ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                >
                    <Clock className="w-4 h-4 mr-2" />
                    {t('knowledgehub.upload.historyTab', 'History')}
                    {uploadSessions.length > 0 && (
                        <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400">
                            {uploadSessions.length}
                        </span>
                    )}
                </button>
            </div>

            {activeTab === 'history' ? (
                <Card className="p-6 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                        {t(
                            'knowledgehub.upload.recentUploads',
                            'Recent Uploads'
                        )}
                    </h3>
                    {sessionsLoading ? (
                        <SectionLoader size="md" padding="md" />
                    ) : uploadSessions.length === 0 ? (
                        <div className="py-8 text-center">
                            <Upload className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.upload.noHistory',
                                    'No upload history yet'
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {uploadSessions.map((session) => (
                                <div
                                    key={session.sessionid}
                                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-200/60 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/50"
                                >
                                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700">
                                        {getFileTypeIcon(
                                            session.contenttype,
                                            'w-4 h-4'
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                            {session.filename ||
                                                session.sessionid}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {session.filesizebytes > 0 &&
                                                formatFileSize(
                                                    session.filesizebytes
                                                )}
                                            {session.filesizebytes > 0 &&
                                                session.createdat &&
                                                ' · '}
                                            {session.createdat &&
                                                new Date(
                                                    session.createdat
                                                ).toLocaleString('en-IN', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                        </p>
                                    </div>
                                    <span
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                                            session.status === 'completed'
                                                ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                                                : session.status === 'failed'
                                                  ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'
                                                  : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
                                        }`}
                                    >
                                        {session.status === 'completed' && (
                                            <CheckCircle className="w-3.5 h-3.5" />
                                        )}
                                        {session.status === 'failed' && (
                                            <AlertCircle className="w-3.5 h-3.5" />
                                        )}
                                        {session.status !== 'completed' &&
                                            session.status !== 'failed' && (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            )}
                                        {session.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            ) : (
                <>
                    {/* Content Type Selection */}
                    <Card className="p-6 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex items-center gap-2 mb-4">
                            <Sparkles className="w-5 h-5 text-violet-500 dark:text-violet-400" />
                            <h3
                                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                                id="content-type-label"
                            >
                                {t(
                                    'knowledgehub.upload.contentType',
                                    'Content Type'
                                )}
                            </h3>
                        </div>
                        <div
                            className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4"
                            role="radiogroup"
                            aria-labelledby="content-type-label"
                        >
                            {(
                                [
                                    'text',
                                    'document',
                                    'audio',
                                    'video',
                                ] as ContentType[]
                            ).map((type) => {
                                const typeConfig = CONTENT_TYPE_CONFIG[type]
                                const colors = contentTypeColors[type]
                                const isSelected = contentType === type
                                return (
                                    <Button
                                        key={type}
                                        variant="ghost"
                                        onClick={() => setContentType(type)}
                                        role="radio"
                                        aria-checked={isSelected}
                                        className={`group relative flex flex-col items-center gap-2 sm:gap-3 p-3 sm:p-5 h-auto! rounded-2xl border-2 transition-all duration-300 ${
                                            isSelected
                                                ? 'border-amber-500 dark:border-amber-400 bg-linear-to-br from-amber-50 to-orange-50/50 dark:from-amber-900/30 dark:to-orange-900/20 shadow-lg shadow-amber-500/10'
                                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-md'
                                        }`}
                                    >
                                        <div
                                            className={`relative w-11 h-11 flex items-center justify-center rounded-xl transition-all duration-300 ${
                                                isSelected
                                                    ? `bg-linear-to-br ${colors.gradient} shadow-lg`
                                                    : `${colors.light} group-hover:scale-110`
                                            }`}
                                        >
                                            <div
                                                className={
                                                    isSelected
                                                        ? 'text-white'
                                                        : colors.text
                                                }
                                            >
                                                {typeConfig.icon}
                                            </div>
                                            {isSelected && (
                                                <div className="absolute -top-1.5 -right-1.5 p-0.5 bg-white dark:bg-slate-800 rounded-full shadow-xs">
                                                    <CheckCircle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                                                </div>
                                            )}
                                        </div>
                                        <span
                                            className={`font-medium capitalize transition-colors ${isSelected ? 'text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-slate-400'}`}
                                        >
                                            {contentTypeLabels[type]}
                                        </span>
                                    </Button>
                                )
                            })}
                        </div>
                    </Card>

                    {/* Category Selection */}
                    <Card
                        variant="default"
                        padding="lg"
                        className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                    >
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                            {t('knowledgehub.upload.category', 'Category')}
                        </label>
                        <div className="w-full md:w-64">
                            <Select
                                value={selectedCategory}
                                onChange={(val) =>
                                    setSelectedCategory(val as string)
                                }
                                options={categories.map((cat) => ({
                                    value: cat.code,
                                    label: cat.displayname,
                                }))}
                                placeholder={t(
                                    'knowledgehub.upload.selectCategory',
                                    'Select category'
                                )}
                                searchable
                                required
                            />
                        </div>
                    </Card>

                    {/* Upload Area */}
                    <Card
                        variant="default"
                        padding="lg"
                        className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                    >
                        {contentType === 'text' ? (
                            <div className="space-y-5">
                                <Input
                                    id="text-title"
                                    label={t(
                                        'knowledgehub.upload.titleLabel',
                                        'Title'
                                    )}
                                    value={textTitle}
                                    onChange={(e) =>
                                        setTextTitle(e.target.value)
                                    }
                                    placeholder={t(
                                        'knowledgehub.upload.titlePlaceholder',
                                        'Enter content title'
                                    )}
                                    required
                                />
                                <Textarea
                                    id="text-content"
                                    label={t(
                                        'knowledgehub.upload.contentLabel',
                                        'Content'
                                    )}
                                    value={textContent}
                                    onChange={(e) =>
                                        setTextContent(e.target.value)
                                    }
                                    rows={10}
                                    placeholder={t(
                                        'knowledgehub.upload.contentPlaceholder',
                                        'Paste or type your content here. Supports markdown formatting.'
                                    )}
                                    inputClassName="font-mono text-sm"
                                    required
                                />
                            </div>
                        ) : (
                            <div>
                                <DragDropZone
                                    onFilesSelected={handleFilesSelected}
                                    accept={ACCEPTED_TYPES[contentType]}
                                    maxFiles={10}
                                    maxSizeBytes={config.maxSize}
                                    disabled={uploading}
                                    existingFileCount={files.length}
                                />

                                {files.length > 0 && (
                                    <div
                                        className="mt-6 space-y-3"
                                        role="list"
                                        aria-label={t(
                                            'knowledgehub.upload.selectedFiles',
                                            'Selected files'
                                        )}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                                    {t(
                                                        'knowledgehub.upload.filesSelected',
                                                        '{{count}} file(s) selected',
                                                        { count: files.length }
                                                    )}
                                                </span>
                                                {completedFilesCount > 0 && (
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor('completed').bg} ${getStatusColor('completed').color}`}
                                                    >
                                                        <CheckCircle className="w-3 h-3" />
                                                        {completedFilesCount}{' '}
                                                        {t(
                                                            'common.completed',
                                                            'completed'
                                                        )}
                                                    </span>
                                                )}
                                                {failedFilesCount > 0 && (
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor('failed').bg} ${getStatusColor('failed').color}`}
                                                    >
                                                        <AlertCircle className="w-3 h-3" />
                                                        {failedFilesCount}{' '}
                                                        {t(
                                                            'common.failed',
                                                            'failed'
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                            {pendingFilesCount > 0 && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={clearAllFiles}
                                                    disabled={uploading}
                                                    className="text-slate-500 hover:text-rose-600"
                                                >
                                                    {t(
                                                        'common.clearAll',
                                                        'Clear all'
                                                    )}
                                                </Button>
                                            )}
                                        </div>

                                        {files.map((file, index) => (
                                            <div
                                                key={index}
                                                className={clsx(
                                                    'group flex items-center justify-between p-4 rounded-xl transition-all duration-200',
                                                    file.status === 'completed'
                                                        ? 'bg-linear-to-r from-emerald-50 to-emerald-100/50 dark:from-emerald-900/20 dark:to-emerald-800/10 border border-emerald-200/60 dark:border-emerald-700/40'
                                                        : file.status ===
                                                            'failed'
                                                          ? 'bg-linear-to-r from-rose-50 to-rose-100/50 dark:from-rose-900/20 dark:to-rose-800/10 border border-rose-200/60 dark:border-rose-700/40'
                                                          : 'bg-linear-to-r from-slate-50 to-slate-100/50 dark:from-slate-800 dark:to-slate-700 border border-slate-200/60 dark:border-slate-600/50 hover:shadow-md'
                                                )}
                                                role="listitem"
                                            >
                                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                                    <div
                                                        className={clsx(
                                                            'w-12 h-12 rounded-lg shrink-0 flex items-center justify-center transition-transform group-hover:scale-105',
                                                            file.status ===
                                                                'completed'
                                                                ? 'bg-linear-to-br from-emerald-100 to-emerald-200 dark:from-emerald-900/40 dark:to-emerald-800/30'
                                                                : file.status ===
                                                                    'failed'
                                                                  ? 'bg-linear-to-br from-rose-100 to-rose-200 dark:from-rose-900/40 dark:to-rose-800/30'
                                                                  : 'bg-linear-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600'
                                                        )}
                                                    >
                                                        {getFileTypeIcon(
                                                            file.file.type,
                                                            'w-6 h-6'
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                                                            {file.file.name}
                                                        </p>
                                                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                                {formatFileSize(
                                                                    file.file
                                                                        .size
                                                                )}
                                                            </span>
                                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                                            {file.status ===
                                                                'pending' && (
                                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                                    {t(
                                                                        'common.ready',
                                                                        'Ready to upload'
                                                                    )}
                                                                </span>
                                                            )}
                                                            {(file.status ===
                                                                'uploading' ||
                                                                file.status ===
                                                                    'processing') && (
                                                                <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                                    {file.status ===
                                                                    'uploading'
                                                                        ? t(
                                                                              'common.uploading',
                                                                              'Uploading...'
                                                                          )
                                                                        : t(
                                                                              'common.processing',
                                                                              'Processing...'
                                                                          )}
                                                                </span>
                                                            )}
                                                            {file.status ===
                                                                'completed' && (
                                                                <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                                                                    <CheckCircle className="w-3 h-3" />
                                                                    {t(
                                                                        'common.completed',
                                                                        'Completed'
                                                                    )}
                                                                </span>
                                                            )}
                                                            {file.status ===
                                                                'failed' && (
                                                                <span className="flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400">
                                                                    <AlertCircle className="w-3 h-3" />
                                                                    {file.error ||
                                                                        t(
                                                                            'common.failed',
                                                                            'Failed'
                                                                        )}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {(file.status ===
                                                            'uploading' ||
                                                            file.status ===
                                                                'processing') && (
                                                            <div
                                                                className="mt-2 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden"
                                                                role="progressbar"
                                                                aria-valuenow={
                                                                    file.progress
                                                                }
                                                                aria-valuemin={
                                                                    0
                                                                }
                                                                aria-valuemax={
                                                                    100
                                                                }
                                                            >
                                                                <div
                                                                    className="h-full bg-linear-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-300"
                                                                    style={{
                                                                        width: `${file.progress}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1 ml-3 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleViewFile(file)
                                                        }
                                                        aria-label={t(
                                                            'common.view',
                                                            'View'
                                                        )}
                                                        className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDownloadFile(
                                                                file
                                                            )
                                                        }
                                                        aria-label={t(
                                                            'common.download',
                                                            'Download'
                                                        )}
                                                        className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                                    >
                                                        <Download className="w-4 h-4" />
                                                    </button>
                                                    {file.status ===
                                                        'failed' && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                retryFile(index)
                                                            }
                                                            aria-label={t(
                                                                'common.retry',
                                                                'Retry'
                                                            )}
                                                            className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                                        >
                                                            <RefreshCw className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    {(file.status ===
                                                        'pending' ||
                                                        file.status ===
                                                            'failed') && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeFile(
                                                                    index
                                                                )
                                                            }
                                                            aria-label={t(
                                                                'common.remove',
                                                                'Remove'
                                                            )}
                                                            className="p-1.5 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    {(file.status ===
                                                        'uploading' ||
                                                        file.status ===
                                                            'processing') && (
                                                        <div className="p-2">
                                                            <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {files.some(
                            (f) => f.status === 'processing' && f.processingId
                        ) && (
                            <div className="mt-6 space-y-3">
                                {files
                                    .filter(
                                        (f) =>
                                            f.status === 'processing' &&
                                            f.processingId
                                    )
                                    .map((file) => {
                                        const status = processingStatuses.get(
                                            file.processingId!
                                        )
                                        if (!status) return null
                                        return (
                                            <div
                                                key={file.processingId}
                                                className="p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20"
                                            >
                                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                                    {file.file.name}
                                                </p>
                                                <ProcessingPipeline
                                                    status={status}
                                                />
                                            </div>
                                        )
                                    })}
                            </div>
                        )}

                        <div className="mt-8 flex justify-end">
                            <Button
                                variant="primary"
                                onClick={handleUpload}
                                disabled={
                                    uploading ||
                                    (contentType === 'text'
                                        ? !textContent.trim()
                                        : pendingFilesCount === 0)
                                }
                                loading={uploading}
                                icon={<Upload />}
                                aria-busy={uploading}
                                className="bg-linear-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white px-6 py-2.5 shadow-lg shadow-amber-500/30 hover:shadow-amber-500/40"
                            >
                                {t(
                                    'knowledgehub.upload.uploadButton',
                                    'Upload'
                                )}
                            </Button>
                        </div>
                    </Card>
                </>
            )}
        </div>
    )
}

export const UploadContent: React.FC = () => (
    <ErrorBoundary>
        <UploadContentPage />
    </ErrorBoundary>
)

export default UploadContent
