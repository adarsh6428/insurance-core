/**
 * SiteDetailsStep - Contract site location and details
 * Maps to multiple sections from API:
 * - SITE_ADDRESS: Address fields
 * - SITE_PROXIMITY: Port/River proximity
 * - SITE_STORAGE: Storage & Security
 *
 * Note: Geological condition moved to RiskAssessmentStep
 *
 * ARCHITECTURE:
 * - All fields come dynamically from GetProductInitialData API
 * - NO HARDCODING - field labels, types, validation all from API
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { MapPin, Navigation, Package } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { EngineeringFormData } from '../../../Shared/types'

// Section names for this step
const SECTIONS = {
    ADDRESS: 'SITE_ADDRESS',
    PROXIMITY: 'SITE_PROXIMITY',
    STORAGE: 'SITE_STORAGE',
}

interface SiteDetailsStepProps {
    formData?: EngineeringFormData
    updateFormData?: (updates: Partial<EngineeringFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const SiteDetailsStep: React.FC<SiteDetailsStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields } = useProductConfig()

    // Use shared field handler hook
    const {
        handleFieldChange,
        values,
        isReadOnly,
        errorFields: errors,
    } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    // Show loading if config not loaded
    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Check which sections have fields
    const addressFields = getSectionFields(SECTIONS.ADDRESS)
    const proximityFields = getSectionFields(SECTIONS.PROXIMITY)
    const storageFields = getSectionFields(SECTIONS.STORAGE)

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.siteDetails.title')}
                subtitle={t('steps.siteDetails.subtitle')}
            />

            {/* Site Address */}
            {addressFields.length > 0 && (
                <Section
                    title={t('steps.siteDetails.siteAddress')}
                    icon={<MapPin className="w-5 h-5" />}
                >
                    <DynamicSectionRenderer
                        sections={SECTIONS.ADDRESS}
                        values={values}
                        onChange={handleFieldChange}
                        columns={3}
                        errorFields={errors}
                        readOnly={isReadOnly}
                    />
                </Section>
            )}

            {/* Proximity Details */}
            {proximityFields.length > 0 && (
                <Section
                    title={t('steps.siteDetails.proximityDetails')}
                    icon={<Navigation className="w-5 h-5" />}
                    iconColor="text-primary-600 dark:text-primary-400"
                >
                    <DynamicSectionRenderer
                        sections={SECTIONS.PROXIMITY}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errors}
                        readOnly={isReadOnly}
                    />
                </Section>
            )}

            {/* Storage & Security */}
            {storageFields.length > 0 && (
                <Section
                    title={t('steps.siteDetails.storageAndSecurity')}
                    icon={<Package className="w-5 h-5" />}
                    iconColor="text-emerald-600 dark:text-emerald-400"
                >
                    <DynamicSectionRenderer
                        sections={SECTIONS.STORAGE}
                        values={values}
                        onChange={handleFieldChange}
                        columns={3}
                        errorFields={errors}
                        readOnly={isReadOnly}
                    />
                </Section>
            )}

            {/* Show message if no fields configured */}
            {addressFields.length === 0 &&
                proximityFields.length === 0 &&
                storageFields.length === 0 && (
                    <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                        <p>{t('steps.siteDetails.noFieldsConfigured')}</p>
                        <p className="text-sm mt-2">
                            {t('steps.configureKeywords')}: SITE_ADDRESS,
                            SITE_PROXIMITY, SITE_STORAGE
                        </p>
                    </div>
                )}
        </div>
    )
}

export default SiteDetailsStep
