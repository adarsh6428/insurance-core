/**
 * CKYCVerificationSection — Enhanced KYC verification flow (Shared)
 *
 * Methods come from DB keyword KYCVERIFICATIONMETHOD (values via ProductConfig).
 * UI styling (icons, colors, placeholders) is mapped from the keyword value codes.
 *
 * Flow: Select Method → Enter ID + Verify → Auto-fill Proposer
 *
 * @param autoFillData - Optional override for the mock KYC response.
 *   Pass Motor-specific field keyword map here; defaults to Health mock data.
 */
import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { clsx } from 'clsx'
import {
    Fingerprint,
    CreditCard,
    Globe,
    Car,
    Vote,
    Search,
    Loader2,
    CheckCircle2,
    XCircle,
    ShieldCheck,
    RotateCcw,
    Contact,
    AlertTriangle,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { Button } from '@/components/ui/Button'

// ============ TYPES ============

export type KycMode = 'idle' | 'verifying' | 'ekyc_verified' | 'manual'

export interface CKYCVerificationResult {
    mode: 'ekyc_verified' | 'manual'
    /** Original KYC response data (only when mode === 'ekyc_verified') */
    kycData?: Record<string, string>
}

interface CKYCVerificationSectionProps {
    values: Record<string, string>
    onChange: (keyword: string, value: string) => void
    errorFields?: Set<string>
    readOnly?: boolean
    onBatchUpdate?: (updates: Record<string, string>) => void
    onVerificationChange?: (result: CKYCVerificationResult | null) => void
    /** Override the default mock KYC response (e.g. Motor-specific keyword names) */
    autoFillData?: Record<string, string>
}

type VerificationStatus = 'idle' | 'verifying' | 'verified' | 'failed'

interface MethodStyle {
    icon: React.ReactNode
    placeholder: string
    maxLength?: number
    /** Regex to validate the raw (no-space) input before verify */
    validationRegex?: RegExp
    /** Error hint shown when validation fails */
    validationHint?: string
    /** Transform user input on every keystroke */
    inputTransform?: (val: string) => string
    color: {
        bg: string
        bgSelected: string
        iconBg: string
        iconBgSelected: string
        text: string
        textSelected: string
        border: string
        borderSelected: string
    }
}

interface ResolvedMethod {
    value: string
    label: string
    style: MethodStyle
}

// ============ STYLING MAP (UI-only — keyed by DB keyword value) ============

/** Default style for unknown method values */
const DEFAULT_STYLE: MethodStyle = {
    icon: <Contact className="w-5 h-5" />,
    placeholder: 'Enter ID number',
    maxLength: 20,
    color: {
        bg: 'bg-white dark:bg-slate-800/60',
        bgSelected: 'bg-primary-50 dark:bg-primary-950/30',
        iconBg: 'bg-slate-100 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400',
        iconBgSelected:
            'bg-primary-200 dark:bg-primary-900/50 text-primary-600 dark:text-primary-300',
        text: 'text-slate-700 dark:text-slate-300',
        textSelected: 'text-primary-700 dark:text-primary-300',
        border: 'border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700',
        borderSelected:
            'border-primary-400 dark:border-primary-500 shadow-sm shadow-primary-100 dark:shadow-primary-900/20',
    },
}

/** Style overrides per keyword value code from DB */
const METHOD_STYLES: Record<string, MethodStyle> = {
    AADHAAR: {
        icon: <Fingerprint className="w-5 h-5" />,
        placeholder: '0000 0000 0000',
        maxLength: 14,
        validationRegex: /^\d{12}$/,
        validationHint: '12 digits',
        inputTransform: (val: string) => {
            const digits = val.replace(/\D/g, '').slice(0, 12)
            return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
        },
        color: {
            bg: 'bg-white dark:bg-slate-800/60',
            bgSelected: 'bg-orange-50 dark:bg-orange-950/30',
            iconBg: 'bg-orange-100 dark:bg-orange-900/30 text-orange-500 dark:text-orange-400',
            iconBgSelected:
                'bg-orange-200 dark:bg-orange-900/50 text-orange-600 dark:text-orange-300',
            text: 'text-slate-700 dark:text-slate-300',
            textSelected: 'text-orange-700 dark:text-orange-300',
            border: 'border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-700',
            borderSelected:
                'border-orange-400 dark:border-orange-500 shadow-sm shadow-orange-100 dark:shadow-orange-900/20',
        },
    },
    PAN: {
        icon: <CreditCard className="w-5 h-5" />,
        placeholder: 'ABCDE1234F',
        maxLength: 10,
        validationRegex: /^[A-Z]{5}\d{4}[A-Z]$/,
        validationHint: '5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)',
        inputTransform: (val: string) => {
            const upper = val.toUpperCase().replace(/[^A-Z0-9]/g, '')
            let result = ''
            for (let i = 0; i < Math.min(upper.length, 10); i++) {
                const ch = upper[i]
                if (i < 5) {
                    if (/[A-Z]/.test(ch)) result += ch
                } else if (i < 9) {
                    if (/\d/.test(ch)) result += ch
                } else {
                    if (/[A-Z]/.test(ch)) result += ch
                }
            }
            return result
        },
        color: {
            bg: 'bg-white dark:bg-slate-800/60',
            bgSelected: 'bg-blue-50 dark:bg-blue-950/30',
            iconBg: 'bg-blue-100 dark:bg-blue-900/30 text-blue-500 dark:text-blue-400',
            iconBgSelected:
                'bg-blue-200 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300',
            text: 'text-slate-700 dark:text-slate-300',
            textSelected: 'text-blue-700 dark:text-blue-300',
            border: 'border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700',
            borderSelected:
                'border-blue-400 dark:border-blue-500 shadow-sm shadow-blue-100 dark:shadow-blue-900/20',
        },
    },
    CKYC: {
        icon: <ShieldCheck className="w-5 h-5" />,
        placeholder: 'CKYC00000000000',
        maxLength: 14,
        validationRegex: /^\d{14}$/,
        validationHint: '14 digits',
        inputTransform: (val: string) => val.replace(/\D/g, '').slice(0, 14),
        color: {
            bg: 'bg-white dark:bg-slate-800/60',
            bgSelected: 'bg-violet-50 dark:bg-violet-950/30',
            iconBg: 'bg-violet-100 dark:bg-violet-900/30 text-violet-500 dark:text-violet-400',
            iconBgSelected:
                'bg-violet-200 dark:bg-violet-900/50 text-violet-600 dark:text-violet-300',
            text: 'text-slate-700 dark:text-slate-300',
            textSelected: 'text-violet-700 dark:text-violet-300',
            border: 'border-slate-200 dark:border-slate-700 hover:border-violet-300 dark:hover:border-violet-700',
            borderSelected:
                'border-violet-400 dark:border-violet-500 shadow-sm shadow-violet-100 dark:shadow-violet-900/20',
        },
    },
    PASSPORT: {
        icon: <Globe className="w-5 h-5" />,
        placeholder: 'A1234567',
        maxLength: 8,
        validationRegex: /^[A-Z]\d{7}$/,
        validationHint: '1 letter + 7 digits (e.g. A1234567)',
        inputTransform: (val: string) => {
            const upper = val.toUpperCase().replace(/[^A-Z0-9]/g, '')
            let result = ''
            for (let i = 0; i < Math.min(upper.length, 8); i++) {
                const ch = upper[i]
                if (i === 0) {
                    if (/[A-Z]/.test(ch)) result += ch
                } else {
                    if (/\d/.test(ch)) result += ch
                }
            }
            return result
        },
        color: {
            bg: 'bg-white dark:bg-slate-800/60',
            bgSelected: 'bg-teal-50 dark:bg-teal-950/30',
            iconBg: 'bg-teal-100 dark:bg-teal-900/30 text-teal-500 dark:text-teal-400',
            iconBgSelected:
                'bg-teal-200 dark:bg-teal-900/50 text-teal-600 dark:text-teal-300',
            text: 'text-slate-700 dark:text-slate-300',
            textSelected: 'text-teal-700 dark:text-teal-300',
            border: 'border-slate-200 dark:border-slate-700 hover:border-teal-300 dark:hover:border-teal-700',
            borderSelected:
                'border-teal-400 dark:border-teal-500 shadow-sm shadow-teal-100 dark:shadow-teal-900/20',
        },
    },
    VOTERID: {
        icon: <Vote className="w-5 h-5" />,
        placeholder: 'ABC1234567',
        maxLength: 10,
        validationRegex: /^[A-Z]{3}\d{7}$/,
        validationHint: '3 letters + 7 digits (e.g. ABC1234567)',
        inputTransform: (val: string) => {
            const upper = val.toUpperCase().replace(/[^A-Z0-9]/g, '')
            let result = ''
            for (let i = 0; i < Math.min(upper.length, 10); i++) {
                const ch = upper[i]
                if (i < 3) {
                    if (/[A-Z]/.test(ch)) result += ch
                } else {
                    if (/\d/.test(ch)) result += ch
                }
            }
            return result
        },
        color: {
            bg: 'bg-white dark:bg-slate-800/60',
            bgSelected: 'bg-amber-50 dark:bg-amber-950/30',
            iconBg: 'bg-amber-100 dark:bg-amber-900/30 text-amber-500 dark:text-amber-400',
            iconBgSelected:
                'bg-amber-200 dark:bg-amber-900/50 text-amber-600 dark:text-amber-300',
            text: 'text-slate-700 dark:text-slate-300',
            textSelected: 'text-amber-700 dark:text-amber-300',
            border: 'border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-700',
            borderSelected:
                'border-amber-400 dark:border-amber-500 shadow-sm shadow-amber-100 dark:shadow-amber-900/20',
        },
    },
    DRIVING: {
        icon: <Car className="w-5 h-5" />,
        placeholder: 'KA01 20190001234',
        maxLength: 16,
        validationRegex: /^[A-Z]{2}\d{13}$/,
        validationHint: '2 letters + 13 digits (e.g. KA0120190001234)',
        inputTransform: (val: string) => {
            const upper = val.toUpperCase().replace(/[^A-Z0-9]/g, '')
            let result = ''
            for (let i = 0; i < Math.min(upper.length, 15); i++) {
                const ch = upper[i]
                if (i < 2) {
                    if (/[A-Z]/.test(ch)) result += ch
                } else {
                    if (/\d/.test(ch)) result += ch
                }
            }
            return result
        },
        color: {
            bg: 'bg-white dark:bg-slate-800/60',
            bgSelected: 'bg-rose-50 dark:bg-rose-950/30',
            iconBg: 'bg-rose-100 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400',
            iconBgSelected:
                'bg-rose-200 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300',
            text: 'text-slate-700 dark:text-slate-300',
            textSelected: 'text-rose-700 dark:text-rose-300',
            border: 'border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700',
            borderSelected:
                'border-rose-400 dark:border-rose-500 shadow-sm shadow-rose-100 dark:shadow-rose-900/20',
        },
    },
}

/** Default mock KYC response — simulates API data for Health demo */
const DEFAULT_MOCK_KYC_RESPONSE: Record<string, string> = {
    PROPOSERTITLE: 'Mr',
    PROPOSERFIRSTNAME: 'Rajesh',
    PROPOSERMIDDLENAME: 'Kumar',
    PROPOSERLASTNAME: 'Sharma',
    PROPOSERDOB: '15-06-1985',
    PROPOSERGENDER: 'Male',
    PROPOSERPHONE: '9876543210',
    PROPOSEREMAIL: 'rajesh.sharma@demo.com',
    PROPOSERPANNUMBER: 'ABCDE1234F',
    PROPOSERAADHAARNUMBER: '123456789012',
    PROPOSERANNUALINCOME: '1200000',
    PROPOSEROCCUPATION: 'Salaried',
    PROPOSEREMPLOYER: 'Nvest Solutions Pvt Ltd',
    PROPOSERNATIONALITY: 'Indian',
    PROPADDRESSLINE1: '42, MG Road',
    PROPADDRESSLINE2: 'Koramangala 4th Block',
    PROPLANDMARK: 'Near Forum Mall',
    PROPCITY: 'Bengaluru',
    PROPSTATE: 'Karnataka',
    PROPOSERPINCODE: '560034',
    PROPCOUNTRY: 'India',
}

/** DB keyword for verification method */
const KYC_METHOD_KEYWORD = 'KYCVERIFICATIONMETHOD'
/** DB keyword for ID number */
const KYC_ID_KEYWORD = 'KYCIDNUMBER'
/** DB keyword for persisted KYC status (IDLE | EKYC_VERIFIED | MANUAL) */
export const KYC_STATUS_KEYWORD = 'KYCSTATUS'
/** DB keyword for manual KYC requirement (NONE | REQUIRED | COMPLETED) */
export const MANUAL_KYC_STATUS_KEYWORD = 'MANUALKYCSTATUS'

// ============ SUB-COMPONENTS ============

/** Method selection card */
const MethodCard: React.FC<{
    method: ResolvedMethod
    selected: boolean
    disabled: boolean
    onClick: () => void
}> = React.memo(({ method, selected, disabled, onClick }) => {
    const c = method.style.color
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={clsx(
                'group relative flex flex-col items-center gap-1.5 p-2.5 rounded-xl border-2 transition-all duration-200',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
                'dark:focus-visible:ring-offset-slate-900',
                selected
                    ? [c.bgSelected, c.borderSelected]
                    : [
                          c.bg,
                          c.border,
                          'hover:bg-slate-50 dark:hover:bg-slate-800',
                      ],
                disabled && 'opacity-50 cursor-not-allowed'
            )}
        >
            <div
                className={clsx(
                    'flex items-center justify-center w-9 h-9 rounded-lg transition-colors duration-200',
                    selected ? c.iconBgSelected : c.iconBg
                )}
            >
                {method.style.icon}
            </div>
            <span
                className={clsx(
                    'text-[11px] font-semibold font-display leading-tight text-center transition-colors',
                    selected ? c.textSelected : c.text
                )}
            >
                {method.label}
            </span>
        </button>
    )
})
MethodCard.displayName = 'MethodCard'

