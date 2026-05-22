/**
 * VoyageDetailsStep - Voyage origin, destination, and timing
 * Maps to: Voyage Details section
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Navigation, MapPin, Calendar } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../../Shared/components'
import { useStepFieldHandler } from '../../../../Shared/hooks'
import { MARINE_SECTIONS } from '../../../../Shared/constants/sectionNames'
import type { MsvFormData } from '../../types'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { Select } from '@/components/ui'

interface VoyageDetailsStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const VoyageDetailsStep: React.FC<VoyageDetailsStepProps> = ({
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

    // Load master keywords
    const { getOptions } = useMasterKeywordOptions([
        'VOYAGETYPE',
        'MODEOFTRANSIT',
    ])
    const voyageTypeOptions = getOptions('VOYAGETYPE')
    const modeOfTransitOptions = getOptions('MODEOFTRANSIT')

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
    const voyageFields = getSectionFields(MARINE_SECTIONS.VOYAGE_DETAILS)
    const dateFields = getSectionFields(MARINE_SECTIONS.VOYAGE_DATES)
    const originFields = getSectionFields(MARINE_SECTIONS.ORIGIN_DETAILS)
    const destFields = getSectionFields(MARINE_SECTIONS.DESTINATION_DETAILS)

    // Update nested voyage details
    const updateVoyageDetails = (field: string, value: string) => {
        updateFormData({
            voyageDetails: { ...formData.voyageDetails, [field]: value },
        })
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.voyageDetails', 'Voyage Details')}
                subtitle={t(
                    'marine.voyageDetailsDesc',
                    'Origin, destination and timing'
                )}
            />

            {/* Policy Period */}
            <Section
                title={t('marine.policyPeriod', 'Policy Period')}
                icon={<Calendar className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.policyStartDate', 'Policy Start Date')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <input
                            type="date"
                            value={formData.policyStartDate}
                            onChange={(e) =>
                                updateFormData({
                                    policyStartDate: e.target.value,
                                })
                            }
                            disabled={readOnly}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.policyEndDate', 'Policy End Date')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <input
                            type="date"
                            value={formData.policyEndDate}
                            onChange={(e) =>
                                updateFormData({
                                    policyEndDate: e.target.value,
                                })
                            }
                            disabled={readOnly}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.startTime', 'Start Time')}
                        </label>
                        <input
                            type="time"
                            value={formData.policyStartTime}
                            onChange={(e) =>
                                updateFormData({
                                    policyStartTime: e.target.value,
                                })
                            }
                            disabled={readOnly}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                </div>

                {/* Dynamic date fields from ProductConfig */}
                {dateFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={dateFields}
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
            </Section>

            {/* Voyage Type & Mode */}
            <Section
                title={t('marine.voyageInfo', 'Voyage Information')}
                icon={<Navigation className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.voyageType', 'Voyage Type')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <Select
                            value={formData.voyageDetails.voyageType}
                            onChange={(value) =>
                                updateVoyageDetails(
                                    'voyageType',
                                    value as string
                                )
                            }
                            options={voyageTypeOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.modeOfTransit', 'Mode of Transit')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <Select
                            value={formData.voyageDetails.modeOfTransit}
                            onChange={(value) =>
                                updateVoyageDetails(
                                    'modeOfTransit',
                                    value as string
                                )
                            }
                            options={modeOfTransitOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                </div>

                {/* Dynamic voyage fields from ProductConfig */}
                {voyageFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={voyageFields}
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

            {/* Origin */}
            <Section
                title={t('marine.origin', 'Origin')}
                icon={<MapPin className="w-5 h-5" />}
                iconColor="text-emerald-600 dark:text-emerald-400"
            >
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                                {t('marine.country', 'Country')}
                            </label>
                            <input
                                type="text"
                                value={formData.voyageDetails.originCountry}
                                onChange={(e) =>
                                    updateVoyageDetails(
                                        'originCountry',
                                        e.target.value
                                    )
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'marine.enterCountry',
                                    'Enter country'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-emerald-200 dark:border-emerald-700 focus:border-emerald-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                                {t('marine.port', 'Port')}
                            </label>
                            <input
                                type="text"
                                value={formData.voyageDetails.originPort}
                                onChange={(e) =>
                                    updateVoyageDetails(
                                        'originPort',
                                        e.target.value
                                    )
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'marine.enterPort',
                                    'Enter port'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-emerald-200 dark:border-emerald-700 focus:border-emerald-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                                {t('marine.city', 'City')}
                            </label>
                            <input
                                type="text"
                                value={formData.voyageDetails.originCity}
                                onChange={(e) =>
                                    updateVoyageDetails(
                                        'originCity',
                                        e.target.value
                                    )
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'marine.enterCity',
                                    'Enter city'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-emerald-200 dark:border-emerald-700 focus:border-emerald-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                    </div>

                    {/* Dynamic origin fields from ProductConfig */}
                    {originFields.length > 0 && (
                        <div className="mt-4">
                            <DynamicFieldGroup
                                fields={originFields}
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
            </Section>

            {/* Destination */}
            <Section
                title={t('marine.destination', 'Destination')}
                icon={<MapPin className="w-5 h-5" />}
                iconColor="text-rose-600 dark:text-rose-400"
            >
                <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-800">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wide">
                                {t('marine.country', 'Country')}
                            </label>
                            <input
                                type="text"
                                value={
                                    formData.voyageDetails.destinationCountry
                                }
                                onChange={(e) =>
                                    updateVoyageDetails(
                                        'destinationCountry',
                                        e.target.value
                                    )
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'marine.enterCountry',
                                    'Enter country'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-rose-200 dark:border-rose-700 focus:border-rose-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wide">
                                {t('marine.port', 'Port')}
                            </label>
                            <input
                                type="text"
                                value={formData.voyageDetails.destinationPort}
                                onChange={(e) =>
                                    updateVoyageDetails(
                                        'destinationPort',
                                        e.target.value
                                    )
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'marine.enterPort',
                                    'Enter port'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-rose-200 dark:border-rose-700 focus:border-rose-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wide">
                                {t('marine.city', 'City')}
                            </label>
                            <input
                                type="text"
                                value={formData.voyageDetails.destinationCity}
                                onChange={(e) =>
                                    updateVoyageDetails(
                                        'destinationCity',
                                        e.target.value
                                    )
                                }
                                disabled={readOnly}
                                placeholder={t(
                                    'marine.enterCity',
                                    'Enter city'
                                )}
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-rose-200 dark:border-rose-700 focus:border-rose-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                    </div>

                    {/* Dynamic destination fields from ProductConfig */}
                    {destFields.length > 0 && (
                        <div className="mt-4">
                            <DynamicFieldGroup
                                fields={destFields}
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
            </Section>
        </div>
    )
}

export default VoyageDetailsStep
