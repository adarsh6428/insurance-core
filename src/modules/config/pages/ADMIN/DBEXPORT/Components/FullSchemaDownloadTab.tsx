import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Download,
    SlidersHorizontal,
    ChevronDown,
    ChevronUp,
    Database,
    FileDown,
    Search,
} from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { Badge, CountBadge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/form-inputs/Input'
import { useAuthStore } from '@/store/authStore'
import { Select } from '@/components/ui/form-inputs/Select'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Pagination } from '@/components/ui/Pagination'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { FilterRow } from './FilterRow'
import {
    DEFAULT_FILTER_FIELD,
    DEFAULT_FULL_SCHEMA_FILTERS,
} from '@modules/config/constants/ADMIN/dbExport.constants'
import type {
    IFullSchemaFilters,
    IFilterField,
    // IDBExportDropdownOptions,
    ISectionHeaderProps,
    IDBModifiedTableItem,
    IFullSchemaDownloadTabProps,
} from '@modules/config/types/ADMIN/dbExport.types'

// ============ CONSTANTS ============

/** Number of rows shown per page in the results table */
const PAGE_SIZE = 30

// ============ HELPERS ============

/** Converts Select onChange value to a plain string array (used by schema name handler). */
const toStringArray = (v: SelectValue | SelectValue[]): string[] => {
    if (Array.isArray(v)) return v.map(String)
    return v != null && v !== '' ? [String(v)] : []
}

/**
 * Resolves the next schemaName value with "All" sentinel logic (shared with DataChangesTab):
 *  - Empty selection            → restore 'All'
 *  - 'All' already selected +
 *    user adds real schemas     → remove 'All', keep new items
 *  - 'All' not present +
 *    user picks 'All'           → keep only 'All'
 *  - Normal selection           → use as-is
 */
const resolveSchemaName = (
    newValues: string[],
    prevValues: string[]
): string | string[] => {
    const prevHadAll = prevValues.some((s) => s.toLowerCase() === 'all')
    const newHasAll = newValues.some((s) => s.toLowerCase() === 'all')

    if (newValues.length === 0) return 'All'
    if (prevHadAll && newHasAll) {
        const withoutAll = newValues.filter((s) => s.toLowerCase() !== 'all')
        return withoutAll.length === 0 ? 'All' : withoutAll
    }
    if (!prevHadAll && newHasAll) return 'All'
    return newValues.length === 1 ? newValues[0] : newValues
}

// ============ SUB-COMPONENTS ============

/**
 * SectionHeader — collapsible card header with optional badge/action.
 * Used for each card section in this tab.
 */
const SectionHeader: React.FC<ISectionHeaderProps> = ({
    icon,
    title,
    subtitle,
    badge,
    collapsible,
    isExpanded,
    onToggle,
    action,
}) => (
    <div
        className={`flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 ${collapsible ? 'cursor-pointer select-none' : ''}`}
        onClick={collapsible ? onToggle : undefined}
    >
        <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                {icon}
            </div>
            <div>
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {title}
                    </span>
                    {badge !== undefined && badge > 0 ? (
                        <CountBadge count={badge} variant="primary" size="sm" />
                    ) : null}
                </div>
                {subtitle ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                        {subtitle}
                    </p>
                ) : null}
            </div>
        </div>
        <div
            className="flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
        >
            {action}
            {collapsible ? (
                <IconButton
                    icon={
                        isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                        ) : (
                            <ChevronDown className="w-4 h-4" />
                        )
                    }
                    onClick={onToggle}
                    aria-label={isExpanded ? 'Collapse' : 'Expand'}
                    className="text-slate-400! hover:text-slate-600! dark:hover:text-slate-300!"
                />
            ) : null}
        </div>
    </div>
)

// ============ RESULTS TABLE ============

/**
 * FullSchemaResultsTable — displays the API response rows (schemaname + tablename).
 * Supports:
 *  - Select-all / individual row checkboxes (same UX as DataChangesTab)
 *  - External search filtering (passed via `data` — already pre-filtered)
 */
