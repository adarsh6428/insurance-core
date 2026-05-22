/**
 * ClaimsDemographicsGrid
 *
 * 2x2 grid showing demographic breakdowns of claims:
 * Age Band, Occupation Class, Gender, Claim Type.
 * Uses CSS mini-charts (horizontal bars) from mock claims data.
 */
import { Users, Briefcase, UserCircle, FileText } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import { MOCK_GTL_CLAIMS, MOCK_GTL_CLAIM_DETAILS } from '../data/mockClaimsData'

// ============================================================================
// Types
// ============================================================================

interface IBreakdownItem {
    label: string
    count: number
    pct: number
}

interface IDemographicPanel {
    title: string
    icon: React.ReactNode
    items: IBreakdownItem[]
    color: string
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsDemographicsGrid: React.FC = () => {
    const { t } = useTranslation()

    const panels: IDemographicPanel[] = useMemo(() => {
        const total = MOCK_GTL_CLAIMS.length

        // Age Band breakdown
        const ageBands: Record<string, number> = {}
        const genderCount: Record<string, number> = {}
        const occClassCount: Record<string, number> = {}
        const typeCount: Record<string, number> = {}

        for (const claim of MOCK_GTL_CLAIMS) {
            // Age band
            const age = claim.age
            const band =
                age < 30
                    ? '18-29'
                    : age < 40
                      ? '30-39'
                      : age < 50
                        ? '40-49'
                        : age < 60
                          ? '50-59'
                          : '60+'
            ageBands[band] = (ageBands[band] || 0) + 1

            // From detail data
            const detail = MOCK_GTL_CLAIM_DETAILS[claim.claimId]
            if (detail) {
                genderCount[detail.memberInfo.gender] =
                    (genderCount[detail.memberInfo.gender] || 0) + 1
                occClassCount[detail.memberInfo.occupationClass] =
                    (occClassCount[detail.memberInfo.occupationClass] || 0) + 1
            }

            // Claim type from cause
            const cause = claim.causeOfDeath
            const type = cause.startsWith('Accidental')
                ? 'Accidental'
                : cause === 'Suicide'
                  ? 'Suicide'
                  : 'Natural'
            typeCount[type] = (typeCount[type] || 0) + 1
        }

        const toItems = (rec: Record<string, number>): IBreakdownItem[] =>
            Object.entries(rec)
                .sort(([, a], [, b]) => b - a)
                .map(([label, count]) => ({
                    label,
                    count,
                    pct: (count / total) * 100,
                }))

        return [
            {
                title: t(
                    'gtl.claimsAnalytics.demographics.ageBand',
                    'Age Band'
                ),
                icon: <Users className="w-4 h-4" />,
                items: toItems(ageBands),
                color: 'bg-blue-500',
            },
            {
                title: t(
                    'gtl.claimsAnalytics.demographics.occupationClass',
                    'Occupation Class'
                ),
                icon: <Briefcase className="w-4 h-4" />,
                items: toItems(occClassCount),
                color: 'bg-violet-500',
            },
            {
                title: t('gtl.claimsAnalytics.demographics.gender', 'Gender'),
                icon: <UserCircle className="w-4 h-4" />,
                items: toItems(genderCount),
                color: 'bg-emerald-500',
            },
            {
                title: t(
                    'gtl.claimsAnalytics.demographics.claimType',
                    'Claim Type'
                ),
                icon: <FileText className="w-4 h-4" />,
                items: toItems(typeCount),
                color: 'bg-amber-500',
            },
        ]
    }, [t])

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {panels.map((panel) => (
                <div
                    key={panel.title}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
                >
                    <div className="mb-3 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        {panel.icon}
                        <h4 className="text-sm font-semibold">{panel.title}</h4>
                    </div>
                    <div className="space-y-2.5">
                        {panel.items.map((item) => (
                            <div
                                key={item.label}
                                className="flex items-center gap-3"
                            >
                                <span className="w-20 text-xs text-slate-600 dark:text-slate-400 shrink-0 truncate">
                                    {item.label}
                                </span>
                                <div className="flex-1 h-4 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full ${panel.color}`}
                                        style={{
                                            width: `${Math.max(item.pct, 4)}%`,
                                        }}
                                    />
                                </div>
                                <span className="w-12 text-right text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                    {item.count}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    )
}
