/**
 * MotorProposerNomineeStep — Step 1 of Motor Proposal Wizard
 *
 * Flow:
 *   1. CKYC Verification — select method, enter ID, verify
 *   2. eKYC success: auto-fill Proposer Details + Address (locked)
 *      - "Edit details manually" checkbox to unlock
 *   3. eKYC failure: auto-switch to Manual KYC (fields always editable)
 *   4. Proposer/Address sections hidden until KYC API is executed
 *   5. Nominee + Appointee sections always visible
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import {
    Fingerprint,
    User,
    MapPin,
    ClipboardList,
    CheckCircle2,
    Lock,
    Pencil,
    AlertTriangle,
    Info,
} from 'lucide-react'

import { useProductConfig } from '@/context/ProductConfigContext'
import { useTranslation } from '@/context/LanguageContext'
import {
    Section,
    StepHeader,
    ConfigLoadingSpinner,
    CKYCVerificationSection,
    KYC_STATUS_KEYWORD,
    MANUAL_KYC_STATUS_KEYWORD,
} from '../../../NewBusiness/Shared/components'
import { DynamicSectionRenderer } from '../../../NewBusiness/Shared/components/DynamicSectionRenderer'
import type {
    KycMode,
    CKYCVerificationResult,
} from '../../../NewBusiness/Shared/components'

// ── Motor-specific KYC auto-fill map ────────────────────────────────────────

const MOTOR_KYC_AUTOFILL: Record<string, string> = {
    PROPOSERTITLE: 'MR',
    PROPOSERFIRSTNAME: 'Rajesh',
    PROPOSERMIDDLENAME: '',
    PROPOSERLASTNAME: 'Kumar',
    PROPOSERGENDER: 'M',
    PROPOSERDOB: '1990-01-15',
    PROPOSERMARITALSTATUS: 'MARRIED',
    PROPOSERPHONE: '9876543210',
    PROPOSEREMAIL: 'rajesh.kumar@demo.com',
    PROPOSERADDRESSLINE1: '42, MG Road',
    PROPOSERADDRESSLINE2: 'Koramangala 4th Block',
    PROPOSERCITY: 'Bengaluru',
    PROPOSERSTATE: 'KA',
    PROPOSERPINCODE: '560034',
    PROPOSERCOUNTRY: 'IND',
}

// ── Section config ────────────────────────────────────────────────────────────

/** Sections hidden until KYC API is executed */
const KYC_GATED_SECTIONS = new Set([
    'PROPOSERDETAILSSECTION',
    'PROPOSERADDRESSSECTION',
])

/** Sections locked (read-only) when eKYC verified and manual edit is off */
const KYC_LOCKED_SECTIONS = new Set([
    'PROPOSERDETAILSSECTION',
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
        key: 'PROPOSERDETAILSSECTION',
        icon: <User className="w-5 h-5" />,
        iconColor: 'text-primary-600 dark:text-primary-400',
        translationKey: 'proposal.sections.proposer',
        defaultLabel: 'Proposer Details',
        subtitle: 'proposal.sections.proposerSubtitle',
        defaultSubtitle: 'Personal information of the policy proposer',
        custom: false,
    },
    {
        key: 'PROPOSERADDRESSSECTION',
        icon: <MapPin className="w-5 h-5" />,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        translationKey: 'proposal.sections.proposerAddress',
        defaultLabel: 'Proposer Address',
        subtitle: 'proposal.sections.proposerAddressSubtitle',
        defaultSubtitle: 'Communication and permanent address details',
        custom: false,
        showEditToggle: true,
    },
    {
        key: 'NOMINEEDETAILSSECTION',
        icon: <ClipboardList className="w-5 h-5" />,
        iconColor: 'text-cyan-600 dark:text-cyan-400',
        translationKey: 'motor.proposal.sections.nomineedetailssection',
        defaultLabel: 'Nominee Details',
        subtitle: 'motor.proposal.sections.nomineeSubtitle',
        defaultSubtitle: 'Nominee information for the policy',
        custom: false,
    },
] as const

