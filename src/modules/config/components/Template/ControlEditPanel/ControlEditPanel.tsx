import React, { useCallback, useMemo } from 'react'
import { FormProvider, useFormContext } from 'react-hook-form'
import { ChevronRight, GitBranch } from 'lucide-react'
import { clsx } from 'clsx'

import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Select } from '@/components/ui/form-inputs/Select'
import { RHFDropdown } from '@/components/ui/form-inputs/rhf/RHFDropdown'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf/RHFTextInput'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useLanguage } from '@/context/LanguageContext'

import type { SelectValue } from '@/components/ui/form-inputs/Select'

import type { IControlEditPanelProps, IPropertyRow } from './types'
import { useControlEditPanel } from './useControlEditPanel'

// ─── Shared grid layout — ensures header + rows always align ─────────────────

const ROW_GRID = 'grid items-center gap-x-3'
const ROW_GRID_COLS = 'grid-cols-[36px_130px_1fr_70px_120px]'

// ─── Multi-select field wired to RHF (stores comma-separated string) ────────

const MultiSelectField: React.FC<{
    name: string
    options: { label: string; value: string }[]
    disabled?: boolean
}> = ({ name, options, disabled }) => {
    const { setValue, watch } = useFormContext()
    const currentVal: string = watch(name) ?? ''

    // Convert comma-separated string to array for Select multiSelect
    const selectedArray = useMemo(
        () =>
            currentVal
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean),
        [currentVal]
    )

    const handleChange = useCallback(
        (val: SelectValue | SelectValue[]) => {
            const strVal = Array.isArray(val) ? val.join(',') : String(val)
            setValue(name, strVal, { shouldDirty: true })
        },
        [name, setValue]
    )

    return (
        <Select
            value={selectedArray}
            onChange={handleChange}
            options={options}
            multiSelect
            size="sm"
            disabled={disabled}
            searchable
            placeholder="Select..."
        />
    )
}

// ─── Property Row ────────────────────────────────────────────────────────────

const PropertyRowItem: React.FC<{
    row: IPropertyRow
    index: number
    onSelectToggle: (key: string) => void
    onDependencyToggle: (key: string) => void
    onAddVariation: (key: string, label: string, referenceid: string) => void
}> = ({ row, index, onSelectToggle, onDependencyToggle, onAddVariation }) => {
    const { t } = useLanguage()

    const isSelected = row.isSelected
    const hasDependency = row.hasDependency

    // Input enabled: selected AND dependency not checked
    const isInputEnabled = isSelected && !hasDependency
    // Dependency checkbox enabled: only when selected
    const isDependencyEnabled = isSelected
    // Add Variation enabled: only when selected AND dependency checked
    const isAddVariationEnabled = isSelected && hasDependency

    return (
        <div
            className={clsx(
                ROW_GRID,
                ROW_GRID_COLS,
                'px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 transition-colors duration-100',
                isSelected
                    ? 'bg-primary-50/50 dark:bg-primary-950/20'
                    : index % 2 === 0
                      ? 'bg-white dark:bg-slate-800/30'
                      : 'bg-slate-50/70 dark:bg-slate-800/50'
            )}
        >
            {/* Select */}
            <div className="flex justify-center">
                <Checkbox
                    checked={isSelected}
                    onChange={() => onSelectToggle(row.key)}
                    size="sm"
                />
            </div>

            {/* Property Name */}
            <span
                className={clsx(
                    'font-medium truncate text-xs',
                    isSelected
                        ? 'text-primary-700 dark:text-primary-300'
                        : 'text-slate-700 dark:text-slate-300'
                )}
            >
                {t(`config.template.controlEdit.${row.key}`, row.label)}
            </span>

            {/* Property Value */}
            <div className="min-w-0">
                {row.inputType === 'multiselect' && row.options ? (
                    <MultiSelectField
                        name={row.key}
                        options={row.options}
                        disabled={!isInputEnabled}
                    />
                ) : row.inputType === 'dropdown' && row.options ? (
                    <RHFDropdown
                        name={row.key}
                        size="sm"
                        options={row.options}
                        disabled={!isInputEnabled}
                    />
                ) : (
                    <RHFTextInput
                        name={row.key}
                        size="sm"
                        disabled={!isInputEnabled}
                    />
                )}
            </div>

            {/* Dependency */}
            <div className="flex justify-center">
                <Checkbox
                    checked={hasDependency}
                    onChange={() => onDependencyToggle(row.key)}
                    disabled={!isDependencyEnabled}
                    size="sm"
                />
            </div>

            {/* Action */}
            <Button
                variant={isAddVariationEnabled ? 'outline' : 'ghost'}
                size="sm"
                disabled={!isAddVariationEnabled}
                onClick={() =>
                    onAddVariation(
                        row.key,
                        row.label,
                        row.templateproductinputuid
                    )
                }
                className={clsx(
                    'w-full',
                    isAddVariationEnabled
                        ? 'text-primary-600! dark:text-primary-400! border-primary-200! dark:border-primary-700/50! hover:bg-primary-50! dark:hover:bg-primary-900/30!'
                        : ''
                )}
            >
                <span className="inline-flex items-center gap-1 text-xs">
                    <GitBranch className="w-3 h-3" />
                    {t(
                        'config.template.controlEdit.addVariation',
                        'Add Variation'
                    )}
                    <ChevronRight className="w-3 h-3 opacity-60" />
                </span>
            </Button>
        </div>
    )
}

