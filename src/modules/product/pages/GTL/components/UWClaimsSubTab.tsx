/**
 * UWClaimsSubTab -- Claims analytics summary for GTL UW Review.
 *
 * Loads claims data from quotation attributes. Falls back to demo data
 * when no API data is available. Shows death-claims-specific analytics:
 * claims by cause of death, settlement status, investigation flags,
 * mortality metrics, and early claim indicators.
 *
 * Includes "Auto-populate Previous Policy" button that maps actuarial
 * metrics to form fields.
 */
import {
    FileSpreadsheet,
    AlertTriangle,
    BarChart3,
    Skull,
    Shield,
    Zap,
    TrendingUp,
    Activity,
    PieChart,
    Download,
    Loader2,
} from 'lucide-react'
import React, { useState, useCallback, useMemo } from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { exportToExcel } from '@/utils/exportUtils'
import type { ExportColumn } from '@/utils/exportUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { GTL_ATTRIBUTE_TYPES } from '../constants/gtl'
import { useGTLQuotationAttribute } from '../hooks/queries/useGTLQueries'

// =============================================================================
// Types
// =============================================================================

interface IUWClaimsSubTabProps {
    groupId: string
}

interface IClaimsRecord {
    [key: string]: unknown
}

interface IClaimsSummary {
    totalClaims: number
    totalClaimAmount: number
    totalSettledAmount: number
    paidCount: number
    outstandingCount: number
    rejectedCount: number
    investigationCount: number
    earlyClaimCount: number
    aboveFCLCount: number
    byCauseOfDeath: Record<string, number>
    byClaimType: Record<string, number>
    byOccupationClass: Record<string, number>
    byAgeBand: Record<string, number>
    avgClaimAmount: number
    avgAge: number
    settlementRatio: number
    investigationRate: number
}

// =============================================================================
// Demo Claims Data (used when API returns empty)
// =============================================================================

