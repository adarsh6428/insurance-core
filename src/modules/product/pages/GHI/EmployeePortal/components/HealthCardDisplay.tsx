/**
 * HealthCardDisplay Component
 *
 * Visual health card component showing front and back of a physical insurance card.
 * Features gradients, professional styling, and mobile responsiveness.
 */
import React, { useState } from 'react'
import { RotateCw, Shield, Phone, Building2, HeartPulse } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'
import type { IHealthCard } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface IHealthCardDisplayProps {
    card: IHealthCard
}

// ============================================================================
// Card Front
// ============================================================================

const CardFront: React.FC<{
    card: IHealthCard
    t: (key: string, fallback: string) => string
}> = ({ card, t }) => (
    <div
        className={
            'relative h-full w-full overflow-hidden rounded-2xl p-5 sm:p-6 ' +
            'bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 ' +
            'text-white shadow-xl'
        }
    >
        {/* Background pattern */}
        <div className="pointer-events-none absolute inset-0 opacity-10">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full border-[20px] border-white/20" />
            <div className="absolute -bottom-12 -left-12 h-52 w-52 rounded-full border-[20px] border-white/10" />
        </div>

        {/* Top row: logo area + plan */}
        <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/20 backdrop-blur-sm">
                    <Shield className="h-6 w-6 text-white" />
                </div>
                <div>
                    <p className="text-xs font-medium text-blue-200">
                        {t('ghi.employeePortal.healthCard', 'Health Card')}
                    </p>
                    <p className="text-sm font-bold">{card.companyName}</p>
                </div>
            </div>
            <div className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                {card.planName}
            </div>
        </div>

        {/* Member info */}
        <div className="relative mt-6 space-y-1">
            <p className="text-xs text-blue-200">
                {t('ghi.employeePortal.memberName', 'Member Name')}
            </p>
            <p className="text-xl font-bold tracking-wide">{card.memberName}</p>
        </div>

        {/* Details grid */}
        <div className="relative mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            <div>
                <p className="text-[10px] uppercase tracking-wider text-blue-200">
                    {t('ghi.employeePortal.memberId', 'Member ID')}
                </p>
                <p className="text-sm font-semibold">{card.memberId}</p>
            </div>
            <div>
                <p className="text-[10px] uppercase tracking-wider text-blue-200">
                    {t('ghi.employeePortal.policyNo', 'Policy No')}
                </p>
                <p className="text-sm font-semibold">{card.policyNumber}</p>
            </div>
            <div>
                <p className="text-[10px] uppercase tracking-wider text-blue-200">
                    {t('ghi.employeePortal.sumInsured', 'Sum Insured')}
                </p>
                <p className="text-sm font-semibold">
                    {formatAmount(card.sumInsured)}
                </p>
            </div>
            <div>
                <p className="text-[10px] uppercase tracking-wider text-blue-200">
                    {t('ghi.employeePortal.validity', 'Validity')}
                </p>
                <p className="text-sm font-semibold">
                    {formatDate(card.policyValidFrom)} -{' '}
                    {formatDate(card.policyValidTo)}
                </p>
            </div>
        </div>
    </div>
)

// ============================================================================
// Card Back
// ============================================================================

const CardBack: React.FC<{
    card: IHealthCard
    t: (key: string, fallback: string) => string
}> = ({ card, t }) => (
    <div
        className={
            'relative h-full w-full overflow-hidden rounded-2xl p-5 sm:p-6 ' +
            'bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 ' +
            'text-white shadow-xl'
        }
    >
        {/* Background pattern */}
        <div className="pointer-events-none absolute inset-0 opacity-5">
            <div className="absolute -right-10 top-10 h-48 w-48 rounded-full border-[20px] border-white/20" />
        </div>

        {/* Insurer */}
        <div className="relative flex items-center gap-2 border-b border-white/20 pb-3">
            <Building2 className="h-5 w-5 text-slate-300" />
            <div>
                <p className="text-xs text-slate-400">
                    {t('ghi.employeePortal.insurer', 'Insurer')}
                </p>
                <p className="text-sm font-bold">{card.insurerName}</p>
            </div>
        </div>

        {/* Contact details */}
        <div className="relative mt-4 space-y-3">
            {card.insurerHelpline && (
                <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                        <Phone className="h-4 w-4 text-blue-300" />
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">
                            {t(
                                'ghi.employeePortal.insurerHelpline',
                                'Insurer Helpline'
                            )}
                        </p>
                        <p className="text-sm font-semibold">
                            {card.insurerHelpline}
                        </p>
                    </div>
                </div>
            )}

            {card.tpaName && (
                <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                        <Building2 className="h-4 w-4 text-emerald-300" />
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">
                            {t('ghi.employeePortal.tpa', 'TPA')}
                        </p>
                        <p className="text-sm font-semibold">
                            {card.tpaName}
                            {card.tpaContact && (
                                <span className="ml-2 text-slate-300">
                                    | {card.tpaContact}
                                </span>
                            )}
                        </p>
                    </div>
                </div>
            )}

            {card.emergencyNumber && (
                <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/20">
                        <HeartPulse className="h-4 w-4 text-red-300" />
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">
                            {t('ghi.employeePortal.emergency', 'Emergency')}
                        </p>
                        <p className="text-sm font-bold text-red-300">
                            {card.emergencyNumber}
                        </p>
                    </div>
                </div>
            )}
        </div>

        {/* Footer note */}
        <div className="relative mt-4 rounded-lg bg-white/5 p-3">
            <p className="text-[10px] leading-relaxed text-slate-400">
                {t(
                    'ghi.employeePortal.cardDisclaimer',
                    'This card must be presented at the time of hospitalization. For cashless treatment, present this card at a network hospital along with a valid photo ID.'
                )}
            </p>
        </div>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const HealthCardDisplay: React.FC<IHealthCardDisplayProps> = ({
    card,
}) => {
    const { t } = useTranslation()
    const [isShowingBack, setIsShowingBack] = useState(false)

    return (
        <div className="flex flex-col items-center gap-4">
            {/* Card container */}
            <div className="aspect-[1.6/1] w-full max-w-md">
                {isShowingBack ? (
                    <CardBack card={card} t={t} />
                ) : (
                    <CardFront card={card} t={t} />
                )}
            </div>

            {/* Flip toggle */}
            <button
                type="button"
                onClick={() => setIsShowingBack((prev) => !prev)}
                className={
                    'flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm ' +
                    'font-medium text-slate-600 transition-colors hover:bg-slate-50 ' +
                    'dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
                }
            >
                <RotateCw className="h-4 w-4" />
                {isShowingBack
                    ? t('ghi.employeePortal.showFront', 'Show Front')
                    : t('ghi.employeePortal.showBack', 'Show Back')}
            </button>
        </div>
    )
}
