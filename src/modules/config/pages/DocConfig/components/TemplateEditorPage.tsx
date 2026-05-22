/**
 * TemplateEditorPage
 * Full DCTE implementation — HTML template editor with code editor, CSS sidebar, preview.
 */

import { useMemo } from 'react'
import {
    ChevronLeft,
    Save,
    Paintbrush,
    Eye,
    Loader2,
    Code2,
} from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { CodeEditor } from '@/components/ui/CodeEditor/CodeEditor'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useTemplateEditor } from '../hooks/useTemplateEditor'
import { CssEditorSidebar, PreviewModal } from './'

export function TemplateEditorPage() {
    const { t } = useTranslation()

    const {
        docName,
        configdoctype,
        sectionQuery,
        htmlContent,
        setHtmlContent,
        cssQuery,
        cssEditorOpen,
        setCssEditorOpen,
        previewOpen,
        setPreviewOpen,
        previewQuery,
        handleSaveHtml,
        isSavingHtml,
        handleSaveCss,
        isSavingCss,
        handleBack,
    } = useTemplateEditor()

    const sectionName = sectionQuery.data?.sectionname || ''

    const headerActions: ListingAction[] = useMemo(
        () => [
            {
                key: 'back',
                label: t('common.back', 'Back'),
                icon: <ChevronLeft className="w-4 h-4" />,
                onClick: handleBack,
                variant: 'outline' as const,
            },
            {
                key: 'css',
                label: t('config.docConfig.editStyling', 'Edit Styling'),
                icon: <Paintbrush className="w-4 h-4" />,
                onClick: () => setCssEditorOpen(true),
                variant: 'outline' as const,
            },
            {
                key: 'preview',
                label: t('config.docConfig.preview', 'Preview'),
                icon: <Eye className="w-4 h-4" />,
                onClick: () => setPreviewOpen(true),
                variant: 'outline' as const,
            },
            {
                key: 'save',
                label: t('config.docConfig.saveTemplate', 'Save & Close'),
                icon: isSavingHtml ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                    <Save className="w-4 h-4" />
                ),
                onClick: handleSaveHtml,
                variant: 'primary' as const,
            },
        ],
        [
            t,
            handleBack,
            setCssEditorOpen,
            setPreviewOpen,
            handleSaveHtml,
            isSavingHtml,
        ]
    )

    return (
        <div className="space-y-0">
            <ListingHeader
                title={
                    sectionName ||
                    t('config.docConfig.templateEditor', 'Template Editor')
                }
                subtitle={`${docName} — ${configdoctype || ''}`}
                icon={Code2}
                actions={headerActions}
                hiddenControls={['search', 'filter', 'sort']}
            />

            {/* Editor */}
            <div className="bg-white dark:bg-slate-800">
                {sectionQuery.isLoading ? (
                    <SectionLoader />
                ) : (
                    <div className="p-4">
                        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                            <CodeEditor
                                value={htmlContent}
                                onChange={setHtmlContent}
                                language="html"
                                size="xl"
                                lineNumbers
                                placeholder="<!-- Enter HTML template content here -->"
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* CSS Editor Sidebar */}
            <CssEditorSidebar
                isOpen={cssEditorOpen}
                onClose={() => setCssEditorOpen(false)}
                initialCss={cssQuery.data?.css || ''}
                configdoctype={configdoctype}
                onSave={handleSaveCss}
                isSaving={isSavingCss}
                isLoading={cssQuery.isLoading}
            />

            {/* Preview Modal */}
            <PreviewModal
                isOpen={previewOpen}
                onClose={() => setPreviewOpen(false)}
                docName={docName}
                previewData={previewQuery.data ? [previewQuery.data] : null}
                cssStyle={cssQuery.data?.css || null}
                isLoading={previewQuery.isLoading}
            />
        </div>
    )
}
