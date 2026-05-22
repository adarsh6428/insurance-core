/**
 * UWClaimsSubTab — Merged claims tab for UW Review.
 *
 * Redesigned layout:
 *  Upload Status Bar (slim)
 *  Risk Summary Banner
 *  Hero KPIs (4 cards)
 *  Quick Stats Row
 *  Section Nav (sticky pills)
 *  Section: Overview (Trend + Actuarial)
 *  Section: Risk & Medical (Risk Indicators + Demographics + Age Band + Medical)
 *  Section: Financial (Financial Overview + Severity + Cost Control)
 *  Section: Detailed Data (Filters + Export + Large Claims)
 */
import React, { useState, useCallback } from 'react'
import {
    Upload,
    FileSpreadsheet,
    CheckCircle,
    Wand2,
    Loader2,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Tooltip } from '@/components/ui/Tooltip'
import { SectionLoader } from '@/components/ui/loading'
import { saveQuotationAttribute } from '../services/ghiQuotationService'
import { mapActuarialToFormFields } from '../services/ghiClaimsAnalyticsService'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { useClaimsAnalytics } from '../ClaimsAnalytics/hooks/useClaimsAnalytics'
import { ClaimsRiskSummary } from '../ClaimsAnalytics/components/ClaimsRiskSummary'
import { ClaimsKPIRow } from '../ClaimsAnalytics/components/ClaimsKPIRow'
import { ClaimsQuickStats } from '../ClaimsAnalytics/components/ClaimsQuickStats'
import { ClaimsSectionNav } from '../ClaimsAnalytics/components/ClaimsSectionNav'
import { ActuarialMetricsPanel } from '../ClaimsAnalytics/components/ActuarialMetricsPanel'
import { TrendLineChart } from '../ClaimsAnalytics/components/charts/TrendLineChart'
import { SeverityDistributionChart } from '../ClaimsAnalytics/components/SeverityDistributionChart'
import { CostControlPanel } from '../ClaimsAnalytics/components/CostControlPanel'
import { ClaimsDemographicsGrid } from '../ClaimsAnalytics/components/ClaimsDemographicsGrid'
import { ClaimsMedicalInsights } from '../ClaimsAnalytics/components/ClaimsMedicalInsights'
import { ClaimsFinancialOverview } from '../ClaimsAnalytics/components/ClaimsFinancialOverview'
import { ClaimsRiskIndicators } from '../ClaimsAnalytics/components/ClaimsRiskIndicators'
import { ClaimsLargeClaimsTable } from '../ClaimsAnalytics/components/ClaimsLargeClaimsTable'
import { HRFilterBar } from './ClaimsFilterBar'
import { HRExportButton } from './ClaimsExportButton'
import { VerticalBarChart } from '../components/charts/VerticalBarChart'
import { assignColors, formatCurrencyShort } from '../utils/chartUtils'
import { ClaimsUploadDrawer } from '../ClaimsDataUpload/components/ClaimsUploadDrawer'
import type {
    TransformedClaimsRecord,
    IClaimsUploadSummary,
} from '../types/ghiClaimsUpload.types'

// ============================================================================
// Types
// ============================================================================

interface UWClaimsSubTabProps {
    groupId: string
}

// ============================================================================
// Component
// ============================================================================