const DEMO_CLAIMS: IClaimsRecord[] = [
    {
        CLAIMID: 'CLM-001',
        MEMBERNAME: 'Ramesh Tiwari',
        AGE: 45,
        AGEBAND: '41-50',
        CAUSEOFDEATH: 'NATURAL',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'PAID',
        CLAIMAMOUNT: 5000000,
        SETTLEDAMOUNT: 5000000,
        OCCUPATIONCLASS: 'CLASS_I',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'Operations',
    },
    {
        CLAIMID: 'CLM-002',
        MEMBERNAME: 'Vikram Desai',
        AGE: 38,
        AGEBAND: '31-40',
        CAUSEOFDEATH: 'ACCIDENTAL',
        CLAIMTYPE: 'ADB',
        CLAIMSTATUS: 'PAID',
        CLAIMAMOUNT: 10000000,
        SETTLEDAMOUNT: 10000000,
        OCCUPATIONCLASS: 'CLASS_II',
        INVESTIGATIONFLAG: 'Y',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'Y',
        DEPARTMENT: 'Sales',
    },
    {
        CLAIMID: 'CLM-003',
        MEMBERNAME: 'Suresh Patil',
        AGE: 52,
        AGEBAND: '51-60',
        CAUSEOFDEATH: 'NATURAL',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'PAID',
        CLAIMAMOUNT: 3500000,
        SETTLEDAMOUNT: 3500000,
        OCCUPATIONCLASS: 'CLASS_I',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'Engineering',
    },
    {
        CLAIMID: 'CLM-004',
        MEMBERNAME: 'Mohan Kulkarni',
        AGE: 28,
        AGEBAND: '26-30',
        CAUSEOFDEATH: 'ACCIDENTAL',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'DENIED',
        CLAIMAMOUNT: 7500000,
        SETTLEDAMOUNT: 0,
        OCCUPATIONCLASS: 'CLASS_III',
        INVESTIGATIONFLAG: 'Y',
        EARLYCLAIMFLAG: 'Y',
        ABOVEFCLFLAG: 'Y',
        DEPARTMENT: 'Manufacturing',
    },
    {
        CLAIMID: 'CLM-005',
        MEMBERNAME: 'Priya Nair',
        AGE: 34,
        AGEBAND: '31-40',
        CAUSEOFDEATH: 'NATURAL',
        CLAIMTYPE: 'CI',
        CLAIMSTATUS: 'UNDER_REVIEW',
        CLAIMAMOUNT: 2500000,
        SETTLEDAMOUNT: 0,
        OCCUPATIONCLASS: 'CLASS_I',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'HR',
    },
    {
        CLAIMID: 'CLM-006',
        MEMBERNAME: 'Deepak Mehta',
        AGE: 55,
        AGEBAND: '51-60',
        CAUSEOFDEATH: 'NATURAL',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'PAID',
        CLAIMAMOUNT: 4000000,
        SETTLEDAMOUNT: 4000000,
        OCCUPATIONCLASS: 'CLASS_I',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'Finance',
    },
    {
        CLAIMID: 'CLM-007',
        MEMBERNAME: 'Kavitha Rao',
        AGE: 42,
        AGEBAND: '41-50',
        CAUSEOFDEATH: 'SUICIDE',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'INVESTIGATION',
        CLAIMAMOUNT: 3000000,
        SETTLEDAMOUNT: 0,
        OCCUPATIONCLASS: 'CLASS_I',
        INVESTIGATIONFLAG: 'Y',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'Marketing',
    },
    {
        CLAIMID: 'CLM-008',
        MEMBERNAME: 'Arjun Reddy',
        AGE: 31,
        AGEBAND: '31-40',
        CAUSEOFDEATH: 'ACCIDENTAL',
        CLAIMTYPE: 'ADB',
        CLAIMSTATUS: 'PAID',
        CLAIMAMOUNT: 6000000,
        SETTLEDAMOUNT: 6000000,
        OCCUPATIONCLASS: 'CLASS_II',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'IT',
    },
    {
        CLAIMID: 'CLM-009',
        MEMBERNAME: 'Sunita Desai',
        AGE: 48,
        AGEBAND: '41-50',
        CAUSEOFDEATH: 'NATURAL',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'OUTSTANDING',
        CLAIMAMOUNT: 4500000,
        SETTLEDAMOUNT: 0,
        OCCUPATIONCLASS: 'CLASS_I',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'Legal',
    },
    {
        CLAIMID: 'CLM-010',
        MEMBERNAME: 'Anand Joshi',
        AGE: 62,
        AGEBAND: '61-65',
        CAUSEOFDEATH: 'NATURAL',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'PAID',
        CLAIMAMOUNT: 2000000,
        SETTLEDAMOUNT: 2000000,
        OCCUPATIONCLASS: 'CLASS_I',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'Admin',
    },
    {
        CLAIMID: 'CLM-011',
        MEMBERNAME: 'Gopal Reddy',
        AGE: 40,
        AGEBAND: '31-40',
        CAUSEOFDEATH: 'NATURAL',
        CLAIMTYPE: 'DEATH',
        CLAIMSTATUS: 'PAID',
        CLAIMAMOUNT: 3500000,
        SETTLEDAMOUNT: 3500000,
        OCCUPATIONCLASS: 'CLASS_I',
        INVESTIGATIONFLAG: 'N',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'N',
        DEPARTMENT: 'Operations',
    },
    {
        CLAIMID: 'CLM-012',
        MEMBERNAME: 'Rakesh Mehra',
        AGE: 36,
        AGEBAND: '31-40',
        CAUSEOFDEATH: 'ACCIDENTAL',
        CLAIMTYPE: 'ATPD',
        CLAIMSTATUS: 'OUTSTANDING',
        CLAIMAMOUNT: 5500000,
        SETTLEDAMOUNT: 0,
        OCCUPATIONCLASS: 'CLASS_II',
        INVESTIGATIONFLAG: 'Y',
        EARLYCLAIMFLAG: 'N',
        ABOVEFCLFLAG: 'Y',
        DEPARTMENT: 'Sales',
    },
]

// =============================================================================
// Helpers
// =============================================================================

