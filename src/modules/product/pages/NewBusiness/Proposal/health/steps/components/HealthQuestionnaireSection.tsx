/**
 * HealthQuestionnaireSection — HEALTHQUESTIONNAIRESECTION
 *
 * Layout: COMPACT UNIFIED CHECKLIST
 * All 20 diseases in a single bordered container with thin dividers.
 * Zebra-striped rows for scanability. Colored left-accent on sub-questions.
 * Designed for speed — agents scan through rapidly, most answers are "No."
 */
import React from 'react'
import {
    Heart,
    AlertCircle,
    Calendar,
    Pill,
    Activity,
    Droplets,
    Brain,
    Ribbon,
    Stethoscope,
    Bone,
    Eye,
    Syringe,
    Wind,
    ShieldAlert,
    CircleDot,
    Ear,
    Dna,
    Sparkles,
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

const SECTION_KEY = 'HEALTHQUESTIONNAIRESECTION'

const LEGACY_KEYWORDS = new Set([
    'HQ_PEDDETAILS',
    'HQ_PEDDIAGNOSISDATE',
    'HQ_CURRENTMEDICATION',
    'HQ_MEDICATIONDETAILS',
])

// prettier-ignore
const DISEASE_STYLES: Record<string, CardStyle> = {
    HQ_HYPERTENSION:   { icon: Activity,    bg: 'bg-rose-100 dark:bg-rose-900/40',     text: 'text-rose-600 dark:text-rose-400',     border: 'border-rose-300 dark:border-rose-700/60',     cardBg: 'bg-rose-50/40 dark:bg-rose-950/20',     areaBg: 'bg-rose-50/30 dark:bg-rose-950/10',     areaBorder: 'border-rose-200/60 dark:border-rose-700/30' },
    HQ_DIABETES:       { icon: Droplets,    bg: 'bg-blue-100 dark:bg-blue-900/40',     text: 'text-blue-600 dark:text-blue-400',     border: 'border-blue-300 dark:border-blue-700/60',     cardBg: 'bg-blue-50/40 dark:bg-blue-950/20',     areaBg: 'bg-blue-50/30 dark:bg-blue-950/10',     areaBorder: 'border-blue-200/60 dark:border-blue-700/30' },
    HQ_HEARTDISEASE:   { icon: Heart,       bg: 'bg-red-100 dark:bg-red-900/40',       text: 'text-red-600 dark:text-red-400',       border: 'border-red-300 dark:border-red-700/60',       cardBg: 'bg-red-50/40 dark:bg-red-950/20',       areaBg: 'bg-red-50/30 dark:bg-red-950/10',       areaBorder: 'border-red-200/60 dark:border-red-700/30' },
    HQ_STROKE:         { icon: Brain,       bg: 'bg-purple-100 dark:bg-purple-900/40', text: 'text-purple-600 dark:text-purple-400', border: 'border-purple-300 dark:border-purple-700/60', cardBg: 'bg-purple-50/40 dark:bg-purple-950/20', areaBg: 'bg-purple-50/30 dark:bg-purple-950/10', areaBorder: 'border-purple-200/60 dark:border-purple-700/30' },
    HQ_CANCER:         { icon: Ribbon,      bg: 'bg-pink-100 dark:bg-pink-900/40',     text: 'text-pink-600 dark:text-pink-400',     border: 'border-pink-300 dark:border-pink-700/60',     cardBg: 'bg-pink-50/40 dark:bg-pink-950/20',     areaBg: 'bg-pink-50/30 dark:bg-pink-950/10',     areaBorder: 'border-pink-200/60 dark:border-pink-700/30' },
    HQ_KIDNEYDISEASE:  { icon: Stethoscope, bg: 'bg-amber-100 dark:bg-amber-900/40',   text: 'text-amber-600 dark:text-amber-400',   border: 'border-amber-300 dark:border-amber-700/60',   cardBg: 'bg-amber-50/40 dark:bg-amber-950/20',   areaBg: 'bg-amber-50/30 dark:bg-amber-950/10',   areaBorder: 'border-amber-200/60 dark:border-amber-700/30' },
    HQ_LIVERDISEASE:   { icon: Stethoscope, bg: 'bg-orange-100 dark:bg-orange-900/40', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-300 dark:border-orange-700/60', cardBg: 'bg-orange-50/40 dark:bg-orange-950/20', areaBg: 'bg-orange-50/30 dark:bg-orange-950/10', areaBorder: 'border-orange-200/60 dark:border-orange-700/30' },
    HQ_LUNGDISEASE:    { icon: Wind,        bg: 'bg-cyan-100 dark:bg-cyan-900/40',     text: 'text-cyan-600 dark:text-cyan-400',     border: 'border-cyan-300 dark:border-cyan-700/60',     cardBg: 'bg-cyan-50/40 dark:bg-cyan-950/20',     areaBg: 'bg-cyan-50/30 dark:bg-cyan-950/10',     areaBorder: 'border-cyan-200/60 dark:border-cyan-700/30' },
    HQ_THYROID:        { icon: ShieldAlert, bg: 'bg-violet-100 dark:bg-violet-900/40', text: 'text-violet-600 dark:text-violet-400', border: 'border-violet-300 dark:border-violet-700/60', cardBg: 'bg-violet-50/40 dark:bg-violet-950/20', areaBg: 'bg-violet-50/30 dark:bg-violet-950/10', areaBorder: 'border-violet-200/60 dark:border-violet-700/30' },
    HQ_ARTHRITIS:      { icon: Bone,        bg: 'bg-yellow-100 dark:bg-yellow-900/40', text: 'text-yellow-600 dark:text-yellow-400', border: 'border-yellow-300 dark:border-yellow-700/60', cardBg: 'bg-yellow-50/40 dark:bg-yellow-950/20', areaBg: 'bg-yellow-50/30 dark:bg-yellow-950/10', areaBorder: 'border-yellow-200/60 dark:border-yellow-700/30' },
    HQ_ULCER:          { icon: CircleDot,   bg: 'bg-lime-100 dark:bg-lime-900/40',     text: 'text-lime-600 dark:text-lime-400',     border: 'border-lime-300 dark:border-lime-700/60',     cardBg: 'bg-lime-50/40 dark:bg-lime-950/20',     areaBg: 'bg-lime-50/30 dark:bg-lime-950/10',     areaBorder: 'border-lime-200/60 dark:border-lime-700/30' },
    HQ_HIVAIDS:        { icon: Syringe,     bg: 'bg-red-100 dark:bg-red-900/40',       text: 'text-red-600 dark:text-red-400',       border: 'border-red-300 dark:border-red-700/60',       cardBg: 'bg-red-50/40 dark:bg-red-950/20',       areaBg: 'bg-red-50/30 dark:bg-red-950/10',       areaBorder: 'border-red-200/60 dark:border-red-700/30' },
    HQ_MENTALDISORDER: { icon: Brain,       bg: 'bg-indigo-100 dark:bg-indigo-900/40', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-300 dark:border-indigo-700/60', cardBg: 'bg-indigo-50/40 dark:bg-indigo-950/20', areaBg: 'bg-indigo-50/30 dark:bg-indigo-950/10', areaBorder: 'border-indigo-200/60 dark:border-indigo-700/30' },
    HQ_EPILEPSY:       { icon: Activity,    bg: 'bg-fuchsia-100 dark:bg-fuchsia-900/40',text:'text-fuchsia-600 dark:text-fuchsia-400',border:'border-fuchsia-300 dark:border-fuchsia-700/60',cardBg:'bg-fuchsia-50/40 dark:bg-fuchsia-950/20',areaBg:'bg-fuchsia-50/30 dark:bg-fuchsia-950/10',areaBorder:'border-fuchsia-200/60 dark:border-fuchsia-700/30' },
    HQ_BLOODDISORDER:  { icon: Droplets,    bg: 'bg-rose-100 dark:bg-rose-900/40',     text: 'text-rose-600 dark:text-rose-400',     border: 'border-rose-300 dark:border-rose-700/60',     cardBg: 'bg-rose-50/40 dark:bg-rose-950/20',     areaBg: 'bg-rose-50/30 dark:bg-rose-950/10',     areaBorder: 'border-rose-200/60 dark:border-rose-700/30' },
    HQ_EYEEAR:         { icon: Eye,         bg: 'bg-teal-100 dark:bg-teal-900/40',     text: 'text-teal-600 dark:text-teal-400',     border: 'border-teal-300 dark:border-teal-700/60',     cardBg: 'bg-teal-50/40 dark:bg-teal-950/20',     areaBg: 'bg-teal-50/30 dark:bg-teal-950/10',     areaBorder: 'border-teal-200/60 dark:border-teal-700/30' },
    HQ_SKINDISEASE:    { icon: Sparkles,    bg: 'bg-emerald-100 dark:bg-emerald-900/40',text:'text-emerald-600 dark:text-emerald-400',border:'border-emerald-300 dark:border-emerald-700/60',cardBg:'bg-emerald-50/40 dark:bg-emerald-950/20',areaBg:'bg-emerald-50/30 dark:bg-emerald-950/10',areaBorder:'border-emerald-200/60 dark:border-emerald-700/30' },
    HQ_HERNIA:         { icon: Stethoscope, bg: 'bg-sky-100 dark:bg-sky-900/40',       text: 'text-sky-600 dark:text-sky-400',       border: 'border-sky-300 dark:border-sky-700/60',       cardBg: 'bg-sky-50/40 dark:bg-sky-950/20',       areaBg: 'bg-sky-50/30 dark:bg-sky-950/10',       areaBorder: 'border-sky-200/60 dark:border-sky-700/30' },
    HQ_CONGENITAL:     { icon: Dna,         bg: 'bg-violet-100 dark:bg-violet-900/40', text: 'text-violet-600 dark:text-violet-400', border: 'border-violet-300 dark:border-violet-700/60', cardBg: 'bg-violet-50/40 dark:bg-violet-950/20', areaBg: 'bg-violet-50/30 dark:bg-violet-950/10', areaBorder: 'border-violet-200/60 dark:border-violet-700/30' },
    HQ_OTHERPED:       { icon: Ear,         bg: 'bg-slate-100 dark:bg-slate-700/50',   text: 'text-slate-500 dark:text-slate-400',   border: 'border-slate-300 dark:border-slate-600',      cardBg: 'bg-slate-50/40 dark:bg-slate-800/20',   areaBg: 'bg-slate-50/30 dark:bg-slate-900/10',   areaBorder: 'border-slate-200/60 dark:border-slate-700/30' },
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

// ============ SUB-QUESTIONS (left-accent indented area) ============

interface SubQuestionsProps {
    childFields: ProductKeyword[]
    values: Record<string, string>
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
    style: CardStyle
}

const DiseaseSubQuestions: React.FC<SubQuestionsProps> = ({
    childFields,
    values,
    onChange,
    readOnly = false,
    style,
}) => {
    const { t } = useTranslation()

    const detailsField = childFields.find((f) => f.keyword.endsWith('_DETAILS'))
    const diagDateField = childFields.find((f) =>
        f.keyword.endsWith('_DIAGDATE')
    )
    const onMedField = childFields.find((f) => f.keyword.endsWith('_ONMED'))
    const medDetailsField = childFields.find((f) =>
        f.keyword.endsWith('_MEDDETAILS')
    )
    const isOnMed = onMedField ? isYesValue(values[onMedField.keyword]) : false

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
            {/* Row: date + medication toggle + med details */}
            <div className="flex flex-wrap items-end gap-3">
                {diagDateField && (
                    <div className="w-44">
                        <Input
                            label={diagDateField.keywordcaption}
                            type="date"
                            value={values[diagDateField.keyword] || ''}
                            onChange={(e) =>
                                onChange(diagDateField.keyword, e.target.value)
                            }
                            disabled={readOnly}
                            size="sm"
                            leftIcon={
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            }
                        />
                    </div>
                )}
                {onMedField && (
                    <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                            {onMedField.keywordcaption}
                        </label>
                        <YesNoButtons
                            keyword={onMedField.keyword}
                            value={values[onMedField.keyword] || ''}
                            onChange={onChange}
                            readOnly={readOnly}
                        />
                    </div>
                )}
                {isOnMed && medDetailsField && (
                    <div className="flex-1 min-w-[180px] animate-fade-in">
                        <Input
                            label={medDetailsField.keywordcaption}
                            value={values[medDetailsField.keyword] || ''}
                            onChange={(e) =>
                                onChange(
                                    medDetailsField.keyword,
                                    e.target.value
                                )
                            }
                            placeholder={t(
                                'healthQ.medicationDetailsPlaceholder',
                                'Name of medication, dosage, duration...'
                            )}
                            disabled={readOnly}
                            size="sm"
                            leftIcon={
                                <Pill className="w-3.5 h-3.5 text-slate-400" />
                            }
                        />
                    </div>
                )}
            </div>

            {/* Details textarea — full width */}
            {detailsField && (
                <DetailsTextarea
                    field={detailsField}
                    value={values[detailsField.keyword] || ''}
                    onChange={onChange}
                    readOnly={readOnly}
                    placeholder={t(
                        'healthQ.conditionDetailsPlaceholder',
                        'Describe the condition, treatment history...'
                    )}
                />
            )}
        </div>
    )
}

// ============ MAIN COMPONENT ============

export const HealthQuestionnaireSection: React.FC<InsuredSectionProps> = ({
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
                'proposal.sections.HEALTHQUESTIONNAIRESECTION',
                'Health Questionnaire'
            )}
            subtitle={t(
                'proposal.sections.healthQSubtitle',
                'Medical history and pre-existing conditions'
            )}
            icon={<Heart className="w-5 h-5" />}
            iconColor="text-rose-600 dark:text-rose-400"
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
                        {yesCount} {t('healthQ.conditionsReported', 'reported')}
                    </span>
                ) : undefined
            }
        >
            {/* Unified list container — single border, dividers, zebra rows */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                {/* Accent gradient bar */}
                <div className="h-0.5 bg-gradient-to-r from-rose-400 via-rose-500 to-pink-400" />

                <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {parentFields.map((field, idx) => {
                        const style =
                            DISEASE_STYLES[field.keyword] || DEFAULT_STYLE
                        const Icon = style.icon
                        const val = enrichedValues[field.keyword] || ''
                        const isActive = isYesValue(val)
                        const subcaption = getSubcaption(field)
                        const children = childFieldsMap.get(field.keyword) || []

                        return (
                            <div key={field.keyword}>
                                {/* Compact row */}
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

                                {/* Sub-questions — left-accent indented */}
                                {isActive && children.length > 0 && (
                                    <DiseaseSubQuestions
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
