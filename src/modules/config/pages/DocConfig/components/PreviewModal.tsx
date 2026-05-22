/**
 * PreviewModal
 * Full DCDP implementation — document preview with CSS isolation via iframe srcdoc.
 * Matches DB: GDCCS (fetch CSS) + GDCTP (fetch HTML) → render combined in preview.
 */

import { useMemo } from 'react'
import { Eye } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import type { IPreviewModalProps } from '../types'

export function PreviewModal({
    isOpen,
    onClose,
    docName,
    previewData,
    cssStyle,
    isLoading,
}: IPreviewModalProps) {
    const { t } = useTranslation()

    const htmlContent = useMemo(() => {
        if (!previewData) return ''
        return previewData
            .filter((s) => s.htmlcontains)
            .sort((a, b) => (a.sequenceno ?? 0) - (b.sequenceno ?? 0))
            .map((s) => s.htmlcontains)
            .join('\n')
    }, [previewData])

    // Build full HTML document for iframe srcdoc (CSS isolation)
    const srcdoc = useMemo(() => {
        if (!htmlContent) return ''
        return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; margin: 0; color: #1e293b; }
        ${cssStyle || ''}
    </style>
</head>
<body>
    ${htmlContent}
</body>
</html>`
    }, [htmlContent, cssStyle])

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                t('config.docConfig.preview', 'Preview') +
                (docName ? ` — ${docName}` : '')
            }
            icon={<Eye className="w-5 h-5 text-primary-500" />}
            size="3xl"
        >
            {isLoading ? (
                <SectionLoader />
            ) : !htmlContent ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                    <Eye className="w-10 h-10 mb-2 opacity-40" />
                    <p className="text-sm">
                        {t(
                            'config.docConfig.noPreview',
                            'No preview content available'
                        )}
                    </p>
                </div>
            ) : (
                <div className="p-4">
                    <iframe
                        srcDoc={srcdoc}
                        title={docName || 'Document Preview'}
                        className="w-full min-h-125 h-[70vh] border border-slate-200 dark:border-slate-700 rounded-lg bg-white"
                        sandbox="allow-same-origin"
                    />
                </div>
            )}
        </Modal>
    )
}
