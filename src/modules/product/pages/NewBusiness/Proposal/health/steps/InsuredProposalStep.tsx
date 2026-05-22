/**
 * InsuredProposalStep — Step 2 of Health Proposal Wizard
 * Thin orchestrator: discovers config-driven sections, renders per-insured
 * blocks delegating to focused section components.
 *
 * Data flow:
 *   formData.repeaters.INSUREDDETAILS[]        → insured records from quote
 *   formData.repeaters.NOMINEEDETAILS:<id>     → scoped nominee per insured
 *   formData.repeaters.APPOINTEEDETAILS:<id>   → scoped appointee per insured
 */
import React, { useCallback, useEffect, useMemo } from 'react'
import { Shield, Users } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { evaluateDefaultValue } from '@/services/productConfig'
import {
    Section,
    StepHeader,
    ConfigLoadingSpinner,
    DynamicSectionRenderer,
} from '../../../Shared/components'
import type { RepeaterRecord } from '../../../Shared/components'
import { calculateAge } from '../../../Shared/utils/validation'
import {
    InsuredInfoCard,
    InsuredDetailsSection,
    NomineeSection,
    HealthQuestionnaireSection,
    LifestyleSection,
    SurgeryHistorySection,
    FamilyHistorySection,
    FemaleQuestionnaireSection,
} from './components'

// ============ TYPES ============

