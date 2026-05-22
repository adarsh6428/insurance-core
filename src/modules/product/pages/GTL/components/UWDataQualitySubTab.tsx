/**
 * UWDataQualitySubTab -- Data Quality sub-tab in GTL UW Review.
 *
 * Loads MEMBERDATA + CLAIMSDATA, normalizes keys to UPPERCASE,
 * computes DQ metrics using gtlDataQualityService, and renders
 * a dual-panel dashboard (member + claims).
 *
 * Wrapped with ProductConfigProvider since it may render outside
 * a plan context (group-level tab).
 */
import { Download, Loader2 } from 'lucide-react'
import React, { useEffect, useMemo, useState, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import { exportToExcel } from '@/utils/exportUtils'
import type { ExportColumn } from '@/utils/exportUtils'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { GTL_ATTRIBUTE_TYPES, GTL_PRODUCT } from '../constants/gtl'
import { GTL_CLAIMS_DATA_KEYWORDS } from '../constants/gtlClaims'
import { GTL_MEMBER_DATA_KEYWORDS } from '../constants/gtlMembers'
import { GTLDataQualityDashboard } from '../DataQuality/components/GTLDataQualityDashboard'
import { useGTLQuotationAttribute } from '../hooks/queries/useGTLQueries'
import { buildDemoClaimsExperience } from '../services/demoData/claimsExperienceDemoData'
import { buildDemoMemberData } from '../services/demoData/memberDemoData'
import { computeDataQualitySummary } from '../services/gtlDataQualityService'
import type { IDQKeywordInfo } from '../services/gtlDataQualityService'
import { useGTLDemoStore } from '../store/gtlDemoStore'
import type { IGTLClaimsExperienceDetail } from '../types/gtl.types'

// =============================================================================
// Types
// =============================================================================

interface IUWDataQualitySubTabProps {
    groupId: string
    productId: number
}

// =============================================================================
// Normalizers
// =============================================================================

const MEMBER_KEY_MAP: Record<string, string> = {
    employeeId: 'EMPLOYEEID',
    insuredName: 'INSUREDNAME',
    insuredDOB: 'INSUREDDOB',
    age: 'AGE',
    gender: 'GENDER',
    designation: 'DESIGNATION',
    salary: 'SALARY',
    occupationClass: 'OCCUPATIONCLASS',
    sumAssured: 'SUMASSURED',
}

/** Map camelCase demo member keys to UPPERCASE keywords */
function normalizeMemberDataForDQ(
    records: Record<string, unknown>[]
): Record<string, string | number>[] {
    return records.map((r) => {
        const out: Record<string, string | number> = {}
        for (const [camel, upper] of Object.entries(MEMBER_KEY_MAP)) {
            const val = r[camel]
            if (val !== undefined && val !== null)
                out[upper] = val as string | number
        }
        return out
    })
}

/** Map IGTLClaimsExperienceDetail to uppercase-keyed records */
function normalizeClaimsDataForDQ(
    details: IGTLClaimsExperienceDetail[]
): Record<string, string | number>[] {
    return details.map((d) => ({
        CLAIMNO: d.claimId,
        CLAIMYEAR: d.policyYear,
        AGE: d.memberAge,
        GENDER:
            d.gender === 'M' ? 'MALE' : d.gender === 'F' ? 'FEMALE' : d.gender,
        OCCUPATIONCLASS: d.occupationClass,
        CAUSEOFDEATH: d.causeOfDeath,
        DATEOFDEATH: d.dateOfDeath,
        CLAIMINTIMATIONDATE: d.dateOfIntimation,
        ...(d.dateOfSettlement
            ? { CLAIMSETTLEMENTDATE: d.dateOfSettlement }
            : {}),
        CLAIMAMOUNT: d.claimAmount,
        CLAIMSTATUS: d.status,
    }))
}

/** Check if first record has camelCase member keys */
function hasCamelCaseKeys(records: Record<string, unknown>[]): boolean {
    if (records.length === 0) return false
    const firstRecord = records[0]
    return Object.keys(MEMBER_KEY_MAP).some((k) => k in firstRecord)
}

const humanize = (str: string): string =>
    str
        .replace(/([a-z\d])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ')

// =============================================================================
// Inner Content
// =============================================================================

const DataQualityContent: React.FC<IUWDataQualitySubTabProps> = ({
    groupId,
    productId,
}) => {
    const { t } = useTranslation()
    const { config, loadConfig, loading: configLoading } = useProductConfig()
    const { isDemoMode } = useGTLDemoStore()

    useEffect(() => {
        loadConfig(productId, GTL_PRODUCT.LOB, GTL_PRODUCT.SUBLOB)
    }, [productId, loadConfig])

    // Fetch member data
    const { data: memberAttrData, isLoading: isLoadingMember } =
        useGTLQuotationAttribute(groupId, [GTL_ATTRIBUTE_TYPES.MEMBER_DATA])

    // Fetch claims data
    const { data: claimsAttrData, isLoading: isLoadingClaims } =
        useGTLQuotationAttribute(groupId, [GTL_ATTRIBUTE_TYPES.CLAIMS_DATA])

    // ---------------------------------------------------------------------------
    // Normalize member data
    // ---------------------------------------------------------------------------
    const memberData: Record<string, string | number>[] = useMemo(() => {
        // Try API data first
        if (memberAttrData && Array.isArray(memberAttrData)) {
            const attr = memberAttrData.find(
                (a: { attributetype: string; data: Record<string, unknown> }) =>
                    a.attributetype === GTL_ATTRIBUTE_TYPES.MEMBER_DATA
            )
            const raw = attr?.data?.MEMBERDATA
            if (Array.isArray(raw) && raw.length > 0) {
                // If records have camelCase keys, normalize them
                if (hasCamelCaseKeys(raw)) {
                    return normalizeMemberDataForDQ(raw)
                }
                return raw as Record<string, string | number>[]
            }
        }

        // Demo fallback
        if (isDemoMode) {
            const demoMembers = buildDemoMemberData(50)
            return normalizeMemberDataForDQ(
                demoMembers as unknown as Record<string, unknown>[]
            )
        }

        return []
    }, [memberAttrData, isDemoMode])

    // ---------------------------------------------------------------------------
    // Normalize claims data
    // ---------------------------------------------------------------------------
    const claimsData: Record<string, string | number>[] = useMemo(() => {
        // Try API data first
        if (claimsAttrData && Array.isArray(claimsAttrData)) {
            const attr = claimsAttrData.find(
                (a: { attributetype: string; data: Record<string, unknown> }) =>
                    a.attributetype === GTL_ATTRIBUTE_TYPES.CLAIMS_DATA
            )
            const raw = attr?.data?.CLAIMSDATA
            if (Array.isArray(raw) && raw.length > 0) {
                return raw as Record<string, string | number>[]
            }
        }

        // Demo fallback
        if (isDemoMode) {
            const demoClaimsExp = buildDemoClaimsExperience()
            return normalizeClaimsDataForDQ(demoClaimsExp.details)
        }

        return []
    }, [claimsAttrData, isDemoMode])

    // ---------------------------------------------------------------------------
    // Build keyword metadata
    // ---------------------------------------------------------------------------
    const memberKeywords: IDQKeywordInfo[] = useMemo(() => {
        // Try ProductConfig keywords first
        if (config) {
            const fromConfig = config.keywords.filter(
                (k) => k.keywordsection === 'MEMBERDATA'
            )
            if (fromConfig.length > 0) {
                return fromConfig.map((k) => ({
                    keyword: k.keyword,
                    caption: k.keywordcaption || humanize(k.keyword),
                    type: k.keywordtype || 'String',
                    isMandatory: k.ismandatory,
                }))
            }
        }

        // Fallback to hardcoded member keywords (like claims does)
        return GTL_MEMBER_DATA_KEYWORDS.map((k) => ({
            keyword: k.keyword,
            caption: k.caption,
            type: k.type,
            isMandatory: k.isMandatory,
            options: k.options?.map((o) => ({
                value: o.value,
                display: o.display,
            })),
        }))
    }, [config])

    const claimsKeywords: IDQKeywordInfo[] = useMemo(
        () =>
            GTL_CLAIMS_DATA_KEYWORDS.map((k) => ({
                keyword: k.keyword,
                caption: k.caption,
                type: k.type,
                isMandatory: k.isMandatory,
                options: k.options?.map((o) => ({
                    value: o.value,
                    display: o.display,
                })),
            })),
        []
    )

    // ---------------------------------------------------------------------------
    // Export handlers
    // ---------------------------------------------------------------------------
    const [isExportingDQ, setIsExportingDQ] = useState(false)
    const [isExportingMembers, setIsExportingMembers] = useState(false)

    const handleExportDQReport = useCallback(async () => {
        setIsExportingDQ(true)
        try {
            const memberSummary = computeDataQualitySummary(
                memberData,
                memberKeywords
            )
            const claimsSummary = computeDataQualitySummary(
                claimsData,
                claimsKeywords
            )

            const allStats = [
                ...memberSummary.fieldStats.map((s) => ({
                    ...s,
                    dataType: 'Member',
                })),
                ...claimsSummary.fieldStats.map((s) => ({
                    ...s,
                    dataType: 'Claims',
                })),
            ]

            const columns: ExportColumn<(typeof allStats)[number]>[] = [
                { key: 'dataType', header: 'Data Type', width: 12 },
                { key: 'caption', header: 'Field Name', width: 25 },
                { key: 'fillRate', header: 'Fill Rate %', width: 12 },
                { key: 'uniqueCount', header: 'Unique Values', width: 14 },
                {
                    key: 'acceptabilityRate',
                    header: 'Acceptability %',
                    width: 14,
                },
                { key: 'score', header: 'Score', width: 10 },
                { key: 'scoreLabel', header: 'Rating', width: 12 },
            ]

            await exportToExcel({
                filename: 'GTL_DQ_Report',
                columns,
                data: allStats,
                sheetName: 'Data Quality',
            })
            toast.success('DQ report exported successfully')
        } catch (err) {
            logger.error(
                'UWDataQualitySubTab',
                'Failed to export DQ report',
                err
            )
            toast.error('Failed to export DQ report')
        } finally {
            setIsExportingDQ(false)
        }
    }, [memberData, memberKeywords, claimsData, claimsKeywords])

    const handleExportMembers = useCallback(async () => {
        setIsExportingMembers(true)
        try {
            const columns: ExportColumn<Record<string, string | number>>[] = [
                { key: 'EMPLOYEEID', header: 'Employee ID', width: 15 },
                { key: 'INSUREDNAME', header: 'Member Name', width: 25 },
                { key: 'INSUREDDOB', header: 'DOB', width: 14 },
                { key: 'AGE', header: 'Age', width: 8 },
                { key: 'GENDER', header: 'Gender', width: 10 },
                { key: 'DESIGNATION', header: 'Designation', width: 20 },
                { key: 'SALARY', header: 'Salary', width: 15 },
                {
                    key: 'OCCUPATIONCLASS',
                    header: 'Occupation Class',
                    width: 18,
                },
                { key: 'SUMASSURED', header: 'Sum Assured', width: 15 },
            ]

            await exportToExcel({
                filename: 'GTL_Member_Data',
                columns,
                data: memberData,
                sheetName: 'Member Data',
            })
            toast.success('Member data exported successfully')
        } catch (err) {
            logger.error(
                'UWDataQualitySubTab',
                'Failed to export member data',
                err
            )
            toast.error('Failed to export member data')
        } finally {
            setIsExportingMembers(false)
        }
    }, [memberData])

    // ---------------------------------------------------------------------------
    // Loading state
    // ---------------------------------------------------------------------------
    if (isLoadingMember || isLoadingClaims || configLoading) {
        return <SectionLoader size="md" padding="lg" />
    }

    // ---------------------------------------------------------------------------
    // Render
    // ---------------------------------------------------------------------------
    return (
        <div className="space-y-5">
            {/* Export Buttons */}
            <div className="flex items-center justify-end gap-2">
                <Button
                    size="sm"
                    variant="outline"
                    onClick={handleExportDQReport}
                    disabled={
                        isExportingDQ ||
                        (memberData.length === 0 && claimsData.length === 0)
                    }
                >
                    {isExportingDQ ? (
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    ) : (
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    {t('gtl.uw.exportDQReport', 'Export DQ Report')}
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={handleExportMembers}
                    disabled={isExportingMembers || memberData.length === 0}
                >
                    {isExportingMembers ? (
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    ) : (
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    {t('gtl.uw.exportMemberData', 'Export Member Data')}
                </Button>
            </div>

            {/* Dual-Panel Dashboard */}
            <GTLDataQualityDashboard
                memberData={memberData}
                memberKeywords={memberKeywords}
                claimsData={claimsData}
                claimsKeywords={claimsKeywords}
            />
        </div>
    )
}

// =============================================================================
// Component
// =============================================================================

export const UWDataQualitySubTab: React.FC<IUWDataQualitySubTabProps> = (
    props
) => (
    <ProductConfigProvider>
        <DataQualityContent {...props} />
    </ProductConfigProvider>
)
