import { clsx } from 'clsx'
import { PanelRightOpen, Search, Table2 } from 'lucide-react'
import React, { useState, useCallback, useRef } from 'react'
import { FormProvider } from 'react-hook-form'

import { Button } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type { ICodeEditorHandle } from '@/components/ui/CodeEditor'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { FormSection } from '@/components/ui/form-inputs/FormSection'
import { Input } from '@/components/ui/form-inputs/Input'
import { MetadataEditor } from '@/components/ui/form-inputs/MetadataEditor'
import { Select } from '@/components/ui/form-inputs/Select'
import { RadioButton } from '@/components/ui/RadioButton'
import { Tooltip } from '@/components/ui/Tooltip'
import { useAddFormulaForm } from '@/modules/config/hooks/useAddFormulaForm'
import type { FormulaEditorFormData } from '@/modules/config/schemas/formulaEditor.schema'
import type { Formula, IAddFormulaFormProps } from '@/modules/config/types'

import { VariesOnEditor } from './FormulaListComponents'
import { FormulaTextarea } from './FormulaTextarea'
import { KeywordSidebar } from './KeywordSidebar'
import { StandardFormulaPanel } from './StandardFormulaPanel'
import { TablesSlidepanel } from './TablesSlidepanel'

export type { IAddFormulaFormProps } from '@/modules/config/types'

// ============================================================================
// Constants
// ============================================================================

const DISPLAY_MODE_OPTIONS = [
    { value: 'Sum' as const, label: 'Sum' },
    { value: 'Year-End' as const, label: 'Year-End' },
    { value: 'Single' as const, label: 'Single' },
]

const BOOLEAN_OPTIONS = [
    { value: 'true', label: 'Yes' },
    { value: 'false', label: 'No' },
]

const FORMULA_TYPE_OPTIONS = [
    { value: 'CUSTOM', label: 'Custom' },
    { value: 'STANDARD', label: 'Standard' },
]

// ============================================================================
// Component
// ============================================================================

