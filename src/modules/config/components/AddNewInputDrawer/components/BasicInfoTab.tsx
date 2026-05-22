import { clsx } from 'clsx'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import React from 'react'

import { useFormContext, useController } from 'react-hook-form'

import { Button, IconButton } from '@/components/ui/Button'
import { FieldInfo } from '@/components/ui/FieldInfo'
import {
    RHFTextInput,
    RHFDateInput,
    RHFToggle,
    RHFSearchableSelect,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'

import type { NewInputFormData, BasicInfoTabProps } from '../../../types'

import {
    useBasicInfoTabLogic,
    FIELD_VALUE_SOURCE_OPTIONS,
} from '../hooks/useBasicInfoTabLogic'

// Section header component
const SectionHeader: React.FC<{
    title: string
    defaultOpen?: boolean
    readOnly?: boolean
    children: React.ReactNode
}> = ({ title, defaultOpen = true, readOnly = false, children }) => {
    const [isOpen, setIsOpen] = React.useState(defaultOpen)
    return (
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {title}
                </span>
                <ChevronDown
                    className={clsx(
                        'w-4 h-4 text-slate-400 transition-transform',
                        isOpen && 'rotate-180'
                    )}
                />
            </button>
            {isOpen ? (
                <fieldset disabled={readOnly}>
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {children}
                    </div>
                </fieldset>
            ) : null}
        </div>
    )
}

// Mandatory button group — connected to RHF via useController
const MandatoryButtonGroup: React.FC = () => {
    const { t } = useTranslation()
    const { control } = useFormContext<NewInputFormData>()
    const {
        field: { value, onChange },
    } = useController({ control, name: 'ismandatory' })

    return (
        <div>
            <div className="flex h-8 rounded-lg border border-slate-200 dark:border-slate-600 shadow-xs bg-white/80 dark:bg-slate-800 overflow-hidden">
                <button
                    type="button"
                    onClick={() => onChange(true)}
                    className={clsx(
                        'flex-1 px-3 text-xs font-medium transition-colors',
                        value
                            ? 'bg-primary-600 dark:bg-primary-500 text-white'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                    )}
                >
                    {t('common.yes', 'Yes')}
                </button>
                <button
                    type="button"
                    onClick={() => onChange(false)}
                    className={clsx(
                        'flex-1 px-3 text-xs font-medium transition-colors border-l border-slate-200 dark:border-slate-600',
                        !value
                            ? 'bg-primary-600 dark:bg-primary-500 text-white'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                    )}
                >
                    {t('common.no', 'No')}
                </button>
            </div>
        </div>
    )
}

// ── Field Source Row (extracted so each row only re-renders on its own fieldvaluesource change) ──

const FieldSourceRowItem: React.FC<{
    index: number
    sourceTypeOptions: { value: string; label: string }[]
    onRemove: () => void
    readOnly?: boolean
}> = ({ index, sourceTypeOptions, onRemove, readOnly = false }) => {
    const { t } = useTranslation()
    const { watch } = useFormContext<NewInputFormData>()
    const fieldvaluesource = watch(
        `fieldSourceRows.${index}.fieldvaluesource` as const
    )

    return (
        <div className="px-2 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary-300 dark:hover:border-primary-700 transition-colors space-y-2">
            <div className="grid grid-cols-[1fr_1fr_1fr_48px] gap-2 items-center">
                <RHFTextInput
                    name={`fieldSourceRows.${index}.storepriority`}
                    transform={(v) => v.replace(/[^0-9]/g, '')}
                    placeholder="e.g. 1"
                    size="sm"
                />
                <RHFSearchableSelect
                    name={`fieldSourceRows.${index}.sourcetype`}
                    options={sourceTypeOptions}
                    size="sm"
                />
                <RHFSearchableSelect
                    name={`fieldSourceRows.${index}.fieldvaluesource`}
                    options={FIELD_VALUE_SOURCE_OPTIONS}
                    size="sm"
                />
                {readOnly ? (
                    <span />
                ) : (
                    <div className="flex items-center justify-center">
                        <IconButton
                            icon={
                                <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-500 transition-colors" />
                            }
                            aria-label={t('common.delete', 'Delete')}
                            variant="ghost"
                            size="sm"
                            onClick={onRemove}
                            className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-900/20"
                        />
                    </div>
                )}
            </div>

            {/* Conditional fields based on Field Value Source */}
            {(fieldvaluesource === 'INPUT' ||
                fieldvaluesource === 'OUTPUT') && (
                <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                    <RHFTextInput
                        name={`fieldSourceRows.${index}.propertyinfo`}
                        label={t(
                            'config.addInput.propertyInfo',
                            'Property Info'
                        )}
                        placeholder="Enter property info"
                        size="sm"
                    />
                </div>
            )}

            {fieldvaluesource === 'EXPRESSION' && (
                <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                    <RHFTextInput
                        name={`fieldSourceRows.${index}.expression`}
                        label={t('config.addInput.expression', 'Expression')}
                        placeholder="Enter expression"
                        size="sm"
                    />
                </div>
            )}

            {fieldvaluesource === 'METHOD' && (
                <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                    <RHFTextInput
                        name={`fieldSourceRows.${index}.methodname`}
                        label={t('config.addInput.methodName', 'Method Name')}
                        placeholder="Enter method name"
                        size="sm"
                    />
                </div>
            )}

            {fieldvaluesource === 'FIELDVALUECODE' && (
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                    <RHFTextInput
                        name={`fieldSourceRows.${index}.fieldvaluecode`}
                        label={t(
                            'config.addInput.fieldValueCode',
                            'Field Value Code'
                        )}
                        placeholder="Enter field value code"
                        size="sm"
                    />
                    <RHFTextInput
                        name={`fieldSourceRows.${index}.lookup`}
                        label={t('config.addInput.lookup', 'Lookup')}
                        placeholder="Enter lookup"
                        size="sm"
                    />
                    <RHFTextInput
                        name={`fieldSourceRows.${index}.keywordvalue`}
                        label={t(
                            'config.addInput.keywordValue',
                            'Keyword Value'
                        )}
                        placeholder="Enter keyword value"
                        size="sm"
                    />
                    <RHFTextInput
                        name={`fieldSourceRows.${index}.keyworddisplay`}
                        label={t(
                            'config.addInput.keywordDisplay',
                            'Keyword Display'
                        )}
                        placeholder="Enter keyword display"
                        size="sm"
                    />
                </div>
            )}
        </div>
    )
}

// ============================================================================
// Field Info Descriptions
// ============================================================================

const useFieldInfo = () => {
    const { t } = useTranslation()
    return {
        keyword: t(
            'config.addInput.info.keyword',
            'A unique system identifier for this keyword. Uses uppercase letters, numbers and underscores only (e.g. POLICY_TERM). Cannot be changed after creation.'
        ),
        keywordcaption: t(
            'config.addInput.info.keywordcaption',
            "The display name shown to users in forms and UI. Should be human-readable (e.g. 'Policy Term')."
        ),
        keywordtype: t(
            'config.addInput.info.keywordtype',
            'The data type of this keyword (e.g. Text, Number, Date, List). Determines input validation and storage format.'
        ),
        keyworddatatype: t(
            'config.addInput.info.keyworddatatype',
            'The data type for individual values within the list (e.g. Text, Number).'
        ),
        keysequence: t(
            'config.addInput.info.keysequence',
            'Numeric ordering of this keyword within its group. Controls the display order in forms and reports.'
        ),
        parentkeyword: t(
            'config.addInput.info.parentkeyword',
            'The parent keyword this field belongs to. Used to create hierarchical relationships between keywords.'
        ),
        ismandatory: t(
            'config.addInput.info.ismandatory',
            "Whether this field is required. If 'Yes', the user must provide a value before submission."
        ),
        regex: t(
            'config.addInput.info.regex',
            'A regular expression pattern to validate the input value (e.g. ^[A-Z]+$ for uppercase letters only).'
        ),
        minvalue: t(
            'config.addInput.info.minvalue',
            'The minimum numeric value allowed for this field. Only applicable for Number and Currency data types.'
        ),
        maxvalue: t(
            'config.addInput.info.maxvalue',
            'The maximum numeric value allowed for this field. Only applicable for Number and Currency data types.'
        ),
        minlength: t(
            'config.addInput.info.minlength',
            'The minimum number of characters allowed. Applicable for Text and similar string-based data types.'
        ),
        maxlength: t(
            'config.addInput.info.maxlength',
            'The maximum number of characters allowed. Applicable for Text and similar string-based data types.'
        ),
        defaultvalue: t(
            'config.addInput.info.defaultvalue',
            'The pre-filled value for this field when a new record is created. Leave empty for no default.'
        ),
        defaultvisibility: t(
            'config.addInput.info.defaultvisibility',
            'Controls whether this field is visible or hidden by default in the UI (Show/Hide).'
        ),
        defaultaccess: t(
            'config.addInput.info.defaultaccess',
            'Controls the default access level for this field (e.g. Editable, Read-Only, Disabled).'
        ),
        defaultvalueadditionstep: t(
            'config.addInput.info.defaultvalueadditionstep',
            'The step/stage at which the default value is applied during the transaction workflow.'
        ),
        fromversionid: t(
            'config.addInput.info.fromversionid',
            'The product version from which this keyword becomes active. Required when version-based configuration is enabled.'
        ),
        toversionid: t(
            'config.addInput.info.toversionid',
            'The product version until which this keyword remains active. Leave empty for no upper version limit.'
        ),
        fromeffectivedate: t(
            'config.addInput.info.fromeffectivedate',
            'The date from which this keyword becomes effective. Transactions on or after this date will include this keyword.'
        ),
        toeffectivedate: t(
            'config.addInput.info.toeffectivedate',
            'The date until which this keyword remains effective. Leave empty for no end date.'
        ),
        addonstype: t(
            'config.addInput.info.addonstype',
            'Categorizes this keyword as an add-on type (e.g. rider, benefit). Used for grouping add-on related fields.'
        ),
        inputoroutput: t(
            'config.addInput.info.inputoroutput',
            'Specifies whether this keyword is an Input (user-entered data) or Output (system-calculated result).'
        ),
        keywordsection: t(
            'config.addInput.info.keywordsection',
            'The UI section/group where this keyword will be displayed. Used to organize fields into logical sections.'
        ),
        coveragecode: t(
            'config.addInput.info.coveragecode',
            'Links this keyword to a specific coverage code. Used for coverage-level keyword configuration.'
        ),
        riskitemcode: t(
            'config.addInput.info.riskitemcode',
            'Links this keyword to a specific risk item code. Used for risk-item-level keyword configuration.'
        ),
        coverageriskcategory: t(
            'config.addInput.info.coverageriskcategory',
            'The risk category for the associated coverage. Defines which coverage-risk combination this keyword applies to.'
        ),
        chkfieldsource: t(
            'config.addInput.info.chkfieldsource',
            'Enable to configure field source mappings. When enabled, the value can be sourced from expressions, methods, or other fields.'
        ),
    }
}

// ============================================================================
// Main Component
// ============================================================================

export const BasicInfoTab: React.FC<BasicInfoTabProps> = ({
    apiFilter,
    isEditMode = false,
    isLobFlow = false,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const FIELD_INFO = useFieldInfo()
    // RHF wrappers handle error display internally via useFormContext
    const {
        chkfieldsource,
        fromeffectivedate,
        fieldSourceRows,
        isListType,
        keywordTypeOptions,
        fmKeywordTypeOptions,
        parentKeywordOptions,
        visibilityOptions,
        accessOptions,
        fpvlOptions,
        hasVersionOptions,
        ipopOptions,
        keywordGroupOptions,
        sourceTypeOptions,
        coverageCodeOptions,
        riskItemCodeOptions,
        coverageRiskCategoryOptions,
        handleAddFieldSourceRow,
        handleRemoveFieldSourceRow,
    } = useBasicInfoTabLogic(apiFilter, isLobFlow)

    return (
        <div className="space-y-4">
            {/* Generic Section */}
            <SectionHeader
                title={t('config.addInput.generic', 'Generic')}
                readOnly={readOnly}
            >
                <FieldInfo
                    label={t('config.addInput.uniqueId', 'Unique Identifier')}
                    info={FIELD_INFO.keyword}
                    required
                >
                    <RHFTextInput
                        name="keyword"
                        transform={(v) =>
                            v.toUpperCase().replace(/[^A-Z0-9_]/g, '')
                        }
                        placeholder="e.g. POLICY_TERM"
                        size="sm"
                        disabled={isEditMode}
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.label', 'Label')}
                    info={FIELD_INFO.keywordcaption}
                    required
                >
                    <RHFTextInput
                        name="keywordcaption"
                        placeholder="e.g. Policy Term"
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.dataType', 'Data Type')}
                    info={FIELD_INFO.keywordtype}
                    required
                >
                    <RHFSearchableSelect
                        name="keywordtype"
                        options={keywordTypeOptions}
                        size="sm"
                    />
                </FieldInfo>
                {isListType && (
                    <FieldInfo
                        label={t(
                            'config.addInput.listValueDataType',
                            'List Value Data Type'
                        )}
                        info={FIELD_INFO.keyworddatatype}
                        required
                    >
                        <RHFSearchableSelect
                            name="keyworddatatype"
                            options={fmKeywordTypeOptions}
                            size="sm"
                        />
                    </FieldInfo>
                )}
                <FieldInfo
                    label={t(
                        'config.addInput.keywordSequence',
                        'Keyword Sequence'
                    )}
                    info={FIELD_INFO.keysequence}
                >
                    <RHFTextInput
                        name="keysequence"
                        transform={(v) => v.replace(/\D/g, '')}
                        placeholder="e.g. 10"
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.parentKeyword', 'Parent Keyword')}
                    info={FIELD_INFO.parentkeyword}
                >
                    <RHFSearchableSelect
                        name="parentkeyword"
                        options={parentKeywordOptions}
                        size="sm"
                    />
                </FieldInfo>
            </SectionHeader>

            {/* Validations Section */}
            <SectionHeader
                title={t('config.addInput.validations', 'Validations')}
                readOnly={readOnly}
            >
                <FieldInfo
                    label={t('config.addInput.mandatory', 'Mandatory')}
                    info={FIELD_INFO.ismandatory}
                    required
                >
                    <MandatoryButtonGroup />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.regex', 'Regex')}
                    info={FIELD_INFO.regex}
                >
                    <RHFTextInput
                        name="regex"
                        placeholder="e.g. ^[A-Z]+$"
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.minValue', 'Minimum Value')}
                    info={FIELD_INFO.minvalue}
                >
                    <RHFTextInput
                        name="minvalue"
                        transform={(v) => v.replace(/[^\d.-]/g, '')}
                        placeholder="0"
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.maxValue', 'Maximum Value')}
                    info={FIELD_INFO.maxvalue}
                >
                    <RHFTextInput
                        name="maxvalue"
                        transform={(v) => v.replace(/[^\d.-]/g, '')}
                        placeholder="100"
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.minLength', 'Minimum Length')}
                    info={FIELD_INFO.minlength}
                >
                    <RHFTextInput
                        name="minlength"
                        transform={(v) => v.replace(/\D/g, '')}
                        placeholder="0"
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.maxLength', 'Maximum Length')}
                    info={FIELD_INFO.maxlength}
                >
                    <RHFTextInput
                        name="maxlength"
                        transform={(v) => v.replace(/\D/g, '')}
                        placeholder="255"
                        size="sm"
                    />
                </FieldInfo>
            </SectionHeader>

            {/* Default Setting Section */}
            <SectionHeader
                title={t('config.addInput.defaultSetting', 'Default Setting')}
                readOnly={readOnly}
            >
                <FieldInfo
                    label={t('config.addInput.defaultValue', 'Default Value')}
                    info={FIELD_INFO.defaultvalue}
                >
                    <RHFTextInput name="defaultvalue" size="sm" />
                </FieldInfo>
                <FieldInfo
                    label={t(
                        'config.addInput.defaultVisibility',
                        'Default Visibility'
                    )}
                    info={FIELD_INFO.defaultvisibility}
                    required
                >
                    <RHFSearchableSelect
                        name="defaultvisibility"
                        options={visibilityOptions}
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.defaultAccess', 'Default Access')}
                    info={FIELD_INFO.defaultaccess}
                    required
                >
                    <RHFSearchableSelect
                        name="defaultaccess"
                        options={accessOptions}
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t(
                        'config.addInput.defaultValueAdditionStep',
                        'Default Value Addition Step'
                    )}
                    info={FIELD_INFO.defaultvalueadditionstep}
                >
                    <RHFTextInput name="defaultvalueadditionstep" size="sm" />
                </FieldInfo>
            </SectionHeader>

            {/* Applicability Section */}
            <SectionHeader
                title={t('config.addInput.applicability', 'Applicability')}
                defaultOpen={false}
                readOnly={readOnly}
            >
                {hasVersionOptions && (
                    <>
                        <FieldInfo
                            label={t(
                                'config.addInput.fromVersionId',
                                'From Version Id'
                            )}
                            info={FIELD_INFO.fromversionid}
                            required
                        >
                            <RHFSearchableSelect
                                name="fromversionid"
                                options={fpvlOptions}
                                size="sm"
                            />
                        </FieldInfo>
                        <FieldInfo
                            label={t(
                                'config.addInput.toVersionId',
                                'To Version Id'
                            )}
                            info={FIELD_INFO.toversionid}
                        >
                            <RHFSearchableSelect
                                name="toversionid"
                                options={fpvlOptions}
                                size="sm"
                            />
                        </FieldInfo>
                    </>
                )}
                <FieldInfo
                    label={t(
                        'config.addInput.fromEffectiveDate',
                        'From Effective Date'
                    )}
                    info={FIELD_INFO.fromeffectivedate}
                    required
                >
                    <RHFDateInput
                        name="fromeffectivedate"
                        storeAsString
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t(
                        'config.addInput.toEffectiveDate',
                        'To Effective Date'
                    )}
                    info={FIELD_INFO.toeffectivedate}
                >
                    <RHFDateInput
                        name="toeffectivedate"
                        storeAsString
                        minDate={
                            fromeffectivedate
                                ? new Date(fromeffectivedate)
                                : undefined
                        }
                        size="sm"
                    />
                </FieldInfo>
            </SectionHeader>

            {/* Others Section */}
            <SectionHeader
                title={t('config.addInput.others', 'Others')}
                defaultOpen={false}
                readOnly={readOnly}
            >
                <FieldInfo
                    label={t('config.addInput.addOnType', 'Add on Type')}
                    info={FIELD_INFO.addonstype}
                >
                    <RHFTextInput name="addonstype" size="sm" />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.inputOutput', 'Input / Output')}
                    info={FIELD_INFO.inputoroutput}
                    required
                >
                    <RHFSearchableSelect
                        name="inputoroutput"
                        options={ipopOptions}
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t(
                        'config.addInput.keywordSection',
                        'Keyword Section'
                    )}
                    info={FIELD_INFO.keywordsection}
                >
                    <RHFSearchableSelect
                        name="keywordsectiondropdown"
                        options={keywordGroupOptions}
                        placeholder={t(
                            'config.addInput.selectKeywordSection',
                            'Select keyword section'
                        )}
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.coverageCode', 'Coverage Code')}
                    info={FIELD_INFO.coveragecode}
                >
                    <RHFSearchableSelect
                        name="coveragecode"
                        options={coverageCodeOptions}
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t('config.addInput.riskItemCode', 'Risk Item Code')}
                    info={FIELD_INFO.riskitemcode}
                >
                    <RHFSearchableSelect
                        name="riskitemcode"
                        options={riskItemCodeOptions}
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t(
                        'config.addInput.coverageRiskCategory',
                        'Coverage Risk Category'
                    )}
                    info={FIELD_INFO.coverageriskcategory}
                >
                    <RHFSearchableSelect
                        name="coverageriskcategory"
                        options={coverageRiskCategoryOptions}
                        size="sm"
                    />
                </FieldInfo>
                <FieldInfo
                    label={t(
                        'config.addInput.checkFieldSource',
                        'Check Field Source ?'
                    )}
                    info={FIELD_INFO.chkfieldsource}
                >
                    <div className="[&_button]:border [&_button]:border-slate-300 dark:[&_button]:border-slate-600 [&_button]:rounded-full">
                        <RHFToggle name="chkfieldsource" size="md" />
                    </div>
                </FieldInfo>
            </SectionHeader>

            {/* Field Source Configuration Repeater */}
            {chkfieldsource && (
                <SectionHeader
                    title={t(
                        'config.addInput.fieldSourceConfig',
                        'Field Source Configuration'
                    )}
                    readOnly={readOnly}
                >
                    <div className="col-span-full space-y-3">
                        {/* Add Row Button */}
                        {readOnly ? null : (
                            <div className="flex justify-end">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    icon={<Plus className="w-4 h-4" />}
                                    onClick={handleAddFieldSourceRow}
                                >
                                    {t(
                                        'config.addInput.addFieldSource',
                                        'Add Row'
                                    )}
                                </Button>
                            </div>
                        )}

                        {fieldSourceRows.length === 0 ? (
                            <div className="text-center py-6 text-sm text-gray-500 dark:text-slate-400">
                                {t(
                                    'config.addInput.noFieldSources',
                                    'No field sources added. Click "Add Row" to start.'
                                )}
                            </div>
                        ) : (
                            <>
                                {/* Header */}
                                <div className="grid grid-cols-[1fr_1fr_1fr_48px] gap-2 px-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                                    <span>
                                        {t(
                                            'config.addInput.storePriority',
                                            'Store Priority'
                                        )}
                                    </span>
                                    <span>
                                        {t(
                                            'config.addInput.sourceType',
                                            'Source Type'
                                        )}{' '}
                                        <span className="text-red-500">*</span>
                                    </span>
                                    <span>
                                        {t(
                                            'config.addInput.fieldValueSource',
                                            'Field Value Source'
                                        )}{' '}
                                        <span className="text-red-500">*</span>
                                    </span>
                                    <span />
                                </div>

                                {/* Rows */}
                                {fieldSourceRows.map((row, index) => (
                                    <FieldSourceRowItem
                                        key={row.id}
                                        index={index}
                                        sourceTypeOptions={sourceTypeOptions}
                                        onRemove={() =>
                                            handleRemoveFieldSourceRow(index)
                                        }
                                        readOnly={readOnly}
                                    />
                                ))}
                            </>
                        )}
                    </div>
                </SectionHeader>
            )}
        </div>
    )
}
