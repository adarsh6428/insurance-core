/**
 * LifestyleSection — LIFESTYLESECTION
 *
 * Layout: 2×2 CENTERED TILE GRID
 * Only 4 items — each gets a prominent tile with large centered icon,
 * centered caption/subcaption, and centered Yes/No toggle.
 * Sub-questions expand below in a standard left-aligned form layout.
 * Visually distinct from Health (compact list) and Family History (grid cards).
 */
import React from 'react'
import {
    Cigarette,
    Wine,
    Pill,
    Mountain,
    AlertCircle,
    Clock,
    Hash,
    MapPin,
    Repeat,
    type LucideIcon,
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

const SECTION_KEY = 'LIFESTYLESECTION'

// prettier-ignore
const LIFESTYLE_STYLES: Record<string, CardStyle> = {
    HQ_SMOKING:        { icon: Cigarette, bg: 'bg-orange-100 dark:bg-orange-900/40',  text: 'text-orange-600 dark:text-orange-400',  border: 'border-orange-300 dark:border-orange-700/60',  cardBg: 'bg-orange-50/40 dark:bg-orange-950/20',  areaBg: 'bg-orange-50/30 dark:bg-orange-950/10',  areaBorder: 'border-orange-200/60 dark:border-orange-700/30' },
    HQ_ALCOHOL:        { icon: Wine,      bg: 'bg-purple-100 dark:bg-purple-900/40',  text: 'text-purple-600 dark:text-purple-400',  border: 'border-purple-300 dark:border-purple-700/60',  cardBg: 'bg-purple-50/40 dark:bg-purple-950/20',  areaBg: 'bg-purple-50/30 dark:bg-purple-950/10',  areaBorder: 'border-purple-200/60 dark:border-purple-700/30' },
    HQ_NARCOTIC:       { icon: Pill,      bg: 'bg-red-100 dark:bg-red-900/40',        text: 'text-red-600 dark:text-red-400',        border: 'border-red-300 dark:border-red-700/60',        cardBg: 'bg-red-50/40 dark:bg-red-950/20',        areaBg: 'bg-red-50/30 dark:bg-red-950/10',        areaBorder: 'border-red-200/60 dark:border-red-700/30' },
    HQ_ADVENTURESPORT: { icon: Mountain,  bg: 'bg-emerald-100 dark:bg-emerald-900/40',text: 'text-emerald-600 dark:text-emerald-400',border: 'border-emerald-300 dark:border-emerald-700/60',cardBg: 'bg-emerald-50/40 dark:bg-emerald-950/20',areaBg: 'bg-emerald-50/30 dark:bg-emerald-950/10',areaBorder: 'border-emerald-200/60 dark:border-emerald-700/30' },
}

const DEFAULT_STYLE: CardStyle = {
    icon: Cigarette,
    bg: 'bg-slate-100 dark:bg-slate-700/50',
    text: 'text-slate-400 dark:text-slate-500',
    border: 'border-slate-300 dark:border-slate-600',
    cardBg: 'bg-slate-50/40 dark:bg-slate-800/20',
    areaBg: 'bg-slate-50/30 dark:bg-slate-900/10',
    areaBorder: 'border-slate-200/60 dark:border-slate-700/30',
}

/** Map sub-field keyword suffix to an icon */
function getSubFieldIcon(keyword: string): LucideIcon {
    if (keyword.endsWith('_FREQ') || keyword.endsWith('FREQ')) return Hash
    if (keyword.endsWith('_DURATION')) return Clock
    if (keyword.endsWith('_TYPE')) return MapPin
    return Repeat
}

// ============ SUB-QUESTIONS (left-aligned panel below tile) ============

interface SubQuestionsProps {
    childFields: ProductKeyword[]
    values: Record<string, string>
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
    style: CardStyle
}

const LifestyleSubQuestions: React.FC<SubQuestionsProps> = ({
    childFields,
    values,
    onChange,
    readOnly = false,
    style,
}) => {
    const { t } = useTranslation()
    const detailsField = childFields.find((f) => f.keyword.endsWith('_DETAILS'))
    const inlineFields = childFields.filter(
        (f) => !f.keyword.endsWith('_DETAILS')
    )

    return (
        <div
            className={clsx(
                'px-4 pb-4 pt-3 border-t text-left space-y-3',
                style.areaBorder,
                style.areaBg,
                'animate-fade-in'
            )}
        >
            {inlineFields.length > 0 && (
                <div className="flex flex-wrap items-end gap-3">
                    {inlineFields.map((field) => {
                        const FieldIcon = getSubFieldIcon(field.keyword)
                        return (
                            <div key={field.keyword} className="w-44">
                                <Input
                                    label={field.keywordcaption}
                                    value={values[field.keyword] || ''}
                                    onChange={(e) =>
                                        onChange(field.keyword, e.target.value)
                                    }
                                    disabled={readOnly}
                                    size="sm"
                                    leftIcon={
                                        <FieldIcon className="w-3.5 h-3.5 text-slate-400" />
                                    }
                                />
                            </div>
                        )
                    })}
                </div>
            )}

            {detailsField && (
                <DetailsTextarea
                    field={detailsField}
                    value={values[detailsField.keyword] || ''}
                    onChange={onChange}
                    readOnly={readOnly}
                    placeholder={t(
                        'lifestyle.detailsPlaceholder',
                        'Provide any additional details...'
                    )}
                />
            )}
        </div>
    )
}

// ============ MAIN COMPONENT ============

export const LifestyleSection: React.FC<InsuredSectionProps> = ({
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
            title={t('proposal.sections.LIFESTYLESECTION', 'Lifestyle')}
            subtitle={t(
                'proposal.sections.lifestyleSubtitle',
                'Habits and lifestyle information'
            )}
            icon={<Cigarette className="w-5 h-5" />}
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
                        {yesCount}{' '}
                        {t('lifestyle.conditionsReported', 'reported')}
                    </span>
                ) : undefined
            }
        >
            {/* 2-col compact grid — horizontal cards, not oversized tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {parentFields.map((field) => {
                    const style =
                        LIFESTYLE_STYLES[field.keyword] || DEFAULT_STYLE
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
                            {/* Horizontal row: icon + text | toggle */}
                            <div
                                className={clsx(
                                    'flex items-center justify-between gap-3 px-3.5 py-3',
                                    'bg-white dark:bg-slate-800/80',
                                    isActive && style.cardBg
                                )}
                            >
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div
                                        className={clsx(
                                            'flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center',
                                            style.bg,
                                            style.text
                                        )}
                                    >
                                        <Icon className="w-4.5 h-4.5" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-snug">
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

                            {/* Sub-questions — expand below */}
                            {isActive && children.length > 0 && (
                                <LifestyleSubQuestions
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
        </Section>
    )
}