export const AddFormulaForm: React.FC<IAddFormulaFormProps> = React.memo(
    (props) => {
        const { t } = useTranslation()
        const {
            form,
            formState,
            updateField,
            handleSubmit,
            editorRef,
            insertKeyword,
            insertOperator,
            keywordLookups,
            categorizedData,
            isLoadingKeywords,
            dataTypeOptions,
            stateOptions,
            variesOnKeywordOptions,
            versionOptions,
            policyOptions,
            countryOptions,
        } = useAddFormulaForm(props)

        const { errors, isSubmitting, isDirty } = formState

        // Targeted watches for fields read directly in this component's JSX.
        // TODO: Replace with RHF wrapper components to eliminate these watches.
        const formulakeyword = form.watch('formulakeyword')
        const formulasetup = form.watch('formulasetup')
        const datatype = form.watch('datatype')
        const sumoryearned = form.watch('sumoryearned')
        const isoutput = form.watch('isoutput')
        const outputloop = form.watch('outputloop')
        const isindividual = form.watch('isindividual')
        const formulatype = form.watch('formulatype')
        const rulesetcode = form.watch('rulesetcode')
        const dependentarray = form.watch('dependentarray')
        const ruleapplicability = form.watch('ruleapplicability')
        const fromeffectivedate = form.watch('fromeffectivedate')
        const toeffectivedate = form.watch('toeffectivedate')
        const fromversionid = form.watch('fromversionid')
        const toversionid = form.watch('toversionid')
        const policystatus = form.watch('policystatus')
        const countrycode = form.watch('countrycode')
        const statecode = form.watch('statecode')
        const metadata = form.watch('metadata')

        const [showSidebar, setShowSidebar] = useState(true)
        const [showStandardPanel, setShowStandardPanel] = useState(false)
        const [showTablesPanel, setShowTablesPanel] = useState(false)
        const ruleApplicabilityRef = useRef<ICodeEditorHandle | null>(null)

        const handleSelectStandardFormula = useCallback(
            (formula: Formula) => {
                updateField('formulasetup', formula.formulasetup)
                setShowStandardPanel(false)
            },
            [updateField]
        )

        const handleInsertFromTable = useCallback(
            (formula: string) => {
                const current = form.getValues('formulasetup')
                const newValue = current ? `${current}\n${formula}` : formula
                updateField('formulasetup', newValue)
            },
            [form, updateField]
        )

        const removeKeyword = useCallback(
            (insertion: string) => {
                const currentFormula = formulasetup
                let updatedFormula = currentFormula

                // For function keywords like `SUM()`, also handle `SUM(args...)` with a regex
                if (insertion.endsWith('()')) {
                    const funcName = insertion.slice(0, -2) // e.g. 'SUM'
                    const escaped = funcName.replace(
                        /[.*+?^${}()|[\]\\]/g,
                        '\\$&'
                    )
                    // Match funcName followed by balanced parens: SUM() or SUM(arg1, arg2)
                    const regex = new RegExp(`${escaped}\\([^)]*\\)`)
                    updatedFormula = currentFormula.replace(regex, '')
                } else {
                    updatedFormula = currentFormula.replace(insertion, '')
                }

                updateField('formulasetup', updatedFormula)
            },
            [formulasetup, updateField]
        )

        return (
            <FormProvider {...form}>
                <div className="flex flex-col h-full">
                    {/* Two-panel layout */}
                    <div className="flex-1 flex overflow-hidden gap-2">
                        {/* Left: Form (scrollable) */}
                        <div className="flex-1 overflow-y-auto scrollbar-hide overflow-x-hidden p-3 space-y-2">
                            {/* Section 1: Formula — keyword + expression combined */}
                            <FormSection icon={null} theme="violet">
                                <div className="space-y-2">
                                    {/* Keyword label + Tables button top row */}
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                            {t(
                                                'config.formula.keyword',
                                                'Keyword'
                                            )}
                                            <span className="text-red-500 ml-0.5">
                                                *
                                            </span>
                                        </label>
                                        <Button
                                            variant="outline"
                                            size="xs"
                                            icon={<Table2 />}
                                            onClick={() =>
                                                setShowTablesPanel(true)
                                            }
                                            className="shrink-0"
                                        >
                                            {t(
                                                'config.formula.tables',
                                                'Tables'
                                            )}
                                        </Button>
                                    </div>
                                    {/* Keyword input + Select from Existing */}
                                    <div className="flex items-center gap-2">
                                        <div className="">
                                            <Input
                                                value={formulakeyword}
                                                onChange={(e) =>
                                                    updateField(
                                                        'formulakeyword',
                                                        e.target.value
                                                    )
                                                }
                                                placeholder={t(
                                                    'config.formula.keywordPlaceholder',
                                                    'e.g., [PREMIUM_AMOUNT]'
                                                )}
                                                size="sm"
                                                inputClassName="font-mono"
                                                error={
                                                    errors.formulakeyword
                                                        ?.message
                                                }
                                                clearable
                                                onClear={() =>
                                                    updateField(
                                                        'formulakeyword',
                                                        ''
                                                    )
                                                }
                                            />
                                        </div>
                                        <Button
                                            variant="primary"
                                            size="md"
                                            icon={<Search />}
                                            onClick={() =>
                                                setShowStandardPanel(true)
                                            }
                                            disabled={!formulakeyword.trim()}
                                            className="shrink-0"
                                        >
                                            {t(
                                                'config.formula.selectFromExisting',
                                                'Select from Existing'
                                            )}
                                        </Button>
                                    </div>

                                    {/* Formula expression */}
                                    <FormulaTextarea
                                        value={formulasetup}
                                        onChange={(val) =>
                                            updateField('formulasetup', val)
                                        }
                                        error={errors.formulasetup?.message}
                                        editorRef={editorRef}
                                        onInsertOperator={insertOperator}
                                        lookups={keywordLookups}
                                        categorizedData={categorizedData}
                                        functionSets={['js', 'csharp']}
                                    />
                                </div>
                            </FormSection>

                            {/* Section 2: Properties */}
                            <FormSection icon={null} theme="emerald">
                                <div className="space-y-2">
                                    <FormLayout columns={4} gap="xs">
                                        <FormLayout.Item>
                                            <FormField
                                                label={t(
                                                    'config.formula.dataType',
                                                    'Data Type'
                                                )}
                                                size="sm"
                                            >
                                                <Select
                                                    options={dataTypeOptions}
                                                    value={datatype}
                                                    onChange={(val) =>
                                                        updateField(
                                                            'datatype',
                                                            val as FormulaEditorFormData['datatype']
                                                        )
                                                    }
                                                    size="sm"
                                                    placeholder={t(
                                                        'config.formula.selectDataType',
                                                        'Select data type'
                                                    )}
                                                    className="!h-9"
                                                />
                                            </FormField>
                                        </FormLayout.Item>
                                        <FormLayout.Item>
                                            <FormField
                                                label={t(
                                                    'config.formula.display',
                                                    'Display'
                                                )}
                                                size="sm"
                                            >
                                                <RadioButton
                                                    options={
                                                        DISPLAY_MODE_OPTIONS
                                                    }
                                                    value={sumoryearned}
                                                    onChange={(val) =>
                                                        updateField(
                                                            'sumoryearned',
                                                            val
                                                        )
                                                    }
                                                    size="sm"
                                                    className="!h-9"
                                                />
                                            </FormField>
                                        </FormLayout.Item>
                                        <FormLayout.Item>
                                            <FormField
                                                label={t(
                                                    'config.formula.output',
                                                    'Output'
                                                )}
                                                size="sm"
                                            >
                                                <RadioButton
                                                    options={BOOLEAN_OPTIONS}
                                                    value={String(isoutput)}
                                                    onChange={(val) =>
                                                        updateField(
                                                            'isoutput',
                                                            val === 'true'
                                                        )
                                                    }
                                                    size="sm"
                                                    className="!h-9"
                                                />
                                            </FormField>
                                        </FormLayout.Item>
                                        <FormLayout.Item>
                                            <FormField
                                                label={t(
                                                    'config.formula.loop',
                                                    'Loop'
                                                )}
                                                size="sm"
                                            >
                                                <RadioButton
                                                    options={BOOLEAN_OPTIONS}
                                                    value={String(outputloop)}
                                                    onChange={(val) =>
                                                        updateField(
                                                            'outputloop',
                                                            val === 'true'
                                                        )
                                                    }
                                                    size="sm"
                                                    className="!h-9"
                                                />
                                            </FormField>
                                        </FormLayout.Item>
                                        <FormLayout.Item>
                                            <FormField
                                                label={t(
                                                    'config.formula.isIndividual',
                                                    'Is Individual'
                                                )}
                                                size="sm"
                                            >
                                                <RadioButton
                                                    options={BOOLEAN_OPTIONS}
                                                    value={String(isindividual)}
                                                    onChange={(val) =>
                                                        updateField(
                                                            'isindividual',
                                                            val === 'true'
                                                        )
                                                    }
                                                    size="sm"
                                                    className="!h-9"
                                                />
                                            </FormField>
                                        </FormLayout.Item>
                                        <FormLayout.Item>
                                            <FormField
                                                label={t(
                                                    'config.formula.formulaType',
                                                    'Formula Type'
                                                )}
                                                size="sm"
                                            >
                                                <RadioButton
                                                    options={
                                                        FORMULA_TYPE_OPTIONS
                                                    }
                                                    value={formulatype}
                                                    onChange={(val) =>
                                                        updateField(
                                                            'formulatype',
                                                            val as FormulaEditorFormData['formulatype']
                                                        )
                                                    }
                                                    size="sm"
                                                    className="!h-9"
                                                />
                                            </FormField>
                                        </FormLayout.Item>
                                        {formulatype === 'STANDARD' ? (
                                            <FormLayout.Item>
                                                <FormField
                                                    label={t(
                                                        'config.formula.rulesetCode',
                                                        'Ruleset Code'
                                                    )}
                                                    required
                                                    error={
                                                        errors.rulesetcode
                                                            ?.message
                                                    }
                                                    size="sm"
                                                >
                                                    <Input
                                                        value={rulesetcode}
                                                        onChange={(e) =>
                                                            updateField(
                                                                'rulesetcode',
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder={t(
                                                            'config.formula.rulesetCodePlaceholder',
                                                            'e.g., RS_PREMIUM, RS_TAX, etc.'
                                                        )}
                                                        size="sm"
                                                        inputClassName="!h-9 !py-0"
                                                        clearable
                                                        onClear={() =>
                                                            updateField(
                                                                'rulesetcode',
                                                                ''
                                                            )
                                                        }
                                                    />
                                                </FormField>
                                            </FormLayout.Item>
                                        ) : null}
                                    </FormLayout>

                                    {/* Varies On */}
                                    <VariesOnEditor
                                        items={dependentarray}
                                        onChange={(items) =>
                                            updateField('dependentarray', items)
                                        }
                                        keywordOptions={variesOnKeywordOptions}
                                        draggable={true}
                                    />
                                </div>
                            </FormSection>

                            {/* Section 3: Rule Applicability */}
                            <FormSection icon={null} theme="rose">
                                <FormLayout columns={4} gap="xs">
                                    <FormLayout.Item span="full">
                                        <FormField
                                            label={t(
                                                'config.formula.ruleApplicability',
                                                'Rule Applicability'
                                            )}
                                            size="sm"
                                        >
                                            <FormulaTextarea
                                                value={ruleapplicability}
                                                onChange={(val) =>
                                                    updateField(
                                                        'ruleapplicability',
                                                        val
                                                    )
                                                }
                                                editorRef={ruleApplicabilityRef}
                                                onInsertOperator={
                                                    insertOperator
                                                }
                                                lookups={keywordLookups}
                                                categorizedData={
                                                    categorizedData
                                                }
                                                functionSets={[]}
                                                hideOperators
                                            />
                                        </FormField>
                                    </FormLayout.Item>
                                    <FormLayout.Item>
                                        <FormField
                                            label={t(
                                                'config.formula.fromEffectiveDate',
                                                'From Effective Date'
                                            )}
                                            size="sm"
                                        >
                                            <DatePicker
                                                value={null}
                                                onChange={() => {}}
                                                stringValue={fromeffectivedate}
                                                onStringChange={(val) =>
                                                    updateField(
                                                        'fromeffectivedate',
                                                        val
                                                    )
                                                }
                                                size="sm"
                                                placeholder={t(
                                                    'config.formula.fromDate',
                                                    'From date'
                                                )}
                                                displayFormat="medium"
                                            />
                                        </FormField>
                                    </FormLayout.Item>
                                    <FormLayout.Item>
                                        <FormField
                                            label={t(
                                                'config.formula.toEffectiveDate',
                                                'To Effective Date'
                                            )}
                                            size="sm"
                                        >
                                            <DatePicker
                                                value={null}
                                                onChange={() => {}}
                                                stringValue={toeffectivedate}
                                                onStringChange={(val) =>
                                                    updateField(
                                                        'toeffectivedate',
                                                        val
                                                    )
                                                }
                                                size="sm"
                                                placeholder={t(
                                                    'config.formula.toDate',
                                                    'To date'
                                                )}
                                                displayFormat="medium"
                                                minDate={
                                                    fromeffectivedate
                                                        ? new Date(
                                                              fromeffectivedate
                                                          )
                                                        : undefined
                                                }
                                            />
                                        </FormField>
                                    </FormLayout.Item>
                                    <FormLayout.Item>
                                        <FormField
                                            label={t(
                                                'config.formula.fromVersion',
                                                'From Version'
                                            )}
                                            size="sm"
                                        >
                                            <Select
                                                options={versionOptions}
                                                value={fromversionid}
                                                onChange={(val) =>
                                                    updateField(
                                                        'fromversionid',
                                                        val as string
                                                    )
                                                }
                                                size="sm"
                                                placeholder={t(
                                                    'config.formula.fromVersion',
                                                    'From version'
                                                )}
                                                searchable
                                                className="!h-9"
                                            />
                                        </FormField>
                                    </FormLayout.Item>
                                    <FormLayout.Item>
                                        <FormField
                                            label={t(
                                                'config.formula.toVersion',
                                                'To Version'
                                            )}
                                            size="sm"
                                        >
                                            <Select
                                                options={versionOptions}
                                                value={toversionid}
                                                onChange={(val) =>
                                                    updateField(
                                                        'toversionid',
                                                        val as string
                                                    )
                                                }
                                                size="sm"
                                                placeholder={t(
                                                    'config.formula.toVersion',
                                                    'To version'
                                                )}
                                                searchable
                                                className="!h-9"
                                            />
                                        </FormField>
                                    </FormLayout.Item>
                                    <FormLayout.Item>
                                        <FormField
                                            label={t(
                                                'config.formula.policyStatus',
                                                'Policy Status'
                                            )}
                                            size="sm"
                                        >
                                            <Select
                                                options={policyOptions}
                                                value={policystatus}
                                                onChange={(val) =>
                                                    updateField(
                                                        'policystatus',
                                                        val as string
                                                    )
                                                }
                                                size="sm"
                                                placeholder={t(
                                                    'config.formula.selectStatus',
                                                    'Select status'
                                                )}
                                                searchable
                                                className="!h-9"
                                            />
                                        </FormField>
                                    </FormLayout.Item>
                                    <FormLayout.Item>
                                        <FormField
                                            label={t(
                                                'config.formula.country',
                                                'Country'
                                            )}
                                            size="sm"
                                        >
                                            <Select
                                                options={countryOptions}
                                                value={countrycode}
                                                onChange={(val) =>
                                                    updateField(
                                                        'countrycode',
                                                        val as string
                                                    )
                                                }
                                                size="sm"
                                                placeholder={t(
                                                    'config.formula.selectCountry',
                                                    'Select country'
                                                )}
                                                searchable
                                                className="!h-9"
                                            />
                                        </FormField>
                                    </FormLayout.Item>
                                    <FormLayout.Item>
                                        <FormField
                                            label={t(
                                                'config.formula.state',
                                                'State'
                                            )}
                                            size="sm"
                                        >
                                            <Select
                                                options={stateOptions}
                                                value={
                                                    statecode
                                                        ? statecode.split(',')
                                                        : []
                                                }
                                                onChange={(val) =>
                                                    updateField(
                                                        'statecode',
                                                        Array.isArray(val)
                                                            ? val.join(',')
                                                            : (val as string)
                                                    )
                                                }
                                                multiSelect={true}
                                                size="sm"
                                                placeholder={t(
                                                    'config.formula.selectState',
                                                    'Select state'
                                                )}
                                                searchable
                                                disabled={!countrycode}
                                                className="!h-9"
                                            />
                                        </FormField>
                                    </FormLayout.Item>
                                </FormLayout>
                            </FormSection>

                            {/* Section 5: Metadata */}
                            {/* <FormSection theme="primary" compact> */}
                            <div className="space-y-1">
                                {/* <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Metadata</span> */}
                                <MetadataEditor
                                    items={metadata}
                                    onChange={(items) =>
                                        updateField('metadata', items)
                                    }
                                />
                            </div>
                            {/* </FormSection> */}
                        </div>

                        {/* Right: Keyword Sidebar or reopen button */}
                        {showSidebar ? (
                            <div className="hidden lg:flex w-[340px] xl:w-[400px] shrink-0 py-3 pr-3">
                                <KeywordSidebar
                                    categorizedData={categorizedData}
                                    isLoading={isLoadingKeywords}
                                    formulaValue={formulasetup}
                                    onInsertKeyword={insertKeyword}
                                    onRemoveKeyword={removeKeyword}
                                    onHide={() => setShowSidebar(false)}
                                    apiParams={props.apiParams}
                                />
                            </div>
                        ) : (
                            <div className="hidden lg:flex flex-col items-center pt-3 pr-3 shrink-0">
                                <Tooltip
                                    content={t(
                                        'config.formula.showKeywords',
                                        'Show Keywords'
                                    )}
                                    position="left"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setShowSidebar(true)}
                                        className={clsx(
                                            'flex items-center gap-1.5 px-2 py-1.5 rounded-lg transition-all',
                                            'border border-slate-200 dark:border-slate-700',
                                            'bg-white dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-primary-900/20',
                                            'hover:border-primary-300 dark:hover:border-primary-700',
                                            'text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400',
                                            'text-[11px] font-medium shadow-sm'
                                        )}
                                    >
                                        <PanelRightOpen className="w-3.5 h-3.5" />
                                        <span>
                                            {t(
                                                'config.formula.keywords',
                                                'Keywords'
                                            )}
                                        </span>
                                    </button>
                                </Tooltip>
                            </div>
                        )}
                    </div>

                    {/* Sticky footer */}
                    <div
                        className={clsx(
                            'flex items-center justify-between gap-2 px-3 py-2',
                            'border-t border-slate-200 dark:border-slate-700',
                            'bg-white dark:bg-slate-900'
                        )}
                    >
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={props.onClose}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <div className="flex items-center gap-2">
                            {isDirty ? (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                                    {t(
                                        'config.formula.unsavedChanges',
                                        'Unsaved changes'
                                    )}
                                </span>
                            ) : null}
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleSubmit}
                                disabled={isSubmitting}
                                className="min-w-[140px]"
                            >
                                {isSubmitting
                                    ? t('config.formula.saving', 'Saving...')
                                    : props.isEditMode
                                      ? t(
                                            'config.formula.updateFormula',
                                            'Update Formula'
                                        )
                                      : t(
                                            'config.formula.saveFormula',
                                            'Save Formula'
                                        )}
                            </Button>
                        </div>
                    </div>

                    {/* Standard Formula Lookup Panel */}
                    <StandardFormulaPanel
                        isOpen={showStandardPanel}
                        onClose={() => setShowStandardPanel(false)}
                        formulakeyword={formulakeyword}
                        onSelectFormula={handleSelectStandardFormula}
                        lookups={keywordLookups}
                    />

                    {/* Tables Slide Panel */}
                    <TablesSlidepanel
                        isOpen={showTablesPanel}
                        onClose={() => setShowTablesPanel(false)}
                        apiParams={props.apiParams}
                        formulaValue={formulasetup}
                        onInsertTable={handleInsertFromTable}
                    />
                </div>
            </FormProvider>
        )
    }
)

AddFormulaForm.displayName = 'AddFormulaForm'
