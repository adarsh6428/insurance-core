/**
 * ProjectInfoStep - Contract and project details
 * Maps to PDF sections: 7 (Insured's Interest), 8 (Contract Work), 9 (Part of Larger Project)
 *
 * ARCHITECTURE:
 * - Section: PROJECT_DETAILS - main project info fields
 * - Section: SPECIAL_WORKS_DETAILS - special works with YesNoToggle
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { FileText, Construction } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    YesNoToggle,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { EngineeringFormData } from '../../../Shared/types'

// Section names
const SECTIONS = {
    PROJECT_DETAILS: 'PROJECT_DETAILS',
    SPECIAL_WORKS_DETAILS: 'SPECIAL_WORKS_DETAILS',
}

interface ProjectInfoStepProps {
    formData?: EngineeringFormData
    updateFormData?: (updates: Partial<EngineeringFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const ProjectInfoStep: React.FC<ProjectInfoStepProps> = ({
    formData,
    updateFormData,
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

    // Use shared field handler hook
    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    // Show loading if config not loaded
    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Get fields from each section
    const projectFields = getSectionFields(SECTIONS.PROJECT_DETAILS)
    const specialWorksFields = getSectionFields(SECTIONS.SPECIAL_WORKS_DETAILS)

    const getValue = (keyword: string) => values[keyword] || ''

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.projectInfo.title')}
                subtitle={t('steps.projectInfo.subtitle')}
            />

            {/* Main Project Details */}
            <Section
                title={t('steps.projectInfo.projectDetails')}
                icon={<FileText className="w-5 h-5" />}
            >
                {projectFields.length > 0 ? (
                    <DynamicFieldGroup
                        fields={projectFields}
                        values={values}
                        onChange={handleFieldChange}
                        getOptions={getKeywordOptions}
                        checkVisibility={checkFieldVisibility}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        columns={3}
                    />
                ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        <p>{t('steps.projectInfo.noFieldsConfigured')}</p>
                    </div>
                )}
            </Section>

            {/* Special Works Section */}
            {specialWorksFields.length > 0 && (
                <Section
                    title={t('steps.projectInfo.specialWorks')}
                    icon={<Construction className="w-5 h-5" />}
                    iconColor="text-primary-600 dark:text-primary-400"
                >
                    {!readOnly && (
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                            {t('steps.projectInfo.specialWorksHint')}
                        </p>
                    )}
                    <div className="space-y-3">
                        {specialWorksFields.map((field) => {
                            // Check visibility from keydependency
                            if (!checkFieldVisibility(field.keyword, values))
                                return null

                            const value = getValue(field.keyword)
                            const isYesNo = field.keywordtype === 'List'

                            // Read-only and edit mode for Y/N fields - use YesNoToggle for consistent styling
                            if (isYesNo) {
                                return (
                                    <div
                                        key={field.keyword}
                                        data-keyword={field.keyword}
                                    >
                                        <YesNoToggle
                                            label={field.keywordcaption}
                                            value={value}
                                            onChange={(val) =>
                                                handleFieldChange(
                                                    field.keyword,
                                                    val
                                                )
                                            }
                                            readOnly={readOnly}
                                        />
                                    </div>
                                )
                            }

                            // Read-only mode for non-Y/N fields (textarea)
                            if (readOnly) {
                                return (
                                    <div
                                        key={field.keyword}
                                        data-keyword={field.keyword}
                                        className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
                                    >
                                        <span className="block text-sm text-slate-500 dark:text-slate-400 mb-1">
                                            {field.keywordcaption}
                                        </span>
                                        <p className="font-medium text-slate-800 dark:text-slate-200">
                                            {value || '-'}
                                        </p>
                                    </div>
                                )
                            }

                            // String/Text fields - render as textarea with validation from field config
                            return (
                                <div
                                    key={field.keyword}
                                    data-keyword={field.keyword}
                                    className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
                                >
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        {field.keywordcaption}
                                        {field.ismandatory && (
                                            <span className="text-rose-500 ml-1">
                                                *
                                            </span>
                                        )}
                                    </label>
                                    <textarea
                                        rows={2}
                                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 text-sm"
                                        placeholder={t(
                                            'steps.projectInfo.specifyDetails'
                                        )}
                                        value={value}
                                        onChange={(e) =>
                                            handleFieldChange(
                                                field.keyword,
                                                e.target.value
                                            )
                                        }
                                        minLength={field.minlength}
                                        maxLength={field.maxlength}
                                        required={field.ismandatory}
                                    />
                                    {field.maxlength && (
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 text-right">
                                            {value.length}/{field.maxlength}
                                        </p>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </Section>
            )}
        </div>
    )
}

export default ProjectInfoStep