/** Verified status banner */
const VerifiedBanner: React.FC<{
    method: ResolvedMethod
    idValue: string
    onReset: () => void
    readOnly: boolean
    t: (key: string, fallback: string) => string
}> = React.memo(({ method, idValue, onReset, readOnly, t }) => (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50">
        <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-bold font-display text-emerald-800 dark:text-emerald-200">
                        {t('kyc.verified', 'KYC Verified')}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-200 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-300">
                        {method.label}
                    </span>
                </div>
                <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mt-0.5 tracking-wide">
                    {idValue}
                </p>
            </div>
        </div>
        {!readOnly && (
            <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-lg transition-colors"
            >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('kyc.reverify', 'Re-verify')}
            </button>
        )}
    </div>
))
VerifiedBanner.displayName = 'VerifiedBanner'

/** Manual KYC banner — shown when eKYC verification fails */
const ManualKycBanner: React.FC<{
    onRetry: () => void
    readOnly: boolean
    t: (key: string, fallback: string) => string
}> = React.memo(({ onRetry, readOnly, t }) => (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
        <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/40">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
                <span className="text-sm font-bold font-display text-amber-800 dark:text-amber-200">
                    {t('kyc.manualKyc', 'Manual KYC')}
                </span>
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                    {t(
                        'kyc.manualKycMessage',
                        'eKYC verification was unsuccessful. Please fill proposer details manually.'
                    )}
                </p>
            </div>
        </div>
        {!readOnly && (
            <button
                type="button"
                onClick={onRetry}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-lg transition-colors"
            >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('kyc.retryVerification', 'Retry Verification')}
            </button>
        )}
    </div>
))
ManualKycBanner.displayName = 'ManualKycBanner'

