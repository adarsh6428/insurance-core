/**
 * ProposerStep - Proposer/Insured details
 * Maps to PDF sections: 1-6 (Proposer Details)
 *
 * ARCHITECTURE:
 * - Step structure defined in code
 * - Section names defined in code: PROPOSER_INFO, PROPOSER_CONTACT, PROPOSER_KYC, PROPOSER_ADDRESS, PROPOSER_COMMUNICATION
 * - All fields come dynamically from GetProductInitialData API
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { User, Building2, CreditCard, Phone } from 'lucide-react'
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
    INFO: 'PROPOSER_INFO',
    CONTACT: 'PROPOSER_CONTACT',
    KYC: 'PROPOSER_KYC',
    ADDRESS: 'PROPOSER_ADDRESS',
    COMMUNICATION: 'PROPOSER_COMMUNICATION',
}

// Fallback section for backward compatibility
const FALLBACK_SECTION = 'PROPOSER_PAGE'

interface ProposerStepProps {
    formData?: EngineeringFormData
    updateFormData?: (updates: Partial<EngineeringFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const ProposerStep: React.FC<ProposerStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields } = useProductConfig()

    // Use shared field handler hook
    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Check which sections have fields
    const infoFields = getSectionFields(SECTIONS.INFO)
    const contactFields = getSectionFields(SECTIONS.CONTACT)
    const kycFields = getSectionFields(SECTIONS.KYC)
    const addressFields = getSectionFields(SECTIONS.ADDRESS)
    const communicationFields = getSectionFields(SECTIONS.COMMUNICATION)
    const fallbackFields = getSectionFields(FALLBACK_SECTION)

    const hasInfo = infoFields.length > 0
    const hasContact = contactFields.length > 0
    const hasKYC = kycFields.length > 0
    const hasAddress = addressFields.length > 0
    const hasCommunication = communicationFields.length > 0
    const hasFallback = fallbackFields.length > 0
    const hasAnyFields =
        hasInfo ||
        hasContact ||
        hasKYC ||
        hasAddress ||
        hasCommunication ||
        hasFallback

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.proposer.title')}
                subtitle={t('steps.proposer.subtitle')}
            />

            {/* Proposer Information */}
            <Section
                title={t('steps.proposer.proposerInfo')}
                icon={<User className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                {hasInfo ? (
                    <DynamicSectionRenderer
                        sections={SECTIONS.INFO}
                        values={values}
                        onChange={handleFieldChange}
                        columns={3}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : hasFallback ? (
                    <DynamicSectionRenderer
                        sections={FALLBACK_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={3}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                        {t('steps.configureKeywords')}{' '}
                        <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = 'PROPOSER_INFO'
                        </code>
                    </p>
                )}
            </Section>

            {/* Contact Details */}
            <Section
                title={t('steps.proposer.contactDetails')}
                icon={<Phone className="w-5 h-5" />}
                iconColor="text-emerald-600 dark:text-emerald-400"
            >
                {hasContact ? (
                    <DynamicSectionRenderer
                        sections={SECTIONS.CONTACT}
                        values={values}
                        onChange={handleFieldChange}
                        columns={2}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                        {t('steps.configureKeywords')}{' '}
                        <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = 'PROPOSER_CONTACT'
                        </code>
                    </p>
                )}
            </Section>

            {/* KYC Details */}
            <Section
                title={t('steps.proposer.kycDetails')}
                icon={<CreditCard className="w-5 h-5" />}
                iconColor="text-secondary-600 dark:text-secondary-400"
            >
                {hasKYC ? (
                    <DynamicSectionRenderer
                        sections={SECTIONS.KYC}
                        values={values}
                        onChange={handleFieldChange}
                        columns={3}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                        {t('steps.configureKeywords')}{' '}
                        <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = 'PROPOSER_KYC'
                        </code>
                    </p>
                )}
            </Section>

            {/* Registered Address */}
            <Section
                title={t('steps.proposer.registeredAddress')}
                icon={<Building2 className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                {hasAddress ? (
                    <DynamicSectionRenderer
                        sections={SECTIONS.ADDRESS}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                        {t('steps.configureKeywords')}{' '}
                        <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = 'PROPOSER_ADDRESS'
                        </code>
                    </p>
                )}
            </Section>

            {/* Communication Address - SAMEASREGISTERED field and children handled by keydependency */}
            <Section
                title={t('steps.proposer.communicationAddress')}
                icon={<Building2 className="w-5 h-5" />}
            >
                {hasCommunication ? (
                    <DynamicSectionRenderer
                        sections={SECTIONS.COMMUNICATION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                        {t('steps.configureKeywords')}{' '}
                        <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = 'PROPOSER_COMMUNICATION'
                        </code>
                    </p>
                )}
            </Section>

            {/* Show message if no fields configured */}
            {!hasAnyFields && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-slate-200 dark:border-slate-700 rounded-lg">
                    <p>{t('steps.proposer.noFieldsConfigured')}</p>
                    <p className="text-sm mt-2">
                        {t('steps.configureKeywords')}: PROPOSER_INFO,
                        PROPOSER_CONTACT, PROPOSER_KYC, PROPOSER_ADDRESS,
                        PROPOSER_COMMUNICATION
                    </p>
                </div>
            )}
        </div>
    )
}

export default ProposerStep
