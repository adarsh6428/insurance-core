/**
 * ProposerInfoStep - Proposer/Life Assured details for Life LOB
 *
 * ARCHITECTURE:
 * - Uses DynamicSectionRenderer for dynamic field rendering
 * - Section names from API:
 *   - INSUREDSAMESECTION - "Same as Proposer" checkbox
 *   - PROPOSER_INFO - Personal information
 *   - PROPOSER_ADDRESS - Address details
 *   - PROPOSER_CONTACT - Contact details
 *   - PROPOSER_KYC - KYC information
 *   - INSUREDSECTION - Life assured / Insured details
 * - All fields come dynamically from GetProductInitialData API
 * - NO HARDCODED FIELDS - everything from API
 */
import React from 'react'
import { User, Heart, MapPin, Phone, FileCheck } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { LifeFormData } from '../../../Shared/types'

// Section names from API
const INSURED_SAME_SECTION = 'INSUREDSAMESECTION'
const PROPOSER_INFO_SECTION = 'PROPOSER_INFO'
const PROPOSER_ADDRESS_SECTION = 'PROPOSER_ADDRESS'
const PROPOSER_CONTACT_SECTION = 'PROPOSER_CONTACT'
const PROPOSER_KYC_SECTION = 'PROPOSER_KYC'
const INSURED_SECTION = 'INSUREDSECTION'

interface ProposerInfoStepProps {
    formData?: LifeFormData
    updateFormData?: (updates: Partial<LifeFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const ProposerInfoStep: React.FC<ProposerInfoStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields } = useProductConfig()

    // Props mode — receives formData from CRC QuotationWizard's renderStep
    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Get fields from API sections
    const insuredSameFields = getSectionFields(INSURED_SAME_SECTION)
    const proposerInfoFields = getSectionFields(PROPOSER_INFO_SECTION)
    const proposerAddressFields = getSectionFields(PROPOSER_ADDRESS_SECTION)
    const proposerContactFields = getSectionFields(PROPOSER_CONTACT_SECTION)
    const proposerKycFields = getSectionFields(PROPOSER_KYC_SECTION)
    const insuredFields = getSectionFields(INSURED_SECTION)

    return (
        <div className="space-y-4">
            <StepHeader
                title={t(
                    'steps.proposer.title',
                    'Proposer & Life Assured Details'
                )}
                subtitle={t(
                    'steps.proposer.subtitle',
                    'Enter the proposer and life assured information'
                )}
            />

            {/* Proposer Personal Information */}
            {proposerInfoFields.length > 0 && (
                <Section
                    title={t(
                        'steps.proposer.proposerInfo',
                        'Proposer Information'
                    )}
                    icon={<User className="w-5 h-5" />}
                    iconColor="text-primary-600 dark:text-primary-400"
                >
                    <DynamicSectionRenderer
                        sections={PROPOSER_INFO_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Proposer Address */}
            {proposerAddressFields.length > 0 && (
                <Section
                    title={t('steps.proposer.address', 'Address Details')}
                    icon={<MapPin className="w-5 h-5" />}
                    iconColor="text-blue-600 dark:text-blue-400"
                >
                    <DynamicSectionRenderer
                        sections={PROPOSER_ADDRESS_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Proposer Contact */}
            {proposerContactFields.length > 0 && (
                <Section
                    title={t('steps.proposer.contact', 'Contact Details')}
                    icon={<Phone className="w-5 h-5" />}
                    iconColor="text-violet-600 dark:text-violet-400"
                >
                    <DynamicSectionRenderer
                        sections={PROPOSER_CONTACT_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Proposer KYC */}
            {proposerKycFields.length > 0 && (
                <Section
                    title={t('steps.proposer.kyc', 'KYC Information')}
                    icon={<FileCheck className="w-5 h-5" />}
                    iconColor="text-amber-600 dark:text-amber-400"
                >
                    <DynamicSectionRenderer
                        sections={PROPOSER_KYC_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Life Assured Information - includes "Same as Proposer" toggle + Insured details */}
            {/* Combined into a single DynamicSectionRenderer so the dependency map connects
          SAMEPROPOSER → INSUREDNAME/DOB/GENDER formulas correctly */}
            {(insuredSameFields.length > 0 || insuredFields.length > 0) && (
                <Section
                    title={t(
                        'steps.proposer.lifeAssuredInfo',
                        'Life Assured Information'
                    )}
                    icon={<Heart className="w-5 h-5" />}
                    iconColor="text-rose-600 dark:text-rose-400"
                >
                    <DynamicSectionRenderer
                        sections={[INSURED_SAME_SECTION, INSURED_SECTION]}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}
        </div>
    )
}

export default ProposerInfoStep
