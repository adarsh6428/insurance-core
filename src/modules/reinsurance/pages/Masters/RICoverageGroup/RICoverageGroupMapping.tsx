/**
 * RICoverageGroupMapping - Full page for mapping coverages to a RI Coverage Group
 *
 * Layout:
 *  - Page header with back button, group info, stats, Save/Cancel
 *  - Top card: search + available (unmapped) coverages → click Include to add
 *  - Bottom card: mapped coverages table with SI Inclusion, PML %, Remove button
 */
import { useState, useEffect } from 'react'
import { useParams, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
    ArrowLeft,
    Plus,
    X,
    Save,
    Shield,
    Search,
    Layers,
    PanelLeft,
    Columns,
    Filter,
    Settings2,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button, SectionLoader } from '@/components/ui'
import { SearchableSelect } from '@/components/ui/form-inputs/SearchableSelect'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { useGoBack } from '@/hooks'
import type { RICoverageGroupItem } from '@/services/reinsurance'
import {
    keywordService,
    keywordValueService,
} from '@/services/reinsurance/mockService'
import type {
    ConditionComparer,
    LogicalOperator,
    ConditionItem,
    ConditionGroup,
    GroupedConditions,
} from '@/types/reinsurance/masters.types'
import { clsx } from 'clsx'

// ============================================================================
// Types
// ============================================================================

interface CoverageRow {
    coverageCode: string
    coverageName: string
    isIncluded: boolean
    siInclusion: 'INCL' | 'EXCL'
    originallyMapped: boolean
    groupedConditions: GroupedConditions | null
}

interface CoverageGroupMapping {
    coveragecode: string
    coveragename?: string
    siinclusion?: 'INCL' | 'EXCL'
    metadata?: string | null
}

const COMPARER_OPTIONS: { value: ConditionComparer; label: string }[] = [
    { value: 'IN', label: 'IN' },
    { value: 'NOTIN', label: 'NOT IN' },
    { value: 'EQ', label: 'EQUALS' },
    { value: 'NEQ', label: 'NOT EQUALS' },
    { value: 'GT', label: '>' },
    { value: 'LT', label: '<' },
    { value: 'GTEQ', label: '>=' },
    { value: 'LTEQ', label: '<=' },
]

/** Parse metadata JSON into GroupedConditions */
function parseGroupedConditions(
    metadata?: string | null
): GroupedConditions | null {
    if (!metadata) return null
    try {
        const parsed = JSON.parse(metadata)
        // Grouped format: { conditions: [ { conditions: [...], logicalOperator } ], logicalOperator }
        if (parsed.conditions?.length > 0 && parsed.conditions[0]?.conditions) {
            return parsed as GroupedConditions
        }
        // Legacy includeconditions format → convert
        if (parsed.includeconditions?.length > 0) {
            const items: ConditionItem[] = parsed.includeconditions.map(
                (c: {
                    keyword?: string
                    attribute?: string
                    operator?: string
                    comparer?: string
                    values?: string | string[]
                }) => ({
                    attribute: c.attribute ?? c.keyword ?? '',
                    comparer: (c.comparer ??
                        c.operator ??
                        'IN') as ConditionComparer,
                    values: Array.isArray(c.values)
                        ? c.values.join(', ')
                        : (c.values ?? ''),
                })
            )
            return {
                conditions: [
                    {
                        conditions: items,
                        logicalOperator: (parsed.conditionlogic ??
                            'AND') as LogicalOperator,
                    },
                ],
                logicalOperator: 'AND',
            }
        }
        // Legacy single includecondition format → convert
        if (parsed.includecondition) {
            const c = parsed.includecondition
            const item: ConditionItem = {
                attribute: c.attribute ?? c.keyword ?? '',
                comparer: (c.comparer ??
                    c.operator ??
                    'IN') as ConditionComparer,
                values: Array.isArray(c.values)
                    ? c.values.join(', ')
                    : (c.values ?? ''),
            }
            return {
                conditions: [{ conditions: [item], logicalOperator: 'AND' }],
                logicalOperator: 'AND',
            }
        }
        return null
    } catch {
        return null
    }
}

/** Build metadata JSON from GroupedConditions */
function buildMetadataJson(state: GroupedConditions | null): string | null {
    if (!state) return null
    const validGroups = state.conditions
        .map((g) => ({
            ...g,
            conditions: g.conditions.filter(
                (c) => c.attribute && c.values.trim()
            ),
        }))
        .filter((g) => g.conditions.length > 0)
    if (validGroups.length === 0) return null
    return JSON.stringify({
        conditions: validGroups,
        logicalOperator: state.logicalOperator,
    })
}

/** Check if GroupedConditions has any valid conditions */
function hasValidConditions(state: GroupedConditions | null): boolean {
    if (!state) return false
    return state.conditions.some((g) =>
        g.conditions.some((c) => c.attribute && c.values.trim())
    )
}

