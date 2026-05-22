/**
 * ProposerStep - Proposer details for Health LOB
 *
 * ARCHITECTURE:
 * - Uses DynamicSectionRenderer for dynamic field rendering
 * - Section name from API: PROPOSERSECTION
 * - All fields come dynamically from GetProductInitialData API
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
import type { HealthFormData } from '@/types'

const PROPOSER_SECTION = 'PROPOSERSECTION'

interface ProposerStepProps {
    formData: HealthFormData
    updateFormData: (updates: Partial<HealthFormData>) => void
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

    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    const proposerFields = getSectionFields(PROPOSER_SECTION)

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.proposer.title', 'Proposer Details')}
                subtitle={t(
                    'steps.proposer.subtitle',
                    "Enter the proposer's information and contact details"
                )}
            />

            <Section
                title={t('steps.proposer.proposerInfo', 'Proposer Information')}
                icon={<User className="w-5 h-5" />}
                iconColor="text-blue-600 dark:text-blue-400"
            >
                {proposerFields.length > 0 ? (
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
                                keywordsection = &apos;PROPOSERSECTION&apos;
                            </code>
                        </p>
                    </div>
                )}
            </Section>
        </div>
    )
}
