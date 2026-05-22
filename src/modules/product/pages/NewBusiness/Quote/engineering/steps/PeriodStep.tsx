/**
 * PeriodStep - Insurance period and dates
 * Maps to PDF section 16 (Insurance Period)
 *
 * Sections from API:
 * - POLICY_PERIOD: Policy dates (A)
 * - MAINTENANCE_PERIOD: Maintenance period dates (B)
 * - PROJECT_DATES: Project milestones (C)
 */
import React, { useEffect, useCallback } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Calendar, Clock } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { formatDisplayDate } from '@/constants/date'
import type { EngineeringFormData } from '../../../Shared/types'

// Section names from database
const SECTIONS = {
    POLICY: 'POLICY_PERIOD',
    MAINTENANCE: 'MAINTENANCE_PERIOD',
    PROJECT: 'PROJECT_DATES',
}

// Pure date helpers — module-scope for stable references in useCallback deps
const parseDate = (dateStr: string): Date | null => {
    if (!dateStr) return null
    const date = new Date(dateStr)
    return isNaN(date.getTime()) ? null : date
}

const formatDate = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

const calculateEndDate = (
    startDate: string,
    months: string | number
): string => {
    const start = parseDate(startDate)
    const monthsNum = typeof months === 'string' ? parseInt(months, 10) : months
    if (!start || isNaN(monthsNum) || monthsNum <= 0) return ''
    const endDate = new Date(start)
    endDate.setMonth(endDate.getMonth() + monthsNum)
    endDate.setDate(endDate.getDate() - 1)
    return formatDate(endDate)
}

const calculateNonLiablePeriod = (
    projectStart: string,
    policyStart: string
): string => {
    const projDate = parseDate(projectStart)
    const polDate = parseDate(policyStart)
    if (!projDate || !polDate || projDate >= polDate) return ''
    const nonLiableEnd = new Date(polDate)
    nonLiableEnd.setDate(nonLiableEnd.getDate() - 1)
    return `${formatDate(projDate)} TO ${formatDate(nonLiableEnd)}`
}

