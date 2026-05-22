/**
 * ProductInfoStep - Insured product information
 * Maps to: Product Section, Inco Terms, Basis of Valuation
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Package, Ship } from 'lucide-react'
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
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { Select } from '@/components/ui'

interface ProductInfoStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const ProductInfoStep: React.FC<ProductInfoStepProps> = ({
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
        'MARINESECTION',
        'INCOTERMS',
        'BASISOFVALUATION',
        'EXPERIENCE',
        'ASSOCIATION',
    ])
    const sectionOptions = getOptions('MARINESECTION')
    const incoTermsOptions = getOptions('INCOTERMS')
    const valuationOptions = getOptions('BASISOFVALUATION')
    const experienceOptions = getOptions('EXPERIENCE')
    const associationOptions = getOptions('ASSOCIATION')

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
    const productFields = getSectionFields(MARINE_SECTIONS.PRODUCT_INFO)
    const transitFields = getSectionFields(MARINE_SECTIONS.TRANSIT_DETAILS)
    const transporterFields = getSectionFields(MARINE_SECTIONS.TRANSPORTER_INFO)

    return (
        <div className="space-y-4">
            <StepHeader
                title={t(
                    'marine.insuredProductInfo',
                    'Insured Product Information'
                )}
                subtitle={t(
                    'marine.insuredProductInfoDesc',
                    'Product and transit details'
                )}
            />

            {/* Product Details */}
            <Section
                title={t('marine.productDetails', 'Product Details')}
                icon={<Package className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.productSection', 'Product Section')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <Select
                            value={formData.productSection}
                            onChange={(value) =>
                                updateFormData({
                                    productSection: value as string,
                                })
                            }
                            options={sectionOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.incoTerms', 'Inco Terms')}
                        </label>
                        <Select
                            value={formData.incoTerms}
                            onChange={(value) =>
                                updateFormData({ incoTerms: value as string })
                            }
                            options={incoTermsOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.basisOfValuation', 'Basis of Valuation')}
                            <span className="text-rose-500 ml-0.5">*</span>
                        </label>
                        <Select
                            value={formData.basisOfValuation}
                            onChange={(value) =>
                                updateFormData({
                                    basisOfValuation: value as string,
                                })
                            }
                            options={valuationOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                </div>

                {/* Dynamic product fields from ProductConfig */}
                {productFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={productFields}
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

            {/* Transit Details */}
            <Section
                title={t('marine.transitDetails', 'Transit Details')}
                icon={<Ship className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.incidentalPercent', 'Incidental %')}
                        </label>
                        <div className="relative">
                            <input
                                type="number"
                                value={formData.incidentalPercent}
                                onChange={(e) =>
                                    updateFormData({
                                        incidentalPercent: e.target.value,
                                    })
                                }
                                disabled={readOnly}
                                placeholder="10"
                                className="w-full h-11 px-4 pr-8 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                                %
                            </span>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t('marine.ageOfVessel', 'Age of Vessel')}
                        </label>
                        <input
                            type="text"
                            value={formData.ageOfVessel || ''}
                            onChange={(e) =>
                                updateFormData({ ageOfVessel: e.target.value })
                            }
                            disabled={readOnly}
                            placeholder={t('marine.enterAge', 'Enter age')}
                            className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                        />
                    </div>
                    <div className="flex items-center h-[68px]">
                        <YesNoToggle
                            label={t(
                                'marine.containerized',
                                'Containerized / On deck?'
                            )}
                            value={formData.isContainerized}
                            onChange={(val) =>
                                updateFormData({
                                    isContainerized: val as 'Y' | 'N',
                                })
                            }
                            readOnly={readOnly}
                        />
                    </div>
                </div>

                {/* Dynamic transit fields from ProductConfig */}
                {transitFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={transitFields}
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

            {/* Transporter Details */}
            <Section
                title={t('marine.transporterDetails', 'Transporter Details')}
                icon={<Ship className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t(
                                'marine.transporterExperience',
                                'Transporter Experience'
                            )}
                        </label>
                        <Select
                            value={formData.transporterExperience || ''}
                            onChange={(value) =>
                                updateFormData({
                                    transporterExperience: value as string,
                                })
                            }
                            options={experienceOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t(
                                'marine.associationWithTransporter',
                                'Association with Transporter'
                            )}
                        </label>
                        <Select
                            value={formData.associationWithTransporter || ''}
                            onChange={(value) =>
                                updateFormData({
                                    associationWithTransporter: value as string,
                                })
                            }
                            options={associationOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={readOnly}
                            size="md"
                        />
                    </div>
                </div>

                {/* Dynamic transporter fields from ProductConfig */}
                {transporterFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={transporterFields}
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
        </div>
    )
}

export default ProductInfoStep