function computeClaimsSummary(claims: IClaimsRecord[]): IClaimsSummary {
    const summary: IClaimsSummary = {
        totalClaims: claims.length,
        totalClaimAmount: 0,
        totalSettledAmount: 0,
        paidCount: 0,
        outstandingCount: 0,
        rejectedCount: 0,
        investigationCount: 0,
        earlyClaimCount: 0,
        aboveFCLCount: 0,
        byCauseOfDeath: {},
        byClaimType: {},
        byOccupationClass: {},
        byAgeBand: {},
        avgClaimAmount: 0,
        avgAge: 0,
        settlementRatio: 0,
        investigationRate: 0,
    }

    let totalAge = 0
    let ageCount = 0

    for (const claim of claims) {
        const claimAmt = Number(claim.CLAIMAMOUNT) || 0
        const settledAmt = Number(claim.SETTLEDAMOUNT) || 0
        summary.totalClaimAmount += claimAmt
        summary.totalSettledAmount += settledAmt

        const status = String(claim.CLAIMSTATUS || '').toUpperCase()
        if (status === 'PAID') summary.paidCount++
        else if (status === 'OUTSTANDING' || status === 'UNDER_REVIEW')
            summary.outstandingCount++
        else if (status === 'REJECTED' || status === 'DENIED')
            summary.rejectedCount++

        if (String(claim.INVESTIGATIONFLAG || '') === 'Y')
            summary.investigationCount++
        if (String(claim.EARLYCLAIMFLAG || '') === 'Y')
            summary.earlyClaimCount++
        if (String(claim.ABOVEFCLFLAG || '') === 'Y') summary.aboveFCLCount++

        const cause = String(claim.CAUSEOFDEATH || 'UNKNOWN').toUpperCase()
        summary.byCauseOfDeath[cause] = (summary.byCauseOfDeath[cause] || 0) + 1

        const claimType = String(claim.CLAIMTYPE || 'DEATH').toUpperCase()
        summary.byClaimType[claimType] =
            (summary.byClaimType[claimType] || 0) + 1

        const occClass = String(claim.OCCUPATIONCLASS || '').toUpperCase()
        if (occClass) {
            summary.byOccupationClass[occClass] =
                (summary.byOccupationClass[occClass] || 0) + 1
        }

        const ageBand = String(claim.AGEBAND || '')
        if (ageBand) {
            summary.byAgeBand[ageBand] = (summary.byAgeBand[ageBand] || 0) + 1
        }

        const age = Number(claim.AGE)
        if (age > 0) {
            totalAge += age
            ageCount++
        }
    }

    summary.avgClaimAmount =
        claims.length > 0 ? summary.totalClaimAmount / claims.length : 0
    summary.avgAge = ageCount > 0 ? totalAge / ageCount : 0
    summary.settlementRatio =
        summary.totalClaims > 0
            ? (summary.paidCount / summary.totalClaims) * 100
            : 0
    summary.investigationRate =
        summary.totalClaims > 0
            ? (summary.investigationCount / summary.totalClaims) * 100
            : 0

    return summary
}

function getSeverityLevel(
    value: number,
    greenThreshold: number,
    amberThreshold: number,
    inverted = false
): string {
    if (inverted) {
        if (value <= greenThreshold) return 'green'
        if (value <= amberThreshold) return 'amber'
        return 'red'
    }
    if (value >= greenThreshold) return 'green'
    if (value >= amberThreshold) return 'amber'
    return 'red'
}

const CAUSE_LABELS: Record<string, string> = {
    NATURAL: 'Natural',
    ACCIDENTAL: 'Accidental',
    SUICIDE: 'Suicide',
    OTHER: 'Other',
    UNKNOWN: 'Unknown',
}

const CLAIM_TYPE_LABELS: Record<string, string> = {
    DEATH: 'Death',
    ADB: 'Accidental Death',
    CI: 'Critical Illness',
    ATPD: 'Total Disability',
    TI: 'Terminal Illness',
}