const FullSchemaResultsTable = ({
    data,
    isLoading,
    selectedIds,
    onSelectAll,
    onToggle,
}: {
    data: IDBModifiedTableItem[]
    isLoading: boolean
    selectedIds: Set<number>
    onSelectAll: () => void
    onToggle: (id: number) => void
}) => {
    const allSelected =
        data.length > 0 && data.every((r) => selectedIds.has(r.id))
    const someSelected = selectedIds.size > 0 && !allSelected

    // Select-all / individual checkbox column (mirrors DataChangesTab behaviour)
    const selectColumn: IDraggableColumn<IDBModifiedTableItem> = {
        key: 'select',
        header: (
            <div className="flex items-center justify-center gap-1.5">
                <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    onChange={onSelectAll}
                    size="sm"
                />
                {selectedIds.size > 0 ? (
                    <span className="text-[11px] font-semibold text-primary-600 dark:text-primary-400 tabular-nums">
                        {selectedIds.size}
                    </span>
                ) : null}
            </div>
        ),
        width: '60px',
        align: 'center',
        render: (row) => (
            <Checkbox
                checked={selectedIds.has(row.id)}
                onChange={(e) => {
                    e.stopPropagation()
                    onToggle(row.id)
                }}
                size="sm"
            />
        ),
    }

    const columns: IDraggableColumn<IDBModifiedTableItem>[] = [
        selectColumn,
        {
            key: 'schemaname',
            header: 'Schema Name',
            render: (row) => <Badge variant="default">{row.schemaname}</Badge>,
        },
        {
            key: 'tablename',
            header: 'Table Name',
            render: (row) => (
                <span className="text-xs font-mono text-slate-700 dark:text-slate-300">
                    {row.tablename}
                </span>
            ),
        },
    ]

    return (
        <DraggableTable
            columns={columns}
            data={data}
            keyExtractor={(item) => String(item.id)}
            config={{ enableDragDrop: false, enableSearch: false }}
            loading={isLoading}
            emptyMessage="No records found. Toggle the All Table switch to load."
        />
    )
}

// ============ MAIN COMPONENT ============