/** Summarize conditions for tooltip */
function summarizeConditions(state: GroupedConditions): string {
    const groupParts = state.conditions
        .map((g) => {
            const conds = g.conditions
                .filter((c) => c.attribute && c.values.trim())
                .map((c) => `${c.attribute} ${c.comparer} [${c.values}]`)
            return conds.length > 1
                ? `(${conds.join(` ${g.logicalOperator} `)})`
                : conds[0]
        })
        .filter(Boolean)
    return groupParts.join(` ${state.logicalOperator} `)
}

const EMPTY_CONDITION: ConditionItem = {
    attribute: '',
    comparer: 'IN',
    values: '',
}
const EMPTY_GROUP: ConditionGroup = {
    conditions: [{ ...EMPTY_CONDITION }],
    logicalOperator: 'AND',
}

// ============================================================================
// Component
// ============================================================================

export function RICoverageGroupMapping() {
    const { code } = useParams<{ code: string }>()
    const location = useLocation()
    const queryClient = useQueryClient()
    const goBack = useGoBack('/reinsurance/masters/ri-coverage-group')
    const { t } = useTranslation()

    const group =
        (location.state as { group?: RICoverageGroupItem } | null)?.group ??
        null

    const [allCoverages, setAllCoverages] = useState<CoverageRow[]>([])
    const [searchTerm, setSearchTerm] = useState('')
    const [mappedSearchTerm, setMappedSearchTerm] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [twoPane, setTwoPane] = useState(false)
    const [conditionModalCode, setConditionModalCode] = useState<string | null>(
        null
    )
    const [conditionValueInput, setConditionValueInput] = useState('')
    const [keywords, setKeywords] = useState<
        { value: string; label: string; type: string }[]
    >([])
    const [keywordValuesMap, setKeywordValuesMap] = useState<
        Map<string, { value: string; label: string }[]>
    >(new Map())
    const [keywordTypesMap, setKeywordTypesMap] = useState<Map<string, string>>(
        new Map()
    )
    const [loadingKeywords, setLoadingKeywords] = useState(false)

    useEffect(() => {
        if (code && group) {
            loadData()
        }
    }, [code])

    // Fetch keywords when condition modal opens
    useEffect(() => {
        if (conditionModalCode && keywords.length === 0) {
            fetchKeywords()
        }
    }, [conditionModalCode])

    // Pre-fetch keyword values for existing List-type attributes when modal opens
    useEffect(() => {
        if (conditionModalCode && keywordTypesMap.size > 0) {
            const modalCoverage = allCoverages.find(
                (c) => c.coverageCode === conditionModalCode
            )
            if (modalCoverage?.groupedConditions) {
                modalCoverage.groupedConditions.conditions.forEach((group) => {
                    group.conditions.forEach((cond) => {
                        if (cond.attribute) {
                            fetchKeywordValues(cond.attribute)
                        }
                    })
                })
            }
        }
    }, [conditionModalCode, keywordTypesMap.size])

    const fetchKeywords = async () => {
        if (!group) return

        setLoadingKeywords(true)
        try {
            const options = await keywordService.getMaster({
                lob: group.lineOfBusiness,
                transactioncode: 'ISSU',
            })
            setKeywords(options)

            // Build keyword types map for quick lookup
            const typesMap = new Map<string, string>()
            options.forEach((kw) => typesMap.set(kw.value, kw.type))
            setKeywordTypesMap(typesMap)
        } catch (err) {
            console.error('Failed to fetch keywords:', err)
        } finally {
            setLoadingKeywords(false)
        }
    }

    const fetchKeywordValues = async (keywordCode: string) => {
        if (!group || !keywordCode) return

        // Only fetch values for "List" type keywords
        const keywordType = keywordTypesMap.get(keywordCode)
        if (keywordType !== 'List') return

        // Check if already fetched
        if (keywordValuesMap.has(keywordCode)) return

        try {
            const options = await keywordValueService.getValues({
                lob: group.lineOfBusiness,
                transactioncode: 'ISSU',
                keyword: keywordCode,
            })
            setKeywordValuesMap((prev) =>
                new Map(prev).set(keywordCode, options)
            )
        } catch (err) {
            console.error('Failed to fetch keyword values:', err)
        }
    }

    const loadData = async () => {
        if (!code || !group) return

        setIsLoading(true)
        setError(null)

        try {
            const { regcode, companycode } = getSelectedConfig()

            const [coverageResponse, mappingResponse] = await Promise.all([
                apiClient.post(
                    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_MASTER,
                    {
                        lob: group.lineOfBusiness,
                        companycode,
                        regcode,
                    }
                ),
                apiClient.post(
                    API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP_MAPPING,
                    {
                        coveragegroupcode: code,
                        regcode,
                        companycode,
                    }
                ),
            ])

            // Build coverage name map from master (code -> name)
            const coverageNameMap = new Map<string, string>()
            const uniqueCoverages = new Map<
                string,
                { coverageCode: string; coverageName: string }
            >()
            if (coverageResponse.data?.statusCode === 200) {
                const coverageData = coverageResponse.data.response || []
                coverageData.forEach((item: Record<string, unknown>) => {
                    const coverageCode = item.coveragecode as string
                    const coverageName =
                        (item.coveragename as string) ||
                        (item.coveragedescription as string) ||
                        coverageCode
                    if (coverageCode) {
                        // Store in name map for lookups
                        coverageNameMap.set(
                            coverageCode.toUpperCase(),
                            coverageName
                        )
                        if (!uniqueCoverages.has(coverageCode)) {
                            uniqueCoverages.set(coverageCode, {
                                coverageCode,
                                coverageName,
                            })
                        }
                    }
                })
            }

            // Build existing mappings map
            const mappedMap = new Map<string, CoverageGroupMapping>()
            if (mappingResponse.data?.statusCode === 200) {
                const mappingData = mappingResponse.data.response || []
                mappingData.forEach((item: CoverageGroupMapping) => {
                    mappedMap.set(item.coveragecode, item)
                })
            }

            // Merge: mapped rows first, then unmapped
            const rows: CoverageRow[] = []

            // Helper to get coverage name from master data
            const getCoverageName = (code: string): string => {
                return (
                    coverageNameMap.get(code.toUpperCase()) ||
                    uniqueCoverages.get(code)?.coverageName ||
                    code
                )
            }

            mappedMap.forEach((mapping, coverageCode) => {
                rows.push({
                    coverageCode,
                    // Always prefer coverage name from master data
                    coverageName: getCoverageName(coverageCode),
                    isIncluded: true,
                    siInclusion:
                        mapping.siinclusion === 'Y'
                            ? 'INCL'
                            : mapping.siinclusion === 'N'
                              ? 'EXCL'
                              : (mapping.siinclusion as 'INCL' | 'EXCL') ||
                                'INCL',
                    originallyMapped: true,
                    groupedConditions: parseGroupedConditions(mapping.metadata),
                })
            })

            uniqueCoverages.forEach((cov, coverageCode) => {
                if (!mappedMap.has(coverageCode)) {
                    rows.push({
                        coverageCode,
                        coverageName: getCoverageName(coverageCode),
                        isIncluded: false,
                        siInclusion: 'INCL',
                        originallyMapped: false,
                        groupedConditions: null,
                    })
                }
            })

            setAllCoverages(rows)
        } catch {
            setError(t('common.error.load', 'Failed to load data'))
        } finally {
            setIsLoading(false)
        }
    }

    const includeCoverage = (coverageCode: string) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === coverageCode ? { ...c, isIncluded: true } : c
            )
        )
    }

    const removeCoverage = (coverageCode: string) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === coverageCode
                    ? { ...c, isIncluded: false }
                    : c
            )
        )
    }

    const updateMappedField = (
        coverageCode: string,
        field: 'siInclusion',
        value: 'INCL' | 'EXCL'
    ) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === coverageCode ? { ...c, [field]: value } : c
            )
        )
    }

    const updateGroupedConditions = (
        coverageCode: string,
        state: GroupedConditions | null
    ) => {
        setAllCoverages((prev) =>
            prev.map((c) =>
                c.coverageCode === coverageCode
                    ? { ...c, groupedConditions: state }
                    : c
            )
        )
    }

    const updateConditionItem = (
        coverageCode: string,
        groupIdx: number,
        condIdx: number,
        updates: Partial<ConditionItem>
    ) => {
        // If attribute is being updated, fetch its keyword values
        if (updates.attribute) {
            fetchKeywordValues(updates.attribute)
        }

        setAllCoverages((prev) =>
            prev.map((c) => {
                if (c.coverageCode !== coverageCode || !c.groupedConditions)
                    return c
                const newGroups = c.groupedConditions.conditions.map((g, gi) =>
                    gi !== groupIdx
                        ? g
                        : {
                              ...g,
                              conditions: g.conditions.map((cond, ci) =>
                                  ci !== condIdx
                                      ? cond
                                      : { ...cond, ...updates }
                              ),
                          }
                )
                return {
                    ...c,
                    groupedConditions: {
                        ...c.groupedConditions,
                        conditions: newGroups,
                    },
                }
            })
        )
    }

    const updateGroupLogic = (
        coverageCode: string,
        groupIdx: number,
        logic: LogicalOperator
    ) => {
        setAllCoverages((prev) =>
            prev.map((c) => {
                if (c.coverageCode !== coverageCode || !c.groupedConditions)
                    return c
                const newGroups = c.groupedConditions.conditions.map((g, gi) =>
                    gi !== groupIdx ? g : { ...g, logicalOperator: logic }
                )
                return {
                    ...c,
                    groupedConditions: {
                        ...c.groupedConditions,
                        conditions: newGroups,
                    },
                }
            })
        )
    }

    const addConditionToGroup = (coverageCode: string, groupIdx: number) => {
        setAllCoverages((prev) =>
            prev.map((c) => {
                if (c.coverageCode !== coverageCode || !c.groupedConditions)
                    return c
                const newGroups = c.groupedConditions.conditions.map((g, gi) =>
                    gi !== groupIdx
                        ? g
                        : {
                              ...g,
                              conditions: [
                                  ...g.conditions,
                                  { ...EMPTY_CONDITION },
                              ],
                          }
                )
                return {
                    ...c,
                    groupedConditions: {
                        ...c.groupedConditions,
                        conditions: newGroups,
                    },
                }
            })
        )
    }

    const removeConditionFromGroup = (
        coverageCode: string,
        groupIdx: number,
        condIdx: number
    ) => {
        setAllCoverages((prev) =>
            prev.map((c) => {
                if (c.coverageCode !== coverageCode || !c.groupedConditions)
                    return c
                const newGroups = c.groupedConditions.conditions
                    .map((g, gi) => {
                        if (gi !== groupIdx) return g
                        return {
                            ...g,
                            conditions: g.conditions.filter(
                                (_, ci) => ci !== condIdx
                            ),
                        }
                    })
                    .filter((g) => g.conditions.length > 0)
                return {
                    ...c,
                    groupedConditions:
                        newGroups.length > 0
                            ? { ...c.groupedConditions, conditions: newGroups }
                            : null,
                }
            })
        )
    }

    const addGroup = (coverageCode: string) => {
        setAllCoverages((prev) =>
            prev.map((c) => {
                if (c.coverageCode !== coverageCode) return c
                const existing = c.groupedConditions ?? {
                    conditions: [],
                    logicalOperator: 'AND' as LogicalOperator,
                }
                return {
                    ...c,
                    groupedConditions: {
                        ...existing,
                        conditions: [
                            ...existing.conditions,
                            {
                                ...EMPTY_GROUP,
                                conditions: [{ ...EMPTY_CONDITION }],
                            },
                        ],
                    },
                }
            })
        )
    }

    const removeGroup = (coverageCode: string, groupIdx: number) => {
        setAllCoverages((prev) =>
            prev.map((c) => {
                if (c.coverageCode !== coverageCode || !c.groupedConditions)
                    return c
                const newGroups = c.groupedConditions.conditions.filter(
                    (_, gi) => gi !== groupIdx
                )
                return {
                    ...c,
                    groupedConditions:
                        newGroups.length > 0
                            ? { ...c.groupedConditions, conditions: newGroups }
                            : null,
                }
            })
        )
    }

    // Helper to render value input based on keyword type
    const renderValueInput = (
        cond: ConditionItem,
        gIdx: number,
        cIdx: number
    ) => {
        const keywordType = keywordTypesMap.get(cond.attribute)

        // No attribute selected yet
        if (!cond.attribute) {
            return (
                <input
                    type="text"
                    disabled
                    placeholder="Select attribute first"
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                />
            )
        }

        switch (keywordType) {
            case 'List':
                // Dropdown with values from API
                return (
                    <SearchableSelect
                        value={cond.values}
                        onChange={(value) =>
                            updateConditionItem(
                                conditionModalCode!,
                                gIdx,
                                cIdx,
                                { values: value as string }
                            )
                        }
                        options={keywordValuesMap.get(cond.attribute) || []}
                        placeholder="Select values"
                        multiple
                        size="sm"
                    />
                )

            case 'Bool':
                // Boolean dropdown with true/false options
                return (
                    <SearchableSelect
                        value={cond.values}
                        onChange={(value) =>
                            updateConditionItem(
                                conditionModalCode!,
                                gIdx,
                                cIdx,
                                { values: value as string }
                            )
                        }
                        options={[
                            { value: 'true', label: 'True' },
                            { value: 'false', label: 'False' },
                        ]}
                        placeholder="Select value"
                        size="sm"
                    />
                )

            case 'Integer':
                // Number input
                return (
                    <input
                        type="number"
                        value={cond.values}
                        onChange={(e) =>
                            updateConditionItem(
                                conditionModalCode!,
                                gIdx,
                                cIdx,
                                { values: e.target.value }
                            )
                        }
                        placeholder="Enter number"
                        className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                )

            case 'String':
            default:
                // Text input for String and unknown types
                return (
                    <input
                        type="text"
                        value={cond.values}
                        onChange={(e) =>
                            updateConditionItem(
                                conditionModalCode!,
                                gIdx,
                                cIdx,
                                { values: e.target.value }
                            )
                        }
                        placeholder="Enter value"
                        className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                )
        }
    }

    const handleSave = async () => {
        if (!code) return

        setIsSubmitting(true)
        setError(null)

        try {
            const { regcode, companycode } = getSelectedConfig()

            const includedCoverages = allCoverages.filter((c) => c.isIncluded)
            const currentIncludedCodes = new Set(
                includedCoverages.map((c) => c.coverageCode)
            )

            // Delete mappings that were removed
            const removedCodes = allCoverages
                .filter(
                    (c) =>
                        c.originallyMapped &&
                        !currentIncludedCodes.has(c.coverageCode)
                )
                .map((c) => c.coverageCode)

            if (removedCodes.length > 0) {
                await Promise.all(
                    removedCodes.map((coveragecode) =>
                        apiClient.post(
                            API_ENDPOINTS.REINSURANCE
                                .DELETE_RI_COVERAGE_GROUP_MAPPING,
                            {
                                coveragegroupcode: code,
                                coveragecode,
                                regcode,
                                companycode,
                            }
                        )
                    )
                )
            }

            // Save current mappings
            const mappings = includedCoverages.map((coverage) => ({
                coveragecode: coverage.coverageCode,
                siinclusion: coverage.siInclusion,
                metadata: buildMetadataJson(coverage.groupedConditions),
            }))

            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.SAVE_RI_COVERAGE_GROUP_MAPPING,
                {
                    coveragegroupcode: code,
                    mappings,
                    regcode,
                    companycode,
                }
            )

            if (response.data?.statusCode === 200) {
                // Invalidate coverage group mappings query to refresh the list
                await queryClient.invalidateQueries({
                    queryKey: ['ri', 'coverage-group-mappings'],
                    refetchType: 'all',
                })
                goBack()
            } else {
                throw new Error(
                    response.data?.message || 'Failed to save mappings'
                )
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : t('common.error.save', 'Failed to save')
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    // Available = not included, filtered by search, sorted ascending by coverage name
    const availableCoverages = allCoverages
        .filter((c) => !c.isIncluded)
        .filter(
            (c) =>
                c.coverageName
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                c.coverageCode.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .sort((a, b) =>
            a.coverageName
                .toLowerCase()
                .localeCompare(b.coverageName.toLowerCase())
        )

    const totalMapped = allCoverages.filter((c) => c.isIncluded).length

    // Mapped = included, filtered by mapped search, sorted ascending by coverage name
    const mappedCoverages = allCoverages
        .filter((c) => c.isIncluded)
        .filter(
            (c) =>
                c.coverageName
                    .toLowerCase()
                    .includes(mappedSearchTerm.toLowerCase()) ||
                c.coverageCode
                    .toLowerCase()
                    .includes(mappedSearchTerm.toLowerCase())
        )
        .sort((a, b) =>
            a.coverageName
                .toLowerCase()
                .localeCompare(b.coverageName.toLowerCase())
        )

    // No group state — likely direct URL access
    if (!group) {
        return (
            <div className="p-6 flex items-center justify-center min-h-64">
                <div className="text-center space-y-3">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.riCoverageGroup.mappingPage.noGroup',
                            'Coverage group data not found. Please navigate from the list.'
                        )}
                    </p>
                    <button
                        onClick={goBack}
                        className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 mx-auto"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('common.goBack', 'Go back')}
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="p-6 space-y-5">
            {/* ── Page Header ── */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                    <button
                        onClick={goBack}
                        className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
                        title={t('common.back', 'Back')}
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg shrink-0">
                            <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingPage.title',
                                    'Map Coverages'
                                )}
                            </h1>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                    {group.coverageGroupName}
                                </span>
                                <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                    {group.lineOfBusinessName ||
                                        group.lineOfBusiness}
                                </span>
                                <span
                                    className={clsx(
                                        'px-2 py-0.5 rounded-md text-xs font-medium',
                                        totalMapped > 0
                                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    {totalMapped} / {allCoverages.length}{' '}
                                    {t(
                                        'reinsurance.pages.riCoverageGroup.mappingModal.coveragesMapped',
                                        'mapped'
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                    {/* Pane toggle */}
                    <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <button
                            onClick={() => setTwoPane(false)}
                            className={clsx(
                                'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors',
                                !twoPane
                                    ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                                    : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                            )}
                        >
                            <PanelLeft className="w-3.5 h-3.5" />
                            Single Pane
                        </button>
                        <button
                            onClick={() => setTwoPane(true)}
                            className={clsx(
                                'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors border-l border-slate-200 dark:border-slate-700',
                                twoPane
                                    ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                                    : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                            )}
                        >
                            <Columns className="w-3.5 h-3.5" />
                            Two Pane
                        </button>
                    </div>
                    <Button
                        variant="outline"
                        onClick={goBack}
                        disabled={isSubmitting}
                        icon={<X />}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        disabled={isSubmitting || isLoading}
                        loading={isSubmitting}
                        icon={<Save />}
                    >
                        {t('common.save', 'Save Mappings')}
                    </Button>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                    {error}
                </div>
            )}

            {isLoading ? (
                <SectionLoader size="lg" />
            ) : (
                <div
                    className={
                        twoPane
                            ? 'grid grid-cols-2 gap-4 items-start'
                            : 'space-y-4'
                    }
                >
                    {/* ── Available Coverages ── */}
                    <div
                        className={clsx(
                            'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden flex flex-col',
                            twoPane && 'h-[calc(100vh-18rem)]'
                        )}
                    >
                        {/* Card Header */}
                        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 flex-wrap">
                            <h2 className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingPage.available',
                                    'Available Coverages'
                                )}
                                <span className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded text-xs font-normal">
                                    {availableCoverages.length}
                                </span>
                            </h2>
                            {/* Search */}
                            <div className="relative w-64">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                    placeholder={t(
                                        'common.search',
                                        'Search coverages...'
                                    )}
                                    className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                />
                            </div>
                        </div>

                        {/* Available list */}
                        <div
                            className={`${twoPane ? 'flex-1' : 'max-h-60'} overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800`}
                        >
                            {availableCoverages.length === 0 ? (
                                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                    {searchTerm
                                        ? t(
                                              'reinsurance.pages.riCoverageGroup.mappingPage.noResults',
                                              'No coverages match your search'
                                          )
                                        : t(
                                              'reinsurance.pages.riCoverageGroup.mappingPage.allMapped',
                                              'All coverages are already mapped'
                                          )}
                                </div>
                            ) : (
                                availableCoverages.map((coverage) => (
                                    <div
                                        key={coverage.coverageCode}
                                        className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                    >
                                        <Shield className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium text-slate-800 dark:text-white truncate">
                                                {coverage.coverageName}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                {coverage.coverageCode}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() =>
                                                includeCoverage(
                                                    coverage.coverageCode
                                                )
                                            }
                                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors shrink-0"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            {t(
                                                'reinsurance.pages.riCoverageGroup.mappingPage.include',
                                                'Include'
                                            )}
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* ── Mapped Coverages ── */}
                    <div
                        className={clsx(
                            'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden flex flex-col',
                            twoPane && 'h-[calc(100vh-18rem)]'
                        )}
                    >
                        {/* Card Header */}
                        <div className="px-4 py-3 bg-emerald-50 dark:bg-emerald-900/20 border-b border-emerald-100 dark:border-emerald-800/50 flex items-center justify-between gap-3 flex-wrap">
                            <h2 className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingPage.mapped',
                                    'Mapped Coverages'
                                )}
                                <span
                                    className={clsx(
                                        'px-1.5 py-0.5 rounded text-xs font-normal',
                                        totalMapped > 0
                                            ? 'bg-emerald-200 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                            : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                    )}
                                >
                                    {totalMapped}
                                </span>
                            </h2>
                            <div className="relative w-64">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                <input
                                    type="text"
                                    value={mappedSearchTerm}
                                    onChange={(e) =>
                                        setMappedSearchTerm(e.target.value)
                                    }
                                    placeholder={t(
                                        'common.search',
                                        'Search coverages...'
                                    )}
                                    className="w-full pl-9 pr-3 py-1.5 text-sm border border-emerald-200 dark:border-emerald-800 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                />
                            </div>
                        </div>

                        {mappedCoverages.length === 0 ? (
                            <div className="flex-1 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'reinsurance.pages.riCoverageGroup.mappingPage.noMapped',
                                    'No coverages mapped yet — include coverages from the list above.'
                                )}
                            </div>
                        ) : (
                            <div className="flex flex-col flex-1 overflow-hidden">
                                {/* Table Header */}
                                <div
                                    className={clsx(
                                        'grid gap-3 px-4 py-2 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide',
                                        twoPane
                                            ? 'grid-cols-[2rem_1fr_7rem_2rem_2.5rem]'
                                            : 'grid-cols-[2rem_1fr_10rem_2rem_2.5rem]'
                                    )}
                                >
                                    <div>#</div>
                                    <div>
                                        {t(
                                            'reinsurance.pages.riCoverageGroup.mappingModal.coverage',
                                            'Coverage'
                                        )}
                                    </div>
                                    <div>
                                        {t(
                                            'reinsurance.pages.riCoverageGroup.mappingModal.siInclusion',
                                            'SI Inclusion'
                                        )}
                                    </div>
                                    <div />
                                    <div />
                                </div>

                                {/* Table Rows */}
                                <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                    {mappedCoverages.map((coverage, index) => (
                                        <div
                                            key={coverage.coverageCode}
                                            className={clsx(
                                                'grid gap-3 px-4 py-3 items-center hover:bg-emerald-50/40 dark:hover:bg-emerald-900/10 transition-colors',
                                                twoPane
                                                    ? 'grid-cols-[2rem_1fr_7rem_2rem_2.5rem]'
                                                    : 'grid-cols-[2rem_1fr_10rem_2rem_2.5rem]'
                                            )}
                                        >
                                            {/* Row number */}
                                            <div className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                                                {index + 1}
                                            </div>

                                            {/* Coverage name + code */}
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Shield className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                                                <div className="min-w-0">
                                                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                        {coverage.coverageName}
                                                    </div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                        {coverage.coverageCode}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* SI Inclusion */}
                                            <div>
                                                <select
                                                    value={coverage.siInclusion}
                                                    onChange={(e) =>
                                                        updateMappedField(
                                                            coverage.coverageCode,
                                                            'siInclusion',
                                                            e.target.value as
                                                                | 'INCL'
                                                                | 'EXCL'
                                                        )
                                                    }
                                                    className="w-full px-2 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                                                >
                                                    <option value="INCL">
                                                        {t(
                                                            'reinsurance.pages.riCoverageGroup.mappingModal.included',
                                                            'Included'
                                                        )}
                                                    </option>
                                                    <option value="EXCL">
                                                        {t(
                                                            'reinsurance.pages.riCoverageGroup.mappingModal.excluded',
                                                            'Excluded'
                                                        )}
                                                    </option>
                                                </select>
                                            </div>

                                            {/* Include Condition — settings icon only */}
                                            <div className="flex justify-center">
                                                <button
                                                    onClick={() => {
                                                        if (
                                                            !coverage.groupedConditions
                                                        ) {
                                                            updateGroupedConditions(
                                                                coverage.coverageCode,
                                                                {
                                                                    conditions:
                                                                        [
                                                                            {
                                                                                conditions:
                                                                                    [
                                                                                        {
                                                                                            ...EMPTY_CONDITION,
                                                                                        },
                                                                                    ],
                                                                                logicalOperator:
                                                                                    'AND',
                                                                            },
                                                                        ],
                                                                    logicalOperator:
                                                                        'AND',
                                                                }
                                                            )
                                                        }
                                                        setConditionModalCode(
                                                            coverage.coverageCode
                                                        )
                                                        setConditionValueInput(
                                                            ''
                                                        )
                                                    }}
                                                    className={clsx(
                                                        'p-1.5 rounded-lg transition-colors',
                                                        hasValidConditions(
                                                            coverage.groupedConditions
                                                        )
                                                            ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20'
                                                            : 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                                                    )}
                                                    title={
                                                        hasValidConditions(
                                                            coverage.groupedConditions
                                                        )
                                                            ? summarizeConditions(
                                                                  coverage.groupedConditions!
                                                              )
                                                            : t(
                                                                  'reinsurance.pages.riCoverageGroup.mappingModal.configureCondition',
                                                                  'Configure include condition'
                                                              )
                                                    }
                                                >
                                                    <Settings2 className="w-4 h-4" />
                                                </button>
                                            </div>

                                            {/* Remove */}
                                            <div>
                                                <button
                                                    onClick={() =>
                                                        removeCoverage(
                                                            coverage.coverageCode
                                                        )
                                                    }
                                                    className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                                                    title={t(
                                                        'common.remove',
                                                        'Remove'
                                                    )}
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ── Include Conditions Modal (Grouped) ── */}
            {conditionModalCode &&
                (() => {
                    const modalCoverage = allCoverages.find(
                        (c) => c.coverageCode === conditionModalCode
                    )
                    if (!modalCoverage) return null
                    const gc = modalCoverage.groupedConditions

                    return (
                        <div className="fixed inset-0 z-50 flex items-center justify-center">
                            <div
                                className="absolute inset-0 bg-black/40 dark:bg-black/60"
                                onClick={() => setConditionModalCode(null)}
                            />
                            <div className="relative bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl mx-4 overflow-hidden max-h-[85vh] flex flex-col">
                                {/* Header */}
                                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700 shrink-0">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-1.5 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                                            <Filter className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                                Include Conditions
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {modalCoverage.coverageName} (
                                                {modalCoverage.coverageCode})
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() =>
                                            setConditionModalCode(null)
                                        }
                                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Body */}
                                <div className="px-5 py-4 space-y-3 overflow-y-auto flex-1">
                                    {/* Top-level logic toggle (between groups) */}
                                    {gc && gc.conditions.length > 1 && (
                                        <div className="flex items-center gap-2 pb-1">
                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                                Groups combined with:
                                            </span>
                                            <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                                                {(
                                                    [
                                                        'AND',
                                                        'OR',
                                                    ] as LogicalOperator[]
                                                ).map((lo) => (
                                                    <button
                                                        key={lo}
                                                        onClick={() =>
                                                            updateGroupedConditions(
                                                                conditionModalCode,
                                                                {
                                                                    ...gc,
                                                                    logicalOperator:
                                                                        lo,
                                                                }
                                                            )
                                                        }
                                                        className={clsx(
                                                            'px-3 py-1 text-xs font-medium transition-colors',
                                                            lo !== 'AND' &&
                                                                'border-l border-slate-200 dark:border-slate-700',
                                                            gc.logicalOperator ===
                                                                lo
                                                                ? 'bg-amber-500 text-white'
                                                                : 'bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                                                        )}
                                                    >
                                                        {lo}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Condition Groups */}
                                    {gc?.conditions.map((group, gIdx) => (
                                        <div key={gIdx}>
                                            <div className="p-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                                                {/* Group header */}
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                                            Group {gIdx + 1}
                                                        </span>
                                                        {group.conditions
                                                            .length > 1 && (
                                                            <div className="flex items-center rounded border border-slate-200 dark:border-slate-700 overflow-hidden">
                                                                {(
                                                                    [
                                                                        'AND',
                                                                        'OR',
                                                                    ] as LogicalOperator[]
                                                                ).map((lo) => (
                                                                    <button
                                                                        key={lo}
                                                                        onClick={() =>
                                                                            updateGroupLogic(
                                                                                conditionModalCode,
                                                                                gIdx,
                                                                                lo
                                                                            )
                                                                        }
                                                                        className={clsx(
                                                                            'px-2 py-0.5 text-[10px] font-medium transition-colors',
                                                                            lo !==
                                                                                'AND' &&
                                                                                'border-l border-slate-200 dark:border-slate-700',
                                                                            group.logicalOperator ===
                                                                                lo
                                                                                ? 'bg-blue-500 text-white'
                                                                                : 'bg-white dark:bg-slate-900 text-slate-400 hover:bg-slate-50'
                                                                        )}
                                                                    >
                                                                        {lo}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <button
                                                        onClick={() =>
                                                            removeGroup(
                                                                conditionModalCode,
                                                                gIdx
                                                            )
                                                        }
                                                        className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400 hover:text-red-600 transition-colors"
                                                        title="Remove group"
                                                    >
                                                        <X className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>

                                                {/* Conditions in group */}
                                                {group.conditions.map(
                                                    (cond, cIdx) => (
                                                        <div key={cIdx}>
                                                            <div className="grid grid-cols-[1fr_8rem_1fr_auto] gap-2 items-end">
                                                                {/* Attribute */}
                                                                <div>
                                                                    <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                        Attribute
                                                                    </label>
                                                                    <SearchableSelect
                                                                        value={
                                                                            cond.attribute
                                                                        }
                                                                        onChange={(
                                                                            value
                                                                        ) =>
                                                                            updateConditionItem(
                                                                                conditionModalCode,
                                                                                gIdx,
                                                                                cIdx,
                                                                                {
                                                                                    attribute:
                                                                                        value as string,
                                                                                }
                                                                            )
                                                                        }
                                                                        options={
                                                                            keywords
                                                                        }
                                                                        placeholder="Select keyword"
                                                                        disabled={
                                                                            loadingKeywords
                                                                        }
                                                                        size="sm"
                                                                    />
                                                                </div>
                                                                {/* Comparer */}
                                                                <div>
                                                                    <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                        Comparer
                                                                    </label>
                                                                    <select
                                                                        value={
                                                                            cond.comparer
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            updateConditionItem(
                                                                                conditionModalCode,
                                                                                gIdx,
                                                                                cIdx,
                                                                                {
                                                                                    comparer:
                                                                                        e
                                                                                            .target
                                                                                            .value as ConditionComparer,
                                                                                }
                                                                            )
                                                                        }
                                                                        className="w-full px-2.5 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                                                                    >
                                                                        {COMPARER_OPTIONS.map(
                                                                            (
                                                                                op
                                                                            ) => (
                                                                                <option
                                                                                    key={
                                                                                        op.value
                                                                                    }
                                                                                    value={
                                                                                        op.value
                                                                                    }
                                                                                >
                                                                                    {
                                                                                        op.label
                                                                                    }
                                                                                </option>
                                                                            )
                                                                        )}
                                                                    </select>
                                                                </div>
                                                                {/* Values (type-based input) */}
                                                                <div>
                                                                    <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                                                                        Values
                                                                    </label>
                                                                    {renderValueInput(
                                                                        cond,
                                                                        gIdx,
                                                                        cIdx
                                                                    )}
                                                                </div>
                                                                {/* Remove condition */}
                                                                <button
                                                                    onClick={() =>
                                                                        removeConditionFromGroup(
                                                                            conditionModalCode,
                                                                            gIdx,
                                                                            cIdx
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400 hover:text-red-600 transition-colors mb-0.5"
                                                                    title="Remove"
                                                                >
                                                                    <X className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                            {/* AND/OR label between conditions in group */}
                                                            {cIdx <
                                                                group.conditions
                                                                    .length -
                                                                    1 && (
                                                                <div className="flex justify-center py-1">
                                                                    <span className="text-[10px] font-bold text-blue-500 dark:text-blue-400">
                                                                        {
                                                                            group.logicalOperator
                                                                        }
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )
                                                )}

                                                {/* Add condition to group */}
                                                <button
                                                    onClick={() =>
                                                        addConditionToGroup(
                                                            conditionModalCode,
                                                            gIdx
                                                        )
                                                    }
                                                    className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded transition-colors"
                                                >
                                                    <Plus className="w-3 h-3" />
                                                    Add condition
                                                </button>
                                            </div>

                                            {/* AND/OR label between groups */}
                                            {gIdx <
                                                gc.conditions.length - 1 && (
                                                <div className="flex justify-center py-1.5">
                                                    <span className="px-2.5 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded">
                                                        {gc.logicalOperator}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    {/* Add group button */}
                                    <button
                                        onClick={() =>
                                            addGroup(conditionModalCode)
                                        }
                                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors w-full justify-center"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Add Group
                                    </button>
                                </div>

                                {/* Footer */}
                                <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 shrink-0">
                                    <button
                                        onClick={() => {
                                            updateGroupedConditions(
                                                conditionModalCode,
                                                null
                                            )
                                            setConditionModalCode(null)
                                        }}
                                        className="px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                    >
                                        Remove All
                                    </button>
                                    <Button
                                        variant="primary"
                                        onClick={() =>
                                            setConditionModalCode(null)
                                        }
                                    >
                                        {t('common.done', 'Done')}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )
                })()}
        </div>
    )
}

export default RICoverageGroupMapping
