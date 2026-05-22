/**
 * FamilyHistorySection — FAMILYHISTORYSECTION
 *
 * Layout: 2-COLUMN RESPONSIVE GRID CARDS
 * 6 hereditary conditions in a sm:grid-cols-2 layout.
 * Each card has icon + caption + toggle, with sub-questions inline.
 * Visually distinct from Health (compact list) and Lifestyle (tiles).
 */
import React from 'react'
import {
    Users,
    AlertCircle,
    Heart,
    Droplets,
    Ribbon,
    Activity,
    Stethoscope,
    Brain,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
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

const SECTION_KEY = 'FAMILYHISTORYSECTION'

const LEGACY_KEYWORDS = new Set(['FH_RELATIONSHIP'])

// prettier-ignore
const FH_STYLES: Record<string, CardStyle> = {
    FH_HEARTDISEASE:   { icon: Heart,       bg: 'bg-red-100 dark:bg-red-900/40',       text: 'text-red-600 dark:text-red-400',       border: 'border-red-300 dark:border-red-700/60',       cardBg: 'bg-red-50/40 dark:bg-red-950/20',       areaBg: 'bg-red-50/30 dark:bg-red-950/10',       areaBorder: 'border-red-200/60 dark:border-red-700/30' },
    FH_DIABETES:       { icon: Droplets,    bg: 'bg-blue-100 dark:bg-blue-900/40',     text: 'text-blue-600 dark:text-blue-400',     border: 'border-blue-300 dark:border-blue-700/60',     cardBg: 'bg-blue-50/40 dark:bg-blue-950/20',     areaBg: 'bg-blue-50/30 dark:bg-blue-950/10',     areaBorder: 'border-blue-200/60 dark:border-blue-700/30' },
    FH_CANCER:         { icon: Ribbon,      bg: 'bg-pink-100 dark:bg-pink-900/40',     text: 'text-pink-600 dark:text-pink-400',     border: 'border-pink-300 dark:border-pink-700/60',     cardBg: 'bg-pink-50/40 dark:bg-pink-950/20',     areaBg: 'bg-pink-50/30 dark:bg-pink-950/10',     areaBorder: 'border-pink-200/60 dark:border-pink-700/30' },
    FH_HYPERTENSION:   { icon: Activity,    bg: 'bg-rose-100 dark:bg-rose-900/40',     text: 'text-rose-600 dark:text-rose-400',     border: 'border-rose-300 dark:border-rose-700/60',     cardBg: 'bg-rose-50/40 dark:bg-rose-950/20',     areaBg: 'bg-rose-50/30 dark:bg-rose-950/10',     areaBorder: 'border-rose-200/60 dark:border-rose-700/30' },
    FH_KIDNEYDISEASE:  { icon: Stethoscope, bg: 'bg-amber-100 dark:bg-amber-900/40',   text: 'text-amber-600 dark:text-amber-400',   border: 'border-amber-300 dark:border-amber-700/60',   cardBg: 'bg-amber-50/40 dark:bg-amber-950/20',   areaBg: 'bg-amber-50/30 dark:bg-amber-950/10',   areaBorder: 'border-amber-200/60 dark:border-amber-700/30' },
    FH_MENTALDISORDER: { icon: Brain,       bg: 'bg-indigo-100 dark:bg-indigo-900/40', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-300 dark:border-indigo-700/60', cardBg: 'bg-indigo-50/40 dark:bg-indigo-950/20', areaBg: 'bg-indigo-50/30 dark:bg-indigo-950/10', areaBorder: 'border-indigo-200/60 dark:border-indigo-700/30' },
}

const DEFAULT_STYLE: CardStyle = {
    icon: Stethoscope,
    bg: 'bg-slate-100 dark:bg-slate-700/50',
    text: 'text-slate-400 dark:text-slate-500',
    border: 'border-slate-300 dark:border-slate-600',
    cardBg: 'bg-slate-50/40 dark:bg-slate-800/20',
    areaBg: 'bg-slate-50/30 dark:bg-slate-900/10',
    areaBorder: 'border-slate-200/60 dark:border-slate-700/30',
}

// ============ SUB-QUESTIONS (inline in card) ============

interface SubQuestionsProps {
    childFields: ProductKeyword[]
    values: Record<string, string>
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
}

const FHSubQuestions: React.FC<SubQuestionsProps> = ({
    childFields,
    values,
    onChange,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { getKeywordOptions } = useProductConfig()

    const relField = childFields.find((f) => f.keyword.endsWith('_REL'))
    const detailsField = childFields.find((f) => f.keyword.endsWith('_DETAILS'))
    const relOptions = relField ? getKeywordOptions(relField.keyword) : []

    return (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50 space-y-2.5 animate-fade-in">
            {relField && (
                <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                        {relField.keywordcaption}
                    </label>
                    <select
                        value={values[relField.keyword] || ''}
                        onChange={(e) =>
                            onChange(relField.keyword, e.target.value)
                        }
                        disabled={readOnly}
                        className={clsx(
                            'w-full px-3 py-1.5 text-sm rounded-lg',
                            'border border-slate-200 dark:border-slate-700',
                            'bg-white dark:bg-slate-800/80',
                            'text-slate-800 dark:text-slate-200',
                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
                            'disabled:opacity-60 disabled:cursor-not-allowed'
                        )}
                    >
                        <option value="">
                            {t('common.select', 'Select...')}
                        </option>
                        {relOptions.map((opt) => (
                            <option
                                key={opt.keywordvalue}
                                value={opt.keywordvalue}
                            >
                                {opt.keyworddisplay}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {detailsField && (
                <DetailsTextarea
                    field={detailsField}
                    value={values[detailsField.keyword] || ''}
                    onChange={onChange}
                    readOnly={readOnly}
                    placeholder={t(
                        'familyHistory.detailsPlaceholder',
                        'Describe family member condition, age of onset...'
                    )}
                />
            )}
        </div>
    )
}

// ============ MAIN COMPONENT ============

export const FamilyHistorySection: React.FC<InsuredSectionProps> = ({
    values,
    onChange,
    errorFields: _errorFields,
    readOnly,
}) => {
    const { t } = useTranslation()
    const { parentFields, childFieldsMap, enrichedValues, yesCount } =
        useQuestionnaireData(SECTION_KEY, values, LEGACY_KEYWORDS, onChange)

    return (
        <Section
            title={t(
                'proposal.sections.FAMILYHISTORYSECTION',
                'Family History'
            )}
            subtitle={t(
                'proposal.sections.familySubtitle',
                'Hereditary conditions and family medical history'
            )}
            icon={<Users className="w-5 h-5" />}
            iconColor="text-indigo-600 dark:text-indigo-400"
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
                        {yesCount}{' '}
                        {t('familyHistory.conditionsReported', 'reported')}
                    </span>
                ) : undefined
            }
        >
            {/* 2-column responsive grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {parentFields.map((field) => {
                    const style = FH_STYLES[field.keyword] || DEFAULT_STYLE
                    const Icon = style.icon
                    const val = enrichedValues[field.keyword] || ''
                    const isActive = isYesValue(val)
                    const subcaption = getSubcaption(field)
                    const children = childFieldsMap.get(field.keyword) || []

                    return (
                        <div
                            key={field.keyword}
                            className={clsx(
                                'rounded-xl border overflow-hidden transition-all duration-200',
                                isActive
                                    ? clsx(style.border, 'shadow-sm')
                                    : 'border-slate-200 dark:border-slate-700'
                            )}
                        >
                            <div
                                className={clsx(
                                    'p-3.5',
                                    'bg-white dark:bg-slate-800/80',
                                    isActive && style.cardBg
                                )}
                            >
                                {/* Header: icon + caption | toggle */}
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                        <div
                                            className={clsx(
                                                'flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center',
                                                style.bg,
                                                style.text
                                            )}
                                        >
                                            <Icon className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-snug">
                                                {field.keywordcaption}
                                            </p>
                                            {subcaption && (
                                                <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-snug truncate">
                                                    {subcaption}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <YesNoButtons
                                        keyword={field.keyword}
                                        value={val}
                                        onChange={onChange}
                                        readOnly={readOnly}
                                    />
                                </div>

                                {/* Sub-questions — inline in card */}
                                {isActive && children.length > 0 && (
                                    <FHSubQuestions
                                        childFields={children}
                                        values={enrichedValues}
                                        onChange={onChange}
                                        readOnly={readOnly}
                                    />
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </Section>
    )
}
