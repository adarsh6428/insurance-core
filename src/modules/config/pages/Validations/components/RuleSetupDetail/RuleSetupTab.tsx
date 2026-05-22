import { useMemo } from 'react'
import { Info, Loader2, Settings2 } from 'lucide-react'

import {
    Accordion,
    AccordionItem,
    Button,
    Input,
    Select,
} from '@/components/ui'
import { DraggableTable } from '@/components/ui/DraggableTable/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable/types'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { FormSection } from '@/components/ui/form-inputs/FormSection'
import { RHFSelect } from '@/components/ui/form-inputs/rhf'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { RadioButton } from '@/components/ui/RadioButton'
import { useTranslation } from '@/context/LanguageContext'
import { FormulaTextarea } from '../../../../components/Formula/FormulaTextarea'
import { CustomExpressionsSection } from './CustomExpressionsSection'
import { VarianceSection } from './VarianceSection'
import type { RuleSetupTabProps } from '../../../../types'

const rateTableKeyExtractor = (item: Record<string, string>) => item._id

export function RuleSetupTab({
    multipleParameters,
    multipleParametersOptions,
    handleMultipleParametersChange,
    handleSaveRuleSetup,
    isSaving,
    comparerType,
    selectValue,
    maximumValue,
    keywordOptions,
    hasAdditionalConditions,
    handleAdditionalConditionsToggle,
    additionalCondition,
    additionalConditionRef,
    insertOperator,
    hasInterval,
    handleIntervalToggle,
    interval,
    keywordLookups,
    categorizedData,
    setValue,
    isCustomComparer,
    customRule,
    customRuleRef,
    insertCustomRuleOperator,
    interimRules,
    interimDataTypeOptions,
    addInterimRow,
    removeInterimRow,
    updateInterimRow,
    handleSaveCustomExpressions,
    isFormDirty,
    isCustomExpressionsDirty,
    varianceSectionProps,
    rateTableColumns,
    rateTableRows,
    handleSaveRateTable,
    hasRateTableData,
}: RuleSetupTabProps) {
    const { t } = useTranslation()

    const isMultipleParams = multipleParameters === 'yes'

    // Comparer-based field visibility
    const isBetween = comparerType === 'bet' || comparerType === 'notbet'
    const isEqualType = comparerType === 'eq' || comparerType === 'noteq'
    const isContainsType = comparerType === 'cont' || comparerType === 'notcont'
    // For CONT/NOTCONT, selectValue is stored as comma-separated string
    const multiSelectValues = useMemo(
        () =>
            isContainsType && selectValue
                ? selectValue.split(',').filter(Boolean)
                : [],
        [isContainsType, selectValue]
    )

    // Build DraggableTable columns from rateTableColumns using pre-computed controlType
    const rateTableDraggableColumns = useMemo<
        IDraggableColumn<Record<string, string>>[]
    >(
        () =>
            rateTableColumns.map((col) => {
                const header = col.caption ?? col.key

                switch (col.controlType) {
                    case 'select':
                        return {
                            key: col.key,
                            header,
                            minWidth: '160px',
                            cellType: 'select' as const,
                            options: col.options,
                        }
                    case 'number':
                        return {
                            key: col.key,
                            header,
                            minWidth: '160px',
                            cellType: 'input' as const,
                            inputType: 'number' as const,
                        }
                    case 'date':
                    case 'text':
                    default:
                        return {
                            key: col.key,
                            header,
                            minWidth: '160px',
                            cellType: 'input' as const,
                            inputType: 'text' as const,
                        }
                }
            }),
        [rateTableColumns]
    )

    return (
        <div className="space-y-4">
            {/* Multiple Parameters */}
            <FormSection
                icon={<Settings2 />}
                title={t(
                    'config.validations.ruleSetupDetail.ruleSetup',
                    'Rule Setup'
                )}
                subtitle={t(
                    'config.validations.ruleSetupDetail.ruleSetupDesc',
                    'Configure parameter values and conditions'
                )}
                theme="blue"
                action={
                    !isMultipleParams ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleSaveRuleSetup}
                            disabled={isSaving || !isFormDirty}
                            className="shrink-0"
                        >
                            {isSaving ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                            ) : null}
                            {t(
                                'config.validations.ruleSetupDetail.saveRuleData',
                                'Save Rule Data'
                            )}
                        </Button>
                    ) : undefined
                }
            >
                <div className="space-y-4">
                    <FormField
                        label={t(
                            'config.validations.ruleSetupDetail.multipleParameters',
                            'Does rule vary on multiple parameters?'
                        )}
                        size="sm"
                    >
                        <div className="max-w-xs">
                            <RadioButton
                                options={multipleParametersOptions}
                                value={multipleParameters}
                                onChange={handleMultipleParametersChange}
                                size="sm"
                            />
                        </div>
                    </FormField>

                    {/* When No: show Value, Additional Conditions, Interval */}
                    {!isMultipleParams ? (
                        <>
                            {/* Define Parameter Value */}
                            <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                                <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                    {t(
                                        'config.validations.ruleSetupDetail.defineParameterValue',
                                        "Let's define the parameter value"
                                    )}
                                </h4>

                                {/* EQ / NOTEQ → Keyword dropdown */}
                                {isEqualType ? (
                                    <div className="max-w-xs">
                                        <RHFSelect
                                            name="selectValue"
                                            label={t(
                                                'config.validations.ruleSetupDetail.keywordForValidation',
                                                'Keyword for Validation'
                                            )}
                                            options={keywordOptions}
                                            placeholder={t(
                                                'config.validations.ruleSetupDetail.selectKeyword',
                                                'Select Keyword'
                                            )}
                                            allowFreeText
                                            searchable
                                            size="sm"
                                        />
                                    </div>
                                ) : /* CONT / NOTCONT → Multi-select keyword dropdown */
                                isContainsType ? (
                                    <FormField
                                        label={t(
                                            'config.validations.ruleSetupDetail.multiSelectValue',
                                            'Multi Select Value'
                                        )}
                                        size="sm"
                                    >
                                        <div className="max-w-xs">
                                            <Select
                                                value={multiSelectValues}
                                                onChange={(v) =>
                                                    setValue(
                                                        'selectValue',
                                                        Array.isArray(v)
                                                            ? v.join(',')
                                                            : String(v)
                                                    )
                                                }
                                                options={keywordOptions}
                                                multiSelect
                                                searchable
                                                allowFreeText
                                                placeholder={t(
                                                    'config.validations.ruleSetupDetail.selectValues',
                                                    'Select Values'
                                                )}
                                                size="sm"
                                            />
                                        </div>
                                    </FormField>
                                ) : (
                                    /* BET / NOTBET → Min + Max value inputs; Default → single Value input */
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                                        <FormField
                                            label={t(
                                                'config.validations.ruleSetupDetail.selectValue',
                                                isBetween
                                                    ? 'Minimum Value'
                                                    : 'Value'
                                            )}
                                            size="sm"
                                        >
                                            <Input
                                                value={selectValue}
                                                onChange={(e) =>
                                                    setValue(
                                                        'selectValue',
                                                        e.target.value
                                                    )
                                                }
                                                placeholder={t(
                                                    'config.validations.ruleSetupDetail.selectValuePlaceholder',
                                                    isBetween
                                                        ? 'Enter Minimum Value'
                                                        : 'Enter Value'
                                                )}
                                                size="sm"
                                            />
                                        </FormField>
                                        {isBetween ? (
                                            <FormField
                                                label={t(
                                                    'config.validations.ruleSetupDetail.maximumValue',
                                                    'Maximum Value'
                                                )}
                                                size="sm"
                                            >
                                                <Input
                                                    value={maximumValue}
                                                    onChange={(e) =>
                                                        setValue(
                                                            'maximumValue',
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder={t(
                                                        'config.validations.ruleSetupDetail.enterMaximumValue',
                                                        'Enter Maximum Value'
                                                    )}
                                                    size="sm"
                                                />
                                            </FormField>
                                        ) : null}
                                    </div>
                                )}
                            </div>

                            {/* Additional Conditions */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                    <Switch
                                        checked={hasAdditionalConditions}
                                        onChange={
                                            handleAdditionalConditionsToggle
                                        }
                                        size="sm"
                                    />
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'config.validations.ruleSetupDetail.ruleVariesConditions',
                                            'Rule varies on additional conditions?'
                                        )}
                                    </span>
                                </div>

                                {hasAdditionalConditions ? (
                                    <FormField
                                        label={t(
                                            'config.validations.ruleSetupDetail.additionalCondition',
                                            'Additional Condition'
                                        )}
                                        size="sm"
                                    >
                                        <FormulaTextarea
                                            value={additionalCondition}
                                            onChange={(val) =>
                                                setValue(
                                                    'additionalCondition',
                                                    val
                                                )
                                            }
                                            editorRef={additionalConditionRef}
                                            onInsertOperator={insertOperator}
                                            lookups={keywordLookups}
                                            categorizedData={categorizedData}
                                            functionSets={[]}
                                            hideOperators
                                        />
                                    </FormField>
                                ) : null}
                            </div>

                            {/* Interval */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                    <Switch
                                        checked={hasInterval}
                                        onChange={handleIntervalToggle}
                                        size="sm"
                                    />
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'config.validations.ruleSetupDetail.specifyInterval',
                                            'Do you want to specify interval?'
                                        )}
                                    </span>
                                </div>

                                {hasInterval ? (
                                    <FormField
                                        label={t(
                                            'config.validations.ruleSetupDetail.interval',
                                            'Specify Interval'
                                        )}
                                        size="sm"
                                    >
                                        <div className="max-w-xs">
                                            <Input
                                                type="text"
                                                value={interval}
                                                onChange={(e) =>
                                                    setValue(
                                                        'interval',
                                                        e.target.value
                                                    )
                                                }
                                                placeholder={t(
                                                    'config.validations.ruleSetupDetail.enterInterval',
                                                    'Enter Interval'
                                                )}
                                                size="sm"
                                            />
                                        </div>
                                    </FormField>
                                ) : null}
                            </div>
                        </>
                    ) : null}
                </div>
            </FormSection>

            {/* Variance Section (includes refer rate toggle) */}
            {isMultipleParams && varianceSectionProps ? (
                <VarianceSection {...varianceSectionProps} />
            ) : null}

            {/* Rate Table Preview */}
            {isMultipleParams ? (
                hasRateTableData ? (
                    <Accordion defaultOpen={[]} className="space-y-3">
                        {({ isOpen, toggle }) => (
                            <AccordionItem
                                id="rate-table-preview"
                                isOpen={isOpen('rate-table-preview')}
                                onToggle={() => toggle('rate-table-preview')}
                                className="rounded-xl border border-slate-200 dark:border-slate-700 border-l-2 border-l-violet-400/60 bg-white dark:bg-slate-900/40 overflow-hidden"
                                headerClassName="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                bodyClassName="px-4 pb-4"
                                header={
                                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide">
                                        {t(
                                            'config.validations.ruleSetupDetail.rateTablePreview',
                                            'Rate Table Preview'
                                        )}
                                    </span>
                                }
                            >
                                <DraggableTable<Record<string, string>>
                                    columns={rateTableDraggableColumns}
                                    data={rateTableRows}
                                    keyExtractor={rateTableKeyExtractor}
                                    config={{
                                        enableAddRow: true,
                                        enableDeleteRow: true,
                                        enableUpload: true,
                                        enableDownload: true,
                                        enableSave: true,
                                        saveButtonLabel: t(
                                            'config.validations.ruleSetupDetail.saveRateTable',
                                            'Save Rate Table'
                                        ),
                                    }}
                                    onSave={handleSaveRateTable}
                                    emptyMessage={t(
                                        'config.validations.ruleSetupDetail.noRowsYet',
                                        'No rows yet. Click "Add Row" to get started.'
                                    )}
                                    downloadFileName="rate-table.xlsx"
                                />
                            </AccordionItem>
                        )}
                    </Accordion>
                ) : (
                    <div className="rounded-xl border border-slate-200/60 dark:border-slate-700/40 border-l-2 border-l-slate-300/50 bg-slate-50/60 dark:bg-slate-900/20 px-4 py-3">
                        <span className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                            {t(
                                'config.validations.ruleSetupDetail.rateTablePreview',
                                'Rate Table Preview'
                            )}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1.5">
                            <Info className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                {t(
                                    'config.validations.ruleSetupDetail.noRateTableData',
                                    'No dependency data available. Please define and save parameters first.'
                                )}
                            </span>
                        </div>
                    </div>
                )
            ) : null}

            {/* Custom Expressions (when comparer is CUSTOM) */}
            {isCustomComparer ? (
                <CustomExpressionsSection
                    customRule={customRule}
                    customRuleRef={customRuleRef}
                    insertCustomRuleOperator={insertCustomRuleOperator}
                    keywordLookups={keywordLookups}
                    categorizedData={categorizedData}
                    interimRules={interimRules}
                    interimDataTypeOptions={interimDataTypeOptions}
                    addInterimRow={addInterimRow}
                    removeInterimRow={removeInterimRow}
                    updateInterimRow={updateInterimRow}
                    handleSaveCustomExpressions={handleSaveCustomExpressions}
                    isSaving={isSaving}
                    isCustomExpressionsDirty={isCustomExpressionsDirty}
                    setValue={(field, value) => setValue(field, value)}
                />
            ) : null}
        </div>
    )
}
