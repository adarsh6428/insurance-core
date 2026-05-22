/**
 * FinancierStep - Financier and E-Insurance details
 * Maps to: Financier Details, E-Insurance sections
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Building, CreditCard } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    YesNoToggle,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../../Shared/components'
import { useStepFieldHandler } from '../../../../Shared/hooks'
import { MARINE_SECTIONS } from '../../../../Shared/constants/sectionNames'
import type { MsvFormData } from '../../types'
import { Select } from '@/components/ui'

interface FinancierStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const FinancierStep: React.FC<FinancierStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getKeywordOptions,
        checkFieldVisibility,
    } = useProductConfig()

    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const formData = (propsFormData ?? formContext?.getValues()) as MsvFormData
    const updateFormData =
        propsUpdateFormData ??
        ((updates: Partial<MsvFormData>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Get dynamic fields from ProductConfig
    const financierFields = getSectionFields(MARINE_SECTIONS.FINANCIER_DETAILS)
    const eInsuranceFields = getSectionFields(MARINE_SECTIONS.E_INSURANCE)

    // Update financier field
    const updateFinancier = (field: string, value: string) => {
        updateFormData({
            financier: { ...formData.financier, [field]: value },
        })
    }

    // Update e-insurance field
    const updateEInsurance = (field: string, value: string) => {
        updateFormData({
            eInsurance: { ...formData.eInsurance, [field]: value },
        })
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.financierDetails', 'Financier Details')}
                subtitle={t(
                    'marine.financierDetailsDesc',
                    'Bank and financier information for the shipment'
                )}
            />

            {/* Financier Details */}
            <Section
                title={t('marine.financierInfo', 'Financier Information')}
                icon={<Building className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.agreementType', 'Agreement Type')}
                        </label>
                        <Select
                            value={formData.financier.agreementType || ''}
                            onChange={(value) =>
                                updateFinancier(
                                    'agreementType',
                                    value as string
                                )
                            }
                            options={[
                                {
                                    value: 'HYPOTHECATION',
                                    label: t(
                                        'marine.hypothecation',
                                        'Hypothecation'
                                    ),
                                },
                                {
                                    value: 'PLEDGE',
                                    label: t('marine.pledge', 'Pledge'),
                                },
                                {
                                    value: 'ASSIGNMENT',
                                    label: t('marine.assignment', 'Assignment'),
                                },
                                {
                                    value: 'NONE',
                                    label: t('common.none', 'None'),
                                },
                            ]}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t(
                                'marine.financierCompanyName',
                                'Financier Company Name'
                            )}
                        </label>
                        <input
                            type="text"
                            value={
                                formData.financier.financierCompanyName || ''
                            }
                            onChange={(e) =>
                                updateFinancier(
                                    'financierCompanyName',
                                    e.target.value
                                )
                            }
                            disabled={readOnly}
                            placeholder={t(
                                'marine.enterFinancierName',
                                'Enter financier name'
                            )}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.branchName', 'Branch Name')}
                        </label>
                        <input
                            type="text"
                            value={formData.financier.branchName || ''}
                            onChange={(e) =>
                                updateFinancier('branchName', e.target.value)
                            }
                            disabled={readOnly}
                            placeholder={t(
                                'marine.enterBranchName',
                                'Enter branch name'
                            )}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t(
                                'marine.loanAccountNumber',
                                'Loan Account Number'
                            )}
                        </label>
                        <input
                            type="text"
                            value={formData.financier.loanAccountNumber || ''}
                            onChange={(e) =>
                                updateFinancier(
                                    'loanAccountNumber',
                                    e.target.value
                                )
                            }
                            disabled={readOnly}
                            placeholder={t(
                                'marine.enterLoanAccountNumber',
                                'Enter loan account number'
                            )}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                </div>

                <div className="mt-4 space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                        {t(
                            'marine.financierAddress',
                            'Financier Company Address'
                        )}
                    </label>
                    <textarea
                        value={formData.financier.financierAddress || ''}
                        onChange={(e) =>
                            updateFinancier('financierAddress', e.target.value)
                        }
                        disabled={readOnly}
                        rows={2}
                        placeholder={t(
                            'marine.enterFinancierAddress',
                            'Enter financier address'
                        )}
                        className="w-full px-4 py-3 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 resize-none"
                    />
                </div>

                {/* Dynamic financier fields from ProductConfig */}
                {financierFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={financierFields}
                            values={values}
                            onChange={handleFieldChange}
                            getOptions={getKeywordOptions}
                            checkVisibility={checkFieldVisibility}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            columns={2}
                        />
                    </div>
                )}
            </Section>

            {/* E-Insurance Details */}
            <Section
                title={t(
                    'marine.eInsuranceDetails',
                    'E-Insurance Account Details'
                )}
                icon={<CreditCard className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                <div className="p-4 rounded-xl bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-primary-800">
                    <div className="space-y-4">
                        <YesNoToggle
                            label={t(
                                'marine.hasEInsurance',
                                'Do your customer have e-Insurance Account?'
                            )}
                            value={formData.eInsurance.hasEInsurance}
                            onChange={(val) =>
                                updateEInsurance('hasEInsurance', val)
                            }
                            readOnly={readOnly}
                        />

                        {formData.eInsurance.hasEInsurance === 'Y' && (
                            <div className="space-y-1.5">
                                <label className="block text-xs font-semibold text-primary-700 dark:text-primary-400 uppercase tracking-wide">
                                    {t('marine.eiaNumber', 'EIA Number')}
                                </label>
                                <input
                                    type="text"
                                    value={formData.eInsurance.eiaNumber || ''}
                                    onChange={(e) =>
                                        updateEInsurance(
                                            'eiaNumber',
                                            e.target.value
                                        )
                                    }
                                    disabled={readOnly}
                                    placeholder={t(
                                        'marine.enterEiaNumber',
                                        'Enter EIA number'
                                    )}
                                    className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-primary-200 dark:border-primary-700 focus:border-primary-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                                />
                                <p className="text-xs text-primary-600 dark:text-primary-400">
                                    {t(
                                        'marine.eiaHelperText',
                                        'If customer already has EIA number, fetch & display here'
                                    )}
                                </p>
                            </div>
                        )}

                        {formData.eInsurance.hasEInsurance === 'N' && (
                            <>
                                <YesNoToggle
                                    label={t(
                                        'marine.wantsEInsurance',
                                        'Do your customer wants to create e-Insurance Account?'
                                    )}
                                    value={formData.eInsurance.wantsToCreate}
                                    onChange={(val) =>
                                        updateEInsurance('wantsToCreate', val)
                                    }
                                    readOnly={readOnly}
                                />

                                {formData.eInsurance.wantsToCreate === 'Y' && (
                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-semibold text-primary-700 dark:text-primary-400 uppercase tracking-wide">
                                            {t(
                                                'marine.insuranceRepository',
                                                'Insurance Repository'
                                            )}
                                        </label>
                                        <Select
                                            value={
                                                formData.eInsurance
                                                    .insuranceRepository || ''
                                            }
                                            onChange={(value) =>
                                                updateEInsurance(
                                                    'insuranceRepository',
                                                    value as string
                                                )
                                            }
                                            options={[
                                                {
                                                    value: 'NSDL',
                                                    label: t(
                                                        'marine.nsdl',
                                                        'NSDL'
                                                    ),
                                                },
                                                {
                                                    value: 'CDSL',
                                                    label: t(
                                                        'marine.cdsl',
                                                        'CDSL'
                                                    ),
                                                },
                                                {
                                                    value: 'CAMS',
                                                    label: t(
                                                        'marine.cams',
                                                        'CAMS'
                                                    ),
                                                },
                                                {
                                                    value: 'KARVY',
                                                    label: t(
                                                        'marine.karvy',
                                                        'KARVY'
                                                    ),
                                                },
                                            ]}
                                            placeholder={t(
                                                'common.select',
                                                'Select...'
                                            )}
                                            disabled={readOnly}
                                            size="md"
                                        />
                                    </div>
                                )}
                            </>
                        )}

                        {/* Dynamic e-insurance fields from ProductConfig */}
                        {eInsuranceFields.length > 0 && (
                            <div className="mt-4">
                                <DynamicFieldGroup
                                    fields={eInsuranceFields}
                                    values={values}
                                    onChange={handleFieldChange}
                                    getOptions={getKeywordOptions}
                                    checkVisibility={checkFieldVisibility}
                                    errorFields={errorFields}
                                    readOnly={readOnly}
                                    columns={2}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </Section>
        </div>
    )
}

export default FinancierStep
