import { clsx } from 'clsx'
import { FileEdit, Eye } from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'

import {
    SlidePanel,
    DraggableTable,
    IconButton,
    Tooltip,
} from '@/components/ui'
import type {
    IDraggableColumn,
    IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import {
    useFormulaTemplateList,
    useApplyFormulaTemplate,
} from '@/modules/config/hooks/useFormulas'
import type {
    IFormulaTemplateItem,
    IChangeFormulaTemplatePanelProps,
} from '@/modules/config/types'
import { getSelectedConfig } from '@/store/authStore'
import { formatDisplayDate as formatDate } from '@/constants/date'
import toast from '@/utils/toast'

import { TemplateFormulasModal } from './TemplateFormulasModal'

export type { IChangeFormulaTemplatePanelProps } from '@/modules/config/types'

// ============================================================================
// Helpers (replaced by centralized formatDisplayDate from @/constants/date)
// ============================================================================

// function formatDate(dateStr: string | null): string {
//     if (!dateStr || dateStr.startsWith('0001')) return '—'
//     try {
//         return new Date(dateStr).toLocaleDateString('en-IN', {
//             day: '2-digit',
//             month: 'short',
//             year: 'numeric',
//         })
//     } catch {
//         return '—'
//     }
// }

// ============================================================================
// Component
// ============================================================================

export const ChangeFormulaTemplatePanel: React.FC<IChangeFormulaTemplatePanelProps> =
    React.memo(({ isOpen, onClose, apiParams }) => {
        const { t } = useTranslation()
        const { data: templates, isLoading } = useFormulaTemplateList(
            apiParams,
            isOpen
        )

        // Template formulas modal state
        const [selectedTemplate, setSelectedTemplate] =
            useState<IFormulaTemplateItem | null>(null)
        const [isModalOpen, setIsModalOpen] = useState(false)

        // Apply template mutation
        const applyTemplate = useApplyFormulaTemplate()

        const handleSelectTemplate = useCallback(
            (item: IFormulaTemplateItem) => {
                setSelectedTemplate(item)
                setIsModalOpen(true)
            },
            []
        )

        const handleCloseModal = useCallback(() => {
            setIsModalOpen(false)
            setSelectedTemplate(null)
        }, [])

        const handleApplyTemplate = useCallback(
            async (isformuladefined: boolean) => {
                if (!selectedTemplate) return

                try {
                    // Read formulasgroupid from selectedConfig (set by useFormulaListPage)
                    const currentConfig = getSelectedConfig()
                    await applyTemplate.mutateAsync({
                        templateId: selectedTemplate.formulasgroupid,
                        isformuladefined,
                        formulagroupid: currentConfig.formulasgroupid ?? null,
                    })
                    toast.success(
                        t(
                            'config.formula.templateApplied',
                            'Formula template applied successfully'
                        )
                    )
                    handleCloseModal()
                    onClose()
                } catch (error: unknown) {
                    const message =
                        error instanceof Error
                            ? error.message
                            : t(
                                  'common.somethingWentWrong',
                                  'Something went wrong'
                              )
                    toast.error(
                        `${t('config.formula.templateApplyFailed', 'Failed to apply template')}: ${message}`
                    )
                }
            },
            [selectedTemplate, applyTemplate, handleCloseModal, onClose, t]
        )

        const tableConfig: IDraggableTableConfig = useMemo(
            () => ({
                enableDragDrop: false,
                enableArrowReorder: false,
                enableSequenceInput: false,
                enableSearch: true,
                enableSave: false,
                enablePagination: true,
                enableExpandableRows: false,
            }),
            []
        )

        const columns: IDraggableColumn<IFormulaTemplateItem>[] = useMemo(
            () => [
                {
                    key: 'lob',
                    header: t('config.formula.lob', 'LOB'),
                    colWidth: 1,
                    render: (item) => (
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {item.lob || '—'}
                        </span>
                    ),
                },
                {
                    key: 'sublob',
                    header: t('config.formula.subLob', 'Sub LOB'),
                    colWidth: 1,
                    render: (item) => (
                        <span className="text-xs text-slate-600 dark:text-slate-300">
                            {item.sublob || '—'}
                        </span>
                    ),
                },
                {
                    key: 'calcstep',
                    header: t('config.formula.calcStep', 'Calc Step'),
                    colWidth: 1,
                    render: (item) => (
                        <code className="px-1.5 py-0.5 rounded text-[11px] font-mono bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                            {item.calcstep || '—'}
                        </code>
                    ),
                },
                {
                    key: 'totalrules',
                    header: t('config.formula.rules', 'Rules'),
                    colWidth: 1,
                    align: 'center' as const,
                    render: (item) => (
                        <span
                            className={clsx(
                                'inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold min-w-[28px] w-full text-left'
                            )}
                        >
                            {item.totalrules}
                        </span>
                    ),
                },
                {
                    key: 'updateddate',
                    header: t('config.formula.updated', 'Updated'),
                    colWidth: 1,
                    render: (item) => (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatDate(item.updateddate)}
                        </span>
                    ),
                },
                {
                    key: '_actions',
                    header: '',
                    colWidth: 0.4,
                    align: 'center' as const,
                    render: (item) => (
                        <Tooltip
                            content={t(
                                'config.formula.viewFormulas',
                                'View formulas'
                            )}
                        >
                            <IconButton
                                variant="ghost-primary"
                                size="sm"
                                icon={<Eye size={14} />}
                                onClick={() => handleSelectTemplate(item)}
                                aria-label={t(
                                    'config.formula.viewTemplateFormulas',
                                    'View template formulas'
                                )}
                            />
                        </Tooltip>
                    ),
                },
            ],
            [handleSelectTemplate, t]
        )

        const filteredTemplates = useMemo(
            () => (templates ?? []).filter((t) => !t.isdeleted),
            [templates]
        )

        return (
            <>
                <SlidePanel
                    isOpen={isOpen}
                    onClose={onClose}
                    title={t(
                        'formula.changeFormulaTemplate',
                        'New Formula - Select from templates'
                    )}
                    headerIcon={<FileEdit className="w-4 h-4" />}
                    size="wide"
                    position="right"
                    animation="slide-right"
                >
                    <div className="p-4 h-full flex flex-col">
                        {isLoading ? (
                            <SectionLoader size="md" padding="lg" />
                        ) : filteredTemplates.length === 0 ? (
                            <div className="flex-1 flex items-center justify-center">
                                <div className="text-center">
                                    <FileEdit className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'config.formula.noFormulaTemplatesFound',
                                            'No formula templates found'
                                        )}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <DraggableTable<IFormulaTemplateItem>
                                data={filteredTemplates}
                                onReorder={() => {}}
                                columns={columns}
                                keyExtractor={(item) => item.formulasgroupid}
                                config={tableConfig}
                                stickyHeader
                                emptyMessage={t(
                                    'config.formula.noTemplatesFound',
                                    'No templates found'
                                )}
                            />
                        )}
                    </div>
                </SlidePanel>

                <TemplateFormulasModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    template={selectedTemplate}
                    apiParams={apiParams}
                    onApplyTemplate={handleApplyTemplate}
                    isSaving={applyTemplate.isPending}
                />
            </>
        )
    })

ChangeFormulaTemplatePanel.displayName = 'ChangeFormulaTemplatePanel'