interface PeriodStepProps {
    formData?: EngineeringFormData
    updateFormData?: (updates: Partial<EngineeringFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const PeriodStep: React.FC<PeriodStepProps> = ({
    formData: formDataProp,
    updateFormData: updateFormDataProp,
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

    // Dual-mode: resolve from FormProvider context when props not provided
    const formContext = useFormContext<EngineeringFormData>()
    const formData: EngineeringFormData =
        formDataProp ?? (formContext.getValues() as EngineeringFormData)
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<EngineeringFormData>) => {
            if (updateFormDataProp) {
                updateFormDataProp(updates)
            } else {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormDataProp, formContext]
    )

    // Parse date string to Date object
    const parseDate = (dateStr: string): Date | null => {
        if (!dateStr) return null
        const date = new Date(dateStr)
        return isNaN(date.getTime()) ? null : date
    }

    // Format date to yyyy-MM-dd string
    const formatDate = (date: Date): string => {
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        return `${year}-${month}-${day}`
    }

    // Calculate end date: Start + N months - 1 day
    const calculateEndDate = (
        startDate: string,
        months: string | number
    ): string => {
        const start = parseDate(startDate)
        const monthsNum =
            typeof months === 'string' ? parseInt(months, 10) : months
        if (!start || isNaN(monthsNum) || monthsNum <= 0) return ''

        const endDate = new Date(start)
        endDate.setMonth(endDate.getMonth() + monthsNum)
        endDate.setDate(endDate.getDate() - 1)
        return formatDate(endDate)
    }

    // Calculate Non-Liable Period (Project Start to Policy Start - 1 day)
    const calculateNonLiablePeriod = (
        projectStart: string,
        policyStart: string
    ): string => {
        const projDate = parseDate(projectStart)
        const polDate = parseDate(policyStart)
        if (!projDate || !polDate || projDate >= polDate) return ''

        const nonLiableEnd = new Date(polDate)
        nonLiableEnd.setDate(nonLiableEnd.getDate() - 1)
        return `${formatDate(projDate)} TO ${formatDate(nonLiableEnd)}`
    }

    // Handle field change with auto-calculation
    const handleFieldChange = (keyword: string, value: string) => {
        const values = formData as unknown as Record<string, string>
        const updates: Record<string, string> = { [keyword]: value }
        const getVal = (key: string) => updates[key] ?? values[key] ?? ''

        // Construction period changed
        if (keyword === 'POLICYPERIOD') {
            const startDate = getVal('POLICYSTARTDATE')
            if (startDate && value) {
                const endDate = calculateEndDate(startDate, value)
                if (endDate) {
                    updates['POLICYENDDATE'] = endDate
                    // Default completion date to policy end if not set, or adjust if it exceeds new end date
                    const currentCompletion = getVal(
                        'CONSTRUCTIONCOMPLETIONDATE'
                    )
                    if (!currentCompletion) {
                        updates['CONSTRUCTIONCOMPLETIONDATE'] = endDate
                    } else {
                        const compDate = parseDate(currentCompletion)
                        const newEnd = parseDate(endDate)
                        if (compDate && newEnd && compDate > newEnd) {
                            updates['CONSTRUCTIONCOMPLETIONDATE'] = endDate
                        }
                    }
                }
            }
        }

        // Policy start date changed
        if (keyword === 'POLICYSTARTDATE') {
            const period = getVal('POLICYPERIOD')
            if (period && value) {
                const endDate = calculateEndDate(value, period)
                if (endDate) {
                    updates['POLICYENDDATE'] = endDate
                    // Default completion date to policy end if not set, or adjust if it exceeds new end date
                    const currentCompletion = getVal(
                        'CONSTRUCTIONCOMPLETIONDATE'
                    )
                    if (!currentCompletion) {
                        updates['CONSTRUCTIONCOMPLETIONDATE'] = endDate
                    } else {
                        const compDate = parseDate(currentCompletion)
                        const newEnd = parseDate(endDate)
                        if (compDate && newEnd && compDate > newEnd) {
                            updates['CONSTRUCTIONCOMPLETIONDATE'] = endDate
                        }
                    }
                }
            }
            // Validate: Clear Project Start if it's after new Policy Start
            const projectStart = getVal('PROJECTSTARTDATE')
            if (projectStart && value) {
                const projDate = parseDate(projectStart)
                const polDate = parseDate(value)
                if (projDate && polDate && projDate > polDate) {
                    // Project start is after policy start - clear it
                    updates['PROJECTSTARTDATE'] = ''
                    updates['NONLIABLEPERIOD'] = ''
                } else {
                    updates['NONLIABLEPERIOD'] = calculateNonLiablePeriod(
                        projectStart,
                        value
                    )
                }
            }
        }

        // Project start date changed
        if (keyword === 'PROJECTSTARTDATE') {
            const policyStart = getVal('POLICYSTARTDATE')
            if (policyStart && value) {
                const projDate = parseDate(value)
                const polDate = parseDate(policyStart)
                // Validate: Project start must be on or before policy start
                if (projDate && polDate && projDate > polDate) {
                    // Invalid - set to policy start date
                    updates['PROJECTSTARTDATE'] = policyStart
                    updates['NONLIABLEPERIOD'] = ''
                } else {
                    updates['NONLIABLEPERIOD'] = calculateNonLiablePeriod(
                        value,
                        policyStart
                    )
                }
            }
        }

        // Maintenance period changed - calculate end date if start date exists
        if (keyword === 'MAINTENANCEPERIOD') {
            if (value && value !== 'NA') {
                const maintStart = getVal('MAINTENANCESTARTDATE')
                if (maintStart) {
                    updates['MAINTENANCEENDDATE'] = calculateEndDate(
                        maintStart,
                        value
                    )
                }
            } else if (value === 'NA') {
                // Clear maintenance dates if Not Applicable
                updates['MAINTENANCESTARTDATE'] = ''
                updates['MAINTENANCEENDDATE'] = ''
            }
        }

        // Maintenance start date changed - calculate end date
        if (keyword === 'MAINTENANCESTARTDATE') {
            const maintPeriod = getVal('MAINTENANCEPERIOD')
            if (value && maintPeriod && maintPeriod !== 'NA') {
                updates['MAINTENANCEENDDATE'] = calculateEndDate(
                    value,
                    maintPeriod
                )
            }
        }

        resolvedUpdateFormData(updates as Partial<EngineeringFormData>)
    }

    // Recalculate dates when key values change
    const recalculateDates = useCallback(() => {
        const values = formData as unknown as Record<string, string>
        const policyStart = values['POLICYSTARTDATE']
        const projectStart = values['PROJECTSTARTDATE']
        const period = values['POLICYPERIOD']
        const maintPeriod = values['MAINTENANCEPERIOD']

        if (!policyStart || !period) return

        const updates: Record<string, string> = {}

        const endDate = calculateEndDate(policyStart, period)
        if (endDate && endDate !== values['POLICYENDDATE']) {
            updates['POLICYENDDATE'] = endDate
            // Only set completion date if not set, or adjust if it exceeds new end date
            const currentCompletion = values['CONSTRUCTIONCOMPLETIONDATE']
            if (!currentCompletion) {
                updates['CONSTRUCTIONCOMPLETIONDATE'] = endDate
            } else {
                const compDate = parseDate(currentCompletion)
                const newEnd = parseDate(endDate)
                if (compDate && newEnd && compDate > newEnd) {
                    updates['CONSTRUCTIONCOMPLETIONDATE'] = endDate
                }
            }
        }

        // Maintenance end date: only calculate if both start date and period exist
        const maintStart = values['MAINTENANCESTARTDATE']
        if (maintStart && maintPeriod && maintPeriod !== 'NA') {
            const maintEnd = calculateEndDate(maintStart, maintPeriod)
            if (maintEnd && maintEnd !== values['MAINTENANCEENDDATE']) {
                updates['MAINTENANCEENDDATE'] = maintEnd
            }
        }

        if (projectStart && policyStart) {
            const nonLiable = calculateNonLiablePeriod(
                projectStart,
                policyStart
            )
            if (nonLiable !== values['NONLIABLEPERIOD']) {
                updates['NONLIABLEPERIOD'] = nonLiable
            }
        }

        if (Object.keys(updates).length > 0) {
            resolvedUpdateFormData(updates as Partial<EngineeringFormData>)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData, resolvedUpdateFormData])

    useEffect(() => {
        const values = formData as unknown as Record<string, string>
        if (values['POLICYSTARTDATE'] && values['POLICYPERIOD']) {
            recalculateDates()
        }
    }, [
        (formData as unknown as Record<string, string>)['POLICYSTARTDATE'],
        (formData as unknown as Record<string, string>)['PROJECTSTARTDATE'],
        (formData as unknown as Record<string, string>)['POLICYPERIOD'],
        (formData as unknown as Record<string, string>)['MAINTENANCEPERIOD'],
        recalculateDates,
    ])

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Get fields from each section
    const policyFields = getSectionFields(SECTIONS.POLICY)
    const maintenanceFields = getSectionFields(SECTIONS.MAINTENANCE)
    const projectFields = getSectionFields(SECTIONS.PROJECT)

    const values = formData as unknown as Record<string, string>

    // Calculate totals for summary
    const policyMonths = parseInt(values['POLICYPERIOD'], 10) || 0
    const maintValue = values['MAINTENANCEPERIOD']
    const maintenanceMonths =
        maintValue && maintValue !== 'NA' ? parseInt(maintValue, 10) || 0 : 0
    const totalMonths = policyMonths + maintenanceMonths
    const coverageEndDate =
        maintenanceMonths > 0
            ? values['MAINTENANCEENDDATE']
            : values['POLICYENDDATE']

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.period.title')}
                subtitle={t('steps.period.subtitle')}
            />

            {/* A. Policy Period */}
            <Section
                title={t('steps.period.policyPeriod')}
                icon={<Calendar className="w-5 h-5" />}
            >
                {!readOnly && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        {t('steps.period.policyPeriodHint')}
                    </p>
                )}
                {policyFields.length > 0 ? (
                    <DynamicFieldGroup
                        fields={policyFields}
                        values={values}
                        onChange={handleFieldChange}
                        getOptions={getKeywordOptions}
                        checkVisibility={checkFieldVisibility}
                        getDisabled={(kw) => kw === 'POLICYENDDATE'}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        columns={3}
                    />
                ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {t('steps.configureKeywords')}: POLICY_PERIOD
                    </p>
                )}
            </Section>

            {/* B. Maintenance Period */}
            <Section
                title={t('steps.period.maintenancePeriod')}
                icon={<Clock className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                {!readOnly && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        {t('steps.period.maintenanceHint')}
                    </p>
                )}
                {maintenanceFields.length > 0 ? (
                    <DynamicFieldGroup
                        fields={maintenanceFields}
                        values={values}
                        onChange={handleFieldChange}
                        getOptions={getKeywordOptions}
                        checkVisibility={checkFieldVisibility}
                        getDisabled={(kw) => kw === 'MAINTENANCEENDDATE'}
                        getMinDate={(kw) => {
                            // Maintenance From Date must be after Construction To Date
                            if (
                                kw === 'MAINTENANCESTARTDATE' &&
                                values['POLICYENDDATE']
                            ) {
                                const endDate = parseDate(
                                    values['POLICYENDDATE']
                                )
                                if (endDate) {
                                    endDate.setDate(endDate.getDate() + 1)
                                    return formatDate(endDate)
                                }
                            }
                            return undefined
                        }}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        columns={3}
                    />
                ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {t('steps.configureKeywords')}: MAINTENANCE_PERIOD
                    </p>
                )}
            </Section>

            {/* C. Project Dates */}
            <Section
                title={t('steps.period.projectDates')}
                icon={<Calendar className="w-5 h-5" />}
                iconColor="text-emerald-600 dark:text-emerald-400"
            >
                {projectFields.length > 0 ? (
                    <DynamicFieldGroup
                        fields={projectFields}
                        values={values}
                        onChange={handleFieldChange}
                        getOptions={getKeywordOptions}
                        checkVisibility={checkFieldVisibility}
                        getDisabled={(kw) => kw === 'NONLIABLEPERIOD'}
                        getMinDate={(kw) => {
                            // Probable Completion Date must be on or after Policy Start Date
                            if (kw === 'CONSTRUCTIONCOMPLETIONDATE') {
                                return values['POLICYSTARTDATE'] || undefined
                            }
                            return undefined
                        }}
                        getMaxDate={(kw) => {
                            // Project Start Date must be on or before Policy From Date
                            if (kw === 'PROJECTSTARTDATE') {
                                return values['POLICYSTARTDATE'] || undefined
                            }
                            // Probable Completion Date must be on or before Policy End Date
                            if (kw === 'CONSTRUCTIONCOMPLETIONDATE') {
                                return values['POLICYENDDATE'] || undefined
                            }
                            return undefined
                        }}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        columns={3}
                    />
                ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        {t('steps.configureKeywords')}: PROJECT_DATES
                    </p>
                )}
            </Section>

            {/* D. Total Insurance Period Summary */}
            {values['POLICYSTARTDATE'] && values['POLICYPERIOD'] && (
                <div className="bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-slate-600 rounded-xl p-4 overflow-hidden">
                    <h4 className="font-medium text-primary-800 dark:text-primary-200 mb-3">
                        {t('steps.period.periodSummary')}
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 text-sm">
                        <div className="min-w-0">
                            <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                {t('steps.period.policyPeriodLabel')}
                            </span>
                            <p className="font-medium dark:text-slate-200 truncate">
                                {t('steps.period.months', {
                                    count: policyMonths,
                                })}
                            </p>
                        </div>
                        <div className="min-w-0">
                            <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                {t('steps.period.maintenancePeriodLabel')}
                            </span>
                            <p className="font-medium dark:text-slate-200 truncate">
                                {!maintValue
                                    ? t('steps.period.notSelected')
                                    : maintValue === 'NA'
                                      ? t('steps.period.notApplicable')
                                      : t('steps.period.months', {
                                            count: maintenanceMonths,
                                        })}
                            </p>
                        </div>
                        <div className="min-w-0">
                            <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                {t('steps.period.totalPeriod')}
                            </span>
                            <p className="font-medium text-primary-700 dark:text-primary-300 truncate">
                                {t('steps.period.months', {
                                    count: totalMonths,
                                })}
                            </p>
                        </div>
                        <div className="min-w-0">
                            <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                {t('steps.period.coverageEnds')}
                            </span>
                            <p className="font-medium dark:text-slate-200 truncate">
                                {formatDisplayDate(coverageEndDate)}
                            </p>
                        </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-primary-200 dark:border-slate-600 grid grid-cols-2 gap-3 md:gap-4 text-sm">
                        <div className="min-w-0">
                            <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                {t('steps.period.from')}
                            </span>
                            <p className="font-medium dark:text-slate-200 truncate">
                                {formatDisplayDate(values['POLICYSTARTDATE'])}
                            </p>
                        </div>
                        <div className="min-w-0">
                            <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                {t('steps.period.to')}
                            </span>
                            <p className="font-medium dark:text-slate-200 truncate">
                                {formatDisplayDate(coverageEndDate)}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Show message if no fields configured */}
            {policyFields.length === 0 &&
                maintenanceFields.length === 0 &&
                projectFields.length === 0 && (
                    <div className="text-center py-8 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-600 rounded-lg">
                        <p>{t('steps.period.noFieldsConfigured')}</p>
                        <p className="text-sm mt-2">
                            {t('steps.configureKeywords')}: POLICY_PERIOD,
                            MAINTENANCE_PERIOD, PROJECT_DATES
                        </p>
                    </div>
                )}
        </div>
    )
}

export default PeriodStep
