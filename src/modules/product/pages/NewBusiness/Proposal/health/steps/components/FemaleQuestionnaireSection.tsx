/**
 * FemaleQuestionnaireSection — FEMALEQUESTIONNAIRESECTION wrapper
 * Gender-specific health questions (rendered only for female insureds)
 */
import React from 'react'
import { HeartPulse } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Section, DynamicSectionRenderer } from '../../../../Shared/components'
import type { InsuredSectionProps } from './types'

const SECTION_KEY = 'FEMALEQUESTIONNAIRESECTION'

export const FemaleQuestionnaireSection: React.FC<InsuredSectionProps> = ({
    values,
    onChange,
    errorFields,
    readOnly,
}) => {
    const { t } = useTranslation()

    return (
        <Section
            title={t(
                'proposal.sections.FEMALEQUESTIONNAIRESECTION',
                'Female Health Questionnaire'
            )}
            subtitle={t(
                'proposal.sections.femaleQSubtitle',
                'Gender-specific health and maternity information'
            )}
            icon={<HeartPulse className="w-5 h-5" />}
            iconColor="text-pink-600 dark:text-pink-400"
            collapsible
        >
            <DynamicSectionRenderer
                sections={SECTION_KEY}
                values={values}
                onChange={onChange}
                columns={4}
                errorFields={errorFields}
                readOnly={readOnly}
                includeParentedFields
                excludeKeywords={['INSUREDDETAILS']}
                nestedYesNoMode
            />
        </Section>
    )
}
