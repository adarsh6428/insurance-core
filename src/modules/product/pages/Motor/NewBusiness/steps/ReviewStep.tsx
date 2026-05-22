/**
 * Review Step (Step 3) — Motor-specific quote review
 * Shows Vehicle Details, Coverage & IDV, NCB & Add-ons summary.
 * Premium already shown in WizardBottomBar — no sidebar needed.
 */
import {
    Camera,
    Car,
    CheckCircle,
    Clock,
    CreditCard,
    Shield,
    Star,
} from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'

import { MOTOR_WIZARD_STEPS } from '../../constants/motor'
import type { IMotorFormData } from '../../types/motor.types'
import type { IFailureDetail } from '@/utils/validationResultUtils'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

// ─── Sub-Components ───────────────────────────────────────────────────────────

const InfoRow: React.FC<{ label: string; value?: string | number }> = ({
    label,
    value,
}) => {
    if (!value && value !== 0) return null
    return (
        <div className="flex items-start justify-between gap-4 py-2 border-b border-gray-100 dark:border-slate-700 last:border-0">
            <span className="text-sm text-gray-500 dark:text-gray-400">
                {label}
            </span>
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100 text-right">
                {value}
            </span>
        </div>
    )
}

const SectionCard: React.FC<{
    title: string
    icon: React.ReactNode
    onEdit: () => void
    children: React.ReactNode
}> = ({ title, icon, onEdit, children }) => {
    const { t } = useTranslation()
    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-slate-700">
                <div className="flex items-center gap-2.5">
                    <span className="text-primary-500 dark:text-primary-400">
                        {icon}
                    </span>
                    <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                        {title}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={onEdit}
                    className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
                >
                    {t('common.edit', 'Edit')}
                </button>
            </div>
            <div className="px-5 py-3">{children}</div>
        </div>
    )
}

type BannerColor = 'amber' | 'blue'

const BANNER_COLORS: Record<
    BannerColor,
    {
        border: string
        bg: string
        accent: string
        dot: string
        pingDot: string
        badge: string
        title: string
        subtitle: string
        bullet: string
        reason: string
    }
> = {
    amber: {
        border: 'border-amber-200 dark:border-amber-800/60',
        bg: 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/20',
        accent: 'bg-gradient-to-b from-amber-400 to-orange-500',
        dot: 'bg-amber-500',
        pingDot: 'bg-amber-400',
        badge: 'text-amber-700 dark:text-amber-400',
        title: 'text-amber-900 dark:text-amber-200',
        subtitle: 'text-amber-700/80 dark:text-amber-400/80',
        bullet: 'bg-amber-500',
        reason: 'text-amber-800 dark:text-amber-300',
    },
    blue: {
        border: 'border-blue-200 dark:border-blue-800/60',
        bg: 'bg-gradient-to-br from-blue-50 to-sky-50 dark:from-blue-950/30 dark:to-sky-950/20',
        accent: 'bg-gradient-to-b from-blue-400 to-sky-500',
        dot: 'bg-blue-500',
        pingDot: '',
        badge: 'text-blue-700 dark:text-blue-400',
        title: 'text-blue-900 dark:text-blue-200',
        subtitle: 'text-blue-700/80 dark:text-blue-400/80',
        bullet: '',
        reason: '',
    },
}