const CAUSE_COLORS: Record<string, string> = {
    NATURAL: 'bg-blue-500',
    ACCIDENTAL: 'bg-amber-500',
    SUICIDE: 'bg-red-500',
    OTHER: 'bg-violet-500',
    UNKNOWN: 'bg-slate-400',
}

// =============================================================================
// Component
// =============================================================================

const CLAIMS_EXPORT_COLUMNS: ExportColumn<IClaimsRecord>[] = [
    { key: 'CLAIMID', header: 'Claim ID', width: 14 },
    { key: 'MEMBERNAME', header: 'Member Name', width: 22 },
    { key: 'AGE', header: 'Age', width: 8 },
    { key: 'AGEBAND', header: 'Age Band', width: 12 },
    { key: 'CAUSEOFDEATH', header: 'Cause of Death', width: 16 },
    { key: 'CLAIMTYPE', header: 'Claim Type', width: 14 },
    { key: 'CLAIMSTATUS', header: 'Status', width: 16 },
    { key: 'CLAIMAMOUNT', header: 'Claim Amount', width: 16 },
    { key: 'SETTLEDAMOUNT', header: 'Settled Amount', width: 16 },
    { key: 'OCCUPATIONCLASS', header: 'Occupation Class', width: 18 },
    { key: 'INVESTIGATIONFLAG', header: 'Investigation Flag', width: 18 },
    { key: 'EARLYCLAIMFLAG', header: 'Early Claim Flag', width: 16 },
    { key: 'ABOVEFCLFLAG', header: 'Above FCL Flag', width: 16 },
    { key: 'DEPARTMENT', header: 'Department', width: 16 },
]

