/**
 * ProposerStep - Proposer contact details and CKYC verification
 * Maps to: Proposer Details, CKYC section
 */
import React, { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { User, Building2, CreditCard, Search } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    YesNoToggle,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../../Shared/components'
import { useStepFieldHandler } from '../../../../Shared/hooks'
import {
    MARINE_SECTIONS,
    PROPOSER_SECTIONS,
} from '../../../../Shared/constants/sectionNames'
import { Button } from '@/components/ui/Button'
import type { MsvFormData } from '../../types'

interface ProposerStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const ProposerStep: React.FC<ProposerStepProps> = ({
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
    const [hasCkyc, setHasCkyc] = useState<'Y' | 'N'>('N')
    const [hasPan, setHasPan] = useState<'Y' | 'N'>('Y')
    const [ckycNumber, setCkycNumber] = useState('')
    const [isVerifying, setIsVerifying] = useState(false)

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
    const ckycFields = getSectionFields(MARINE_SECTIONS.CKYC_VERIFICATION)
    const contactFields = getSectionFields(PROPOSER_SECTIONS.CONTACT)
    const addressFields = getSectionFields(PROPOSER_SECTIONS.ADDRESS)
    const orgFields = getSectionFields(MARINE_SECTIONS.ORGANIZATION_DETAILS)

    // Mock CKYC verification
    const handleVerifyCkyc = async () => {
        setIsVerifying(true)
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500))
        setIsVerifying(false)
    }

    const isCorporate = formData.customerType === 'CORPORATE'

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.proposerDetails', 'Proposer Contact Details')}
                subtitle={t(
                    'marine.proposerDetailsDesc',
                    'Contact information of the policy holder'
                )}
            />

            {/* CKYC Verification */}
            <Section
                title={t('marine.ckycVerification', 'CKYC Verification')}
                icon={<CreditCard className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                <div className="p-4 rounded-xl bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-primary-800">
                    <div className="space-y-4">
                        <YesNoToggle
                            label={t(
                                'marine.hasCkyc',
                                'Do your customer have CKYC Number?'
                            )}
                            value={hasCkyc}
                            onChange={(val) => setHasCkyc(val as 'Y' | 'N')}
                            readOnly={readOnly}
                        />

                        {hasCkyc === 'Y' && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                <div className="md:col-span-2 space-y-1.5">
                                    <label className="block text-xs font-semibold text-primary-700 dark:text-primary-400 uppercase tracking-wide">
                                        {t('marine.ckycNumber', 'CKYC Number')}
                                    </label>
                                    <input
                                        type="text"
                                        value={ckycNumber}
                                        onChange={(e) =>
                                            setCkycNumber(e.target.value)
                                        }
                                        disabled={readOnly}
                                        placeholder={t(
                                            'marine.enterCkycNumber',
                                            'Enter CKYC number'
                                        )}
                                        className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-primary-200 dark:border-primary-700 focus:border-primary-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                                    />
                                </div>
                                <Button
                                    onClick={handleVerifyCkyc}
                                    disabled={
                                        !ckycNumber || readOnly || isVerifying
                                    }
                                    className="h-11"
                                >
                                    {isVerifying ? (
                                        <span className="flex items-center gap-2">
                                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            {t(
                                                'common.verifying',
                                                'Verifying...'
                                            )}
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-2">
                                            <Search className="w-4 h-4" />
                                            {t(
                                                'marine.fetchDetails',
                                                'Fetch Details'
                                            )}
                                        </span>
                                    )}
                                </Button>
                            </div>
                        )}

                        {hasCkyc === 'N' && (
                            <YesNoToggle
                                label={t(
                                    'marine.hasPan',
                                    'Do your customer have a PAN Number?'
                                )}
                                value={hasPan}
                                onChange={(val) => setHasPan(val as 'Y' | 'N')}
                                readOnly={readOnly}
                            />
                        )}

                        {/* Dynamic CKYC fields from ProductConfig */}
                        {ckycFields.length > 0 && (
                            <div className="mt-4">
                                <DynamicFieldGroup
                                    fields={ckycFields}
                                    values={values}
                                    onChange={handleFieldChange}
                                    getOptions={getKeywordOptions}
                                    checkVisibility={checkFieldVisibility}
                                    errorFields={errorFields}
                                    readOnly={readOnly}
                                    columns={3}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </Section>

            {/* Contact Details */}
            <Section
                title={
                    isCorporate
                        ? t(
                              'marine.organizationDetails',
                              'Organisation Contact Details'
                          )
                        : t('marine.contactDetails', 'Contact Details')
                }
                icon={
                    isCorporate ? (
                        <Building2 className="w-5 h-5" />
                    ) : (
                        <User className="w-5 h-5" />
                    )
                }
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {isCorporate
                                ? t(
                                      'common.organizationName',
                                      'Organisation Name'
                                  )
                                : t('common.fullName', 'Full Name')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <input
                            type="text"
                            value={(formData as any).proposerName || ''}
                            onChange={(e) =>
                                updateFormData({
                                    proposerName: e.target.value,
                                } as any)
                            }
                            disabled={readOnly}
                            placeholder={
                                isCorporate
                                    ? t(
                                          'common.enterOrgName',
                                          'Enter organisation name'
                                      )
                                    : t('common.enterName', 'Enter full name')
                            }
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('common.email', 'Email Address')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <input
                            type="email"
                            value={(formData as any).proposerEmail || ''}
                            onChange={(e) =>
                                updateFormData({
                                    proposerEmail: e.target.value,
                                } as any)
                            }
                            disabled={readOnly}
                            placeholder={t(
                                'common.enterEmail',
                                'Enter email address'
                            )}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('common.phone', 'Phone Number')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <input
                            type="tel"
                            value={(formData as any).proposerPhone || ''}
                            onChange={(e) =>
                                updateFormData({
                                    proposerPhone: e.target.value,
                                } as any)
                            }
                            disabled={readOnly}
                            placeholder={t(
                                'common.enterPhone',
                                'Enter phone number'
                            )}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('common.pan', 'PAN Number')}
                        </label>
                        <input
                            type="text"
                            value={(formData as any).proposerPan || ''}
                            onChange={(e) =>
                                updateFormData({
                                    proposerPan: e.target.value.toUpperCase(),
                                } as any)
                            }
                            disabled={readOnly}
                            placeholder={t(
                                'common.enterPan',
                                'Enter PAN number'
                            )}
                            maxLength={10}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 uppercase"
                        />
                    </div>
                </div>

                {/* Dynamic contact fields from ProductConfig */}
                {contactFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={contactFields}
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

            {/* Address */}
            <Section
                title={t('common.address', 'Address')}
                icon={<Building2 className="w-5 h-5" />}
            >
                <div className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('common.addressLine', 'Address')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <textarea
                            value={(formData as any).proposerAddress || ''}
                            onChange={(e) =>
                                updateFormData({
                                    proposerAddress: e.target.value,
                                } as any)
                            }
                            disabled={readOnly}
                            rows={2}
                            placeholder={t(
                                'common.enterAddress',
                                'Enter complete address'
                            )}
                            className="w-full px-4 py-3 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 resize-none"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('common.city', 'City')}
                                <span className="text-rose-500 ml-0.5">*</span>
                            </label>
                            <input
                                type="text"
                                value={(formData as any).proposerCity || ''}
                                onChange={(e) =>
                                    updateFormData({
                                        proposerCity: e.target.value,
                                    } as any)
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'common.enterCity',
                                    'Enter city'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('common.state', 'State')}
                                <span className="text-rose-500 ml-0.5">*</span>
                            </label>
                            <input
                                type="text"
                                value={(formData as any).proposerState || ''}
                                onChange={(e) =>
                                    updateFormData({
                                        proposerState: e.target.value,
                                    } as any)
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'common.enterState',
                                    'Enter state'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('common.pincode', 'Pincode')}
                                <span className="text-rose-500 ml-0.5">*</span>
                            </label>
                            <input
                                type="text"
                                value={(formData as any).proposerPincode || ''}
                                onChange={(e) =>
                                    updateFormData({
                                        proposerPincode: e.target.value,
                                    } as any)
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'common.enterPincode',
                                    'Enter pincode'
                                )}
                                maxLength={6}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                {t('common.gstin', 'GSTIN')}
                            </label>
                            <input
                                type="text"
                                value={(formData as any).proposerGstin || ''}
                                onChange={(e) =>
                                    updateFormData({
                                        proposerGstin:
                                            e.target.value.toUpperCase(),
                                    } as any)
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'common.enterGstin',
                                    'Enter GSTIN'
                                )}
                                maxLength={15}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 uppercase"
                            />
                        </div>
                    </div>
                </div>

                {/* Dynamic address fields from ProductConfig */}
                {addressFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={addressFields}
                            values={values}
                            onChange={handleFieldChange}
                            getOptions={getKeywordOptions}
                            checkVisibility={checkFieldVisibility}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            columns={4}
                        />
                    </div>
                )}
            </Section>

            {/* Organization Details (Corporate only) */}
            {isCorporate && orgFields.length > 0 && (
                <Section
                    title={t(
                        'marine.organizationDetails',
                        'Organisation Contact Details'
                    )}
                    icon={<Building2 className="w-5 h-5" />}
                >
                    <DynamicFieldGroup
                        fields={orgFields}
                        values={values}
                        onChange={handleFieldChange}
                        getOptions={getKeywordOptions}
                        checkVisibility={checkFieldVisibility}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        columns={3}
                    />
                </Section>
            )}
        </div>
    )
}

export default ProposerStep