export const UWClaimsSubTab: React.FC<UWClaimsSubTabProps> = ({ groupId }) => {
    const { t } = useTranslation()
    const [reloadTrigger, setReloadTrigger] = useState(0)
    const [isClaimsDrawerOpen, setIsClaimsDrawerOpen] = useState(false)
    const [claimsDrawerMode, setClaimsDrawerMode] = useState<'upload' | 'view'>(
        'upload'
    )
    const [autoPopFieldCount, setAutoPopFieldCount] = useState(0)
    const [isGenerating, setIsGenerating] = useState(false)

    const {
        analytics,
        filteredAnalytics,
        riskSummary,
        filters,
        setFilters,
        filterOptions,
        isLoading,
        claimsData,
    } = useClaimsAnalytics(groupId, reloadTrigger)

    const displayResult = filteredAnalytics ?? analytics
    const displayBase = displayResult?.base ?? null
    const hasClaimsData = claimsData.length > 0

    // --- Handlers ---

    const handleClaimsDataReceived = useCallback(
        (
            _uploadedClaims: TransformedClaimsRecord[],
            _summary: IClaimsUploadSummary
        ) => {
            setReloadTrigger((prev) => prev + 1)
            setAutoPopFieldCount(0)
            setIsClaimsDrawerOpen(false)
            toast.success('Claims data uploaded successfully.')
        },
        []
    )

    const handleRemoveComplete = useCallback(() => {
        setReloadTrigger((prev) => prev + 1)
        setAutoPopFieldCount(0)
        setIsClaimsDrawerOpen(false)
    }, [])

    const handleGeneratePreviousPolicy = useCallback(async () => {
        if (!analytics?.actuarial) return
        setIsGenerating(true)
        try {
            const formFields = mapActuarialToFormFields(analytics.actuarial)
            const fieldCount = Object.keys(formFields).length
            await saveQuotationAttribute(
                groupId,
                [
                    {
                        attributetype: 'PREVIOUSPOLICYSECTION',
                        data: formFields as Record<string, unknown>,
                    },
                ],
                false
            )
            setAutoPopFieldCount(fieldCount)
            toast.success(
                `${fieldCount} Previous Policy fields updated from claims data.`
            )
        } catch (err) {
            logger.warn(
                'UWClaimsSubTab',
                'Generate previous policy failed',
                err
            )
            toast.error('Failed to generate previous policy fields.')
        } finally {
            setIsGenerating(false)
        }
    }, [groupId, analytics])

    // --- Render ---

    if (isLoading) {
        return <SectionLoader size="md" padding="lg" />
    }

    return (
        <div className="space-y-5">
            {/* Upload Status Bar (slim) */}
            <UploadStatusBar
                hasClaimsData={hasClaimsData}
                claimsCount={claimsData.length}
                autoPopFieldCount={autoPopFieldCount}
                isGenerating={isGenerating}
                hasActuarial={!!analytics?.actuarial}
                onUploadClick={() => {
                    setClaimsDrawerMode('upload')
                    setIsClaimsDrawerOpen(true)
                }}
                onViewClick={() => {
                    setClaimsDrawerMode('view')
                    setIsClaimsDrawerOpen(true)
                }}
                onGenerateClick={handleGeneratePreviousPolicy}
                t={t}
            />

            {/* Dashboard — only when claims data exists */}
            {displayBase && displayBase.totalClaims > 0 && (
                <>
                    {/* Risk Summary Banner */}
                    {riskSummary && <ClaimsRiskSummary summary={riskSummary} />}

                    {/* Hero KPIs (4 cards) */}
                    <ClaimsKPIRow
                        analytics={displayBase}
                        costControl={displayResult?.costControl ?? null}
                    />

                    {/* Quick Stats Row */}
                    <ClaimsQuickStats
                        analytics={displayBase}
                        costControl={displayResult?.costControl ?? null}
                        financials={displayResult?.financials ?? null}
                    />

                    {/* Section Nav (sticky) */}
                    <ClaimsSectionNav />

                    {/* Section: Overview */}
                    <div
                        id="claims-overview"
                        className="scroll-mt-14 space-y-5"
                    >
                        {displayResult?.monthlyTrend &&
                            displayResult.monthlyTrend.length > 0 && (
                                <TrendLineChart
                                    data={displayResult.monthlyTrend}
                                />
                            )}
                        {displayResult?.actuarial && (
                            <ActuarialMetricsPanel
                                metrics={displayResult.actuarial}
                            />
                        )}
                    </div>

                    {/* Section: Risk & Medical */}
                    <div
                        id="claims-risk-medical"
                        className="scroll-mt-14 space-y-5"
                    >
                        {displayResult?.riskIndicators && (
                            <ClaimsRiskIndicators
                                riskIndicators={displayResult.riskIndicators}
                                totalClaims={displayBase.totalClaims}
                            />
                        )}

                        <ClaimsDemographicsGrid
                            claimsByRelationship={
                                displayBase.claimsByRelationship
                            }
                            claimsByType={displayBase.claimsByType}
                            claimsByGender={displayBase.claimsByGender}
                            claimsByStatus={displayBase.claimsByStatus}
                        />

                        {/* Age Band Distribution */}
                        {displayBase.claimsByAgeBand.length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                                <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {t(
                                        'ghi.claimsAnalytics.ageBandDistribution',
                                        'Age Band Distribution'
                                    )}
                                </h3>
                                <VerticalBarChart
                                    data={assignColors(
                                        displayBase.claimsByAgeBand
                                    )}
                                    height={280}
                                    valueFormatter={formatCurrencyShort}
                                />
                            </div>
                        )}

                        <ClaimsMedicalInsights
                            claimsByDiagnosis={displayBase.claimsByDiagnosis}
                            claimsByHospital={displayBase.claimsByHospital}
                            claimsByRoomType={displayBase.claimsByRoomType}
                        />
                    </div>

                    {/* Section: Financial */}
                    <div
                        id="claims-financial"
                        className="scroll-mt-14 space-y-5"
                    >
                        {displayResult?.financials && (
                            <ClaimsFinancialOverview
                                financials={displayResult.financials}
                            />
                        )}

                        {displayResult?.severityDistribution && (
                            <SeverityDistributionChart
                                data={displayResult.severityDistribution}
                            />
                        )}

                        {displayResult?.costControl &&
                            displayResult?.repeatClaimants && (
                                <CostControlPanel
                                    costControl={displayResult.costControl}
                                    repeatClaimants={
                                        displayResult.repeatClaimants
                                    }
                                />
                            )}
                    </div>

                    {/* Section: Detailed Data */}
                    <div
                        id="claims-detailed-data"
                        className="scroll-mt-14 space-y-5"
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex-1">
                                <HRFilterBar
                                    filters={filters}
                                    filterOptions={filterOptions}
                                    onFilterChange={setFilters}
                                />
                            </div>
                            <HRExportButton claimsData={claimsData} />
                        </div>

                        {displayResult?.largeClaims &&
                            displayResult.largeClaims.length > 0 && (
                                <ClaimsLargeClaimsTable
                                    claims={displayResult.largeClaims}
                                />
                            )}
                    </div>
                </>
            )}

            <ClaimsUploadDrawer
                isOpen={isClaimsDrawerOpen}
                onClose={() => setIsClaimsDrawerOpen(false)}
                groupId={groupId}
                mode={claimsDrawerMode}
                onSaveComplete={handleClaimsDataReceived}
                onRemoveComplete={handleRemoveComplete}
            />
        </div>
    )
}

