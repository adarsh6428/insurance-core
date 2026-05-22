/**
 * SourcePreviewDrawer - Side drawer to preview source unit without leaving chat
 * Features: Unit summary, content preview, quick actions (View Full, Generate, Ask)
 */
import React, { useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import {
    X,
    BookOpen,
    FileText,
    Tag,
    Calendar,
    Sparkles,
    MessageSquare,
    ChevronRight,
    Copy,
    CheckCircle2,
    Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui'
import { useKnowledgeUnit } from '@/modules/knowledgebot/hooks'
import { encryptForUrl } from '@/hooks/useSecureUrl'
import { toast } from '@/utils/toast'
import type { SourceReference } from '@/modules/knowledgebot/types'

interface SourcePreviewDrawerProps {
    /** Whether the drawer is open */
    isOpen: boolean
    /** Callback to close the drawer */
    onClose: () => void
    /** Source reference to preview */
    source: SourceReference | null
    /** Callback when "Ask about this" is clicked */
    onAskAbout?: (unitId: number, unitTitle: string) => void
    /** Callback when "Generate" is clicked */
    onGenerate?: (unitId: number) => void
}

export const SourcePreviewDrawer: React.FC<SourcePreviewDrawerProps> = ({
    isOpen,
    onClose,
    source,
    onAskAbout,
    onGenerate,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    // Fetch full unit data
    const { data: unit, isLoading } = useKnowledgeUnit(
        source?.knowledgeunitid || 0,
        undefined,
        isOpen && !!source?.knowledgeunitid
    )

    // Close on escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }

        if (isOpen) {
            document.addEventListener('keydown', handleEscape)
            // Prevent body scroll
            document.body.style.overflow = 'hidden'
        }

        return () => {
            document.removeEventListener('keydown', handleEscape)
            document.body.style.overflow = ''
        }
    }, [isOpen, onClose])

    // Navigate to full unit detail
    const handleViewFull = useCallback(async () => {
        if (!source?.knowledgeunitid) return
        const encryptedId = await encryptForUrl(source.knowledgeunitid)
        navigate(`/knowledgehub/units/${encodeURIComponent(encryptedId)}`)
        onClose()
    }, [source?.knowledgeunitid, navigate, onClose])

    // Copy content to clipboard
    const handleCopy = useCallback(
        async (text: string, label: string) => {
            try {
                await navigator.clipboard.writeText(text)
                toast.success(t('common.copied', '{{label}} copied', { label }))
            } catch {
                toast.error(t('common.copyFailed', 'Failed to copy'))
            }
        },
        [t]
    )

    // Handle ask about
    const handleAskAbout = useCallback(() => {
        if (unit && onAskAbout) {
            onAskAbout(unit.id, unit.title)
            onClose()
        }
    }, [unit, onAskAbout, onClose])

    // Handle generate
    const handleGenerate = useCallback(() => {
        if (unit && onGenerate) {
            onGenerate(unit.id)
            onClose()
        } else if (unit) {
            const params = new URLSearchParams()
            params.set('unitIds', String(unit.id))
            navigate(`/knowledgehub/content-studio?${params.toString()}`)
            onClose()
        }
    }, [unit, onGenerate, navigate, onClose])

    if (!isOpen) return null

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
        >
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/30 backdrop-blur-xs animate-fade-in"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Drawer Panel */}
            <div className="relative w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl animate-slide-in-right flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-linear-to-r from-violet-500/5 to-purple-500/5 dark:from-violet-500/10 dark:to-purple-500/10">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-linear-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
                            <BookOpen className="w-4 h-4 text-white" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                                {source?.title ||
                                    t(
                                        'knowledgehub.preview.title',
                                        'Source Preview'
                                    )}
                            </h2>
                            {source?.similarity !== undefined && (
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {Math.round(source.similarity * 100)}%{' '}
                                    {t('knowledgehub.chat.match', 'match')}
                                </p>
                            )}
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClose}
                        aria-label={t('common.close', 'Close')}
                        icon={<X className="w-4 h-4" />}
                    />
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto">
                    {isLoading ? (
                        <SectionLoader size="lg" padding="lg" />
                    ) : !unit ? (
                        <div className="flex flex-col items-center justify-center h-full text-center p-6">
                            <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.preview.notFound',
                                    'Source not found'
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="p-4 space-y-4">
                            {/* Meta Info */}
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                {/* Status Badge */}
                                <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                                        unit.status === 'verified'
                                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                            : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                                    }`}
                                >
                                    {unit.status === 'verified' ? (
                                        <CheckCircle2 className="w-3 h-3" />
                                    ) : (
                                        <Clock className="w-3 h-3" />
                                    )}
                                    {unit.status}
                                </span>

                                {/* Category */}
                                {unit.categorycode && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                        <Tag className="w-3 h-3" />
                                        {unit.categorycode}
                                    </span>
                                )}

                                {/* Source Type */}
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400">
                                    <FileText className="w-3 h-3" />
                                    {unit.sourcetype}
                                </span>
                            </div>

                            {/* Summary */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'knowledgehub.preview.summary',
                                            'Summary'
                                        )}
                                    </h3>
                                    <button
                                        onClick={() =>
                                            handleCopy(
                                                unit.summary,
                                                t(
                                                    'knowledgehub.preview.summary',
                                                    'Summary'
                                                )
                                            )
                                        }
                                        aria-label={t('common.copy', 'Copy')}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        <Copy className="w-4 h-4" />
                                    </button>
                                </div>
                                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                    {unit.summary ||
                                        t(
                                            'knowledgehub.preview.noSummary',
                                            'No summary available'
                                        )}
                                </p>
                            </div>

                            {/* Content Preview */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'knowledgehub.preview.content',
                                            'Content Preview'
                                        )}
                                    </h3>
                                    <button
                                        onClick={() =>
                                            handleCopy(
                                                unit.content,
                                                t(
                                                    'knowledgehub.preview.content',
                                                    'Content'
                                                )
                                            )
                                        }
                                        aria-label={t('common.copy', 'Copy')}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        <Copy className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 max-h-48 overflow-y-auto">
                                    <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                                        {unit.content.length > 500
                                            ? unit.content.slice(0, 500) + '...'
                                            : unit.content}
                                    </p>
                                </div>
                            </div>

                            {/* Tags & Keywords */}
                            {((unit.tags && unit.tags.length > 0) ||
                                (unit.keywords &&
                                    unit.keywords.length > 0)) && (
                                <div className="space-y-2">
                                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'knowledgehub.preview.tagsKeywords',
                                            'Tags & Keywords'
                                        )}
                                    </h3>
                                    <div className="flex flex-wrap gap-1.5">
                                        {unit.tags?.map((tag, idx) => (
                                            <span
                                                key={`tag-${idx}`}
                                                className="px-2 py-0.5 rounded text-xs bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                        {unit.keywords?.map((kw, idx) => (
                                            <span
                                                key={`kw-${idx}`}
                                                className="px-2 py-0.5 rounded text-xs bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400"
                                            >
                                                {kw}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Related Questions */}
                            {unit.questions && unit.questions.length > 0 && (
                                <div className="space-y-2">
                                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'knowledgehub.preview.questions',
                                            'Related Questions'
                                        )}
                                    </h3>
                                    <ul className="space-y-1">
                                        {unit.questions
                                            .slice(0, 3)
                                            .map((q, idx) => (
                                                <li
                                                    key={idx}
                                                    className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400"
                                                >
                                                    <span className="text-violet-500 mt-0.5">
                                                        •
                                                    </span>
                                                    <span>{q}</span>
                                                </li>
                                            ))}
                                    </ul>
                                </div>
                            )}

                            {/* Confidence Score */}
                            <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-amber-500" />
                                    <span className="text-xs text-slate-600 dark:text-slate-400">
                                        {t(
                                            'knowledgehub.preview.confidence',
                                            'Confidence Score'
                                        )}
                                    </span>
                                </div>
                                <span
                                    className={`text-sm font-bold ${
                                        (unit.confidencescore || 0) >= 0.8
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : (unit.confidencescore || 0) >= 0.5
                                              ? 'text-amber-600 dark:text-amber-400'
                                              : 'text-rose-600 dark:text-rose-400'
                                    }`}
                                >
                                    {Math.round(
                                        (unit.confidencescore || 0) * 100
                                    )}
                                    %
                                </span>
                            </div>

                            {/* Date Info */}
                            {unit.addeddate && (
                                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span>
                                        {t(
                                            'knowledgehub.preview.added',
                                            'Added'
                                        )}{' '}
                                        {new Date(
                                            unit.addeddate
                                        ).toLocaleDateString('en-IN', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                {unit && (
                    <div className="shrink-0 p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 space-y-2">
                        {/* Primary Actions */}
                        <div className="flex gap-2">
                            <Button
                                variant="primary"
                                size="sm"
                                fullWidth
                                onClick={handleAskAbout}
                                icon={<MessageSquare className="w-4 h-4" />}
                                className="bg-linear-to-br from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                            >
                                {t(
                                    'knowledgehub.preview.askAbout',
                                    'Ask about this'
                                )}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                fullWidth
                                onClick={handleGenerate}
                                icon={<Sparkles className="w-4 h-4" />}
                            >
                                {t('knowledgehub.preview.generate', 'Generate')}
                            </Button>
                        </div>

                        {/* View Full Button */}
                        <Button
                            variant="ghost"
                            size="sm"
                            fullWidth
                            onClick={handleViewFull}
                            className="text-slate-600 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400"
                        >
                            <span>
                                {t(
                                    'knowledgehub.preview.viewFull',
                                    'View full details'
                                )}
                            </span>
                            <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                    </div>
                )}
            </div>

            <style>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.2s ease-out;
        }
      `}</style>
        </div>,
        document.body
    )
}

export default SourcePreviewDrawer
