import { Loader2, Save } from 'lucide-react'

import { Accordion, AccordionItem, Button, Input } from '@/components/ui'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { Select } from '@/components/ui/form-inputs'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { useTranslation } from '@/context/LanguageContext'

import type { VarianceSectionProps } from '../../../../types'

import { CaptureFieldsTable } from './CaptureFieldsTable'
import { DependencyFieldsTable } from './DependencyFieldsTable'

export function VarianceSection({
    varianceDependencies,
    addVarianceDependency,
    removeVarianceDependency,
    updateVarianceDependency,
    handleVarianceDependencyCategoryChange,
    handleVarianceDependencyKeywordChange,
    varianceCaptureFields,
    addVarianceCaptureField,
    removeVarianceCaptureField,
    updateVarianceCaptureField,
    handleVarianceCaptureCategoryChange,
    handleVarianceCaptureKeywordChange,
    KEYWORD_OPTIONS,
    DATA_TYPE_OPTIONS,
    COMPARER_OPTIONS,
    CATEGORY_OPTIONS,
    STRATEGY_OPTIONS,
    maxMatch,
    handleMaxMatchToggle,
    hasVarianceAdditionalConditions,
    handleVarianceAdditionalConditionsToggle,
    handleSaveRuleSetup,
    isSaving,
    isVarianceDirty,
    defineParameters,
    handleDefineParametersToggle,
    captureValues,
    handleCaptureValuesToggle,
    rulesForArray,
    handleRulesForArrayToggle,
    selectedDependantArray,
    handleSelectedDependantArrayChange,
    isIntervalVisible,
    hasVarianceInterval,
    handleVarianceIntervalToggle,
    varianceInterval,
    handleVarianceIntervalChange,
    referRateType,
    handleReferRateTypeChange,
    selectedReferRule,
    handleSelectedReferRuleChange,
    ruleOptions,
}: VarianceSectionProps) {
    const { t } = useTranslation()

    const isReferRate = referRateType === 'yes'

    return (
        <Accordion defaultOpen={['variance']} className="space-y-3">
            {({ isOpen, toggle }) => (
                <AccordionItem
                    id="variance"
                    isOpen={isOpen('variance')}
                    onToggle={() => toggle('variance')}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 border-l-2 border-l-emerald-400/60 bg-white dark:bg-slate-900/40 overflow-hidden"
                    headerClassName="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    bodyClassName="px-4 pb-4"
                    header={
                        <div className="flex items-center w-full">
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide">
                                {t(
                                    'config.validations.ruleSetupDetail.variance',
                                    'Variance'
                                )}
                            </span>
                            <Button
                                variant="outline"
                                size="xs"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleSaveRuleSetup()
                                }}
                                disabled={isSaving || !isVarianceDirty}
                                icon={
                                    isSaving ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <Save className="w-3.5 h-3.5" />
                                    )
                                }
                                className="ml-auto text-xs uppercase font-bold tracking-wide h-7"
                            >
                                {t(
                                    'config.validations.ruleSetupDetail.saveVarianceData',
                                    'Save Variance Data'
                                )}
                            </Button>
                        </div>
                    }
                >
                    <div className="space-y-4 pt-2">
                        {/* Define Parameters Toggle */}
                        <div className="flex items-center gap-3">
                            <Switch
                                checked={defineParameters}
                                onChange={handleDefineParametersToggle}
                                size="sm"
                            />
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t(
                                    'config.validations.ruleSetupDetail.defineParameters',
                                    "Let's define all parameters on which rules are varying..."
                                )}
                            </span>
                        </div>

                        {defineParameters ? (
                            <>
                                {/* MaxMatch Toggle */}
                                <div className="flex items-center gap-3">
                                    <Switch
                                        checked={maxMatch}
                                        onChange={handleMaxMatchToggle}
                                        size="sm"
                                    />
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'config.validations.ruleSetupDetail.maxMatch',
                                            'MaxMatch'
                                        )}
                                    </span>
                                </div>

                                {/* Dependency Fields Table */}
                                <DependencyFieldsTable
                                    dependencies={varianceDependencies}
                                    addDependency={addVarianceDependency}
                                    removeDependency={removeVarianceDependency}
                                    updateDependency={updateVarianceDependency}
                                    handleCategoryChange={
                                        handleVarianceDependencyCategoryChange
                                    }
                                    handleKeywordChange={
                                        handleVarianceDependencyKeywordChange
                                    }
                                    KEYWORD_OPTIONS={KEYWORD_OPTIONS}
                                    DATA_TYPE_OPTIONS={DATA_TYPE_OPTIONS}
                                    COMPARER_OPTIONS={COMPARER_OPTIONS}
                                    CATEGORY_OPTIONS={CATEGORY_OPTIONS}
                                    STRATEGY_OPTIONS={STRATEGY_OPTIONS}
                                    maxMatch={maxMatch}
                                    handleSaveRuleSetup={handleSaveRuleSetup}
                                    isSaving={isSaving}
                                    isVarianceDirty={isVarianceDirty}
                                />
                            </>
                        ) : null}

                        {/* Values to Capture Toggle */}
                        <div className="flex items-center gap-3">
                            <Switch
                                checked={captureValues}
                                onChange={handleCaptureValuesToggle}
                                size="sm"
                            />
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t(
                                    'config.validations.ruleSetupDetail.captureValues',
                                    'Values to capture for validation?'
                                )}
                            </span>
                        </div>

                        {captureValues ? (
                            <CaptureFieldsTable
                                captureFields={varianceCaptureFields}
                                addCaptureField={addVarianceCaptureField}
                                removeCaptureField={removeVarianceCaptureField}
                                updateCaptureField={updateVarianceCaptureField}
                                handleCategoryChange={
                                    handleVarianceCaptureCategoryChange
                                }
                                handleKeywordChange={
                                    handleVarianceCaptureKeywordChange
                                }
                                KEYWORD_OPTIONS={KEYWORD_OPTIONS}
                                DATA_TYPE_OPTIONS={DATA_TYPE_OPTIONS}
                                CATEGORY_OPTIONS={CATEGORY_OPTIONS}
                                STRATEGY_OPTIONS={STRATEGY_OPTIONS}
                            />
                        ) : null}

                        {/* Additional Conditions */}
                        <div className="flex items-center gap-3">
                            <Switch
                                checked={hasVarianceAdditionalConditions}
                                onChange={
                                    handleVarianceAdditionalConditionsToggle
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

                        {/* Specify Interval (only when input type + number keyword) */}
                        {isIntervalVisible ? (
                            <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                    <Switch
                                        checked={hasVarianceInterval}
                                        onChange={handleVarianceIntervalToggle}
                                        size="sm"
                                    />
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'config.validations.ruleSetupDetail.specifyInterval',
                                            'Do you want to specify interval?'
                                        )}
                                    </span>
                                </div>

                                {hasVarianceInterval ? (
                                    <FormField
                                        label={t(
                                            'config.validations.ruleSetupDetail.interval',
                                            'Specify Interval'
                                        )}
                                        size="sm"
                                    >
                                        <Input
                                            type="text"
                                            value={varianceInterval}
                                            onChange={(e) =>
                                                handleVarianceIntervalChange(
                                                    e.target.value
                                                )
                                            }
                                            placeholder={t(
                                                'config.validations.ruleSetupDetail.enterInterval',
                                                'Enter Interval'
                                            )}
                                            size="sm"
                                            className="max-w-xs"
                                        />
                                    </FormField>
                                ) : null}
                            </div>
                        ) : null}

                        {/* Rules for an Array */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <Switch
                                    checked={rulesForArray}
                                    onChange={handleRulesForArrayToggle}
                                    size="sm"
                                />
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    {t(
                                        'config.validations.ruleSetupDetail.rulesForArray',
                                        'Do you want to rules for an array?'
                                    )}
                                </span>
                            </div>

                            {rulesForArray ? (
                                <FormField
                                    label={t(
                                        'config.validations.ruleSetupDetail.dependantArray',
                                        'Dependant Array'
                                    )}
                                    size="sm"
                                >
                                    <Select
                                        value={selectedDependantArray}
                                        onChange={(v) =>
                                            handleSelectedDependantArrayChange(
                                                v as string
                                            )
                                        }
                                        options={KEYWORD_OPTIONS}
                                        placeholder={t(
                                            'config.validations.ruleSetupDetail.selectArrayPlaceholder',
                                            'Select dependant array...'
                                        )}
                                        searchable
                                        allowFreeText
                                        size="sm"
                                        className="w-full max-w-md"
                                    />
                                </FormField>
                            ) : null}
                        </div>

                        {/* Refer Rate from Existing Rule */}
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <Switch
                                    checked={isReferRate}
                                    onChange={(checked) =>
                                        handleReferRateTypeChange(
                                            checked ? 'yes' : 'no'
                                        )
                                    }
                                    size="sm"
                                />
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    {t(
                                        'config.validations.ruleSetupDetail.referRateFromExistingRule',
                                        'Do you want to refer rate from any existing rule?'
                                    )}
                                </span>
                            </div>
                            {isReferRate ? (
                                <div className="pl-10">
                                    <Select
                                        size="sm"
                                        value={selectedReferRule}
                                        onChange={(v) =>
                                            handleSelectedReferRuleChange(
                                                String(v)
                                            )
                                        }
                                        options={ruleOptions}
                                        placeholder={t(
                                            'config.validations.ruleSetupDetail.selectRule',
                                            'Select Rule'
                                        )}
                                        allowFreeText
                                        searchable
                                        className="max-w-xs"
                                    />
                                </div>
                            ) : null}
                        </div>
                    </div>
                </AccordionItem>
            )}
        </Accordion>
    )
}