const FullSchemaDownloadTab: React.FC<IFullSchemaDownloadTabProps> = ({
    dropdownOptions,
    isFetchingFullSchema,
    fullSchemaFetchedData,
    onFetchFullSchemaData,
    isDownloading,
    onDownloadScript,
}) => {
    // Translation hook for i18n support
    const { t } = useTranslation()

    // Read regcode from auth store to pre-populate the regcode filter
    const regcode = useAuthStore((s) => s.selectedConfig.regcode)

    // ── Local filter state (controls UI inputs) ──────────────────────────────
    const [filters, setFilters] = useState<IFullSchemaFilters>(() => ({
        ...DEFAULT_FULL_SCHEMA_FILTERS,
        regcode: { value: regcode, allowNull: false },
    }))

    // ── Search & pagination state for the results table ──────────────────────
    const [searchQuery, setSearchQuery] = useState('')
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
    const [currentPage, setCurrentPage] = useState(1)

    // Debounce search input — only re-filter the table after 300ms of inactivity
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    useEffect(() => {
        debounceTimerRef.current = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery)
        }, 300)
        return () => {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
        }
    }, [searchQuery])

    // ── Row selection state (mirrors DataChangesTab) ─────────────────────────
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

    // Destructure dropdown lists for use in filter inputs
    const {
        regcodeOptions,
        companyOptions,
        lobOptions,
        sublobOptions,
        transactionCodeOptions,
        productOptions,
        proposalIdOptions,
        moduleOptions,
        moduleFormCodeOptions,
        stepCodeOptions,
        calcStepOptions,
        schemaNameOptions,
        apiOptions,
        dataOptions,
    } = dropdownOptions

    // ── Cascade-filtered sub-options ─────────────────────────────────────────

    /** Sub LOB options filtered by selected LOB */
    const filteredSublobOptions = useMemo(() => {
        const lobVal = filters.lob.value
        const hasLob = Array.isArray(lobVal) ? lobVal.length > 0 : !!lobVal
        if (!hasLob) return sublobOptions
        return sublobOptions.filter((o) => {
            if (!o.meta?.lob) return true
            const lob = o.meta.lob as string
            return Array.isArray(lobVal) ? lobVal.includes(lob) : lob === lobVal
        })
    }, [sublobOptions, filters.lob.value])

    /** Module Form Code options filtered by selected Module */
    const filteredModuleFormCodeOptions = useMemo(() => {
        const modVal = filters.module.value
        const hasMod = Array.isArray(modVal) ? modVal.length > 0 : !!modVal
        if (!hasMod) return moduleFormCodeOptions
        return moduleFormCodeOptions.filter((o) => {
            if (!o.meta?.module) return true
            const mod = o.meta.module as string
            return Array.isArray(modVal) ? modVal.includes(mod) : mod === modVal
        })
    }, [moduleFormCodeOptions, filters.module.value])

    /** Product options filtered by selected LOB and/or Sub LOB */
    const filteredProductOptions = useMemo(() => {
        const lobVal = filters.lob.value
        const subLobVal = filters.subLob.value
        const hasLob = Array.isArray(lobVal) ? lobVal.length > 0 : !!lobVal
        const hasSubLob = Array.isArray(subLobVal)
            ? subLobVal.length > 0
            : !!subLobVal

        if (!hasLob && !hasSubLob) return productOptions

        return productOptions.filter((o) => {
            const productLob = o.meta?.lob as string | undefined
            const productSubLob = o.meta?.sublob as string | undefined

            // Products without lob meta are included regardless of filter
            if (!productLob) return true

            if (hasLob) {
                const lobMatches = Array.isArray(lobVal)
                    ? lobVal.includes(productLob)
                    : productLob === lobVal
                if (!lobMatches) return false
            }

            if (hasSubLob && productSubLob) {
                const subLobMatches = Array.isArray(subLobVal)
                    ? subLobVal.includes(productSubLob)
                    : productSubLob === subLobVal
                if (!subLobMatches) return false
            }

            return true
        })
    }, [productOptions, filters.lob.value, filters.subLob.value])

    // ── Filter update helpers ─────────────────────────────────────────────────

    /** Generic updater for top-level boolean/string fields (allTable, isSingleFile, data, schemaName) */
    const updateField = useCallback(
        <K extends keyof IFullSchemaFilters>(
            field: K,
            value: IFullSchemaFilters[K]
        ) => {
            setFilters((prev) => ({ ...prev, [field]: value }))
        },
        []
    )

    /**
     * Updater for IFilterField sub-properties (value | allowNull).
     * Also handles cascade resets: lob → subLob, module → moduleFormCode.
     */
    const updateFilterField = useCallback(
        (
            field: keyof IFullSchemaFilters,
            sub: 'value' | 'allowNull',
            val: string | string[] | boolean
        ) => {
            setFilters((prev) => {
                const next = {
                    ...prev,
                    [field]: { ...(prev[field] as IFilterField), [sub]: val },
                }
                // Cascade resets when the parent filter value changes
                if (field === 'lob' && sub === 'value')
                    next.subLob = DEFAULT_FILTER_FIELD
                if (field === 'module' && sub === 'value')
                    next.moduleFormCode = DEFAULT_FILTER_FIELD
                return next
            })
        },
        []
    )

    // ── Schema name — "All" smart handler ────────────────────────────────────
    /**
     * Handles schema name multi-select changes with "All" sentinel logic:
     *  - 'All' shown on load; disappears when user selects a real schema
     *  - Clearing all selections restores 'All'
     *  - Explicitly clicking 'All' resets to only 'All'
     * In the API, 'All' is converted to null (see fetchFullSchemaData in useDBExport).
     */
    const handleSchemaNameChange = useCallback(
        (v: SelectValue | SelectValue[]) => {
            const newValues = toStringArray(v)
            const prevRaw = filters.schemaName
            const prevValues = Array.isArray(prevRaw)
                ? prevRaw.map(String)
                : prevRaw
                  ? [String(prevRaw)]
                  : []
            updateField('schemaName', resolveSchemaName(newValues, prevValues))
        },
        [filters.schemaName, updateField]
    )

    // ── All Table switch handler ──────────────────────────────────────────────

    /**
     * Handles the "All Table" switch toggle.
     *  - ON  → updates local state, calls API via onFetchFullSchemaData, resets pagination/selection
     *  - OFF → clears the table; no API call is made
     */
    const handleAllTableChange = useCallback(
        async (value: boolean) => {
            updateField('allTable', value)
            // Reset search/page/selection whenever the switch changes
            setSearchQuery('')
            setDebouncedSearchQuery('')
            setCurrentPage(1)
            setSelectedIds(new Set())

            if (value) {
                // Combine current filters with the updated allTable flag before calling API
                const updatedFilters: IFullSchemaFilters = {
                    ...filters,
                    allTable: true,
                }
                await onFetchFullSchemaData(updatedFilters)
            }
            // If toggled OFF: table is hidden, no API call needed
        },
        [filters, onFetchFullSchemaData, updateField]
    )

    // ── Download handler ──────────────────────────────────────────────────────
    // Resolves selected rows from fullSchemaFetchedData using selectedIds,
    // then delegates to onDownloadScript (implemented in useDBExport).
    const handleDownload = useCallback(async () => {
        const selectedRows = fullSchemaFetchedData.filter((r) =>
            selectedIds.has(r.id)
        )
        await onDownloadScript(filters, selectedRows)
    }, [filters, selectedIds, fullSchemaFetchedData, onDownloadScript])

    // ── Search & pagination logic ─────────────────────────────────────────────

    /**
     * Multi-column, multi-term search across schemaname, tablename,
     * changecolumnjson (parsed JSON values), and lastupdatedby.
     *
     * Supports multiple search terms separated by comma or space.
     * Each non-empty term is checked independently — a row matches if ANY
     * term is found in ANY searchable column (OR across terms).
     * Trailing spaces or commas are ignored so the current results are preserved.
     */
    const filteredData = useMemo(() => {
        if (!debouncedSearchQuery.trim()) return fullSchemaFetchedData

        // Split by comma or space, filter out empty tokens from trailing delimiters
        const terms = debouncedSearchQuery
            .split(/[,\s]+/)
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)

        if (terms.length === 0) return fullSchemaFetchedData

        return fullSchemaFetchedData.filter((row) => {
            // Build a single searchable string from all relevant columns
            const searchableFields: string[] = [
                row.schemaname ?? '',
                row.tablename ?? '',
                row.lastupdatedby ?? '',
            ]

            // Parse changecolumnjson and extract all values for searching
            if (row.changecolumnjson) {
                try {
                    const parsed = JSON.parse(row.changecolumnjson) as Record<
                        string,
                        unknown
                    >
                    Object.values(parsed).forEach((val) => {
                        if (val != null) searchableFields.push(String(val))
                    })
                } catch {
                    // If JSON parsing fails, search the raw string
                    searchableFields.push(row.changecolumnjson)
                }
            }

            const combinedText = searchableFields.join(' ').toLowerCase()

            // Row matches if ANY search term is found in the combined text
            return terms.some((term) => combinedText.includes(term))
        })
    }, [fullSchemaFetchedData, debouncedSearchQuery])

    const totalCount = filteredData.length

    /** Slice of filtered data for the current page */
    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE
        return filteredData.slice(start, start + PAGE_SIZE)
    }, [filteredData, currentPage])

    /** Update search input immediately (UI stays responsive), page resets on debounce */
    const handleSearchChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            setSearchQuery(e.target.value)
        },
        []
    )

    // Reset to page 1 when the debounced search query changes
    useEffect(() => {
        setCurrentPage(1)
    }, [debouncedSearchQuery])

    const handleClearSearch = useCallback(() => {
        setSearchQuery('')
        setDebouncedSearchQuery('')
        setCurrentPage(1)
    }, [])

    // ── Row selection handlers ────────────────────────────────────────────────

    /**
     * Selects/deselects all visible rows on the CURRENT page.
     * Full-dataset selection follows the same pattern as DataChangesTab.
     */
    const handleSelectAll = useCallback(() => {
        const currentPageIds = new Set(paginatedData.map((r) => r.id))
        const allCurrentSelected = paginatedData.every((r) =>
            selectedIds.has(r.id)
        )
        if (allCurrentSelected) {
            // Deselect all rows on the current page
            setSelectedIds((prev) => {
                const next = new Set(prev)
                currentPageIds.forEach((id) => next.delete(id))
                return next
            })
        } else {
            // Select all rows on the current page
            setSelectedIds((prev) => {
                const next = new Set(prev)
                currentPageIds.forEach((id) => next.add(id))
                return next
            })
        }
    }, [paginatedData, selectedIds])

    const handleToggle = useCallback((id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    // Whether the schema name dropdown should be multi-select (only when Data = 'DML')
    const isSchemaMultiSelect = filters.data === 'DML'

    // Whether to show the results section (table is visible when switch is ON)
    const showResults = filters.allTable

    return (
        <div className="pt-3 space-y-2">
            {/* ── ENTITY FILTERS ── */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="px-4 pt-3 pb-2">
                    <SectionHeader
                        icon={
                            <SlidersHorizontal className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                        }
                        title="Entity Filters"
                        subtitle="Narrow the export scope by selecting specific entities"
                    />
                </div>
                <div className="px-4 pb-4 space-y-2">
                    {/* Row 1: Regcode | Company Code | LOB */}
                    <FilterRow
                        leftLabel="Regcode"
                        leftRequired
                        leftField={filters.regcode}
                        leftOptions={regcodeOptions}
                        onLeftValueChange={(v) =>
                            updateFilterField('regcode', 'value', v)
                        }
                        onLeftNullChange={(v) =>
                            updateFilterField('regcode', 'allowNull', v)
                        }
                        rightLabel="Company Code"
                        rightField={filters.companyCode}
                        rightOptions={companyOptions}
                        onRightValueChange={(v) =>
                            updateFilterField('companyCode', 'value', v)
                        }
                        onRightNullChange={(v) =>
                            updateFilterField('companyCode', 'allowNull', v)
                        }
                        thirdLabel="LOB"
                        thirdField={filters.lob}
                        thirdOptions={lobOptions}
                        onThirdValueChange={(v) =>
                            updateFilterField('lob', 'value', v)
                        }
                        onThirdNullChange={(v) =>
                            updateFilterField('lob', 'allowNull', v)
                        }
                    />
                    {/* Row 2: Sub LOB | Transaction Code | Product Id */}
                    <FilterRow
                        leftLabel="Sub LOB"
                        leftField={filters.subLob}
                        leftOptions={filteredSublobOptions}
                        onLeftValueChange={(v) =>
                            updateFilterField('subLob', 'value', v)
                        }
                        onLeftNullChange={(v) =>
                            updateFilterField('subLob', 'allowNull', v)
                        }
                        rightLabel="Transaction Code"
                        rightField={filters.transactionCode}
                        rightOptions={transactionCodeOptions}
                        onRightValueChange={(v) =>
                            updateFilterField('transactionCode', 'value', v)
                        }
                        onRightNullChange={(v) =>
                            updateFilterField('transactionCode', 'allowNull', v)
                        }
                        thirdLabel="Product Id"
                        thirdField={filters.productId}
                        thirdOptions={filteredProductOptions}
                        onThirdValueChange={(v) =>
                            updateFilterField('productId', 'value', v)
                        }
                        onThirdNullChange={(v) =>
                            updateFilterField('productId', 'allowNull', v)
                        }
                    />
                    {/* Row 3: Rider Id | Proposal Id | Module */}
                    <FilterRow
                        leftLabel="Rider Id"
                        leftField={filters.riderId}
                        leftOptions={filteredProductOptions}
                        onLeftValueChange={(v) =>
                            updateFilterField('riderId', 'value', v)
                        }
                        onLeftNullChange={(v) =>
                            updateFilterField('riderId', 'allowNull', v)
                        }
                        rightLabel="Proposal Id"
                        rightField={filters.proposalId}
                        rightOptions={proposalIdOptions}
                        onRightValueChange={(v) =>
                            updateFilterField('proposalId', 'value', v)
                        }
                        onRightNullChange={(v) =>
                            updateFilterField('proposalId', 'allowNull', v)
                        }
                        thirdLabel="Module"
                        thirdField={filters.module}
                        thirdOptions={moduleOptions}
                        onThirdValueChange={(v) =>
                            updateFilterField('module', 'value', v)
                        }
                        onThirdNullChange={(v) =>
                            updateFilterField('module', 'allowNull', v)
                        }
                    />
                    {/* Row 4: Module Form Code | Step Code | Calc Step */}
                    <FilterRow
                        leftLabel="Module Form Code"
                        leftField={filters.moduleFormCode}
                        leftOptions={filteredModuleFormCodeOptions}
                        onLeftValueChange={(v) =>
                            updateFilterField('moduleFormCode', 'value', v)
                        }
                        onLeftNullChange={(v) =>
                            updateFilterField('moduleFormCode', 'allowNull', v)
                        }
                        rightLabel="Step Code"
                        rightField={filters.stepCode}
                        rightOptions={stepCodeOptions}
                        onRightValueChange={(v) =>
                            updateFilterField('stepCode', 'value', v)
                        }
                        onRightNullChange={(v) =>
                            updateFilterField('stepCode', 'allowNull', v)
                        }
                        thirdLabel="Calc Step"
                        thirdField={filters.calcStep}
                        thirdOptions={calcStepOptions}
                        onThirdValueChange={(v) =>
                            updateFilterField('calcStep', 'value', v)
                        }
                        onThirdNullChange={(v) =>
                            updateFilterField('calcStep', 'allowNull', v)
                        }
                    />
                    {/* Row 5: API Code — single field in 1st column of 3-col grid */}
                    <FilterRow
                        leftLabel="API Code"
                        leftField={filters.apiCode}
                        leftOptions={apiOptions}
                        onLeftValueChange={(v) =>
                            updateFilterField('apiCode', 'value', v)
                        }
                        onLeftNullChange={(v) =>
                            updateFilterField('apiCode', 'allowNull', v)
                        }
                    />
                </div>
            </div>

            {/* ── SCHEMA & EXPORT OPTIONS ── */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="px-4 pt-3 pb-2">
                    <SectionHeader
                        icon={
                            <Database className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        }
                        title="Schema & Export Options"
                        subtitle="Select the target schema and configure export behaviour"
                    />
                </div>

                {/* Data | Schema Name | Options — single 3-column row
                    Mirrors the Export Config layout in DataChangesTab for visual consistency */}
                <div className="px-4 pb-4 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
                        {/* Data — single-select; changing it resets Schema Name to 'All' */}
                        <Select
                            label="Data*"
                            value={filters.data}
                            onChange={(v) => {
                                setFilters((prev) => ({
                                    ...prev,
                                    data: v != null ? String(v) : '',
                                    schemaName: 'All',
                                }))
                            }}
                            options={dataOptions}
                            placeholder="Select data"
                        />
                        {/*
                         * Schema Name — defaults to 'All' (sentinel).
                         * handleSchemaNameChange removes 'All' when a real schema
                         * is selected, and restores it when the selection is cleared.
                         * 'All' maps to null in the API request (see fetchFullSchemaData).
                         * multiSelect only when Data = 'DML'.
                         */}
                        <Select
                            label="Schema Name"
                            value={filters.schemaName as string | string[]}
                            onChange={handleSchemaNameChange}
                            options={schemaNameOptions}
                            multiSelect={isSchemaMultiSelect}
                            clearable
                        />
                        {/* Options — All Table switch + Is Single File, condensed into 3rd column.
                            All Table ON → triggers API fetch and shows results table.
                            All Table OFF → hides results table, no API call. */}
                        <div className="flex flex-col gap-1.5">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                Options
                            </span>
                            <div className="flex items-center gap-3 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/40">
                                <Switch
                                    checked={filters.allTable}
                                    onChange={handleAllTableChange}
                                    label="All Table"
                                    labelPosition="right"
                                    size="sm"
                                />
                                <div className="w-px h-4 bg-slate-200 dark:bg-slate-600 shrink-0" />
                                <label className="flex items-center gap-2 cursor-pointer shrink-0">
                                    <Checkbox
                                        size="sm"
                                        id="fsd-isSingleFile"
                                        checked={filters.isSingleFile}
                                        onChange={(e) =>
                                            updateField(
                                                'isSingleFile',
                                                e.target.checked
                                            )
                                        }
                                    />
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 select-none whitespace-nowrap">
                                        Is Single File
                                    </span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── ACTION AREA ── */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 shadow-sm">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                        <FileDown className="w-3.5 h-3.5 shrink-0" />
                        <span>
                            Generates a SQL script for the selected schema and
                            entity scope
                        </span>
                    </div>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleDownload}
                        loading={isDownloading}
                    >
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                        Download Table Script
                    </Button>
                </div>
            </div>

            {/* ── RESULTS TABLE ─────────────────────────────────────────────────────
                Shown only when the All Table switch is ON (filters.allTable === true).
                Includes search bar, row selection (checkboxes), and pagination.
            ─────────────────────────────────────────────────────────────────────── */}
            {showResults || isFetchingFullSchema ? (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    {/* Card header */}
                    <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                <Database className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                            </div>
                            <div>
                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {t(
                                        'dbExport.fullSchema.results',
                                        'Results'
                                    )}
                                </span>
                                {totalCount > 0 ? (
                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                        {t(
                                            'dbExport.fullSchema.recordsFound',
                                            '{{count}} record{{plural}} found',
                                            {
                                                count: totalCount,
                                                plural:
                                                    totalCount !== 1 ? 's' : '',
                                            }
                                        )}
                                        {selectedIds.size > 0
                                            ? ` · ${t('dbExport.fullSchema.selectedCount', '{{count}} selected', { count: selectedIds.size })}`
                                            : ''}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        {/* Search bar */}
                        <div className="w-56 shrink-0">
                            <Input
                                size="sm"
                                value={searchQuery}
                                onChange={handleSearchChange}
                                placeholder="Search table, schema, values..."
                                leftIcon={<Search />}
                                clearable
                                onClear={handleClearSearch}
                            />
                        </div>
                    </div>

                    {/* Table */}
                    <div className="p-3">
                        <FullSchemaResultsTable
                            data={paginatedData}
                            isLoading={isFetchingFullSchema}
                            selectedIds={selectedIds}
                            onSelectAll={handleSelectAll}
                            onToggle={handleToggle}
                        />
                    </div>

                    {/* Pagination — shown only when there are enough rows */}
                    {totalCount > PAGE_SIZE ? (
                        <div className="px-4 pb-3">
                            <Pagination
                                currentPage={currentPage}
                                pageSize={PAGE_SIZE}
                                totalCount={totalCount}
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    ) : null}
                </div>
            ) : null}
        </div>
    )
}

export { FullSchemaDownloadTab }
