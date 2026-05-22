import {
    AlertTriangle,
    Calendar,
    Loader2,
    Settings,
    SlidersHorizontal,
} from 'lucide-react'

import { Button, Input } from '@/components/ui'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { FormSection } from '@/components/ui/form-inputs/FormSection'
import { RHFSelect } from '@/components/ui/form-inputs/rhf'
import { Textarea } from '@/components/ui/form-inputs/Textarea'
import { useTranslation } from '@/context/LanguageContext'

import { FormulaTextarea } from '../../../../components/Formula/FormulaTextarea'
import type { ErrorsApplicabilityTabProps } from '../../../../types'

export function ErrorsApplicabilityTab({
    handleSaveErrorDetails,
    isSaving,
    isFormDirty,
    applicabilityFormula,
    applicabilityFormulaRef,
    insertApplicabilityOperator,
    keywordLookups,
    categorizedData,
    applicableFrom,
    applicableUpto,
    state,
    errorMessage,
    errorCode,
    additionalResponseKeys,
    versionOptions,
    countryOptions,
    ruleTypeOptions,
    onErrorOptions,
    setValue,
}: ErrorsApplicabilityTabProps) {
    const { t } = useTranslation()

    return (
        <div className="space-y-4">
            {/* Applicability */}
            <FormSection
                icon={<SlidersHorizontal />}
                title={t(
                    'config.validations.ruleSetupDetail.applicability',
                    'Applicability'
                )}
                subtitle={t(
                    'config.validations.ruleSetupDetail.applicabilityDesc',
                    'Define rule applicability formula'
                )}
                theme="emerald"
                action={
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSaveErrorDetails}
                        disabled={isSaving || !isFormDirty}
                    >
                        {isSaving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                        ) : null}
                        {t(
                            'config.validations.ruleSetupDetail.saveErrorData',
                            'Save Errors & Applicability'
                        )}
                    </Button>
                }
            >
                <FormField
                    label={t(
                        'config.validations.ruleSetupDetail.applicabilityFormula',
                        'Formula For Rule Applicability (optional)'
                    )}
                    size="sm"
                >
                    <FormulaTextarea
                        value={applicabilityFormula}
                        onChange={(val) =>
                            setValue('applicabilityFormula', val)
                        }
                        editorRef={applicabilityFormulaRef}
                        onInsertOperator={insertApplicabilityOperator}
                        lookups={keywordLookups}
                        categorizedData={categorizedData}
                        functionSets={[]}
                        hideOperators
                    />
                </FormField>
            </FormSection>

            {/* Validity */}
            <FormSection
                icon={<Calendar />}
                title={t(
                    'config.validations.ruleSetupDetail.validity',
                    'Validity'
                )}
                subtitle={t(
                    'config.validations.ruleSetupDetail.validityDesc',
                    'Set date ranges, versions and region'
                )}
                theme="amber"
            >
                <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <FormField
                            label={t(
                                'config.validations.ruleSetupDetail.applicableFrom',
                                'Applicable From'
                            )}
                            size="sm"
                        >
                            <DatePicker
                                value={
                                    applicableFrom
                                        ? (() => {
                                              const [y, m, d] = applicableFrom
                                                  .split('-')
                                                  .map(Number)
                                              return new Date(y, m - 1, d)
                                          })()
                                        : null
                                }
                                onChange={(date) => {
                                    if (date) {
                                        const y = date.getFullYear()
                                        const m = String(
                                            date.getMonth() + 1
                                        ).padStart(2, '0')
                                        const d = String(
                                            date.getDate()
                                        ).padStart(2, '0')
                                        setValue(
                                            'applicableFrom',
                                            `${y}-${m}-${d}`
                                        )
                                    } else {
                                        setValue('applicableFrom', '')
                                    }
                                }}
                                placeholder={t(
                                    'config.validations.ruleSetupDetail.selectDate',
                                    'Select date'
                                )}
                                size="sm"
                            />
                        </FormField>

                        <FormField
                            label={t(
                                'config.validations.ruleSetupDetail.applicableUpto',
                                'Applicable Upto'
                            )}
                            size="sm"
                        >
                            <DatePicker
                                value={
                                    applicableUpto
                                        ? (() => {
                                              const [y, m, d] = applicableUpto
                                                  .split('-')
                                                  .map(Number)
                                              return new Date(y, m - 1, d)
                                          })()
                                        : null
                                }
                                onChange={(date) => {
                                    if (date) {
                                        const y = date.getFullYear()
                                        const m = String(
                                            date.getMonth() + 1
                                        ).padStart(2, '0')
                                        const d = String(
                                            date.getDate()
                                        ).padStart(2, '0')
                                        setValue(
                                            'applicableUpto',
                                            `${y}-${m}-${d}`
                                        )
                                    } else {
                                        setValue('applicableUpto', '')
                                    }
                                }}
                                placeholder={t(
                                    'config.validations.ruleSetupDetail.selectDate',
                                    'Select date'
                                )}
                                size="sm"
                            />
                        </FormField>

                        <RHFSelect
                            name="fromVersionId"
                            label={t(
                                'config.validations.ruleSetupDetail.fromVersionId',
                                'From Version Id'
                            )}
                            options={versionOptions}
                            placeholder={t(
                                'config.validations.ruleSetupDetail.selectVersion',
                                'Select'
                            )}
                            searchable
                            allowFreeText
                            size="sm"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <RHFSelect
                            name="toVersionId"
                            label={t(
                                'config.validations.ruleSetupDetail.toVersionId',
                                'To Version Id'
                            )}
                            options={versionOptions}
                            placeholder={t(
                                'config.validations.ruleSetupDetail.selectVersion',
                                'Select'
                            )}
                            searchable
                            allowFreeText
                            size="sm"
                        />

                        <RHFSelect
                            name="country"
                            label={t(
                                'config.validations.ruleSetupDetail.country',
                                'Country'
                            )}
                            options={countryOptions}
                            placeholder={t(
                                'config.validations.ruleSetupDetail.selectCountry',
                                'Select'
                            )}
                            searchable
                            allowFreeText
                            size="sm"
                        />

                        <FormField
                            label={t(
                                'config.validations.ruleSetupDetail.state',
                                'State'
                            )}
                            size="sm"
                        >
                            <Input
                                value={state}
                                onChange={(e) =>
                                    setValue('state', e.target.value)
                                }
                                placeholder={t(
                                    'config.validations.ruleSetupDetail.enterState',
                                    'Enter State'
                                )}
                                size="sm"
                            />
                        </FormField>
                    </div>
                </div>
            </FormSection>

            {/* Error */}
            <FormSection
                icon={<AlertTriangle />}
                title={t('config.validations.ruleSetupDetail.error', 'Error')}
                subtitle={t(
                    'config.validations.ruleSetupDetail.errorDesc',
                    'Configure error message and code'
                )}
                theme="rose"
            >
                <div className="space-y-3">
                    <FormField
                        label={t(
                            'config.validations.ruleSetupDetail.errorMessage',
                            'Error Message'
                        )}
                        size="sm"
                    >
                        <Input
                            type="text"
                            value={errorMessage}
                            onChange={(e) =>
                                setValue('errorMessage', e.target.value)
                            }
                            placeholder={t(
                                'config.validations.ruleSetupDetail.enterMessage',
                                'Enter message'
                            )}
                            size="sm"
                        />
                    </FormField>

                    <FormField
                        label={t(
                            'config.validations.ruleSetupDetail.customErrorCode',
                            'Custom Error Code'
                        )}
                        size="sm"
                    >
                        <Input
                            type="text"
                            value={errorCode}
                            onChange={(e) =>
                                setValue('errorCode', e.target.value)
                            }
                            placeholder={t(
                                'config.validations.ruleSetupDetail.enterErrorCode',
                                'Enter Error Code'
                            )}
                            size="sm"
                        />
                    </FormField>
                </div>
            </FormSection>

            {/* Additional Details */}
            <FormSection
                icon={<Settings />}
                title={t(
                    'config.validations.ruleSetupDetail.additionalDetails',
                    'Additional Details (Optional)'
                )}
                subtitle={t(
                    'config.validations.ruleSetupDetail.additionalDetailsDesc',
                    'Rule type, error handling and response keys'
                )}
                theme="blue"
            >
                <div className="space-y-3">
                    <RHFSelect
                        name="validationRuleType"
                        label={t(
                            'config.validations.ruleSetupDetail.validationRuleType',
                            'Validation Rule Type'
                        )}
                        options={ruleTypeOptions}
                        placeholder={t(
                            'config.validations.ruleSetupDetail.selectRuleType',
                            'Select Rule Type'
                        )}
                        searchable
                        allowFreeText
                        size="sm"
                    />

                    <RHFSelect
                        name="onError"
                        label={t(
                            'config.validations.ruleSetupDetail.onError',
                            'On Error'
                        )}
                        options={onErrorOptions}
                        placeholder={t(
                            'config.validations.ruleSetupDetail.selectOnError',
                            'Select'
                        )}
                        allowFreeText
                        size="sm"
                    />

                    <FormField
                        label={t(
                            'config.validations.ruleSetupDetail.additionalResponseKeys',
                            'Additional Response Keys'
                        )}
                        size="sm"
                    >
                        <Textarea
                            value={additionalResponseKeys}
                            onChange={(e) =>
                                setValue(
                                    'additionalResponseKeys',
                                    e.target.value
                                )
                            }
                            placeholder={t(
                                'config.validations.ruleSetupDetail.enterResponseKeys',
                                'Enter response keys...'
                            )}
                            rows={2}
                            size="sm"
                        />
                    </FormField>
                </div>
            </FormSection>
        </div>
    )
}
