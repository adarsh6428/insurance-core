import { KeyRound, Plus, Save, Trash2 } from 'lucide-react'
import React, { useMemo } from 'react'

import { Button, IconButton } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import {
    PanelFooterActions,
    type IPanelFooterAction,
} from '@/components/ui/PanelFooterActions'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import type { IDefineKeysPanelProps } from '../../types/Source/sourceComponent.types'

export const DefineKeysPanel: React.FC<IDefineKeysPanelProps> = ({
    isOpen,
    onClose,
    sourceName,
    keyRows,
    keyRowErrors,
    addKeyRow,
    updateKeyRow,
    removeKeyRow,
    onSave,
    isSavingKeys,
    isLoadingKeys,
    comparorOptions,
    isLoadingComparor,
    keywordOptions,
}) => {
    const { t } = useTranslation()

    const footerActions = useMemo<IPanelFooterAction[]>(
        () => [
            {
                key: 'cancel',
                label: t('common.cancel', 'Cancel'),
                onClick: onClose,
                variant: 'outline',
                disabled: isSavingKeys,
            },
            {
                key: 'save',
                label: t('config.source.saveKeys', 'Save & Generate Keys'),
                onClick: onSave,
                variant: 'primary',
                icon: <Save className="w-4 h-4" />,
                loading: isSavingKeys,
            },
        ],
        [t, onClose, onSave, isSavingKeys]
    )

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t('config.source.defineKeys', 'Define Keys')}
            subtitle={sourceName || ''}
            headerIcon={<KeyRound className="w-5 h-5" />}
            position="right"
            size="lg"
            closeOnBackdropClick
            closeOnEscape
            footer={<PanelFooterActions actions={footerActions} />}
        >
            <div className="p-5">
                {isLoadingKeys ? (
                    <SectionLoader size="sm" padding="lg" />
                ) : (
                    <>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                            {t(
                                'config.source.defineKeysDesc',
                                'Define the key dimensions for this source. Sub-sources will be created based on these keys.'
                            )}
                        </p>

                        <div className="space-y-2.5">
                            {keyRows.map((row, index) => {
                                const rowError = keyRowErrors[index]
                                const hasLabel = index === 0
                                return (
                                    <div
                                        key={index}
                                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 px-3 py-2.5"
                                    >
                                        {hasLabel && (
                                            <div className="flex items-center gap-2 mb-1">
                                                <div className="w-[50%] min-w-0">
                                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        {t(
                                                            'config.source.keyword',
                                                            'Keyword'
                                                        )}
                                                        <span className="text-rose-500 ml-0.5">
                                                            *
                                                        </span>
                                                    </span>
                                                </div>
                                                <div className="w-[50%] min-w-0">
                                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        {t(
                                                            'config.source.comparisonOperator',
                                                            'Comparison Operator'
                                                        )}
                                                        <span className="text-rose-500 ml-0.5">
                                                            *
                                                        </span>
                                                    </span>
                                                </div>
                                                <div className="w-7 shrink-0" />
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <div className="w-[50%] min-w-0">
                                                <Select
                                                    value={row.keyword}
                                                    onChange={(val) =>
                                                        updateKeyRow(
                                                            index,
                                                            'keyword',
                                                            String(val ?? '')
                                                        )
                                                    }
                                                    options={keywordOptions}
                                                    placeholder={t(
                                                        'config.source.selectKeyword',
                                                        'Select Keyword'
                                                    )}
                                                    error={rowError?.keyword}
                                                    errorClassName="text-xs text-rose-500 dark:text-rose-400 flex items-center gap-1"
                                                    searchable
                                                    size="sm"
                                                />
                                            </div>
                                            <div className="w-[50%] min-w-0">
                                                <Select
                                                    value={row.comparor}
                                                    onChange={(val) =>
                                                        updateKeyRow(
                                                            index,
                                                            'comparor',
                                                            String(val ?? '')
                                                        )
                                                    }
                                                    options={comparorOptions}
                                                    placeholder={
                                                        isLoadingComparor
                                                            ? t(
                                                                  'common.loading',
                                                                  'Loading...'
                                                              )
                                                            : t(
                                                                  'config.source.selectComparor',
                                                                  'Select'
                                                              )
                                                    }
                                                    error={rowError?.comparor}
                                                    errorClassName="text-xs text-rose-500 dark:text-rose-400 flex items-center gap-1"
                                                    disabled={isLoadingComparor}
                                                    dropdownWidth="auto"
                                                    minWidth={220}
                                                    size="sm"
                                                />
                                            </div>
                                            {keyRows.length > 1 && (
                                                <IconButton
                                                    icon={
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    }
                                                    size="xs"
                                                    onClick={() =>
                                                        removeKeyRow(index)
                                                    }
                                                    aria-label={t(
                                                        'common.delete',
                                                        'Delete'
                                                    )}
                                                    className="text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 dark:text-slate-600 dark:hover:text-red-400 shrink-0"
                                                />
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={addKeyRow}
                            className="mt-3 w-full border-dashed! justify-center"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            {t('config.source.addKey', 'Add Key')}
                        </Button>
                    </>
                )}
            </div>
        </SlidePanel>
    )
}