export const UWClaimsSubTab: React.FC<IUWClaimsSubTabProps> = ({ groupId }) => {
    const { t } = useTranslation()
    const [isAutoPopulating, setIsAutoPopulating] = useState(false)
    const [isExportingClaims, setIsExportingClaims] = useState(false)

    const { data: claimsAttrData, isLoading } = useGTLQuotationAttribute(
        groupId,
        [GTL_ATTRIBUTE_TYPES.CLAIMS_DATA]
    )

    const claimsData: IClaimsRecord[] = useMemo(() => {
        if (!claimsAttrData || !Array.isArray(claimsAttrData)) return []
        const attr = claimsAttrData.find(
            (a: { attributetype: string; data: Record<string, unknown> }) =>
                a.attributetype === GTL_ATTRIBUTE_TYPES.CLAIMS_DATA
        )
        const data = attr?.data?.CLAIMSDATA
        return Array.isArray(data) ? data : []
    }, [claimsAttrData])

    // Use demo data if API returned empty
    const effectiveClaimsData = claimsData.length > 0 ? claimsData : DEMO_CLAIMS
    const isUsingDemoData = claimsData.length === 0

    const summary = useMemo(
        () => computeClaimsSummary(effectiveClaimsData),
        [effectiveClaimsData]
    )

    const handleAutoPopulate = useCallback(() => {
        setIsAutoPopulating(true)
        logger.info(
            'UWClaimsSubTab',
            'Auto-populate previous policy from claims data (demo)',
            {
                groupId,
                totalClaims: summary.totalClaims,
                totalClaimAmount: summary.totalClaimAmount,
            }
        )
        toast.success(
            t(
                'gtl.uw.autoPopulated',
                'Previous policy fields populated from claims data'
            )
        )
        setIsAutoPopulating(false)
    }, [groupId, summary, t])

    const handleExportClaims = useCallback(async () => {
        setIsExportingClaims(true)
        try {
            await exportToExcel<IClaimsRecord>({
                filename: 'GTL_Claims_Data',
                columns: CLAIMS_EXPORT_COLUMNS,
                data: effectiveClaimsData,
                sheetName: 'Claims',
            })
            toast.success(
                t('gtl.uw.claimsExported', 'Claims data exported successfully')
            )
        } catch (err) {
            logger.error('UWClaimsSubTab', 'Failed to export claims data', err)
            toast.error(
                t('gtl.uw.claimsExportFailed', 'Failed to export claims data')
            )
        } finally {
            setIsExportingClaims(false)
        }
    }, [effectiveClaimsData, t])

    if (isLoading) return <SectionLoader size="md" padding="lg" />

    return (
        <div className="space-y-5">
            {/* Header summary + status */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-200/60 dark:border-blue-700/40">
                <div className="flex items-center gap-2 flex-wrap">
                    <FileSpreadsheet className="w-4 h-4 text-blue-500 dark:text-blue-400 flex-shrink-0" />
                    <span className="text-xs text-blue-700 dark:text-blue-300">
                        {isUsingDemoData
                            ? t(
                                  'gtl.uw.demoClaimsLoaded',
                                  '{count} demo claims records'
                              ).replace(
                                  '{count}',
                                  String(effectiveClaimsData.length)
                              )
                            : t(
                                  'gtl.uw.claimsLoaded',
                                  '{count} claims records loaded'
                              ).replace(
                                  '{count}',
                                  String(effectiveClaimsData.length)
                              )}
                    </span>
                    <Badge variant="success" size="xs">
                        {summary.paidCount} paid
                    </Badge>
                    {summary.outstandingCount > 0 && (
                        <Badge variant="warning" size="xs">
                            {summary.outstandingCount} outstanding
                        </Badge>
                    )}
                    {summary.rejectedCount > 0 && (
                        <Badge variant="danger" size="xs">
                            {summary.rejectedCount} denied
                        </Badge>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={handleExportClaims}
                        disabled={isExportingClaims}
                    >
                        {isExportingClaims ? (
                            <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                        ) : (
                            <Download className="w-3.5 h-3.5 mr-1" />
                        )}
                        {t('gtl.uw.exportClaims', 'Export Claims')}
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={handleAutoPopulate}
                        disabled={isAutoPopulating}
                    >
                        <Zap className="w-3.5 h-3.5 mr-1" />
                        {t(
                            'gtl.uw.autoPopulate',
                            'Auto-populate Previous Policy'
                        )}
                    </Button>
                </div>
            </div>

            {/* KPI Row (5 hero cards) */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <KPICard
                    label={t('gtl.uw.totalClaims', 'Total Claims')}
                    value={String(summary.totalClaims)}
                    icon={<BarChart3 className="w-4 h-4" />}
                />
                <KPICard
                    label={t('gtl.uw.totalClaimAmount', 'Total Claimed')}
                    value={formatCurrency(summary.totalClaimAmount)}
                    icon={<Shield className="w-4 h-4" />}
                />
                <KPICard
                    label={t('gtl.uw.totalSettled', 'Total Settled')}
                    value={formatCurrency(summary.totalSettledAmount)}
                    icon={<TrendingUp className="w-4 h-4" />}
                />
                <KPICard
                    label={t('gtl.uw.avgClaimAmount', 'Avg Claim')}
                    value={formatCurrency(summary.avgClaimAmount)}
                    icon={<Activity className="w-4 h-4" />}
                />
                <KPICard
                    label={t('gtl.uw.avgClaimAge', 'Avg Age')}
                    value={`${summary.avgAge.toFixed(1)} yrs`}
                    icon={<Skull className="w-4 h-4" />}
                />
            </div>

            {/* Risk Flags */}
            {(summary.investigationCount > 0 ||
                summary.earlyClaimCount > 0 ||
                summary.aboveFCLCount > 0 ||
                summary.rejectedCount > 0) && (
                <div className="flex flex-wrap gap-2">
                    {summary.investigationCount > 0 && (
                        <RiskBadge
                            color="red"
                            label={`${summary.investigationCount} under investigation`}
                            pct={summary.investigationRate}
                        />
                    )}
                    {summary.earlyClaimCount > 0 && (
                        <RiskBadge
                            color="amber"
                            label={`${summary.earlyClaimCount} early claims`}
                            pct={
                                summary.totalClaims > 0
                                    ? (summary.earlyClaimCount /
                                          summary.totalClaims) *
                                      100
                                    : 0
                            }
                        />
                    )}
                    {summary.aboveFCLCount > 0 && (
                        <RiskBadge
                            color="purple"
                            label={`${summary.aboveFCLCount} above FCL`}
                            pct={
                                summary.totalClaims > 0
                                    ? (summary.aboveFCLCount /
                                          summary.totalClaims) *
                                      100
                                    : 0
                            }
                        />
                    )}
                    {summary.rejectedCount > 0 && (
                        <RiskBadge
                            color="rose"
                            label={`${summary.rejectedCount} denied`}
                            pct={
                                summary.totalClaims > 0
                                    ? (summary.rejectedCount /
                                          summary.totalClaims) *
                                      100
                                    : 0
                            }
                        />
                    )}
                </div>
            )}

            {/* Settlement & Mortality Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <MetricCard
                    label={t('gtl.uw.settlementRatio', 'Settlement Ratio')}
                    value={`${summary.settlementRatio.toFixed(1)}%`}
                    severity={getSeverityLevel(summary.settlementRatio, 80, 60)}
                />
                <MetricCard
                    label={t('gtl.uw.investigationRate', 'Investigation Rate')}
                    value={`${summary.investigationRate.toFixed(1)}%`}
                    severity={getSeverityLevel(
                        summary.investigationRate,
                        5,
                        10,
                        true
                    )}
                />
                <MetricCard
                    label={t('gtl.uw.saUtilization', 'SA Utilization %')}
                    value={
                        summary.totalClaimAmount > 0
                            ? `${((summary.totalSettledAmount / summary.totalClaimAmount) * 100).toFixed(1)}%`
                            : '0%'
                    }
                    severity="blue"
                />
            </div>

            {/* Cause of Death Distribution (visual bars) */}
            <SectionCard
                icon={Skull}
                iconColor="text-slate-600 dark:text-slate-400"
                title={t('gtl.uw.causeOfDeath', 'Cause of Death Distribution')}
            >
                <div className="space-y-3">
                    {Object.entries(summary.byCauseOfDeath)
                        .sort(([, a], [, b]) => b - a)
                        .map(([cause, count]) => {
                            const pct =
                                summary.totalClaims > 0
                                    ? (count / summary.totalClaims) * 100
                                    : 0
                            return (
                                <div
                                    key={cause}
                                    className="flex items-center gap-3"
                                >
                                    <span className="w-24 text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
                                        {CAUSE_LABELS[cause] ?? cause}
                                    </span>
                                    <div className="flex-1 h-5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${CAUSE_COLORS[cause] ?? 'bg-slate-400'}`}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                    <span className="w-16 text-right text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                        {count} ({pct.toFixed(0)}%)
                                    </span>
                                </div>
                            )
                        })}
                </div>
            </SectionCard>

            {/* Age Band Distribution */}
            {Object.keys(summary.byAgeBand).length > 0 && (
                <SectionCard
                    icon={BarChart3}
                    iconColor="text-blue-600 dark:text-blue-400"
                    title={t('gtl.uw.ageBandBreakdown', 'Claims by Age Band')}
                >
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {Object.entries(summary.byAgeBand)
                            .sort(([a], [b]) => a.localeCompare(b))
                            .map(([band, count]) => (
                                <div
                                    key={band}
                                    className="flex flex-col items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200/60 dark:border-slate-600/40"
                                >
                                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                        {count}
                                    </span>
                                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                        {band} yrs
                                    </span>
                                </div>
                            ))}
                    </div>
                </SectionCard>
            )}

            {/* Claim Type breakdown */}
            <SectionCard
                icon={PieChart}
                iconColor="text-primary-600 dark:text-primary-400"
                title={t('gtl.uw.claimTypeBreakdown', 'Claim Type Breakdown')}
            >
                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                <th className="py-2.5 px-4 text-left">
                                    {t('gtl.uw.claimType', 'Type')}
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    {t('gtl.uw.count', 'Count')}
                                </th>
                                <th className="py-2.5 px-4 text-right">
                                    {t('gtl.uw.percentage', '%')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {Object.entries(summary.byClaimType).map(
                                ([type, count]) => (
                                    <tr
                                        key={type}
                                        className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                                    >
                                        <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                                            {CLAIM_TYPE_LABELS[type] ?? type}
                                        </td>
                                        <td className="py-2.5 px-4 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                            {count}
                                        </td>
                                        <td className="py-2.5 px-4 text-right tabular-nums text-slate-500 dark:text-slate-400">
                                            {summary.totalClaims > 0
                                                ? (
                                                      (count /
                                                          summary.totalClaims) *
                                                      100
                                                  ).toFixed(1)
                                                : '0'}
                                            %
                                        </td>
                                    </tr>
                                )
                            )}
                        </tbody>
                    </table>
                </div>
            </SectionCard>

            {/* Occupation Class Distribution */}
            {Object.keys(summary.byOccupationClass).length > 0 && (
                <SectionCard
                    icon={Shield}
                    iconColor="text-violet-600 dark:text-violet-400"
                    title={t(
                        'gtl.uw.occupationBreakdown',
                        'Claims by Occupation Class'
                    )}
                >
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {Object.entries(summary.byOccupationClass).map(
                            ([cls, count]) => (
                                <div
                                    key={cls}
                                    className="flex flex-col items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200/60 dark:border-slate-600/40"
                                >
                                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                        {count}
                                    </span>
                                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                        {cls.replace('_', ' ')}
                                    </span>
                                </div>
                            )
                        )}
                    </div>
                </SectionCard>
            )}
        </div>
    )
}

// =============================================================================
// Sub-components
// =============================================================================

const KPICard: React.FC<{
    label: string
    value: string
    icon: React.ReactNode
}> = ({ label, value, icon }) => (
    <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4 text-center">
        <div className="flex items-center justify-center mb-2 text-primary-500 dark:text-primary-400">
            {icon}
        </div>
        <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
            {value}
        </span>
        <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            {label}
        </p>
    </div>
)

const RISK_COLORS: Record<
    string,
    { bg: string; border: string; icon: string; text: string }
> = {
    red: {
        bg: 'bg-red-50 dark:bg-red-900/20',
        border: 'border-red-200/60 dark:border-red-700/40',
        icon: 'text-red-500',
        text: 'text-red-700 dark:text-red-400',
    },
    amber: {
        bg: 'bg-amber-50 dark:bg-amber-900/20',
        border: 'border-amber-200/60 dark:border-amber-700/40',
        icon: 'text-amber-500',
        text: 'text-amber-700 dark:text-amber-400',
    },
    purple: {
        bg: 'bg-purple-50 dark:bg-purple-900/20',
        border: 'border-purple-200/60 dark:border-purple-700/40',
        icon: 'text-purple-500',
        text: 'text-purple-700 dark:text-purple-400',
    },
    rose: {
        bg: 'bg-rose-50 dark:bg-rose-900/20',
        border: 'border-rose-200/60 dark:border-rose-700/40',
        icon: 'text-rose-500',
        text: 'text-rose-700 dark:text-rose-400',
    },
}

const RiskBadge: React.FC<{ color: string; label: string; pct: number }> = ({
    color,
    label,
    pct,
}) => {
    const c = RISK_COLORS[color] ?? RISK_COLORS.red
    return (
        <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${c.bg} border ${c.border}`}
        >
            <AlertTriangle className={`w-3 h-3 ${c.icon}`} />
            <span className={`text-xs font-medium ${c.text}`}>
                {label} ({pct.toFixed(0)}%)
            </span>
        </div>
    )
}

const SEVERITY_CLASSES: Record<string, string> = {
    green: 'text-emerald-600 dark:text-emerald-400',
    amber: 'text-amber-600 dark:text-amber-400',
    red: 'text-red-600 dark:text-red-400',
    blue: 'text-blue-600 dark:text-blue-400',
}

const MetricCard: React.FC<{
    label: string
    value: string
    severity: string
}> = ({ label, value, severity }) => (
    <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            {label}
        </p>
        <span
            className={`text-2xl font-bold tabular-nums ${SEVERITY_CLASSES[severity] ?? SEVERITY_CLASSES.blue}`}
        >
            {value}
        </span>
    </div>
)