const ReviewBanner: React.FC<{
    color: BannerColor
    pulsing?: boolean
    badgeText: string
    icon: React.ReactNode
    title: string
    subtitle: string
    reasons?: IFailureDetail[]
}> = ({ color, pulsing, badgeText, icon, title, subtitle, reasons }) => {
    const c = BANNER_COLORS[color]
    return (
        <div
            className={`relative overflow-hidden rounded-xl border ${c.border} ${c.bg}`}
        >
            <div
                className={`absolute inset-y-0 left-0 w-1 ${c.accent} rounded-l-xl`}
            />
            <div className="pl-6 pr-5 py-4">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        {pulsing ? (
                            <span className="relative flex h-2.5 w-2.5">
                                <span
                                    className={`animate-ping absolute inline-flex h-full w-full rounded-full ${c.pingDot} opacity-75`}
                                />
                                <span
                                    className={`relative inline-flex rounded-full h-2.5 w-2.5 ${c.dot}`}
                                />
                            </span>
                        ) : (
                            <span
                                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${c.dot}`}
                            />
                        )}
                        <span
                            className={`text-xs font-semibold uppercase tracking-wider ${c.badge}`}
                        >
                            {badgeText}
                        </span>
                    </div>
                    {icon}
                </div>
                <p className={`text-sm font-semibold ${c.title} mb-1`}>
                    {title}
                </p>
                <p
                    className={`text-xs ${c.subtitle}${(reasons?.length ?? 0) > 0 ? ' mb-3' : ''}`}
                >
                    {subtitle}
                </p>
                {(reasons?.length ?? 0) > 0 && (
                    <div className="space-y-1">
                        {reasons?.map((reason, i) => (
                            <div
                                key={`${reason.code}-${i}`}
                                className="flex items-start gap-2"
                            >
                                <span
                                    className={`mt-1.5 w-1 h-1 rounded-full ${c.bullet} flex-shrink-0`}
                                />
                                <span className={`text-sm ${c.reason}`}>
                                    <span className="font-mono font-semibold">
                                        {reason.code}
                                    </span>
                                    {' — '}
                                    {reason.message}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface IReviewStepProps {
    formData: IMotorFormData
    addOnNames: Record<string, string>
    onNext: () => void
    onPrev: () => void
    onGoToStep: (step: string) => void
    isLoading?: boolean
}

// ─── Component ────────────────────────────────────────────────────────────────

const ReviewStep: React.FC<IReviewStepProps> = ({
    formData,
    addOnNames,
    onNext,
    onPrev,
    onGoToStep,
    isLoading = false,
}) => {
    const { t } = useTranslation()
    const {
        vehicleData,
        coverageType,
        idvConfig,
        ncbConfig,
        premiumBreakdown,
        selectedAddOns,
    } = formData

    return (
        <div className="space-y-4 pb-4">
            {/* Header */}
            <div className="mb-2">
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {t('motor.review.title', 'Review Your Quote')}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'motor.review.subtitle',
                        'Verify all details before proceeding to proposal'
                    )}
                </p>
            </div>

            {/* NSTP Banner */}
            {premiumBreakdown?.stpResult === 'NSTP' && (
                <ReviewBanner
                    color="amber"
                    pulsing
                    badgeText={t(
                        'motor.review.nstpBadge',
                        'Referred for Review'
                    )}
                    icon={
                        <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 opacity-70" />
                    }
                    title={t(
                        'motor.review.nstpTitle',
                        'Underwriter Review Required'
                    )}
                    subtitle={t(
                        'motor.review.nstpSubtitle',
                        'This quote has been flagged for manual review. You may continue — our underwriting team will assess and respond.'
                    )}
                    reasons={premiumBreakdown.stpFailureDetails}
                />
            )}

            {/* Inspection Banner */}
            {premiumBreakdown?.inspectionRequired && (
                <ReviewBanner
                    color="blue"
                    badgeText={t(
                        'motor.review.inspectionBadge',
                        'Inspection Required'
                    )}
                    icon={
                        <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400 opacity-70" />
                    }
                    title={
                        premiumBreakdown.inspectionType === 'THIRDPARTY'
                            ? t(
                                  'motor.review.inspectionTitleThirdParty',
                                  'Third-Party Vehicle Inspection Required'
                              )
                            : t(
                                  'motor.review.inspectionTitleSelf',
                                  'Self Vehicle Inspection Required'
                              )
                    }
                    subtitle={
                        premiumBreakdown.inspectionType === 'THIRDPARTY'
                            ? t(
                                  'motor.review.inspectionNoteThirdParty',
                                  'A licensed third-party inspector must verify your vehicle before cover can be issued.'
                              )
                            : t(
                                  'motor.review.inspectionNoteSelf',
                                  'Please complete a self-inspection via our app before the policy can be issued.'
                              )
                    }
                    reasons={premiumBreakdown.inspectionFailureReasons}
                />
            )}

            {/* Vehicle Details */}
            <SectionCard
                title={t('motor.review.vehicleDetails', 'Vehicle Details')}
                icon={<Car className="w-4 h-4" />}
                onEdit={() => onGoToStep(MOTOR_WIZARD_STEPS.VEHICLE)}
            >
                <InfoRow
                    label={t(
                        'motor.review.registrationNumber',
                        'Registration No.'
                    )}
                    value={vehicleData.registrationNumber}
                />
                <InfoRow
                    label={t('motor.review.makeModel', 'Make / Model')}
                    value={
                        [
                            vehicleData.make,
                            vehicleData.model,
                            vehicleData.variant,
                        ]
                            .filter(Boolean)
                            .join(' / ') || undefined
                    }
                />
                <InfoRow
                    label={t('motor.review.year', 'Year')}
                    value={vehicleData.year}
                />
                <InfoRow
                    label={t('motor.review.fuelType', 'Fuel Type')}
                    value={vehicleData.fuelType}
                />
                <InfoRow
                    label={t('motor.review.rto', 'RTO')}
                    value={vehicleData.rtoLocationCode}
                />
                {vehicleData.isRenewal && (
                    <InfoRow
                        label={t('motor.review.policyType', 'Policy Type')}
                        value={t('motor.review.renewal', 'Renewal (Rollover)')}
                    />
                )}
            </SectionCard>

            {/* Coverage & IDV */}
            <SectionCard
                title={t('motor.review.coverageIDV', 'Coverage & IDV')}
                icon={<Shield className="w-4 h-4" />}
                onEdit={() => onGoToStep(MOTOR_WIZARD_STEPS.CUSTOMISE)}
            >
                <InfoRow
                    label={t('motor.review.coverageType', 'Coverage Type')}
                    value={coverageType ?? undefined}
                />
                <InfoRow
                    label={t('motor.review.selectedPlan', 'Plan')}
                    value={formData.selectedPackage ?? undefined}
                />
                <InfoRow
                    label={t('motor.review.idv', 'Insured Declared Value')}
                    value={
                        idvConfig.selectedIDV > 0
                            ? fmt(idvConfig.selectedIDV)
                            : undefined
                    }
                />
                <InfoRow
                    label={t('motor.review.policyPeriod', 'Policy Period')}
                    value={
                        vehicleData.policyStartDate && vehicleData.policyEndDate
                            ? `${vehicleData.policyStartDate} → ${vehicleData.policyEndDate}`
                            : undefined
                    }
                />
            </SectionCard>

            {/* NCB & Add-ons */}
            <SectionCard
                title={t('motor.review.ncbAddons', 'NCB & Add-ons')}
                icon={<Star className="w-4 h-4" />}
                onEdit={() => onGoToStep(MOTOR_WIZARD_STEPS.CUSTOMISE)}
            >
                <InfoRow
                    label={t('motor.review.ncbRate', 'NCB Rate')}
                    value={
                        ncbConfig.ncbRate > 0
                            ? `${ncbConfig.ncbRate}%`
                            : undefined
                    }
                />
                {(premiumBreakdown?.ncbDiscount ?? 0) > 0 && (
                    <InfoRow
                        label={t('motor.review.ncbSavings', 'NCB Savings')}
                        value={fmt(premiumBreakdown!.ncbDiscount)}
                    />
                )}

                {selectedAddOns.length > 0 ? (
                    <div className="py-2">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                            {t(
                                'motor.review.selectedAddons',
                                'Selected Add-ons'
                            )}{' '}
                            ({selectedAddOns.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {selectedAddOns.map((code) => (
                                <span
                                    key={code}
                                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300"
                                >
                                    {addOnNames[code] ?? code}
                                </span>
                            ))}
                        </div>
                    </div>
                ) : (
                    <InfoRow
                        label={t('motor.review.addons', 'Add-ons')}
                        value={t('motor.review.noAddons', 'None selected')}
                    />
                )}
            </SectionCard>

            {/* Premium Breakdown */}
            {premiumBreakdown && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                    {/* Header */}
                    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-slate-700">
                        <div className="flex items-center gap-2.5">
                            <span className="text-primary-500 dark:text-primary-400">
                                <CreditCard className="w-4 h-4" />
                            </span>
                            <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                                {t(
                                    'motor.review.premiumBreakdown',
                                    'Premium Breakdown'
                                )}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                onGoToStep(MOTOR_WIZARD_STEPS.CUSTOMISE)
                            }
                            className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
                        >
                            {t('common.edit', 'Edit')}
                        </button>
                    </div>

                    {/* Body */}
                    <div className="px-5 py-3">
                        {/* Own Damage */}
                        {premiumBreakdown.odPremium > 0 && (
                            <div className="pb-2 border-b border-gray-100 dark:border-slate-700 mb-1">
                                <div className="flex items-start justify-between gap-4 py-1">
                                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                        {t(
                                            'motor.review.odPremium',
                                            'Own Damage (OD)'
                                        )}
                                    </span>
                                    <span className="text-sm font-medium tabular-nums shrink-0 text-gray-900 dark:text-gray-100">
                                        {fmt(premiumBreakdown.odPremium)}
                                    </span>
                                </div>
                                {premiumBreakdown.ncbDiscount > 0 && (
                                    <div className="flex items-center gap-1">
                                        <CheckCircle className="w-3 h-3 text-green-500" />
                                        <span className="text-xs text-green-600 dark:text-green-400">
                                            NCB saved −
                                            {fmt(premiumBreakdown.ncbDiscount)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Add-on Covers */}
                        {premiumBreakdown.addOnPremiums.length > 0 && (
                            <div className="pb-2 border-b border-gray-100 dark:border-slate-700 mb-1">
                                <p className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500 mt-2 mb-1.5">
                                    {t(
                                        'motor.review.addOnCovers',
                                        'Add-on Covers'
                                    )}{' '}
                                    ({premiumBreakdown.addOnPremiums.length})
                                </p>
                                <div className="max-h-48 overflow-y-auto space-y-1">
                                    {premiumBreakdown.addOnPremiums.map(
                                        (addon) => (
                                            <div
                                                key={addon.addOnCode}
                                                className="flex items-center justify-between gap-2"
                                            >
                                                <span className="flex items-center gap-1.5 min-w-0">
                                                    <CheckCircle className="w-3 h-3 shrink-0 text-green-500" />
                                                    <span className="truncate text-sm text-gray-600 dark:text-gray-400">
                                                        {addon.addOnName}
                                                    </span>
                                                </span>
                                                <span className="text-sm tabular-nums shrink-0 text-gray-900 dark:text-gray-100">
                                                    {fmt(addon.amount)}
                                                </span>
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Third Party */}
                        {premiumBreakdown.tpPremium > 0 && (
                            <InfoRow
                                label={t(
                                    'motor.review.tpPremium',
                                    'Third Party (TP)'
                                )}
                                value={fmt(premiumBreakdown.tpPremium)}
                            />
                        )}

                        {/* Subtotals */}
                        <InfoRow
                            label={t(
                                'motor.review.netPremium',
                                'Net Premium (before tax)'
                            )}
                            value={fmt(premiumBreakdown.netPremium)}
                        />
                        <InfoRow
                            label={t('motor.review.gst', 'GST (18%)')}
                            value={fmt(premiumBreakdown.gst)}
                        />
                    </div>

                    {/* Total band */}
                    <div className="border-t-2 border-primary-200 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/20 px-5 py-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                                {t(
                                    'motor.review.totalPayable',
                                    'Total Payable'
                                )}
                                <span className="font-normal text-xs ml-1">
                                    /yr
                                </span>
                            </span>
                            <span className="text-xl font-bold tabular-nums text-primary-700 dark:text-primary-300">
                                {fmt(premiumBreakdown.totalPremium)}
                            </span>
                        </div>
                    </div>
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
                    disabled={isLoading}
                    className="flex items-center gap-2 px-8 py-2.5 rounded-xl
                               bg-primary-600 hover:bg-primary-700
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               text-white font-semibold text-sm transition-colors
                               disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {isLoading && (
                        <svg
                            className="animate-spin h-4 w-4 text-white"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                            />
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                            />
                        </svg>
                    )}
                    {t('motor.review.continueProposal', 'Continue to Proposal')}
                </button>
            </div>
        </div>
    )
}

export { ReviewStep }
