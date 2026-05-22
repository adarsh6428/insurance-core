/**
 * PartiesStep - Principal, Contractor, and Sub-contractor details
 * Maps to PDF sections: 1-6 (Proposer Details), 10-11 (Construction Personnel)
 *
 * ARCHITECTURE:
 * - Step structure defined in code
 * - Section names defined in code: PRINCIPAL_DETAILS, CONTRACTOR_DETAILS, SUBCONTRACTOR_DETAILS
 * - All fields come dynamically from GetProductInitialData API
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Users, Building2, Briefcase } from 'lucide-react'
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
    PRINCIPAL: 'PRINCIPAL_DETAILS',
    CONTRACTOR: 'CONTRACTOR_DETAILS',
    SUBCONTRACTOR: 'SUBCONTRACTOR_DETAILS',
}

// Fallback section names (for backward compatibility)
const FALLBACK_SECTIONS = ['PRINCIPAL_SECTION', 'CONTRACTOR_SECTION']

interface PartiesStepProps {
    formData?: EngineeringFormData
    updateFormData?: (updates: Partial<EngineeringFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const PartiesStep: React.FC<PartiesStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields } = useProductConfig()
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
    const principalFields = getSectionFields(SECTIONS.PRINCIPAL)
    const contractorFields = getSectionFields(SECTIONS.CONTRACTOR)
    const subcontractorFields = getSectionFields(SECTIONS.SUBCONTRACTOR)
    const fallbackFields = getSectionFields(FALLBACK_SECTIONS)

    const hasPrincipal = principalFields.length > 0
    const hasContractor = contractorFields.length > 0
    const hasSubcontractor = subcontractorFields.length > 0
    const hasFallback = fallbackFields.length > 0
    const hasAnyFields =
        hasPrincipal || hasContractor || hasSubcontractor || hasFallback

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.parties.title')}
                subtitle={t('steps.parties.subtitle')}
            />

            {/* Principal Details */}
            <Section
                title={t('steps.parties.principal')}
                icon={<Building2 className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                {hasPrincipal ? (
                    <DynamicSectionRenderer
                        sections={SECTIONS.PRINCIPAL}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : hasFallback ? (
                    <DynamicSectionRenderer
                        sections={FALLBACK_SECTIONS}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {t('steps.configureKeywords')}{' '}
                        <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = 'PRINCIPAL_DETAILS'
                        </code>
                    </p>
                )}
            </Section>

            {/* Contractor Details */}
            <Section
                title={t('steps.parties.contractor')}
                icon={<Briefcase className="w-5 h-5" />}
                iconColor="text-emerald-600 dark:text-emerald-400"
            >
                {hasContractor ? (
                    <DynamicSectionRenderer
                        sections={SECTIONS.CONTRACTOR}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {t('steps.configureKeywords')}{' '}
                        <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = 'CONTRACTOR_DETAILS'
                        </code>
                    </p>
                )}
            </Section>

            {/* Sub-contractor Details */}
            <Section
                title={t('steps.parties.subcontractors')}
                icon={<Users className="w-5 h-5" />}
                iconColor="text-secondary-600 dark:text-secondary-400"
            >
                {hasSubcontractor ? (
                    <DynamicSectionRenderer
                        sections={SECTIONS.SUBCONTRACTOR}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {t('steps.configureKeywords')}{' '}
                        <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = 'SUBCONTRACTOR_DETAILS'
                        </code>
                    </p>
                )}
            </Section>

            {/* Show message if no fields configured */}
            {!hasAnyFields && (
                <div className="text-center py-8 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-600 rounded-lg">
                    <p>{t('steps.parties.noFieldsConfigured')}</p>
                    <p className="text-sm mt-2">
                        {t('steps.configureKeywords')}: PRINCIPAL_DETAILS,
                        CONTRACTOR_DETAILS, SUBCONTRACTOR_DETAILS
                    </p>
                </div>
            )}
        </div>
    )
}

export default PartiesStep
