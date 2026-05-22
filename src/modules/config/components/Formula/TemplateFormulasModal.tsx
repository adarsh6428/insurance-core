import { clsx } from 'clsx'
import { Layers, FilePlus2, Copy, Info, X, Hash } from 'lucide-react'
import React, { useMemo, useCallback, useState } from 'react'

import {
    Modal,
    DraggableTable,
    Button,
    IconButton,
    Tooltip,
} from '@/components/ui'
import type {
    IDraggableColumn,
    IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useFormulasByGroup } from '@/modules/config/hooks/useFormulas'
import type {
    ITemplateFormulaItem,
    ITemplateFormulasModalProps,
} from '@/modules/config/types'

export type { ITemplateFormulasModalProps } from '@/modules/config/types'

// ============================================================================
// Helpers
// ============================================================================

const DATA_TYPE_COLORS: Record<string, string> = {
    Decimal:
        'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800',
    Integer:
        'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800',
    String: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
    Boolean:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800',
}

// ============================================================================
// Component
// ============================================================================

export const TemplateFormulasModal: React.FC<ITemplateFormulasModalProps> =
    React.memo(
        ({
            isOpen,
            onClose,
            template,
            apiParams,
            onApplyTemplate,
            isSaving,
        }) => {
            const { t } = useTranslation()
            const { data: formulas, isLoading } = useFormulasByGroup(
                apiParams,
                template?.formulasgroupid ?? null,
                isOpen && !!template
            )

            const [expandedId, setExpandedId] = useState<string | null>(null)

            const tableConfig: IDraggableTableConfig = useMemo(
                () => ({
                    enableDragDrop: false,
                    enableArrowReorder: false,
                    enableSequenceInput: false,
                    enableSearch: false,
                    enableSave: false,
                    enablePagination: true,
                    enableExpandableRows: false,
                }),
                []
            )

            const columns: IDraggableColumn<ITemplateFormulaItem>[] = useMemo(
                () => [
                    {
                        key: 'formulakeyword',
                        header: t('config.formula.keyword', 'Keyword'),
                        width: '200px',
                        render: (item) => (
                            <code className="px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600">
                                {item.formulakeyword}
                            </code>
                        ),
                    },
                    {
                        key: 'formulasetup',
                        header: t('config.formula.formula', 'Formula'),
                        width: '1fr',
                        render: (item) => (
                            <span
                                className="text-xs text-slate-600 dark:text-slate-300 truncate font-mono block"
                                title={item.formulasetup}
                            >
                                {item.formulasetup || (
                                    <span className="text-slate-400 italic font-sans">
                                        {t(
                                            'config.formula.notDefined',
                                            'Not defined'
                                        )}
                                    </span>
                                )}
                            </span>
                        ),
                    },
                    {
                        key: '_info',
                        header: '',
                        width: '40px',
                        align: 'center' as const,
                        render: (item) => {
                            const isExpanded =
                                expandedId === item.calculationformulaid
                            return (
                                <div className="relative">
                                    <Tooltip
                                        content={t(
                                            'config.formula.viewDetails',
                                            'View details'
                                        )}
                                    >
                                        <IconButton
                                            variant="ghost"
                                            size="xs"
                                            icon={<Info size={14} />}
                                            onClick={() =>
                                                setExpandedId(
                                                    isExpanded
                                                        ? null
                                                        : item.calculationformulaid
                                                )
                                            }
                                            aria-label={t(
                                                'config.formula.viewDetails',
                                                'View details'
                                            )}
                                            className={clsx(
                                                isExpanded
                                                    ? '!text-primary-600 dark:!text-primary-400'
                                                    : '!text-slate-400 dark:!text-slate-500'
                                            )}
                                        />
                                    </Tooltip>
                                    {isExpanded ? (
                                        <div
                                            className={clsx(
                                                'absolute right-0 top-full mt-1 z-50 w-[280px]',
                                                'bg-white dark:bg-slate-800 rounded-xl shadow-xl',
                                                'border border-slate-200 dark:border-slate-700',
                                                'p-3 space-y-2'
                                            )}
                                        >
                                            <div className="flex items-center justify-between">
                                                <code className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                                                    {item.formulakeyword}
                                                </code>
                                                <IconButton
                                                    variant="ghost"
                                                    size="xs"
                                                    icon={<X size={12} />}
                                                    onClick={() =>
                                                        setExpandedId(null)
                                                    }
                                                    aria-label="Close"
                                                    className="!text-slate-400"
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                                {[
                                                    {
                                                        label: t(
                                                            'config.formula.sequence',
                                                            'Sequence'
                                                        ),
                                                        value: item.execsequence,
                                                    },
                                                    {
                                                        label: t(
                                                            'config.formula.dataType',
                                                            'Data Type'
                                                        ),
                                                        value: item.datatype,
                                                        badge: true,
                                                    },
                                                    {
                                                        label: t(
                                                            'config.formula.output',
                                                            'Output'
                                                        ),
                                                        value: item.isoutput
                                                            ? 'Yes'
                                                            : 'No',
                                                    },
                                                    {
                                                        label: t(
                                                            'config.formula.formulaType',
                                                            'Formula Type'
                                                        ),
                                                        value:
                                                            item.formulatype ||
                                                            '—',
                                                    },
                                                    {
                                                        label: t(
                                                            'config.formula.display',
                                                            'Display'
                                                        ),
                                                        value:
                                                            item.sumoryearned ||
                                                            '—',
                                                    },
                                                    {
                                                        label: t(
                                                            'config.formula.loop',
                                                            'Loop'
                                                        ),
                                                        value: item.outputloop
                                                            ? 'Yes'
                                                            : 'No',
                                                    },
                                                ].map((d) => (
                                                    <div key={d.label}>
                                                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider">
                                                            {d.label}
                                                        </span>
                                                        <div className="mt-0.5">
                                                            {d.badge ? (
                                                                <span
                                                                    className={clsx(
                                                                        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border',
                                                                        DATA_TYPE_COLORS[
                                                                            String(
                                                                                d.value
                                                                            )
                                                                        ] ||
                                                                            'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-600'
                                                                    )}
                                                                >
                                                                    <Hash className="w-2.5 h-2.5" />
                                                                    {String(
                                                                        d.value
                                                                    )}
                                                                </span>
                                                            ) : (
                                                                <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                                                                    {String(
                                                                        d.value
                                                                    )}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            {item.formulasetup ? (
                                                <div className="pt-1.5 border-t border-slate-100 dark:border-slate-700">
                                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider">
                                                        {t(
                                                            'config.formula.formula',
                                                            'Formula'
                                                        )}
                                                    </span>
                                                    <div className="mt-1 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                                        <code className="text-[11px] font-mono text-slate-600 dark:text-slate-300 break-all">
                                                            {item.formulasetup}
                                                        </code>
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>
                                    ) : null}
                                </div>
                            )
                        },
                    },
                ],
                [t, expandedId]
            )

            const filteredFormulas = useMemo(
                () =>
                    (formulas ?? []).filter(
                        (f) => !f.isdeleted
                        // && f.iseditable !== false
                    ),
                [formulas]
            )

            const handleMakeChanges = useCallback(() => {
                onApplyTemplate(true)
            }, [onApplyTemplate])

            const handleSameChanges = useCallback(() => {
                onApplyTemplate(false)
            }, [onApplyTemplate])

            const footer = (
                <div className="flex items-center justify-between w-full">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {filteredFormulas.length}{' '}
                        {filteredFormulas.length === 1
                            ? t('config.formula.formula', 'formula')
                            : t('config.formula.formulas', 'formulas')}
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleMakeChanges}
                            disabled={isLoading || isSaving}
                            loading={isSaving}
                            icon={<FilePlus2 className="w-3.5 h-3.5" />}
                        >
                            {t('formula.makeChanges', 'Make Changes')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleSameChanges}
                            disabled={isLoading || isSaving}
                            loading={isSaving}
                            icon={<Copy className="w-3.5 h-3.5" />}
                        >
                            {t('formula.sameChanges', 'Same Changes')}
                        </Button>
                    </div>
                </div>
            )

            return (
                <Modal
                    isOpen={isOpen}
                    onClose={onClose}
                    title={t('formula.templateFormulas', 'Template Formulas')}
                    subtitle={
                        template
                            ? `${t('config.formula.group', 'Group')}: ${template.formulasgroupid}`
                            : undefined
                    }
                    icon={<Layers className="w-5 h-5" />}
                    size="full"
                    footer={footer}
                    stickyFooter
                >
                    <div className="p-4 flex flex-col min-h-[300px]">
                        {isLoading ? (
                            <SectionLoader size="md" padding="lg" />
                        ) : filteredFormulas.length === 0 ? (
                            <div className="flex-1 flex items-center justify-center">
                                <div className="text-center">
                                    <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'formula.noTemplateFormulas',
                                            'No formulas found in this template'
                                        )}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <DraggableTable<ITemplateFormulaItem>
                                data={filteredFormulas}
                                onReorder={() => {}}
                                columns={columns}
                                keyExtractor={(item) =>
                                    item.calculationformulaid
                                }
                                config={tableConfig}
                                stickyHeader
                                emptyMessage={t(
                                    'config.formula.noFormulasFound',
                                    'No formulas found'
                                )}
                            />
                        )}
                    </div>
                </Modal>
            )
        }
    )

TemplateFormulasModal.displayName = 'TemplateFormulasModal'
