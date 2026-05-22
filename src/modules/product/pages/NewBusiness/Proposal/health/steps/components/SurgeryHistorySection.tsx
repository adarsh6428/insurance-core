/**
 * SurgeryHistorySection — SURGERYHISTORYSECTION
 *
 * Layout: Compact card-row list (like Health Questionnaire)
 * 4 Yes/No toggles with conditional child fields.
 * Uses shared questionnaire utilities for consistency.
 */
import React from 'react'
import {
    Scissors,
    AlertCircle,
    Calendar,
    Building2,
    Search,
    Accessibility,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { Input } from '@/components/ui'
import type { ProductKeyword } from '@/services/productConfig'
import { Section } from '../../../../Shared/components'
import type { InsuredSectionProps } from './types'
import {
    type CardStyle,
    getSubcaption,
    isYesValue,
    useQuestionnaireData,
    YesNoButtons,
    DetailsTextarea,
} from './questionnaire-shared'

const SECTION_KEY = 'SURGERYHISTORYSECTION'

// prettier-ignore
const SURGERY_STYLES: Record<string, CardStyle> = {
    HQ_PASTSURGERY:          { icon: Scissors,      bg: 'bg-orange-100 dark:bg-orange-900/40',  text: 'text-orange-600 dark:text-orange-400',  border: 'border-orange-300 dark:border-orange-700/60',  cardBg: 'bg-orange-50/40 dark:bg-orange-950/20',  areaBg: 'bg-orange-50/30 dark:bg-orange-950/10',  areaBorder: 'border-orange-200/60 dark:border-orange-700/30' },
    HQ_HOSPITALIZED:         { icon: Building2,     bg: 'bg-blue-100 dark:bg-blue-900/40',      text: 'text-blue-600 dark:text-blue-400',      border: 'border-blue-300 dark:border-blue-700/60',      cardBg: 'bg-blue-50/40 dark:bg-blue-950/20',      areaBg: 'bg-blue-50/30 dark:bg-blue-950/10',      areaBorder: 'border-blue-200/60 dark:border-blue-700/30' },
    HQ_INVESTIGATIONPENDING: { icon: Search,        bg: 'bg-amber-100 dark:bg-amber-900/40',    text: 'text-amber-600 dark:text-amber-400',    border: 'border-amber-300 dark:border-amber-700/60',    cardBg: 'bg-amber-50/40 dark:bg-amber-950/20',    areaBg: 'bg-amber-50/30 dark:bg-amber-950/10',    areaBorder: 'border-amber-200/60 dark:border-amber-700/30' },
    HQ_DISABILITY:           { icon: Accessibility, bg: 'bg-violet-100 dark:bg-violet-900/40',  text: 'text-violet-600 dark:text-violet-400',  border: 'border-violet-300 dark:border-violet-700/60',  cardBg: 'bg-violet-50/40 dark:bg-violet-950/20',  areaBg: 'bg-violet-50/30 dark:bg-violet-950/10',  areaBorder: 'border-violet-200/60 dark:border-violet-700/30' },
}

const DEFAULT_STYLE: CardStyle = {
    icon: Scissors,
    bg: 'bg-slate-100 dark:bg-slate-700/50',
    text: 'text-slate-400 dark:text-slate-500',
    border: 'border-slate-300 dark:border-slate-600',
    cardBg: 'bg-slate-50/40 dark:bg-slate-800/20',
    areaBg: 'bg-slate-50/30 dark:bg-slate-900/10',
    areaBorder: 'border-slate-200/60 dark:border-slate-700/30',
}

// ============ SUB-QUESTIONS ============

interface SubQuestionsProps {
    childFields: ProductKeyword[]
    values: Record<string, string>
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
    style: CardStyle
}

const SurgerySubQuestions: React.FC<SubQuestionsProps> = ({
    childFields,
    values,
    onChange,
    readOnly = false,
    style,
}) => {
    const { t } = useTranslation()
    const dateField = childFields.find(
        (f) => f.keywordtype === 'DOB' || f.keyword.endsWith('DATE')
    )
    const detailsField = childFields.find(
        (f) => f.keywordtype === 'String' && !f.keyword.endsWith('DATE')
    )

    return (
        <div
            className={clsx(
                'ml-10 mr-3 mb-3 mt-1 pl-3 py-2.5 space-y-2.5',
                'border-l-2 rounded-r-lg',
                style.border,
                style.areaBg,
                'animate-fade-in'
            )}
        >
            <div className="flex flex-wrap items-end gap-3">
                {dateField && (
                    <div className="w-44">
                        <Input
                            label={dateField.keywordcaption}
                            type="date"
                            value={values[dateField.keyword] || ''}
                            onChange={(e) =>
                                onChange(dateField.keyword, e.target.value)
                            }
                            disabled={readOnly}
                            size="sm"
                            leftIcon={
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            }
                        />
                    </div>
                )}
            </div>
            {detailsField && (
                <DetailsTextarea
                    field={detailsField}
                    value={values[detailsField.keyword] || ''}
                    onChange={onChange}
                    readOnly={readOnly}
                    placeholder={t(
                        'surgery.detailsPlaceholder',
                        'Describe the procedure, hospital, outcome...'
                    )}
                />
            )}
        </div>
    )
}

// ============ MAIN COMPONENT ============

export const SurgeryHistorySection: React.FC<InsuredSectionProps> = ({
    values,
    onChange,
    errorFields: _errorFields,
    readOnly,
}) => {
    const { t } = useTranslation()
    const { parentFields, childFieldsMap, enrichedValues, yesCount } =
        useQuestionnaireData(SECTION_KEY, values, undefined, onChange)

    return (
        <Section
            title={t(
                'proposal.sections.SURGERYHISTORYSECTION',
                'Surgery History'
            )}
            subtitle={t(
                'proposal.sections.surgerySubtitle',
                'Previous surgeries and medical procedures'
            )}
            icon={<Scissors className="w-5 h-5" />}
            iconColor="text-orange-600 dark:text-orange-400"
            collapsible
            action={
                yesCount > 0 ? (
                    <span
                        className={clsx(
                            'inline-flex items-center gap-1 px-2.5 py-1',
                            'rounded-full text-xs font-semibold',
                            'bg-amber-100 dark:bg-amber-900/40',
                            'text-amber-700 dark:text-amber-300'
                        )}
                    >
                        <AlertCircle className="w-3 h-3" />
                        {yesCount} {t('surgery.conditionsReported', 'reported')}
                    </span>
                ) : undefined
            }
        >
            {/* Unified list — single container with dividers */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="h-0.5 bg-gradient-to-r from-orange-400 via-orange-500 to-amber-400" />
                <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {parentFields.map((field, idx) => {
                        const style =
                            SURGERY_STYLES[field.keyword] || DEFAULT_STYLE
                        const Icon = style.icon
                        const val = enrichedValues[field.keyword] || ''
                        const isActive = isYesValue(val)
                        const subcaption = getSubcaption(field)
                        const children = childFieldsMap.get(field.keyword) || []

                        return (
                            <div key={field.keyword}>
                                <div
                                    className={clsx(
                                        'flex items-center gap-3 px-3 py-2.5',
                                        isActive
                                            ? style.cardBg
                                            : idx % 2 === 0
                                              ? 'bg-white dark:bg-slate-800/80'
                                              : 'bg-slate-50/30 dark:bg-slate-800/40'
                                    )}
                                >
                                    <div
                                        className={clsx(
                                            'flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center',
                                            style.bg,
                                            style.text
                                        )}
                                    >
                                        <Icon className="w-3.5 h-3.5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-snug">
                                            {field.keywordcaption}
                                        </p>
                                        {subcaption && (
                                            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-snug truncate">
                                                {subcaption}
                                            </p>
                                        )}
                                    </div>
                                    <YesNoButtons
                                        keyword={field.keyword}
                                        value={val}
                                        onChange={onChange}
                                        readOnly={readOnly}
                                    />
                                </div>

                                {isActive && children.length > 0 && (
                                    <SurgerySubQuestions
                                        childFields={children}
                                        values={enrichedValues}
                                        onChange={onChange}
                                        readOnly={readOnly}
                                        style={style}
                                    />
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>
        </Section>
    )
}
