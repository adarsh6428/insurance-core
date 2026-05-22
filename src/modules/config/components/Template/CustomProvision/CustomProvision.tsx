import { clsx } from 'clsx'
import {
    CreditCard,
    Megaphone,
    Monitor,
    Save,
    Settings2,
    ShieldCheck,
} from 'lucide-react'
import React, { useEffect, useRef } from 'react'
import { FormProvider, useForm } from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { RHFInput } from '@/components/ui/form-inputs/rhf/RHFInput'
import { Select } from '@/components/ui/form-inputs/Select'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useLanguage } from '@/context/LanguageContext'

import { getFieldConfig } from './customProvision.config'
import type {
    ICustomProvisionProps,
    IDocumentRow,
    IKycOptionRow,
} from '../../../types/Template/customProvision.types'
import { useCustomProvision } from './useCustomProvision'

// ─── Static Options ───────────────────────────────────────────────────────────

const KYC_MIN_ATTEMPTS_OPTIONS = [
    { value: 'Mandatory', label: 'Mandatory' },
    { value: '0', label: '0' },
    { value: '1', label: '1' },
    { value: '2', label: '2' },
    { value: '3', label: '3' },
    { value: '4', label: '4' },
    { value: '5', label: '5' },
    { value: '10', label: '10' },
    { value: '20', label: '20' },
    { value: '30', label: '30' },
    { value: '40', label: '40' },
    { value: '50', label: '50' },
    { value: '100', label: '100' },
]

const JOURNEY_BEHAVIOR_NON_PKYC_OPTIONS = [
    { value: 'RESTRICT', label: 'Restrict journey' },
    { value: 'ALLOW_CKYC_EKYC', label: 'Allow CKYC/EKYC' },
]

const AUTH_MODE_OPTIONS = [
    { value: 'DEFAULT', label: 'Default' },
    { value: 'SSO_WITHOUT_OTP', label: 'SSO(Without OTP)' },
]

const NAV_OPTIONS = [
    { value: 'RETRIEVE_QUOTE', label: 'Retrieve Quote' },
    { value: 'QUICK_QUOTE', label: 'Quick Quote' },
    { value: 'CUSTOMER_SERVICE', label: 'Customer Service' },
    { value: 'CUSTOMER_SUPPORT', label: 'Customer Support' },
    { value: 'PENDING_APPROVALS', label: 'Pending Approvals' },
]

const IDENTIFIER_OPTIONS = [{ value: 'WEBSALES', label: 'WEBSALES' }]

// ─── Layout helpers ───────────────────────────────────────────────────────────

const Section: React.FC<{
    title: string
    icon?: React.ReactNode
    badge?: number
    children: React.ReactNode
}> = ({ title, icon, badge, children }) => (
    <div className="border-b border-slate-100 dark:border-slate-700/60 last:border-b-0">
        <div className="px-6 py-3 bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700/60 flex items-center gap-2.5">
            {icon && (
                <span className="flex-shrink-0 text-primary-500 dark:text-primary-400">
                    {icon}
                </span>
            )}
            <h3 className="text-sm font-semibold text-primary-600 dark:text-primary-400 tracking-wide flex-1">
                {title}
            </h3>
            {badge !== undefined && badge > 0 && (
                <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 text-xs font-bold">
                    {badge}
                </span>
            )}
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-700/40">
            {children}
        </div>
    </div>
)

// compact=true → switch/checkbox (w-auto); compact=false → select/input (w-64)
const Row: React.FC<{
    label: string
    compact?: boolean
    children: React.ReactNode
}> = ({ label, compact = false, children }) => (
    <div className="flex items-center justify-between px-6 py-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors gap-6">
        <span className="text-sm text-slate-600 dark:text-slate-300 flex-1 min-w-0">
            {label}
        </span>
        <div className={clsx('shrink-0', compact ? 'w-auto' : 'w-64')}>
            {children}
        </div>
    </div>
)