// ============================================================================
// Upload Status Bar sub-component (slim design)
// ============================================================================

const UploadStatusBar: React.FC<{
    hasClaimsData: boolean
    claimsCount: number
    autoPopFieldCount: number
    isGenerating: boolean
    hasActuarial: boolean
    onUploadClick: () => void
    onViewClick: () => void
    onGenerateClick: () => void
    t: (key: string, fallback: string) => string
}> = ({
    hasClaimsData,
    claimsCount,
    autoPopFieldCount,
    isGenerating,
    hasActuarial,
    onUploadClick,
    onViewClick,
    onGenerateClick,
    t,
}) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                    <FileSpreadsheet className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                    <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {t('ghi.uw.claimsData', 'Claims Data')}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.uw.claimsDataDescription',
                            'Upload insurer claims dump for auto-analysis'
                        )}
                    </p>
                </div>
            </div>
            {hasClaimsData && (
                <div className="flex items-center gap-1.5">
                    <Badge variant="success" size="xs">
                        {claimsCount} claims
                    </Badge>
                    <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
                    <Tooltip
                        content={t(
                            'ghi.claimsUpload.viewClaimsData',
                            'View Claims'
                        )}
                    >
                        <IconButton
                            icon={<FileSpreadsheet />}
                            variant="ghost"
                            size="xs"
                            onClick={onViewClick}
                            aria-label={t(
                                'ghi.claimsUpload.viewClaimsData',
                                'View Claims'
                            )}
                        />
                    </Tooltip>
                    <Tooltip content={t('ghi.uw.reUpload', 'Re-upload')}>
                        <IconButton
                            icon={<Upload />}
                            variant="ghost"
                            size="xs"
                            onClick={onUploadClick}
                            aria-label={t('ghi.uw.reUpload', 'Re-upload')}
                        />
                    </Tooltip>
                    {hasActuarial && (
                        <Tooltip
                            content={
                                isGenerating
                                    ? t(
                                          'ghi.uw.generatingFields',
                                          'Generating...'
                                      )
                                    : t(
                                          'ghi.uw.generatePrevPolicyBtn',
                                          'Generate Previous Policy Fields'
                                      )
                            }
                        >
                            <IconButton
                                icon={
                                    isGenerating ? (
                                        <Loader2 className="animate-spin" />
                                    ) : (
                                        <Wand2 />
                                    )
                                }
                                variant="outline"
                                size="xs"
                                onClick={onGenerateClick}
                                disabled={isGenerating}
                                aria-label={t(
                                    'ghi.uw.generatePrevPolicyBtn',
                                    'Generate Previous Policy Fields'
                                )}
                            />
                        </Tooltip>
                    )}
                </div>
            )}
        </div>

        {!hasClaimsData && (
            <div className="flex flex-col items-center py-6 text-center border-t border-slate-100 dark:border-slate-700 mt-3">
                <Upload className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                    {t(
                        'ghi.uw.uploadClaimsHint',
                        'Upload claims data to auto-populate actuarial fields'
                    )}
                </p>
                <Button variant="primary" size="sm" onClick={onUploadClick}>
                    {t('ghi.uw.uploadClaimsBtn', 'Upload Claims Data')}
                </Button>
            </div>
        )}

        {hasClaimsData && autoPopFieldCount > 0 && (
            <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950 rounded-lg p-2.5 mt-3">
                <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    {autoPopFieldCount} Previous Policy fields auto-updated from
                    claims data
                </p>
            </div>
        )}
    </div>
)