// ── Props ─────────────────────────────────────────────────────────────────────

interface IMotorProposerNomineeStepProps {
    values: Record<string, unknown>
    onChange: (updates: Record<string, unknown>) => void
    onNext: () => void
    onPrev: () => void
}

// ── Component ─────────────────────────────────────────────────────────────────

export const MotorProposerNomineeStep: React.FC<
    IMotorProposerNomineeStepProps
> = ({ values, onChange, onNext, onPrev }) => {
    const { t } = useTranslation()
    const { config, getSectionFields } = useProductConfig()

    // ── Field handlers ──────────────────────────────────────────────────────

    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            onChange({ [keyword]: value })
        },
        [onChange]
    )

    const handleBatchUpdate = useCallback(
        (updates: Record<string, string>) => {
            onChange(updates as Record<string, unknown>)
        },
        [onChange]
    )

    // Cast for components that need Record<string, string>
    const stringValues = values as Record<string, string>

    // ── KYC state (derived from persisted formData) ──────────────────────────

    const kycStatus = (stringValues[KYC_STATUS_KEYWORD] || 'IDLE') as string
    const manualKycStatus = (stringValues[MANUAL_KYC_STATUS_KEYWORD] ||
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

    // Restore original values snapshot from formData (after render, not during)
    useEffect(() => {
        if (
            kycMode === 'ekyc_verified' &&
            !kycOriginalValuesRef.current &&
            values.__kycOriginalValues__
        ) {
            kycOriginalValuesRef.current =
                values.__kycOriginalValues__ as Record<string, string>
        }
    }, [kycMode, values.__kycOriginalValues__])

    /** eKYC verified + not manually editing = locked */
    const isKycLocked = kycMode === 'ekyc_verified' && !manualEditEnabled

    /** KYC API has been executed (either success or failure) */
    const isKycExecuted = kycMode === 'ekyc_verified' || kycMode === 'manual'

    const visibleSections = useMemo(() => {
        if (!config) return []
        return SECTIONS.filter((s) => getSectionFields(s.key).length > 0)
    }, [config, getSectionFields])

    const handleVerificationChange = useCallback(
        (result: CKYCVerificationResult | null) => {
            if (!result) {
                kycOriginalValuesRef.current = null
                onChange({ __kycOriginalValues__: undefined })
                return
            }
            if (result.mode === 'ekyc_verified' && result.kycData) {
                kycOriginalValuesRef.current = { ...result.kycData }
                onChange({ __kycOriginalValues__: { ...result.kycData } })
            } else if (result.mode === 'manual') {
                kycOriginalValuesRef.current = null
                onChange({ __kycOriginalValues__: undefined })
            }
        },
        [onChange]
    )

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
        <div className="space-y-6 pb-4">
            <StepHeader
                title={t(
                    'motor.proposal.steps.proposerNominee',
                    'Proposer & Nominee'
                )}
                subtitle={t(
                    'motor.proposal.steps.proposerNomineeSubtitle',
                    'Verify identity and complete proposer, nominee details'
                )}
            />

            {visibleSections.map((section) => {
                // Hide gated sections until KYC API is executed
                if (KYC_GATED_SECTIONS.has(section.key) && !isKycExecuted) {
                    return null
                }

                const isSectionLocked =
                    KYC_LOCKED_SECTIONS.has(section.key) && isKycLocked
                const sectionReadOnly = isSectionLocked
                const showEditToggle =
                    'showEditToggle' in section &&
                    section.showEditToggle &&
                    kycMode === 'ekyc_verified'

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
                            {section.custom ? (
                                <CKYCVerificationSection
                                    values={stringValues}
                                    onChange={handleFieldChange}
                                    onBatchUpdate={handleBatchUpdate}
                                    onVerificationChange={
                                        handleVerificationChange
                                    }
                                    autoFillData={MOTOR_KYC_AUTOFILL}
                                />
                            ) : (
                                <DynamicSectionRenderer
                                    sections={section.key}
                                    values={stringValues}
                                    onChange={handleFieldChange}
                                    columns={3}
                                    readOnly={sectionReadOnly}
                                />
                            )}
                        </Section>

                        {/* Manual edit toggle — after Proposer Address (eKYC only) */}
                        {showEditToggle && (
                            <>
                                <label className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/20 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-950/30 transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={manualEditEnabled}
                                        onChange={(e) => {
                                            handleFieldChange(
                                                MANUAL_KYC_STATUS_KEYWORD,
                                                e.target.checked
                                                    ? 'REQUIRED'
                                                    : 'NONE'
                                            )
                                        }}
                                        className="w-4 h-4 rounded border-amber-300 dark:border-amber-600 text-amber-600 focus:ring-amber-500"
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
                                            {t(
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
                    </React.Fragment>
                )
            })}

            {/* Proposer Summary — appears after KYC when key fields are filled */}
            {isKycExecuted &&
                (stringValues.PROPOSERFIRSTNAME ||
                    stringValues.PROPOSERPHONE) && (
                    <div className="bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-slate-600 rounded-xl p-4">
                        <h4 className="font-medium font-display text-primary-800 dark:text-primary-200 mb-3 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            {t('proposal.proposerSummary', 'Proposer Summary')}
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 text-sm">
                            {(stringValues.PROPOSERFIRSTNAME ||
                                stringValues.PROPOSERLASTNAME) && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {t('proposal.name', 'Name')}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {[
                                            stringValues.PROPOSERFIRSTNAME,
                                            stringValues.PROPOSERLASTNAME,
                                        ]
                                            .filter(Boolean)
                                            .join(' ')}
                                    </p>
                                </div>
                            )}
                            {stringValues.PROPOSERDOB && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {t('proposal.dob', 'Date of Birth')}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {stringValues.PROPOSERDOB}
                                    </p>
                                </div>
                            )}
                            {stringValues.PROPOSERPHONE && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {t('proposal.phone', 'Mobile')}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {stringValues.PROPOSERPHONE}
                                    </p>
                                </div>
                            )}
                            {stringValues.PROPOSEREMAIL && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {t('proposal.email', 'Email')}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {stringValues.PROPOSEREMAIL}
                                    </p>
                                </div>
                            )}
                        </div>
                        {(stringValues.PROPOSERADDRESSLINE1 ||
                            stringValues.PROPOSERCITY) && (
                            <div className="mt-3 pt-3 border-t border-primary-200 dark:border-slate-600 text-sm">
                                <span className="text-slate-500 dark:text-slate-400 text-xs block">
                                    {t('proposal.address', 'Address')}
                                </span>
                                <p className="font-medium dark:text-slate-200 truncate">
                                    {[
                                        stringValues.PROPOSERADDRESSLINE1,
                                        stringValues.PROPOSERADDRESSLINE2,
                                        stringValues.PROPOSERCITY,
                                        stringValues.PROPOSERSTATE,
                                        stringValues.PROPOSERPINCODE,
                                    ]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                            </div>
                        )}
                    </div>
                )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-2">
                <button
                    type="button"
                    onClick={onPrev}
                    className="px-6 py-2.5 rounded-xl
                               border border-gray-300 dark:border-slate-600
                               text-gray-700 dark:text-gray-300
                               hover:bg-gray-50 dark:hover:bg-slate-700
                               font-medium text-sm transition-colors"
                >
                    {t('common.back', 'Back')}
                </button>
                <button
                    type="button"
                    onClick={onNext}
                    className="px-8 py-2.5 rounded-xl
                               bg-primary-600 hover:bg-primary-700
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               text-white font-semibold text-sm transition-colors"
                >
                    {t('common.next', 'Next')}
                </button>
            </div>
        </div>
    )
}