// ─── Panel ───────────────────────────────────────────────────────────────────

export const ControlEditPanel: React.FC<IControlEditPanelProps> = ({
    isOpen,
    onClose,
    item,
    templateId,
    module,
    moduleformcode,
    companycode,
    onSaveSuccess,
    fundstrategycode,
    isFundPanel,
}) => {
    const { t } = useLanguage()
    const {
        title,
        rows,
        form,
        isLoading,
        isSaving,
        handleSelectToggle,
        handleDependencyToggle,
        handleSave,
        handleAddVariation,
    } = useControlEditPanel(
        item,
        templateId,
        module,
        moduleformcode,
        companycode,
        onSaveSuccess,
        fundstrategycode,
        isFundPanel
    )

    const selectedCount = Array.isArray(rows)
        ? rows.filter((r) => r.isSelected).length
        : 0

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            size="2xl"
            position="right"
            contentClassName="px-0"
            footer={
                <div className="flex items-center justify-between">
                    {selectedCount > 0 ? (
                        <span className="inline-flex items-center gap-1.5 text-primary-600 dark:text-primary-400 text-xs">
                            <span className="w-5 h-5 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center font-bold text-primary-700 dark:text-primary-300 text-2xs">
                                {selectedCount}
                            </span>
                            {`${selectedCount === 1 ? t('common.property', 'property') : t('common.properties', 'properties')} ${t('common.selected', 'selected')}`}
                        </span>
                    ) : (
                        <span />
                    )}
                    <Button
                        variant="primary"
                        size="md"
                        className="px-8"
                        onClick={handleSave}
                        loading={isSaving}
                        disabled={isSaving}
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            }
        >
            {isLoading ? (
                <SectionLoader />
            ) : (
                <FormProvider {...form}>
                    {/* Column Headers — same grid as rows for perfect alignment */}
                    <div
                        className={clsx(
                            ROW_GRID,
                            ROW_GRID_COLS,
                            'sticky top-0 z-10 px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-700'
                        )}
                    >
                        <span className="text-center font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-xs">
                            {t('config.template.controlEdit.select', 'Select')}
                        </span>
                        <span className="font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-xs">
                            {t(
                                'config.template.controlEdit.propertyName',
                                'Property Name'
                            )}
                        </span>
                        <span className="font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-xs">
                            {t(
                                'config.template.controlEdit.propertyValue',
                                'Property Value'
                            )}
                        </span>
                        <span className="text-center font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-xs">
                            {t(
                                'config.template.controlEdit.dependency',
                                'Dependency'
                            )}
                        </span>
                        <span className="text-center font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-xs">
                            {t('config.template.controlEdit.action', 'Action')}
                        </span>
                    </div>

                    {/* Rows */}
                    <div>
                        {Array.isArray(rows) && rows.length > 0 ? (
                            rows.map((row, index) => (
                                <PropertyRowItem
                                    key={row.key}
                                    row={row}
                                    index={index}
                                    onSelectToggle={handleSelectToggle}
                                    onDependencyToggle={handleDependencyToggle}
                                    onAddVariation={handleAddVariation}
                                />
                            ))
                        ) : (
                            <div className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'config.template.controlEdit.noProperties',
                                    'No properties found for this control'
                                )}
                            </div>
                        )}
                    </div>
                </FormProvider>
            )}
        </SlidePanel>
    )
}
