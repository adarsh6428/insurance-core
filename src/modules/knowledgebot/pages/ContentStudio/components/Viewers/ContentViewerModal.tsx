/**
 * Content Viewer Modal - Reusable modal for viewing generated content
 * Viewers are lazy-loaded for better initial bundle size
 */
import React, { useCallback, lazy, Suspense } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Sparkles, X, AlertTriangle } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { SectionLoader } from '@/components/ui'
import {
    CONTENT_TYPE_ICONS,
    CONTENT_TYPE_COLORS,
} from '../../constants/contentTypeConfig'
import { contentStudioService } from '@/modules/knowledgebot/services/knowledgeBotService'
import type { ContentStudioOutput } from '@/modules/knowledgebot/types'

// Lazy load viewers - each is only loaded when that content type is viewed
const FlashcardsViewer = lazy(() => import('./FlashcardsViewer'))
const FAQViewer = lazy(() => import('./FAQViewer'))
const StudyGuideViewer = lazy(() => import('./StudyGuideViewer'))
const TimelineViewer = lazy(() => import('./TimelineViewer'))
const MindMapViewer = lazy(() => import('./MindMapViewer'))
const DataTableViewer = lazy(() => import('./DataTableViewer'))
const AudioVideoViewer = lazy(() => import('./AudioVideoViewer'))
const ReportViewer = lazy(() => import('./ReportViewer'))

interface ContentViewerModalProps {
    isOpen: boolean
    onClose: () => void
    output: ContentStudioOutput | null
    isLoading: boolean
}

const NoContentMessage: React.FC = () => {
    const { t } = useTranslation()
    return (
        <div className="text-center py-10">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <p className="text-slate-500">
                {t(
                    'knowledgehub.contentStudio.noContentData',
                    'No content data available'
                )}
            </p>
        </div>
    )
}

export const ContentViewerModal: React.FC<ContentViewerModalProps> = ({
    isOpen,
    onClose,
    output,
    isLoading,
}) => {
    const { t } = useTranslation()

    // Handle download via API (gets presigned URL with Content-Disposition header)
    const handleDownload = useCallback(async () => {
        if (!output?.id) return
        try {
            const downloadUrl = await contentStudioService.getDownloadUrl(
                output.id
            )
            window.open(downloadUrl, '_blank')
        } catch (error) {
            console.error('Failed to get download URL:', error)
            // Fallback to direct s3url if API fails
            if (output.s3url) {
                window.open(output.s3url, '_blank')
            }
        }
    }, [output?.id, output?.s3url])

    if (!isOpen) return null

    const colors = output
        ? CONTENT_TYPE_COLORS[output.contenttype] ||
          CONTENT_TYPE_COLORS.flashcards
        : CONTENT_TYPE_COLORS.flashcards
    const icon = output ? (
        CONTENT_TYPE_ICONS[output.contenttype]
    ) : (
        <Sparkles className="w-5 h-5" />
    )

    const renderContent = () => {
        if (isLoading) {
            return <SectionLoader size="lg" padding="lg" />
        }

        if (!output) {
            return (
                <div className="text-center py-10 text-slate-500">
                    {t(
                        'knowledgehub.contentStudio.contentNotFound',
                        'Content not found'
                    )}
                </div>
            )
        }

        switch (output.contenttype) {
            case 'flashcards':
                return output.flashcards ? (
                    <FlashcardsViewer data={output.flashcards} />
                ) : (
                    <NoContentMessage />
                )
            case 'faq':
                return output.faq ? (
                    <FAQViewer data={output.faq} />
                ) : (
                    <NoContentMessage />
                )
            case 'study_guide':
                return output.studyguide ? (
                    <StudyGuideViewer data={output.studyguide} />
                ) : (
                    <NoContentMessage />
                )
            case 'timeline':
                return output.timeline ? (
                    <TimelineViewer data={output.timeline} />
                ) : (
                    <NoContentMessage />
                )
            case 'mind_map':
                return output.mindmap ? (
                    <MindMapViewer data={output.mindmap} />
                ) : (
                    <NoContentMessage />
                )
            case 'data_table':
                return output.datatable ? (
                    <DataTableViewer data={output.datatable} />
                ) : (
                    <NoContentMessage />
                )
            case 'audio_overview':
            case 'video_overview':
                return output.audiooverview ? (
                    <AudioVideoViewer
                        data={output.audiooverview}
                        s3url={output.s3url}
                        contenttype={
                            output.contenttype as
                                | 'audio_overview'
                                | 'video_overview'
                        }
                        onDownload={handleDownload}
                    />
                ) : (
                    <NoContentMessage />
                )
            case 'report':
                return <ReportViewer s3url={output.s3url} />
            default:
                return <NoContentMessage />
        }
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="xl"
            showCloseButton={false}
            customHeader={
                <div
                    className={`relative overflow-hidden rounded-xl p-3 bg-linear-to-br ${colors.gradient}`}
                >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                    <div className="relative flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg text-white">
                                {icon}
                            </div>
                            <div>
                                <h4 className="font-display text-base font-semibold text-white">
                                    {output?.title ||
                                        t(
                                            'knowledgehub.contentStudio.viewContent',
                                            'View Content'
                                        )}
                                </h4>
                                <p className="text-xs text-white/80 capitalize">
                                    {output?.contenttype.replace('_', ' ')}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                        >
                            <X className="w-4 h-4 text-white" />
                        </button>
                    </div>
                </div>
            }
        >
            <Suspense fallback={<SectionLoader size="lg" padding="lg" />}>
                {renderContent()}
            </Suspense>
        </Modal>
    )
}

export default ContentViewerModal