// ─── KYC Options Table ────────────────────────────────────────────────────────

const KycOptionsTable: React.FC<{
    rows: IKycOptionRow[]
    onChange: (rows: IKycOptionRow[]) => void
}> = ({ rows, onChange }) => {
    const { t } = useLanguage()

    const updateRow = (
        key: string,
        field: keyof IKycOptionRow,
        value: unknown
    ) =>
        onChange(
            rows.map((row) =>
                row.key === key ? { ...row, [field]: value } : row
            )
        )

    const HEADERS = [
        { key: 'kycOptions', label: 'KYC Options', center: false },
        {
            key: 'allowed',
            label: t('config.template.provision.allowed', 'Allowed'),
            center: true,
        },
        {
            key: 'minimumAttempts',
            label: t('config.template.provision.minAttempts', 'Min. Attempts'),
            center: false,
        },
        {
            key: 'editable',
            label: t('config.template.provision.editable', 'Editable'),
            center: true,
        },
    ]

    return (
        <div className="mx-6 my-3 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
            <div className="grid grid-cols-[1fr_80px_1fr_80px] bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                {HEADERS.map(({ key, label, center }) => (
                    <div
                        key={key}
                        className={clsx(
                            'px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider',
                            center ? 'text-center' : ''
                        )}
                    >
                        {label}
                    </div>
                ))}
            </div>
            {rows.map((row) => (
                <div
                    key={row.key}
                    className={clsx(
                        'grid grid-cols-[1fr_80px_1fr_80px] border-b border-slate-100 dark:border-slate-700/60 last:border-b-0 transition-colors',
                        row.allowed
                            ? 'bg-primary-50/60 dark:bg-primary-950/20 hover:bg-primary-50 dark:hover:bg-primary-950/30'
                            : 'hover:bg-slate-50/40 dark:hover:bg-slate-800/20'
                    )}
                >
                    <div className="px-4 py-3 flex items-center gap-2">
                        {row.allowed && (
                            <span className="w-1.5 h-1.5 rounded-full bg-primary-500 dark:bg-primary-400 flex-shrink-0" />
                        )}
                        <span
                            className={clsx(
                                'text-sm font-medium',
                                row.allowed
                                    ? 'text-primary-700 dark:text-primary-300'
                                    : 'text-slate-600 dark:text-slate-300'
                            )}
                        >
                            {row.key}
                        </span>
                    </div>
                    <div className="px-4 py-3 flex items-center justify-center">
                        <Checkbox
                            checked={row.allowed}
                            onChange={(e) =>
                                updateRow(row.key, 'allowed', e.target.checked)
                            }
                            size="sm"
                        />
                    </div>
                    <div className="px-4 py-3 flex items-center">
                        <Select
                            value={row.minAttempts}
                            onChange={(v) =>
                                updateRow(row.key, 'minAttempts', String(v))
                            }
                            options={KYC_MIN_ATTEMPTS_OPTIONS}
                            placeholder={t('common.select', 'Select')}
                            clearable
                            size="sm"
                        />
                    </div>
                    <div className="px-4 py-3 flex items-center justify-center">
                        <Checkbox
                            checked={row.editable}
                            onChange={(e) =>
                                updateRow(row.key, 'editable', e.target.checked)
                            }
                            size="sm"
                        />
                    </div>
                </div>
            ))}
        </div>
    )
}

// ─── Document Table ───────────────────────────────────────────────────────────

