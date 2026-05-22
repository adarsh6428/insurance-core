/**
 * ProposerDetailsStep — Step 1 of Health Proposal Wizard
 *
 * Flow:
 *   1. CKYC Verification — select method, enter ID, verify
 *   2. eKYC success: auto-fill Proposer Details + Address (locked)
 *      - "Edit details manually" checkbox to unlock
 *      - Shows diff summary when fields differ from KYC originals
 *   3. eKYC failure: auto-switch to Manual KYC (fields always editable)
 *   4. Proposer/Address sections hidden until KYC API is executed
 *   5. Product Input section always visible & editable
 */
import React, { useCallback, useMemo, useRef } from 'react'
import {
    Fingerprint,
    User,
    MapPin,
    Settings,
    CheckCircle2,
    Lock,
    Pencil,
    AlertTriangle,
    ShieldCheck,
    ArrowRight,
    Info,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'
import {
    CKYCVerificationSection,
    KYC_STATUS_KEYWORD,
    MANUAL_KYC_STATUS_KEYWORD,
    ProposerDetailsSection,
    ProposerAddressSection,
} from './components'
import type { KycMode, CKYCVerificationResult } from './components'

interface ProposerDetailsStepProps {
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

/** Sections locked when eKYC is verified (unless manual edit enabled) */
const KYC_LOCKED_SECTIONS = new Set([
    'PROPOSERSECTION',
    'PROPOSERADDRESSSECTION',
])

/** Sections hidden until KYC API is executed */
const KYC_GATED_SECTIONS = new Set([
    'PROPOSERSECTION',
    'PROPOSERADDRESSSECTION',
])

const SECTIONS = [
    {
        key: 'CKYCSECTION',
        icon: <Fingerprint className="w-5 h-5" />,
        iconColor: 'text-violet-600 dark:text-violet-400',
        translationKey: 'proposal.sections.ckyc',
        defaultLabel: 'CKYC Verification',
        subtitle: 'proposal.sections.ckycSubtitle',
        defaultSubtitle:
            'Verify identity using Aadhaar, PAN, or other government ID',
        custom: true,
    },
    {
        key: 'PROPOSERSECTION',
        icon: <User className="w-5 h-5" />,
        iconColor: 'text-primary-600 dark:text-primary-400',
        translationKey: 'proposal.sections.proposer',
        defaultLabel: 'Proposer Details',
        subtitle: 'proposal.sections.proposerSubtitle',
        defaultSubtitle: 'Personal information of the policy proposer',
        custom: true,
    },
    {
        key: 'PROPOSERADDRESSSECTION',
        icon: <MapPin className="w-5 h-5" />,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        translationKey: 'proposal.sections.proposerAddress',
        defaultLabel: 'Proposer Address',
        subtitle: 'proposal.sections.proposerAddressSubtitle',
        defaultSubtitle: 'Communication and permanent address details',
        custom: true,
    },
    {
        key: 'PRODUCTINPUTSECTION',
        icon: <Settings className="w-5 h-5" />,
        iconColor: 'text-amber-600 dark:text-amber-400',
        translationKey: 'proposal.sections.productInput',
        defaultLabel: 'Distribution Details',
        subtitle: 'proposal.sections.productInputSubtitle',
        defaultSubtitle: 'Agent, RM and reference information',
    },
] as const

// ── KYC Diff Summary ────────────────────────────────────────────

/** Shows fields that differ from original KYC-verified values */
const KycDiffSummary: React.FC<{
    originalValues: Record<string, string>
    currentValues: Record<string, string>
    t: (key: string, fallback: string) => string
}> = React.memo(({ originalValues, currentValues, t }) => {
    const diffs = useMemo(() => {
        const result: Array<{
            keyword: string
            original: string
            current: string
        }> = []
        for (const [keyword, original] of Object.entries(originalValues)) {
            const current = currentValues[keyword] || ''
            if (current && current !== original) {
                result.push({ keyword, original, current })
            }
        }
        return result
    }, [originalValues, currentValues])

    if (diffs.length === 0) return null

    return (
        <div className="px-4 py-3 rounded-xl border border-violet-200 dark:border-violet-800/50 bg-violet-50/50 dark:bg-violet-950/20">
            <h5 className="text-xs font-semibold text-violet-700 dark:text-violet-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('kyc.changesFromKyc', 'Changes from KYC Data')}
            </h5>
            <div className="space-y-1.5">
                {diffs.map(({ keyword, original, current }) => (
                    <div
                        key={keyword}
                        className="flex items-center gap-2 text-xs"
                    >
                        <span className="font-medium text-slate-500 dark:text-slate-400 min-w-[100px] truncate">
                            {keyword}
                        </span>
                        <span className="text-red-500 dark:text-red-400 line-through truncate max-w-[120px]">
                            {original}
                        </span>
                        <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium truncate max-w-[120px]">
                            {current}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
})
KycDiffSummary.displayName = 'KycDiffSummary'

// ── Main Component ──────────────────────────────────────────────

export const ProposerDetailsStep: React.FC<ProposerDetailsStepProps> = ({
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

    // ── KYC state (derived from persisted formData) ─────────────
    const kycStatus = (values[KYC_STATUS_KEYWORD] || 'IDLE') as string
    const manualKycStatus = (values[MANUAL_KYC_STATUS_KEYWORD] ||
        'NONE') as string

    const kycMode: KycMode =
        kycStatus === 'EKYC_VERIFIED'
            ? 'ekyc_verified'
            : kycStatus === 'MANUAL'
              ? 'manual'
              : 'idle'

    const manualEditEnabled =
        manualKycStatus === 'REQUIRED' || manualKycStatus === 'COMPLETED'
    const kycOriginalValuesRef = useRef<Record<string, string> | null>(null)

    // Restore original values snapshot from formData on mount
    if (
        kycMode === 'ekyc_verified' &&
        !kycOriginalValuesRef.current &&
        formData.__kycOriginalValues__
    ) {
        kycOriginalValuesRef.current = formData.__kycOriginalValues__ as Record<
            string,
            string
        >
    }

    /** eKYC verified + not manually editing = locked */
    const isKycLocked = kycMode === 'ekyc_verified' && !manualEditEnabled

    /** KYC API has been executed (either success or failure) */
    const isKycExecuted = kycMode === 'ekyc_verified' || kycMode === 'manual'

    const visibleSections = useMemo(() => {
        if (!config) return []
        return SECTIONS.filter((s) => getSectionFields(s.key).length > 0)
    }, [config, getSectionFields])

    const handleBatchUpdate = useCallback(
        (updates: Record<string, string>) => {
            updateFormData(updates as Record<string, unknown>)
        },
        [updateFormData]
    )

    const handleVerificationChange = useCallback(
        (result: CKYCVerificationResult | null) => {
            if (!result) {
                // Reset — CKYCVerificationSection already persists KYCSTATUS=IDLE
                kycOriginalValuesRef.current = null
                updateFormData({ __kycOriginalValues__: undefined })
                return
            }

            if (result.mode === 'ekyc_verified' && result.kycData) {
                kycOriginalValuesRef.current = { ...result.kycData }
                // Persist original values snapshot for diff summary restoration
                updateFormData({ __kycOriginalValues__: { ...result.kycData } })
            } else if (result.mode === 'manual') {
                kycOriginalValuesRef.current = null
                updateFormData({ __kycOriginalValues__: undefined })
            }
        },
        [updateFormData]
    )

    /** Whether user has edited any KYC-filled fields */
    const hasKycEdits = useMemo(() => {
        const orig = kycOriginalValuesRef.current
        if (!orig || !manualEditEnabled) return false
        return Object.entries(orig).some(
            ([k, v]) => values[k] !== undefined && values[k] !== v
        )
    }, [manualEditEnabled, values])

    /** Section action badge based on KYC mode */
    const getSectionBadge = (sectionKey: string) => {
        if (!KYC_LOCKED_SECTIONS.has(sectionKey)) return undefined

        if (kycMode === 'ekyc_verified' && !manualEditEnabled) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                    <Lock className="w-3 h-3" />
                    {t('kyc.autoFilled', 'KYC Verified')}
                </span>
            )
        }
        if (kycMode === 'ekyc_verified' && manualEditEnabled) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="w-3 h-3" />
                    {t('kyc.manualKyc', 'Manual KYC')}
                </span>
            )
        }
        if (kycMode === 'manual') {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="w-3 h-3" />
                    {t('kyc.manualKyc', 'Manual KYC')}
                </span>
            )
        }
        return undefined
    }

    if (!config) return <ConfigLoadingSpinner />
    if (visibleSections.length === 0) return null

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('proposal.steps.proposerDetails', 'Proposer & CKYC')}
                subtitle={t(
                    'proposal.steps.proposerDetailsSubtitle',
                    'Complete proposer verification and details'
                )}
            />

            {visibleSections.map((section) => {
                // Hide proposer/address sections until KYC API is executed
                if (
                    KYC_GATED_SECTIONS.has(section.key) &&
                    !isKycExecuted &&
                    !readOnly
                ) {
                    return null
                }

                const isSectionLocked =
                    KYC_LOCKED_SECTIONS.has(section.key) && isKycLocked
                const sectionReadOnly = readOnly || isSectionLocked
                const showEditToggle =
                    section.key === 'PROPOSERADDRESSSECTION' &&
                    kycMode === 'ekyc_verified' &&
                    !readOnly
                // Show diff summary after address section when editing in eKYC mode
                const showDiffSummary =
                    section.key === 'PROPOSERADDRESSSECTION' &&
                    kycMode === 'ekyc_verified' &&
                    manualEditEnabled &&
                    kycOriginalValuesRef.current

                return (
                    <React.Fragment key={section.key}>
                        <Section
                            title={t(
                                section.translationKey,
                                section.defaultLabel
                            )}
                            subtitle={t(
                                section.subtitle,
                                section.defaultSubtitle
                            )}
                            icon={section.icon}
                            iconColor={section.iconColor}
                            action={getSectionBadge(section.key)}
                        >
                            {section.key === 'CKYCSECTION' ? (
                                <CKYCVerificationSection
                                    values={values}
                                    onChange={handleFieldChange}
                                    errorFields={errorFields}
                                    readOnly={readOnly}
                                    onBatchUpdate={handleBatchUpdate}
                                    onVerificationChange={
                                        handleVerificationChange
                                    }
                                />
                            ) : section.key === 'PROPOSERSECTION' ? (
                                <ProposerDetailsSection
                                    values={values}
                                    onChange={handleFieldChange}
                                    errorFields={errorFields}
                                    readOnly={sectionReadOnly}
                                />
                            ) : section.key === 'PROPOSERADDRESSSECTION' ? (
                                <ProposerAddressSection
                                    values={values}
                                    onChange={handleFieldChange}
                                    errorFields={errorFields}
                                    readOnly={sectionReadOnly}
                                />
                            ) : (
                                <DynamicSectionRenderer
                                    sections={section.key}
                                    values={values}
                                    onChange={handleFieldChange}
                                    columns={4}
                                    errorFields={errorFields}
                                    readOnly={sectionReadOnly}
                                />
                            )}
                        </Section>

                        {/* Manual edit toggle — after Proposer Address (eKYC only) */}
                        {showEditToggle && (
                            <>
                                <label
                                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border transition-colors ${
                                        hasKycEdits && manualEditEnabled
                                            ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50 cursor-not-allowed opacity-75'
                                            : 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-950/30'
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={manualEditEnabled}
                                        disabled={
                                            hasKycEdits && manualEditEnabled
                                        }
                                        onChange={(e) => {
                                            const checked = e.target.checked
                                            handleFieldChange(
                                                MANUAL_KYC_STATUS_KEYWORD,
                                                checked ? 'REQUIRED' : 'NONE'
                                            )
                                        }}
                                        className="w-4 h-4 rounded border-amber-300 dark:border-amber-600 text-amber-600 focus:ring-amber-500 disabled:opacity-50"
                                    />
                                    <Pencil className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                                    <div>
                                        <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
                                            {t(
                                                'kyc.editManually',
                                                'Edit details manually'
                                            )}
                                        </span>
                                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                                            {hasKycEdits && manualEditEnabled
                                                ? t(
                                                      'kyc.cannotRevertEdits',
                                                      'Fields have been modified — re-verify KYC to restore original data'
                                                  )
                                                : t(
                                                      'kyc.editManuallyHint',
                                                      'Override KYC-verified data and fill proposer details yourself'
                                                  )}
                                        </p>
                                    </div>
                                </label>
                                {manualEditEnabled && (
                                    <div className="flex items-start gap-2 px-4 py-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/50">
                                        <Info className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0 mt-0.5" />
                                        <p className="text-xs text-blue-700 dark:text-blue-300">
                                            {t(
                                                'kyc.manualEditDisclaimer',
                                                'In case of any edit, you have to proceed with manual KYC. Additional documents (ID proof, photo) will be required in the Documents step.'
                                            )}
                                        </p>
                                    </div>
                                )}
                            </>
                        )}

                        {/* Diff summary — shows fields changed from KYC data */}
                        {showDiffSummary && (
                            <KycDiffSummary
                                originalValues={kycOriginalValuesRef.current!}
                                currentValues={values}
                                t={t}
                            />
                        )}
                    </React.Fragment>
                )
            })}

            {/* Proposer Summary — appears after KYC when key fields are filled */}
            {isKycExecuted &&
                (values.PROPOSERFIRSTNAME || values.PROPOSERPHONE) && (
                    <div className="bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-slate-600 rounded-xl p-4">
                        <h4 className="font-medium font-display text-primary-800 dark:text-primary-200 mb-3 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            {t('proposal.proposerSummary', 'Proposer Summary')}
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 text-sm">
                            {(values.PROPOSERFIRSTNAME ||
                                values.PROPOSERLASTNAME) && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {t('proposal.name', 'Name')}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {[
                                            values.PROPOSERTITLE,
                                            values.PROPOSERFIRSTNAME,
                                            values.PROPOSERMIDDLENAME,
                                            values.PROPOSERLASTNAME,
                                        ]
                                            .filter(Boolean)
                                            .join(' ')}
                                    </p>
                                </div>
                            )}
                            {values.PROPOSERDOB && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {t('proposal.dob', 'Date of Birth')}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {values.PROPOSERDOB}
                                    </p>
                                </div>
                            )}
                            {values.PROPOSERPHONE && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {t('proposal.phone', 'Mobile')}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {values.PROPOSERPHONE}
                                    </p>
                                </div>
                            )}
                            {values.PROPOSEREMAIL && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {t('proposal.email', 'Email')}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {values.PROPOSEREMAIL}
                                    </p>
                                </div>
                            )}
                        </div>
                        {(values.PROPADDRESSLINE1 || values.PROPCITY) && (
                            <div className="mt-3 pt-3 border-t border-primary-200 dark:border-slate-600 text-sm">
                                <span className="text-slate-500 dark:text-slate-400 text-xs block">
                                    {t('proposal.address', 'Address')}
                                </span>
                                <p className="font-medium dark:text-slate-200 truncate">
                                    {[
                                        values.PROPADDRESSLINE1,
                                        values.PROPADDRESSLINE2,
                                        values.PROPADDRESSLINE3,
                                        values.PROPCITY,
                                        values.PROPSTATE,
                                        values.PROPOSERPINCODE,
                                    ]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                            </div>
                        )}
                    </div>
                )}
        </div>
    )
}
