/**
 * ProposerStep - Proposer/Insured details for Fire LOB
 *
 * ARCHITECTURE:
 * - Uses DynamicSectionRenderer for dynamic field rendering
 * - Section name from API: PROPOSERSECTION
 * - All fields come dynamically from GetProductInitialData API
 * - NO HARDCODED FIELDS - everything from API
 */
import React from 'react'
import { User } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { FireFormData } from '../../../Shared/types'

// Section name from API (verified via GetProductInitialData)
const PROPOSER_SECTION = 'PROPOSERSECTION'

interface ProposerStepProps {
    formData?: FireFormData
    updateFormData?: (updates: Partial<FireFormData>) => void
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

    // Dual-mode: uses FormProvider context when formData/updateFormData not provided
    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Get fields from API section
    const proposerFields = getSectionFields(PROPOSER_SECTION)
    const hasProposerFields = proposerFields.length > 0

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.proposer.title', 'Proposer Details')}
                subtitle={t(
                    'steps.proposer.subtitle',
                    "Enter the proposer's information and business details"
                )}
            />

            {/* Proposer Information - All fields from API */}
            <Section
                title={t('steps.proposer.proposerInfo', 'Proposer Information')}
                icon={<User className="w-5 h-5" />}
                iconColor="text-blue-600 dark:text-blue-400"
            >
                {hasProposerFields ? (
                    <DynamicSectionRenderer
                        sections={PROPOSER_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-slate-700 rounded-lg">
                        <p>
                            {t(
                                'steps.proposer.noFieldsConfigured',
                                'No fields configured for Proposer section.'
                            )}
                        </p>
                        <p className="text-sm mt-2">
                            {t(
                                'steps.configureKeywords',
                                'Configure keywords with'
                            )}{' '}
                            <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                                keywordsection = 'PROPOSERSECTION'
                            </code>
                        </p>
                    </div>
                )}
            </Section>
        </div>
    )
}

export default ProposerStep