const DocumentTable: React.FC<{
    rows: IDocumentRow[]
    onChange: (rows: IDocumentRow[]) => void
}> = ({ rows, onChange }) => {
    const { t } = useLanguage()

    const updateRow = (
        key: string,
        field: keyof IDocumentRow,
        value: unknown
    ) =>
        onChange(
            rows.map((row) =>
                row.key === key ? { ...row, [field]: value } : row
            )
        )

    return (
        <div className="mx-6 my-2 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="grid grid-cols-[1fr_100px_1fr] bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                <div className="px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {t(
                        'config.template.provision.documentList',
                        'Document List'
                    )}
                </div>
                <div className="px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center">
                    {t('config.template.provision.ocrAllowed', 'OCR Allowed')}
                </div>
                <div className="px-4 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {t(
                        'config.template.provision.minimumAttempts',
                        'Minimum Attempts'
                    )}
                </div>
            </div>
            {rows.map((row) => (
                <div
                    key={row.key}
                    className="grid grid-cols-[1fr_100px_1fr] border-b border-slate-100 dark:border-slate-700/60 last:border-b-0 hover:bg-slate-50/40 dark:hover:bg-slate-800/20 transition-colors"
                >
                    <div className="px-4 py-3 flex items-center">
                        <span className="text-sm text-slate-600 dark:text-slate-300">
                            {row.label}
                        </span>
                    </div>
                    <div className="px-4 py-3 flex items-center justify-center">
                        <Checkbox
                            checked={row.ocrAllowed}
                            onChange={(e) =>
                                updateRow(
                                    row.key,
                                    'ocrAllowed',
                                    e.target.checked
                                )
                            }
                            size="sm"
                        />
                    </div>
                    <div className="px-4 py-3 flex items-center">
                        <RHFInput
                            name={`doc_${row.key}_attempts`}
                            size="sm"
                            transform={(value) => value.replace(/\D/g, '')}
                        />
                    </div>
                </div>
            ))}
        </div>
    )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const CustomProvision: React.FC<ICustomProvisionProps> = ({
    templateId,
    companycode,
}) => {
    const { t } = useLanguage()
    const { state, set, isSaving, isLoading, handleSave } = useCustomProvision(
        templateId,
        companycode
    )

    const cfg = getFieldConfig(companycode)

    const form = useForm({
        defaultValues: {
            paymentOptionsAllowed: '',
            renewalModesAllowed: '',
            customerAuthMode: '',
        } as Record<string, string>,
    })

    // Sync form values when API data loads into state
    useEffect(() => {
        const docDefaults = Object.fromEntries(
            state.documents.map((doc) => [
                `doc_${doc.key}_attempts`,
                doc.minAttempts,
            ])
        )
        form.reset({
            paymentOptionsAllowed: state.paymentOptionsAllowed,
            renewalModesAllowed: state.renewalModesAllowed,
            customerAuthMode: state.customerAuthMode,
            ...docDefaults,
        })
    }, [
        state.paymentOptionsAllowed,
        state.renewalModesAllowed,
        state.customerAuthMode,
        state.documents,
        form,
    ])

    // Keep a ref of documents to avoid circular state updates
    const docsRef = useRef(state.documents)
    docsRef.current = state.documents

    // Sync RHF field changes back to state for save
    useEffect(() => {
        const subscription = form.watch((values) => {
            set(
                'paymentOptionsAllowed',
                (values.paymentOptionsAllowed as string) ?? ''
            )
            set(
                'renewalModesAllowed',
                (values.renewalModesAllowed as string) ?? ''
            )
            set('customerAuthMode', (values.customerAuthMode as string) ?? '')

            // Sync document attempt fields
            const updatedDocs = docsRef.current.map((doc) => ({
                ...doc,
                minAttempts:
                    (values[`doc_${doc.key}_attempts`] as string) ??
                    doc.minAttempts,
            }))
            set('documents', updatedDocs)
        })
        return () => subscription.unsubscribe()
    }, [form, set])

    if (isLoading) return <SectionLoader />

    // ── Enabled counts per section (for badge display) ────────────────────────
    const kycEnabledCount = state.kycOptions.filter((r) => r.allowed).length
    const landingEnabledCount = [
        cfg.showIsCallIconAllowed && state.isCallIconAllowed,
        cfg.showIsShareIconAllowed && state.isShareIconAllowed,
        cfg.showShowAgentProfileCode && state.showAgentProfileCode,
        cfg.showIsKnowledgeBotAllowed && state.isKnowledgeBotAllowed,
        cfg.showIsHomePageLinkAllowed && state.isHomePageLinkAllowed,
        cfg.showIsEmailIdNonMandatory && state.isEmailIdNonMandatory,
    ].filter(Boolean).length
    const paymentEnabledCount = [
        cfg.showOneMonthPremium && state.oneMonthPremiumMonthlyMode,
        cfg.showAutoPayMandatory && state.autoPayMandatory,
        cfg.showIsPaylaterAllowed && state.isPaylaterAllowed,
    ].filter(Boolean).length

    return (
        <FormProvider {...form}>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                {/* ── KYC Details ──────────────────────────────────────── */}
                <Section
                    title={t(
                        'config.template.provision.kycDetails',
                        'KYC Details'
                    )}
                    icon={<ShieldCheck className="w-4 h-4" />}
                    badge={kycEnabledCount}
                >
                    {cfg.showKycTable ? (
                        <KycOptionsTable
                            rows={state.kycOptions}
                            onChange={(rows) => set('kycOptions', rows)}
                        />
                    ) : null}
                    {cfg.showIsKycNsdlRequired ? (
                        <Row
                            label={t(
                                'config.template.provision.isKycNsdlRequired',
                                'Is KYC NSDL Required?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isKycNsdlRequired}
                                onChange={(v) => set('isKycNsdlRequired', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showIsPartnerKycEnabled ? (
                        <Row
                            label={t(
                                'config.template.provision.isPartnerKycEnabled',
                                'Is Partner KYC enabled?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isPartnerKycEnabled}
                                onChange={(v) => set('isPartnerKycEnabled', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showIsPartnerKycEnabled &&
                    state.isPartnerKycEnabled ? (
                        <Row
                            label={t(
                                'config.template.provision.journeyBehaviorNonPkyc',
                                'Journey Behavior for Non-PKYC'
                            )}
                        >
                            <Select
                                value={state.journeyBehaviorNonPkyc}
                                onChange={(v) =>
                                    set('journeyBehaviorNonPkyc', String(v))
                                }
                                options={JOURNEY_BEHAVIOR_NON_PKYC_OPTIONS}
                                placeholder={t('common.select', 'Select')}
                                clearable
                                size="sm"
                            />
                        </Row>
                    ) : null}
                </Section>

                {/* ── Landing Page Details ──────────────────────────────── */}
                <Section
                    title={t(
                        'config.template.provision.landingPageDetails',
                        'Landing Page Details'
                    )}
                    icon={<Monitor className="w-4 h-4" />}
                    badge={landingEnabledCount}
                >
                    {cfg.showIsCallIconAllowed ? (
                        <Row
                            label={t(
                                'config.template.provision.isCallIconAllowed',
                                'Is Call Icon Allowed?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isCallIconAllowed}
                                onChange={(v) => set('isCallIconAllowed', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showIsShareIconAllowed ? (
                        <Row
                            label={t(
                                'config.template.provision.isShareIconAllowed',
                                'Is Share Icon Allowed?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isShareIconAllowed}
                                onChange={(v) => set('isShareIconAllowed', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showShowAgentProfileCode ? (
                        <Row
                            label={t(
                                'config.template.provision.showAgentProfileCode',
                                'Show agent profile code in hierarchy selection pop up?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.showAgentProfileCode}
                                onChange={(v) => set('showAgentProfileCode', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showIsKnowledgeBotAllowed ? (
                        <Row
                            label={t(
                                'config.template.provision.isKnowledgeBotAllowed',
                                'Is KnowledgeBot Allowed?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isKnowledgeBotAllowed}
                                onChange={(v) =>
                                    set('isKnowledgeBotAllowed', v)
                                }
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showIsHomePageLinkAllowed ? (
                        <Row
                            label={t(
                                'config.template.provision.isHomePageLinkAllowed',
                                'Is Home page link Allowed in Application Ack?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isHomePageLinkAllowed}
                                onChange={(v) =>
                                    set('isHomePageLinkAllowed', v)
                                }
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showChooseAllowedNavOptions ? (
                        <Row
                            label={t(
                                'config.template.provision.chooseAllowedNavOptions',
                                'Choose Allowed Navigation Options'
                            )}
                        >
                            <Select
                                value={state.chooseAllowedNavOptions}
                                onChange={(v) =>
                                    set(
                                        'chooseAllowedNavOptions',
                                        (Array.isArray(v) ? v : [v]) as string[]
                                    )
                                }
                                options={NAV_OPTIONS}
                                placeholder={t('common.select', 'Select')}
                                multiSelect
                                clearable
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showIsEmailIdNonMandatory ? (
                        <Row
                            label={t(
                                'config.template.provision.isEmailIdNonMandatory',
                                'Is EmailId Non Mandatory?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isEmailIdNonMandatory}
                                onChange={(v) =>
                                    set('isEmailIdNonMandatory', v)
                                }
                                size="sm"
                            />
                        </Row>
                    ) : null}
                </Section>

                {/* ── Payment and Mandate ───────────────────────────────── */}
                <Section
                    title={t(
                        'config.template.provision.paymentAndMandate',
                        'Payment and Mandate'
                    )}
                    icon={<CreditCard className="w-4 h-4" />}
                    badge={paymentEnabledCount}
                >
                    {cfg.showPaymentOptionsAllowed ? (
                        <Row
                            label={t(
                                'config.template.provision.paymentOptionsAllowed',
                                'Payment Options Allowed'
                            )}
                        >
                            <RHFInput
                                name="paymentOptionsAllowed"
                                placeholder={t(
                                    'common.enterValue',
                                    'Enter value'
                                )}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showOneMonthPremium ? (
                        <Row
                            label={t(
                                'config.template.provision.oneMonthPremiumMonthlyMode',
                                '1 month premium for monthly mode'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.oneMonthPremiumMonthlyMode}
                                onChange={(v) =>
                                    set('oneMonthPremiumMonthlyMode', v)
                                }
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showAutoPayMandatory ? (
                        <Row
                            label={t(
                                'config.template.provision.autoPayMandatory',
                                'AutoPay Mandatory? (Cash/Cheque/DD option will not be visible)'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.autoPayMandatory}
                                onChange={(v) => set('autoPayMandatory', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showRenewalModesAllowed ? (
                        <Row
                            label={t(
                                'config.template.provision.renewalModesAllowed',
                                'Renewal Modes Allowed'
                            )}
                        >
                            <RHFInput
                                name="renewalModesAllowed"
                                placeholder={t(
                                    'common.enterValue',
                                    'Enter value'
                                )}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showIsPaylaterAllowed ? (
                        <Row
                            label={t(
                                'config.template.provision.isPaylaterAllowed',
                                'Is Paylater Allowed'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isPaylaterAllowed}
                                onChange={(v) => set('isPaylaterAllowed', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                </Section>

                {/* ── Other Details ─────────────────────────────────────── */}
                <Section
                    title={t(
                        'config.template.provision.otherDetails',
                        'Other Details'
                    )}
                    icon={<Settings2 className="w-4 h-4" />}
                >
                    {cfg.showSpIccrAuthMode ? (
                        <Row
                            label={t(
                                'config.template.provision.spIccrAuthMode',
                                'SP/ICCR Authentication Mode'
                            )}
                        >
                            <Select
                                value={state.spIccrAuthMode}
                                onChange={(v) =>
                                    set('spIccrAuthMode', String(v))
                                }
                                options={AUTH_MODE_OPTIONS}
                                placeholder={t('common.select', 'Select')}
                                clearable
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showCustomerAuthMode ? (
                        <Row
                            label={t(
                                'config.template.provision.customerAuthMode',
                                'Customer Authentication Mode'
                            )}
                        >
                            <RHFInput
                                name="customerAuthMode"
                                placeholder={t(
                                    'common.enterValue',
                                    'Enter value'
                                )}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showEnableUwFirstAssisted ? (
                        <Row
                            label={t(
                                'config.template.provision.enableUwFirstAssisted',
                                'Enable UW First Assisted'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.enableUwFirstAssisted}
                                onChange={(v) =>
                                    set('enableUwFirstAssisted', v)
                                }
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showEnableUwFirstNonAssisted ? (
                        <Row
                            label={t(
                                'config.template.provision.enableUwFirstNonAssisted',
                                'Enable UW First Non Assisted'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.enableUwFirstNonAssisted}
                                onChange={(v) =>
                                    set('enableUwFirstNonAssisted', v)
                                }
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showEnableIsnpCommission ? (
                        <Row
                            label={t(
                                'config.template.provision.enableIsnpCommission',
                                'Enable ISNP Commission Flag'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.enableIsnpCommission}
                                onChange={(v) => set('enableIsnpCommission', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showAllowBackdating ? (
                        <Row
                            label={t(
                                'config.template.provision.allowBackdating',
                                'Allow Backdating in the journey?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.allowBackdating}
                                onChange={(v) => set('allowBackdating', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showReverseLeadCreation ? (
                        <Row
                            label={t(
                                'config.template.provision.reverseLeadCreation',
                                'Reverse Lead creation required in the journey?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.reverseLeadCreation}
                                onChange={(v) => set('reverseLeadCreation', v)}
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showPassIdentifierCarequote ? (
                        <Row
                            label={t(
                                'config.template.provision.passIdentifierCarequote',
                                'Pass identifier to Carequote? (for specific validations at carequote)'
                            )}
                        >
                            <Select
                                value={state.passIdentifierCarequote}
                                onChange={(v) =>
                                    set('passIdentifierCarequote', String(v))
                                }
                                options={IDENTIFIER_OPTIONS}
                                placeholder={t('common.select', 'Select')}
                                clearable
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showVmerEligibilityPopup ? (
                        <Row
                            label={t(
                                'config.template.provision.showVmerEligibilityPopup',
                                'Show VMER Eligibility popup if A45 is received from EDC ?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.showVmerEligibilityPopup}
                                onChange={(v) =>
                                    set('showVmerEligibilityPopup', v)
                                }
                                size="sm"
                            />
                        </Row>
                    ) : null}
                    {cfg.showDocumentTable ? (
                        <DocumentTable
                            rows={state.documents}
                            onChange={(rows) => set('documents', rows)}
                        />
                    ) : null}
                </Section>

                {/* ── Marketing Assist ──────────────────────────────────── */}
                {cfg.showMarketingAssist ? (
                    <Section
                        title={t(
                            'config.template.provision.marketingAssist',
                            'Marketing Assist'
                        )}
                        icon={<Megaphone className="w-4 h-4" />}
                        badge={state.isMarketingAssistAllowed ? 1 : 0}
                    >
                        <Row
                            label={t(
                                'config.template.provision.isMarketingAssistAllowed',
                                'Is Marketing Assist Allowed?'
                            )}
                            compact
                        >
                            <Switch
                                checked={state.isMarketingAssistAllowed}
                                onChange={(v) =>
                                    set('isMarketingAssistAllowed', v)
                                }
                                size="sm"
                            />
                        </Row>
                    </Section>
                ) : null}

                {/* ── Footer ────────────────────────────────────────────── */}
                <div className="flex justify-end px-6 py-4 bg-slate-50/70 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={isSaving}
                        icon={<Save className="w-4 h-4" />}
                    >
                        {isSaving
                            ? t('common.saving', 'Saving...')
                            : t('config.template.saveDetails', 'Save Details')}
                    </Button>
                </div>
            </div>
        </FormProvider>
    )
}