interface InsuredProposalStepProps {
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

interface ResolvedSection {
    key: string
    label: string
    minSequence: number
    repeaterKeyword?: string
    femaleOnly?: boolean
}

// ============ SECTION → COMPONENT MAP ============

/** Maps config section keys to their dedicated components */
const SECTION_COMPONENTS: Record<string, React.FC<Record<string, unknown>>> = {
    INSUREDSECTION: InsuredDetailsSection as React.FC<Record<string, unknown>>,
    HEALTHQUESTIONNAIRESECTION: HealthQuestionnaireSection as React.FC<
        Record<string, unknown>
    >,
    LIFESTYLESECTION: LifestyleSection as React.FC<Record<string, unknown>>,
    FEMALEQUESTIONNAIRESECTION: FemaleQuestionnaireSection as React.FC<
        Record<string, unknown>
    >,
    SURGERYHISTORYSECTION: SurgeryHistorySection as React.FC<
        Record<string, unknown>
    >,
    FAMILYHISTORYSECTION: FamilyHistorySection as React.FC<
        Record<string, unknown>
    >,
}

/** Derive a readable label from section key */
function sectionKeyToLabel(key: string): string {
    return key
        .replace(/SECTION$/, '')
        .replace(/([A-Z])/g, ' $1')
        .trim()
        .replace(/^\w/, (c) => c.toUpperCase())
        .replace(/\s+/g, ' ')
}

// ============ MAIN COMPONENT ============

export const InsuredProposalStep: React.FC<InsuredProposalStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getRepeaterChildFields,
        getKeywordOptions,
    } = useProductConfig()

    // ── Config-driven section discovery ──────────────────────────────

    const configuredSections = useMemo((): ResolvedSection[] => {
        if (!config) return []

        const childFields = config.keywords.filter(
            (k) => k.parentkeyword === 'INSUREDDETAILS'
        )
        const sectionMap = new Map<
            string,
            { minSeq: number; repeaterKeyword?: string; femaleOnly?: boolean }
        >()

        childFields.forEach((k) => {
            const section = k.keywordsection
            const existing = sectionMap.get(section)
            const seq = k.keysequence ?? 999

            if (!existing) {
                sectionMap.set(section, {
                    minSeq: seq,
                    repeaterKeyword:
                        k.keywordtype === 'Repeater' ? k.keyword : undefined,
                    femaleOnly: section.includes('FEMALE'),
                })
            } else {
                existing.minSeq = Math.min(existing.minSeq, seq)
                if (k.keywordtype === 'Repeater') {
                    existing.repeaterKeyword = k.keyword
                }
            }
        })

        return [...sectionMap.entries()]
            .sort(([, a], [, b]) => a.minSeq - b.minSeq)
            .map(([key, meta]) => ({
                key,
                label: sectionKeyToLabel(key),
                minSequence: meta.minSeq,
                repeaterKeyword: meta.repeaterKeyword,
                femaleOnly: meta.femaleOnly,
            }))
            .filter((s) => getSectionFields(s.key).length > 0)
    }, [config, getSectionFields])

    const appointeeSectionKey = useMemo(
        () =>
            configuredSections.find(
                (s) => s.repeaterKeyword === 'APPOINTEEDETAILS'
            )?.key ?? null,
        [configuredSections]
    )

    // ── Repeater state ───────────────────────────────────────────────

    const allRepeaters = useMemo(
        () => (formData.repeaters as Record<string, RepeaterRecord[]>) || {},
        [formData]
    )

    const insuredRecords = useMemo(
        () => allRepeaters.INSUREDDETAILS || [],
        [allRepeaters]
    )

    // ── Seed scoped repeaters (nominee/appointee) for each insured ──
    // Runs at orchestrator level to avoid timing races with nested DynamicRepeater auto-add

    const scopedRepeaterKeywords = useMemo(
        () =>
            configuredSections
                .filter(
                    (s) =>
                        s.repeaterKeyword &&
                        s.repeaterKeyword !== 'INSUREDDETAILS'
                )
                .map((s) => s.repeaterKeyword!),
        [configuredSections]
    )

    useEffect(() => {
        if (insuredRecords.length === 0 || scopedRepeaterKeywords.length === 0)
            return

        const currentRepeaters =
            (formData.repeaters as Record<string, RepeaterRecord[]>) || {}
        const missing: Record<string, RepeaterRecord[]> = {}

        for (const record of insuredRecords) {
            for (const kw of scopedRepeaterKeywords) {
                const scopedKey = `${kw}:${record.id}`
                if (
                    !currentRepeaters[scopedKey] ||
                    currentRepeaters[scopedKey].length === 0
                ) {
                    // Create a default record with evaluated defaults from config
                    const childFields = getRepeaterChildFields(kw)
                    const defaultRecord: RepeaterRecord = {
                        id: Date.now().toString() + `_${kw}_${record.id}`,
                    }
                    const workingValues: Record<string, string> = {}
                    childFields.forEach((field) => {
                        const rawOptions = getKeywordOptions(field.keyword)
                        const mappedOptions = rawOptions.map((opt) => ({
                            value: opt.keywordvalue,
                            label: opt.keyworddisplay,
                            defaultSelected: opt.defaultselected,
                        }))
                        const val = evaluateDefaultValue(
                            field,
                            mappedOptions,
                            workingValues
                        )
                        if (val !== '') {
                            defaultRecord[field.keyword] = val
                            workingValues[field.keyword] = val
                        }
                    })
                    missing[scopedKey] = [defaultRecord]
                }
            }
        }

        if (Object.keys(missing).length > 0) {
            updateFormData({
                repeaters: missing,
            } as Record<string, unknown>)
        }
    }, [
        insuredRecords,
        scopedRepeaterKeywords,
        formData.repeaters,
        getRepeaterChildFields,
        getKeywordOptions,
        updateFormData,
    ])

    // ── Handlers ─────────────────────────────────────────────────────

    const updateInsuredRecord = useCallback(
        (recordId: string, updates: Record<string, unknown>) => {
            const records = allRepeaters.INSUREDDETAILS || []
            const updatedRecords = records.map((rec) =>
                rec.id === recordId ? { ...rec, ...updates } : rec
            )
            updateFormData({
                repeaters: { INSUREDDETAILS: updatedRecords },
            } as Record<string, unknown>)
        },
        [allRepeaters, updateFormData]
    )

    const handleScopedRepeaterChange = useCallback(
        (
            insuredId: string,
            repeaterKeyword: string,
            records: RepeaterRecord[]
        ) => {
            const scopedKey = `${repeaterKeyword}:${insuredId}`
            updateFormData({
                repeaters: { [scopedKey]: records },
            } as Record<string, unknown>)
        },
        [updateFormData]
    )

    const hasMinorNominee = useCallback(
        (insuredId: string): boolean => {
            const nominees = allRepeaters[`NOMINEEDETAILS:${insuredId}`] || []
            return nominees.some((n) => {
                if (!n.NOMINEEDOB) return false
                return calculateAge(String(n.NOMINEEDOB)) < 18
            })
        },
        [allRepeaters]
    )

    // ── Render ───────────────────────────────────────────────────────

    if (!config) return <ConfigLoadingSpinner />

    if (insuredRecords.length === 0) {
        return (
            <div className="space-y-4">
                <StepHeader
                    title={t(
                        'proposal.steps.insuredProposal',
                        'Insured Details'
                    )}
                    subtitle={t(
                        'proposal.steps.insuredProposalSubtitle',
                        'Complete health and nominee details for each insured member'
                    )}
                />
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    {t(
                        'proposal.noInsuredMembers',
                        'No insured members found. Please complete the quote first.'
                    )}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('proposal.steps.insuredProposal', 'Insured Details')}
                subtitle={t(
                    'proposal.steps.insuredProposalSubtitle',
                    'Complete health and nominee details for each insured member'
                )}
            />

            {/* Members Overview */}
            <div className="bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-slate-600 rounded-xl p-4">
                <h4 className="font-medium text-primary-800 dark:text-primary-200 mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    {t('proposal.insuredSummary', 'Members Overview')}
                </h4>
                <div className="flex items-baseline gap-4 text-sm mb-3">
                    <span className="text-slate-500 dark:text-slate-400 text-xs">
                        {insuredRecords.length}{' '}
                        {t('common.members', 'member(s)')}
                    </span>
                    {configuredSections.length > 0 && (
                        <>
                            <span className="text-slate-300 dark:text-slate-600">
                                ·
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 text-xs">
                                {configuredSections.length}{' '}
                                {t(
                                    'proposal.sectionsPerMember',
                                    'sections per member'
                                )}
                            </span>
                        </>
                    )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {insuredRecords.map((rec, idx) => {
                        const memberName =
                            `${rec.INSUREDFIRSTNAME || ''} ${rec.INSUREDLASTNAME || ''}`.trim() ||
                            `Insured ${idx + 1}`
                        const category = String(
                            rec.INSUREDCATEGORY || rec.INSUREDRELATIONSHIP || ''
                        ).toUpperCase()
                        const pillColor =
                            category === 'CHILD'
                                ? 'bg-secondary-100 dark:bg-secondary-900/50 text-secondary-700 dark:text-secondary-300'
                                : category === 'PARENT'
                                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300'
                        return (
                            <span
                                key={rec.id || idx}
                                className={`px-3 py-1 ${pillColor} rounded-full text-xs font-medium`}
                            >
                                {memberName}
                            </span>
                        )
                    })}
                </div>
            </div>

            {/* Per-insured blocks */}
            {insuredRecords.map((record, index) => {
                const name =
                    `${record.INSUREDFIRSTNAME || ''} ${record.INSUREDLASTNAME || ''}`.trim() ||
                    record.INSUREDNAME ||
                    `Insured ${index + 1}`
                const relationship =
                    record.INSUREDRELATIONSHIP || record.INSUREDCATEGORY || ''
                const age = record.INSUREDDOB
                    ? calculateAge(String(record.INSUREDDOB))
                    : null
                const gender = String(record.INSUREDGENDER || '').toUpperCase()

                const headerTitle = `${t('common.insured', 'Insured')} ${index + 1} — ${name}${relationship ? ` (${relationship}` : ''}${age !== null ? `, ${age} years` : ''}${relationship ? ')' : ''}`

                const handleChange = (keyword: string, value: string) => {
                    updateInsuredRecord(record.id, { [keyword]: value })
                }
                const values = record as unknown as Record<string, string>

                // Common props for all section components
                const sectionProps = {
                    values,
                    onChange: handleChange,
                    errorFields,
                    readOnly,
                }

                return (
                    <Section
                        key={record.id || `insured-${index}`}
                        title={headerTitle}
                        icon={<Shield className="w-5 h-5" />}
                        iconColor="text-blue-600 dark:text-blue-400"
                        collapsible
                        defaultCollapsed={index > 0}
                        variant="bordered"
                    >
                        <div className="space-y-4">
                            <InsuredInfoCard record={record} />

                            {configuredSections.map((section) => {
                                // Gender-conditional
                                if (section.femaleOnly && gender !== 'F')
                                    return null

                                // Nominee + Appointee — handled by NomineeSection
                                if (section.key === 'NOMINEEDETAILSSECTION') {
                                    const nomineeRecords =
                                        allRepeaters[
                                            `NOMINEEDETAILS:${record.id}`
                                        ] || []
                                    return (
                                        <NomineeSection
                                            key={section.key}
                                            {...sectionProps}
                                            nomineeRepeaterProps={{
                                                repeaters: {
                                                    NOMINEEDETAILS:
                                                        nomineeRecords,
                                                },
                                                onRepeaterChange: (kw, recs) =>
                                                    handleScopedRepeaterChange(
                                                        record.id,
                                                        kw,
                                                        recs
                                                    ),
                                            }}
                                            appointeeRepeaterProps={
                                                appointeeSectionKey
                                                    ? {
                                                          repeaters: {
                                                              APPOINTEEDETAILS:
                                                                  allRepeaters[
                                                                      `APPOINTEEDETAILS:${record.id}`
                                                                  ] || [],
                                                          },
                                                          onRepeaterChange: (
                                                              kw,
                                                              recs
                                                          ) =>
                                                              handleScopedRepeaterChange(
                                                                  record.id,
                                                                  kw,
                                                                  recs
                                                              ),
                                                      }
                                                    : undefined
                                            }
                                            hasAppointeeSection={
                                                !!appointeeSectionKey
                                            }
                                            appointeeSectionKey={
                                                appointeeSectionKey
                                            }
                                            hasMinorNominee={hasMinorNominee(
                                                record.id
                                            )}
                                            nomineeRecords={
                                                allRepeaters[
                                                    `NOMINEEDETAILS:${record.id}`
                                                ] || []
                                            }
                                        />
                                    )
                                }

                                // Appointee rendered inside NomineeSection — skip standalone
                                if (section.key === appointeeSectionKey)
                                    return null

                                // Dedicated component or generic fallback
                                const Component =
                                    SECTION_COMPONENTS[section.key]
                                if (Component) {
                                    return (
                                        <Component
                                            key={section.key}
                                            {...sectionProps}
                                        />
                                    )
                                }

                                // Fallback for unknown sections — config-driven
                                return (
                                    <Section
                                        key={section.key}
                                        title={t(
                                            `proposal.sections.${section.key}`,
                                            section.label
                                        )}
                                        collapsible
                                    >
                                        <DynamicSectionRenderer
                                            sections={section.key}
                                            values={values}
                                            onChange={handleChange}
                                            columns={4}
                                            errorFields={errorFields}
                                            readOnly={readOnly}
                                            includeParentedFields
                                            excludeKeywords={['INSUREDDETAILS']}
                                        />
                                    </Section>
                                )
                            })}
                        </div>
                    </Section>
                )
            })}
        </div>
    )
}