// ============ MAIN COMPONENT ============

export const CKYCVerificationSection: React.FC<
    CKYCVerificationSectionProps
> = ({
    values,
    onChange,
    errorFields,
    readOnly = false,
    onBatchUpdate,
    onVerificationChange,
    autoFillData,
}) => {
    const { t } = useTranslation()
    const { getKeywordOptions, getSectionFields } = useProductConfig()

    // ── Resolve methods from DB keyword values ────────────────────
    const methods: ResolvedMethod[] = useMemo(() => {
        const options = getKeywordOptions(KYC_METHOD_KEYWORD)
        if (!options || options.length === 0) return []
        return options.map((opt) => ({
            value: opt.keywordvalue,
            label: opt.keyworddisplay,
            style: METHOD_STYLES[opt.keywordvalue] || DEFAULT_STYLE,
        }))
    }, [getKeywordOptions])

    // ── Resolve config defaults for method/ID pre-fill ────────────
    const configDefaults = useMemo(() => {
        const fields = getSectionFields('CKYCSECTION')
        const methodField = fields.find((f) => f.keyword === KYC_METHOD_KEYWORD)
        const idField = fields.find((f) => f.keyword === KYC_ID_KEYWORD)
        return {
            method: methodField?.defaultvalue || null,
            id: idField?.defaultvalue || '',
        }
    }, [getSectionFields])

    // ── Derive KYC state from persisted formData ──────────────────
    const persistedStatus = values[KYC_STATUS_KEYWORD] || 'IDLE'
    const isRestoredVerified = persistedStatus === 'EKYC_VERIFIED'
    const isRestoredManual = persistedStatus === 'MANUAL'

    const savedMethod =
        values[KYC_METHOD_KEYWORD] || configDefaults.method || null
    const savedId = values[KYC_ID_KEYWORD] || configDefaults.id || ''

    const [selectedMethodValue, setSelectedMethodValue] = useState<
        string | null
    >(savedMethod)
    const [idValue, setIdValue] = useState(savedId)
    const [status, setStatus] = useState<VerificationStatus>(
        isRestoredVerified ? 'verified' : isRestoredManual ? 'failed' : 'idle'
    )
    const [validationError, setValidationError] = useState('')

    // Apply config defaults to form data on first mount (if no saved values)
    useEffect(() => {
        if (!values[KYC_METHOD_KEYWORD] && configDefaults.method) {
            onChange(KYC_METHOD_KEYWORD, configDefaults.method)
        }
        if (!values[KYC_ID_KEYWORD] && configDefaults.id) {
            onChange(KYC_ID_KEYWORD, configDefaults.id)
        }
        // Initialize KYCSTATUS if not set
        if (!values[KYC_STATUS_KEYWORD]) {
            onChange(KYC_STATUS_KEYWORD, 'IDLE')
        }
        if (!values[MANUAL_KYC_STATUS_KEYWORD]) {
            onChange(MANUAL_KYC_STATUS_KEYWORD, 'NONE')
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    const activeMethod = useMemo(
        () => methods.find((m) => m.value === selectedMethodValue) ?? null,
        [methods, selectedMethodValue]
    )

    // Derive effective KYC mode from persisted status (formData is source of truth)
    const effectiveKycMode: KycMode =
        persistedStatus === 'EKYC_VERIFIED'
            ? 'ekyc_verified'
            : persistedStatus === 'MANUAL'
              ? 'manual'
              : status === 'verifying'
                ? 'verifying'
                : 'idle'

    // ── The effective autofill data ────────────────────────────────
    const effectiveAutoFill = autoFillData ?? DEFAULT_MOCK_KYC_RESPONSE

    // ── Handlers ──────────────────────────────────────────────────

    const handleMethodSelect = useCallback(
        (value: string) => {
            if (readOnly || status === 'verifying') return
            setSelectedMethodValue(value)
            setIdValue('')
            setStatus('idle')
            setValidationError('')
            // Store selected method in form data
            onChange(KYC_METHOD_KEYWORD, value)
        },
        [readOnly, status, onChange]
    )

    const handleIdChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const style = activeMethod?.style
            const val = style?.inputTransform
                ? style.inputTransform(e.target.value)
                : e.target.value
            setIdValue(val)
            if (status === 'failed') setStatus('idle')
            if (validationError) setValidationError('')
        },
        [activeMethod, status, validationError]
    )

    const handleVerify = useCallback(async () => {
        if (!selectedMethodValue || !idValue.trim() || readOnly) return

        const rawId = idValue.replace(/\s/g, '')

        // Validate format against per-method regex before simulating API call
        const regex = activeMethod?.style.validationRegex
        if (regex && !regex.test(rawId)) {
            setValidationError(
                activeMethod?.style.validationHint || 'Invalid format'
            )
            return
        }

        setValidationError('')
        setStatus('verifying')
        await new Promise((resolve) => setTimeout(resolve, 1800))

        const isValid = rawId.length >= 4
        if (isValid) {
            setStatus('verified')

            // Store method + ID + KYC status in form data and auto-fill proposer
            const allUpdates: Record<string, string> = {
                ...effectiveAutoFill,
                [KYC_METHOD_KEYWORD]: selectedMethodValue,
                [KYC_ID_KEYWORD]: rawId,
                [KYC_STATUS_KEYWORD]: 'EKYC_VERIFIED',
            }

            if (onBatchUpdate) {
                onBatchUpdate(allUpdates)
            } else {
                Object.entries(allUpdates).forEach(([keyword, value]) => {
                    onChange(keyword, value)
                })
            }

            // Notify parent with eKYC verified + original data
            onVerificationChange?.({
                mode: 'ekyc_verified',
                kycData: { ...effectiveAutoFill },
            })
        } else {
            setStatus('failed')
            // Persist manual status
            onChange(KYC_STATUS_KEYWORD, 'MANUAL')
            // Auto-transition to manual KYC
            onVerificationChange?.({ mode: 'manual' })
        }
    }, [
        selectedMethodValue,
        idValue,
        readOnly,
        activeMethod,
        onChange,
        onBatchUpdate,
        onVerificationChange,
        effectiveAutoFill,
    ])

    const handleReset = useCallback(() => {
        setSelectedMethodValue(null)
        setIdValue('')
        setStatus('idle')
        setValidationError('')
        onVerificationChange?.(null)
        // Clear stored values and reset persisted status
        onChange(KYC_METHOD_KEYWORD, '')
        onChange(KYC_ID_KEYWORD, '')
        onChange(KYC_STATUS_KEYWORD, 'IDLE')
        onChange(MANUAL_KYC_STATUS_KEYWORD, 'NONE')
    }, [onVerificationChange, onChange])

    const isVerifyDisabled =
        !selectedMethodValue ||
        !idValue.trim() ||
        readOnly ||
        status === 'verifying'

    // ── Derived: error state from step validation ─────────────────
    const hasError =
        errorFields?.has(KYC_METHOD_KEYWORD) || errorFields?.has(KYC_ID_KEYWORD)

    // ── Render ─────────────────────────────────────────────────────

    // No methods configured in DB — nothing to show
    if (methods.length === 0) return null

    return (
        <div className="space-y-4">
            {/* Verified banner */}
            {effectiveKycMode === 'ekyc_verified' && activeMethod && (
                <VerifiedBanner
                    method={activeMethod}
                    idValue={idValue || savedId}
                    onReset={handleReset}
                    readOnly={readOnly}
                    t={t}
                />
            )}
            {/* Manual KYC banner */}
            {effectiveKycMode === 'manual' && (
                <ManualKycBanner
                    onRetry={handleReset}
                    readOnly={readOnly}
                    t={t}
                />
            )}

            {/* Method selection + inline input (hidden once verified/manual) */}
            {effectiveKycMode !== 'ekyc_verified' &&
                effectiveKycMode !== 'manual' && (
                    <>
                        {/* Method Cards — dynamic from DB */}
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                                <span
                                    className={
                                        hasError
                                            ? 'text-red-500 dark:text-red-400'
                                            : 'text-slate-500 dark:text-slate-400'
                                    }
                                >
                                    {t(
                                        'kyc.selectMethod',
                                        'Select Verification Method'
                                    )}
                                </span>
                                <span className="text-red-500 ml-0.5">*</span>
                            </label>
                            {hasError && !selectedMethodValue && (
                                <p className="text-xs text-red-500 dark:text-red-400 mb-2 flex items-center gap-1">
                                    <XCircle className="w-3 h-3 shrink-0" />
                                    {t(
                                        'kyc.verificationRequired',
                                        'CKYC verification is required'
                                    )}
                                </p>
                            )}
                            <div
                                className={clsx(
                                    'grid gap-2',
                                    methods.length <= 3
                                        ? 'grid-cols-3'
                                        : methods.length <= 4
                                          ? 'grid-cols-2 sm:grid-cols-4'
                                          : methods.length <= 6
                                            ? 'grid-cols-3 sm:grid-cols-6'
                                            : 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-6',
                                    hasError &&
                                        !selectedMethodValue &&
                                        'rounded-lg ring-1 ring-red-300 dark:ring-red-700 p-2'
                                )}
                            >
                                {methods.map((method) => (
                                    <MethodCard
                                        key={method.value}
                                        method={method}
                                        selected={
                                            selectedMethodValue === method.value
                                        }
                                        disabled={
                                            readOnly || status === 'verifying'
                                        }
                                        onClick={() =>
                                            handleMethodSelect(method.value)
                                        }
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Inline: Input + Verify Button attached */}
                        {selectedMethodValue && activeMethod && (
                            <div className="max-w-md space-y-1.5">
                                <div className="flex items-center">
                                    <div className="relative flex-1">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none">
                                            {activeMethod.style.icon}
                                        </div>
                                        <input
                                            type="text"
                                            value={idValue}
                                            onChange={handleIdChange}
                                            disabled={
                                                readOnly ||
                                                status === 'verifying'
                                            }
                                            placeholder={
                                                activeMethod.style.placeholder
                                            }
                                            maxLength={
                                                activeMethod.style.maxLength
                                            }
                                            className={clsx(
                                                'w-full h-10 pl-11 pr-3 rounded-l-lg text-sm tracking-wide',
                                                'bg-white dark:bg-slate-800 border-2 border-r-0 transition-colors duration-200',
                                                'text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500',
                                                'focus:outline-none focus:border-primary-500 dark:focus:border-primary-400 focus:z-10',
                                                'disabled:opacity-50 disabled:cursor-not-allowed',
                                                validationError ||
                                                    status === 'failed'
                                                    ? 'border-red-300 dark:border-red-700'
                                                    : 'border-slate-200 dark:border-slate-700'
                                            )}
                                        />
                                    </div>
                                    <Button
                                        onClick={handleVerify}
                                        disabled={isVerifyDisabled}
                                        className="h-10 px-4 rounded-l-none rounded-r-lg shrink-0"
                                    >
                                        {status === 'verifying' ? (
                                            <span className="flex items-center gap-1.5">
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span className="hidden sm:inline text-sm">
                                                    {t(
                                                        'kyc.verifying',
                                                        'Verifying...'
                                                    )}
                                                </span>
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-1.5">
                                                <Search className="w-4 h-4" />
                                                <span className="text-sm">
                                                    {t(
                                                        'kyc.verifyKyc',
                                                        'Verify KYC'
                                                    )}
                                                </span>
                                            </span>
                                        )}
                                    </Button>
                                </div>
                                {validationError && (
                                    <p className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1">
                                        <XCircle className="w-3 h-3 shrink-0" />
                                        {validationError}
                                    </p>
                                )}
                            </div>
                        )}
                    </>
                )}
        </div>
    )
}
