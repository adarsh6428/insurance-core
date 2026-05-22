/**
 * TemplateSelectionPage
 * Full DCST implementation — template browser with preview and selection.
 * Accessed after Save & Next (SINGLE) or from section edit.
 */

import { useMemo } from 'react'
import {
    FileText,
    ChevronLeft,
    Eye,
    ArrowRight,
    Check,
    FileCode,
    Layout,
} from 'lucide-react'
import { clsx } from 'clsx'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useTemplateSelection } from '../hooks/useTemplateSelection'
import type { IDocConfigTemplate, IPreviewResponse } from '../types'

// ============================================================================
// Template Card
// ============================================================================

function TemplateCard({
    template,
    isSelected,
    onSelect,
    onPreview,
}: {
    template: IDocConfigTemplate
    isSelected: boolean
    onSelect: () => void
    onPreview: () => void
}) {
    return (
        <div
            className={clsx(
                'relative rounded-xl border-2 p-4 transition-all duration-200 cursor-pointer group',
                'hover:shadow-lg focus:outline-none',
                isSelected
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 shadow-md'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-primary-300'
            )}
            onClick={onSelect}
        >
            {isSelected ? (
                <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center shadow">
                    <Check className="w-3.5 h-3.5 text-white" />
                </div>
            ) : null}

            <div className="flex items-center justify-center h-24 mb-3 bg-slate-100 dark:bg-slate-700/50 rounded-lg">
                <FileCode className="w-8 h-8 text-slate-400" />
            </div>

            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                {template.referredtemplate ||
                    template.configdocmappingcode ||
                    `Template ${template.id}`}
            </p>

            {template.configdoctype ? (
                <p className="text-xs text-slate-400 mt-1 truncate">
                    {template.configdoctype}
                </p>
            ) : null}

            <div className="mt-3 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                        e.stopPropagation()
                        onPreview()
                    }}
                >
                    <Eye className="w-3.5 h-3.5 mr-1" />
                    Preview
                </Button>
            </div>
        </div>
    )
}

// ============================================================================
// Preview Modal
// ============================================================================

function TemplatePreviewModal({
    isOpen,
    onClose,
    template,
    previewData,
    isLoading,
}: {
    isOpen: boolean
    onClose: () => void
    template: IDocConfigTemplate | null
    previewData: IPreviewResponse | null
    isLoading: boolean
}) {
    const { t } = useTranslation()

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.docConfig.templatePreview', 'Template Preview')}
            icon={<Eye className="w-5 h-5 text-primary-500" />}
            size="2xl"
        >
            {isLoading ? (
                <SectionLoader />
            ) : !previewData?.htmlcontains ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                    <Layout className="w-10 h-10 mb-2 opacity-40" />
                    <p className="text-sm">
                        {t(
                            'config.docConfig.noPreview',
                            'No preview available'
                        )}
                    </p>
                </div>
            ) : (
                <div className="p-4">
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white p-6 min-h-[300px] prose prose-sm max-w-none">
                        {previewData.cssstyle ? (
                            <style>{previewData.cssstyle}</style>
                        ) : null}
                        <div
                            dangerouslySetInnerHTML={{
                                __html: previewData.htmlcontains,
                            }}
                        />
                    </div>
                </div>
            )}
        </Modal>
    )
}

// ============================================================================
// Main Page
// ============================================================================

export function TemplateSelectionPage() {
    const { t } = useTranslation()

    const {
        docName,
        isDocTypeLevel,
        templates,
        isLoading,
        selectedTemplateId,
        setSelectedTemplateId,
        skipTemplate,
        setSkipTemplate,
        previewOpen,
        setPreviewOpen,
        previewTemplate,
        previewQuery,
        handlePreview,
        handleSubmitAndNext,
        isSaving,
        handleBack,
    } = useTemplateSelection()

    const headerActions: ListingAction[] = useMemo(
        () => [
            {
                key: 'back',
                label: t('common.back', 'Back'),
                icon: <ChevronLeft className="w-4 h-4" />,
                onClick: handleBack,
                variant: 'outline' as const,
            },
        ],
        [t, handleBack]
    )

    return (
        <div className="space-y-0">
            <ListingHeader
                title={t('config.docConfig.selectTemplate', 'Select Template')}
                subtitle={`${docName} — ${isDocTypeLevel ? t('config.docConfig.docTypeTemplate', 'Document type template') : t('config.docConfig.sectionTemplate', 'Section template')}`}
                icon={FileText}
                actions={headerActions}
                hiddenControls={['search', 'filter', 'sort']}
            />

            <div className="bg-white dark:bg-slate-800 p-6">
                {/* Skip checkbox */}
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-200 dark:border-slate-700">
                    <div>
                        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t('config.docConfig.templates', 'Templates')}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {t(
                                'config.docConfig.selectTemplateDesc',
                                'Choose a template to start with, or skip to create from scratch.'
                            )}
                        </p>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={skipTemplate}
                            onChange={(e) => {
                                setSkipTemplate(e.target.checked)
                                if (e.target.checked)
                                    setSelectedTemplateId(null)
                            }}
                            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                        />
                        {t(
                            'config.docConfig.skipTemplates',
                            'Skip Templates & Start from Scratch'
                        )}
                    </label>
                </div>

                {/* Template grid */}
                {!skipTemplate ? (
                    isLoading ? (
                        <SectionLoader />
                    ) : templates.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                            <Layout className="w-12 h-12 mb-3 opacity-40" />
                            <p className="text-sm">
                                {t(
                                    'config.docConfig.noTemplates',
                                    'No templates available'
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                            {templates.map((tpl) => (
                                <TemplateCard
                                    key={tpl.id}
                                    template={tpl}
                                    isSelected={selectedTemplateId === tpl.id}
                                    onSelect={() =>
                                        setSelectedTemplateId(
                                            selectedTemplateId === tpl.id
                                                ? null
                                                : tpl.id
                                        )
                                    }
                                    onPreview={() => handlePreview(tpl)}
                                />
                            ))}
                        </div>
                    )
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                        <FileCode className="w-10 h-10 mb-2 opacity-40" />
                        <p className="text-sm font-medium">
                            {t(
                                'config.docConfig.startFromScratch',
                                'Starting from scratch'
                            )}
                        </p>
                        <p className="text-xs mt-1">
                            {t(
                                'config.docConfig.startFromScratchDesc',
                                'You can build your template in the editor.'
                            )}
                        </p>
                    </div>
                )}

                {/* Submit bar */}
                <div className="flex items-center justify-end mt-8 pt-4 border-t border-slate-200 dark:border-slate-700">
                    <Button
                        variant="primary"
                        onClick={handleSubmitAndNext}
                        loading={isSaving}
                    >
                        {t('config.docConfig.continueSetup', 'Continue')}
                        <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                </div>
            </div>

            {/* Preview Modal */}
            <TemplatePreviewModal
                isOpen={previewOpen}
                onClose={() => setPreviewOpen(false)}
                template={previewTemplate}
                previewData={previewQuery.data || null}
                isLoading={previewQuery.isLoading}
            />
        </div>
    )
}
