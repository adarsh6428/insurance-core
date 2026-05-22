import React, { useMemo, useEffect, useRef, useState, useCallback } from 'react'
import { useForm, FormProvider, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
    Download,
    Rocket,
    SlidersHorizontal,
    CalendarDays,
    FileCode,
    Search,
    Database,
    Layers,
    Table2,
    History,
    AlertTriangle,
} from 'lucide-react'
import clsx from 'clsx'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/form-inputs/Input'
import { DraggableTable } from '@/components/ui/DraggableTable'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { Select } from '@/components/ui/form-inputs/Select'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { RHFDateInput } from '@/components/ui/form-inputs/rhf'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { Pagination } from '@/components/ui/Pagination'
import { Tooltip } from '@/components/ui/Tooltip'
import { toast } from '@/utils/toast'
import { FilterRow } from './FilterRow'
import { DirectDeployModal } from './DirectDeployModal'
import {
    DB_EXPORT_TYPES,
    QUICK_PRESETS,
} from '@modules/config/constants/ADMIN/dbExport.constants'
import type {
    IDataChangesFilters,
    IDBModifiedTableItem,
    ExportType,
    IDataChangesTabProps,
} from '@modules/config/types/ADMIN/dbExport.types'
import { dateFilterSchema } from '../schemas/dbExport.schema'
import type { DateFilterFormData } from '../schemas/dbExport.schema'

// ============ CONSTANTS ============

/** Rows visible per page in the results table */
const PAGE_SIZE = 20

// ============ EXPORT TYPE META ============

const EXPORT_TYPE_META: Record<
    ExportType,
    { icon: React.ReactNode; tooltip: string }
> = {
    ALL: {
        icon: <Layers className="w-3.5 h-3.5" />,
        tooltip:
            'Export all records — includes both table-level changes and detailed changelog entries',
    },
    TABLE: {
        icon: <Table2 className="w-3.5 h-3.5" />,
        tooltip:
            'Export table changes only — rows that were inserted, updated, or deleted',
    },
    CHANGELOG: {
        icon: <History className="w-3.5 h-3.5" />,
        tooltip:
            'Export changelog entries — shows which specific columns were modified with their changed values',
    },
}

// ============ DATE HELPERS ============
const toLocalISO = (d: Date) => {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}
/** Returns today's date as a datetime string with the given time (HH:mm:ss) */
const todayWithTime = (time: string) => `${toLocalISO(new Date())} ${time}`

/** Returns a date N days ago as a datetime string with the given time (HH:mm:ss) */
const subtractDaysWithTime = (days: number, time: string) => {
    const d = new Date()
    d.setDate(d.getDate() - days)
    return `${toLocalISO(d)} ${time}`
}

// ============ SCHEMA NAME HELPERS ============

/**
 * Converts a Select onChange value to a string array.
 * Used to normalise multi-select output before applying "All" logic.
 */
const toStringArray = (v: SelectValue | SelectValue[]): string[] => {
    if (Array.isArray(v)) return v.map(String)
    return v != null && v !== '' ? [String(v)] : []
}

/**
 * Resolves the next schemaName state after a multiSelect onChange event.
 *
 * Rules:
 *  - Empty selection            → restore sentinel 'All'
 *  - 'All' already selected,
 *    user adds more items       → strip 'All', keep the new items
 *  - 'All' not selected,
 *    user picks 'All'           → set to just 'All'
 *  - Normal selection           → use as-is
 */
const resolveSchemaName = (
    newValues: string[],
    prevValues: string[]
): string | string[] => {
    const prevHadAll = prevValues.some((s) => s.toLowerCase() === 'all')
    const newHasAll = newValues.some((s) => s.toLowerCase() === 'all')

    if (newValues.length === 0) {
        // User cleared everything → restore 'All'
        return 'All'
    }
    if (prevHadAll && newHasAll) {
        // 'All' was already there; user added other items → remove 'All'
        const withoutAll = newValues.filter((s) => s.toLowerCase() !== 'all')
        return withoutAll.length === 0 ? 'All' : withoutAll
    }
    if (!prevHadAll && newHasAll) {
        // User explicitly selected 'All' → keep only 'All'
        return 'All'
    }
    // No 'All' involved — plain multi-select behaviour
    return newValues.length === 1 ? newValues[0] : newValues
}

// ============ SECTION HEADER ============
const SectionHeader = ({
    icon,
    title,
    subtitle,
}: {
    icon: React.ReactNode
    title: string
    subtitle?: string
}) => (
    <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-700">
        <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
            {icon}
        </div>
        <div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {title}
            </span>
            {subtitle ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    {subtitle}
                </p>
            ) : null}
        </div>
    </div>
)

// ============ EXPORT TYPE SELECTOR ============
const ExportTypeSelector = ({
    value,
    onChange,
}: {
    value: ExportType
    onChange: (v: ExportType) => void
}) => (
    <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Export Type
        </span>
        {/* Mobile: full-width buttons (flex-1). sm+: shrink to fit content. */}
        {/*
         * Layout chain:
         *   outer div (flex, w-full)
         *     → wrapper div (flex-1, owns the border-r divider via last:border-r-0)
         *       → Tooltip (className="w-full" → inline-flex w-full, fills wrapper)
         *         → Button (w-full, fills Tooltip)
         * Putting the divider on the wrapper div means :last-child correctly targets
         * the 3rd slot — not each Tooltip's single child (which would strip all borders).
         */}
        <div className="flex rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden h-9 w-full">
            {DB_EXPORT_TYPES.map((type) => {
                const meta = EXPORT_TYPE_META[type.value]
                return (
                    <div
                        key={type.value}
                        className="flex-1 flex border-r border-slate-200 dark:border-slate-600 last:border-r-0"
                    >
                        <Tooltip
                            content={meta.tooltip}
                            position="top"
                            delay={300}
                            className="w-full"
                        >
                            <Button
                                type="button"
                                onClick={() => onChange(type.value)}
                                variant={
                                    value === type.value ? 'primary' : 'ghost'
                                }
                                className={clsx(
                                    'w-full rounded-none! text-xs h-full px-3 whitespace-nowrap flex items-center justify-center gap-1.5',
                                    value !== type.value &&
                                        'bg-white! dark:bg-slate-800! hover:bg-slate-50! dark:hover:bg-slate-700!'
                                )}
                            >
                                {meta.icon}
                                {type.label}
                            </Button>
                        </Tooltip>
                    </div>
                )
            })}
        </div>
    </div>
)

// ============ RESULTS TABLE ============

/**
 * Renders the fetched data in a draggable table.
 * Search is handled externally (data is pre-filtered + paginated before reaching here).
 * Checkbox select-all / individual toggle mirrors FullSchemaDownloadTab.
 */
const ResultsTable = ({
    data,
    exportType,
    isLoading,
    selectedIds,
    onSelectAll,
    onToggle,
}: {
    data: IDBModifiedTableItem[]
    exportType: ExportType
    isLoading: boolean
    selectedIds: Set<number>
    onSelectAll: () => void
    onToggle: (id: number) => void
}) => {
    // allSelected / someSelected reflect only the current page (data = paginatedData)
    const allSelected =
        data.length > 0 && data.every((r) => selectedIds.has(r.id))
    const someSelected = selectedIds.size > 0 && !allSelected

    /** Keys that should be highlighted in the changelog JSON output */
    const HIGHLIGHTED_KEYS = new Set(['regcode', 'companycode'])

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

    const baseColumns: IDraggableColumn<IDBModifiedTableItem>[] = [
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

    const changelogColumn: IDraggableColumn<IDBModifiedTableItem> = {
        key: 'changecolumnjson',
        header: 'Changed Columns',
        render: (row) => {
            if (!row.changecolumnjson) {
                return (
                    <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                        —
                    </span>
                )
            }
            try {
                const parsed = JSON.parse(row.changecolumnjson) as Record<
                    string,
                    string
                >
                return (
                    <div className="flex flex-wrap gap-1">
                        {Object.entries(parsed).map(([k, v]) => {
                            const isHighlighted = HIGHLIGHTED_KEYS.has(
                                k.toLowerCase()
                            )
                            return (
                                <span
                                    key={k}
                                    className={clsx(
                                        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs border',
                                        isHighlighted
                                            ? 'bg-emerald-50 dark:bg-emerald-900/25 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700'
                                            : 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-100 dark:border-blue-800'
                                    )}
                                >
                                    <span
                                        className={clsx(
                                            'font-semibold',
                                            isHighlighted &&
                                                'text-emerald-800 dark:text-emerald-200'
                                        )}
                                    >
                                        {k}:
                                    </span>
                                    <span>{v}</span>
                                </span>
                            )
                        })}
                    </div>
                )
            } catch {
                return (
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
                        {row.changecolumnjson}
                    </span>
                )
            }
        },
    }

    // Last Updated By column — only shown for CHANGELOG export type
    const lastUpdatedByColumn: IDraggableColumn<IDBModifiedTableItem> = {
        key: 'lastupdatedby',
        header: 'Last Updated By',
        render: (row) => (
            <span className="text-xs text-slate-700 dark:text-slate-300">
                {row.lastupdatedby ?? '—'}
            </span>
        ),
    }

    const columns =
        exportType === 'CHANGELOG'
            ? [...baseColumns, changelogColumn, lastUpdatedByColumn]
            : baseColumns

    return (
        <DraggableTable
            columns={columns}
            data={data}
            keyExtractor={(item) => String(item.id)}
            // Search is handled externally — disable DraggableTable's internal search
            config={{ enableDragDrop: false, enableSearch: false }}
            loading={isLoading}
            emptyMessage="No records found. Adjust filters and click Fetch."
        />
    )
}

// ============ MAIN COMPONENT ============
const DataChangesTab: React.FC<IDataChangesTabProps> = ({
    filters,
    dropdownOptions,
    isDownloading,
    isDeploying,
    isFetchingData,
    fetchedData,
    onFilterChange,
    onExportTypeChange,
    onFetchData,
    onDownloadScript,
    onDirectDeploy,
}) => {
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
    } = dropdownOptions

    const isFetchMode =
        filters.exportType === 'TABLE' || filters.exportType === 'CHANGELOG'

    // ── Date form — fixes timezone off-by-one via storeAsString ─────────────
    const dateForm = useForm<DateFilterFormData>({
        resolver: zodResolver(dateFilterSchema),
        defaultValues: {
            fromDate: filters.fromDate || '',
            toDate: filters.toDate || '',
        },
    })
    const fromDateVal = useWatch({
        control: dateForm.control,
        name: 'fromDate',
    })
    const toDateVal = useWatch({ control: dateForm.control, name: 'toDate' })

    const prevFromDate = useRef(filters.fromDate)
    const prevToDate = useRef(filters.toDate)
    const [activePreset, setActivePreset] = useState<number | null>(null)
    const isPresetChanging = useRef(false)

    useEffect(() => {
        if (fromDateVal !== prevFromDate.current) {
            prevFromDate.current = fromDateVal
            onFilterChange('fromDate', fromDateVal)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fromDateVal])

    useEffect(() => {
        if (toDateVal !== prevToDate.current) {
            prevToDate.current = toDateVal
            onFilterChange('toDate', toDateVal)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [toDateVal])

    // Clear active preset when user manually changes a date
    useEffect(() => {
        if (!isPresetChanging.current) {
            setActivePreset(null)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fromDateVal, toDateVal])

    const applyPreset = useCallback(
        (days: number, idx: number) => {
            isPresetChanging.current = true
            setActivePreset(idx)
            dateForm.setValue(
                'fromDate',
                days === 0
                    ? todayWithTime('00:00:00')
                    : subtractDaysWithTime(days, '00:00:00')
            )
            dateForm.setValue('toDate', todayWithTime('23:59:00'))
            Promise.resolve().then(() => {
                isPresetChanging.current = false
            })
        },
        [dateForm]
    )

    // ── Direct Deploy modal state ────────────────────────────────────────────
    const [isDirectDeployModalOpen, setIsDirectDeployModalOpen] =
        useState(false)

    // ── Search & pagination state ────────────────────────────────────────────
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

    // ── Row selection state ──────────────────────────────────────────────────
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

    // ── Validation state ─────────────────────────────────────────────────────
    const [showRegcodeError, setShowRegcodeError] = useState(false)

    // ── Filter snapshot — tracks filters at time of last fetch ───────────────
    const [filterSnapshot, setFilterSnapshot] = useState<string | null>(null)

    // Reset selection, search, and page whenever a new fetch completes
    useEffect(() => {
        setSelectedIds(new Set())
        setSearchQuery('')
        setDebouncedSearchQuery('')
        setCurrentPage(1)
    }, [fetchedData])

    // ── Computed: filter-change detection ────────────────────────────────────
    const hasFilterChanges = useMemo(() => {
        if (!filterSnapshot || fetchedData.length === 0) return false
        return JSON.stringify(filters) !== filterSnapshot
    }, [filters, filterSnapshot, fetchedData.length])

    // ── Computed: regcode validation error ───────────────────────────────────
    const regcodeError = useMemo(() => {
        if (!showRegcodeError) return undefined
        const val = filters.regcode.value
        const isEmpty = Array.isArray(val)
            ? val.length === 0 || val.every((v) => !v)
            : !val
        return isEmpty ? 'Regcode is required' : undefined
    }, [showRegcodeError, filters.regcode.value])

    // Clear regcode error once user selects a value
    useEffect(() => {
        if (showRegcodeError && !regcodeError) {
            setShowRegcodeError(false)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [regcodeError])

    // ── Computed: search-filtered and paginated slices ───────────────────────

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
        if (!debouncedSearchQuery.trim()) return fetchedData

        // Split by comma or space, filter out empty tokens from trailing delimiters
        const terms = debouncedSearchQuery
            .split(/[,\s]+/)
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)

        if (terms.length === 0) return fetchedData

        return fetchedData.filter((row) => {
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
    }, [fetchedData, debouncedSearchQuery])

    const totalFilteredCount = filteredData.length

    /** Slice of filteredData for the current page — passed to ResultsTable */
    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE
        return filteredData.slice(start, start + PAGE_SIZE)
    }, [filteredData, currentPage])

    // ── Handlers ─────────────────────────────────────────────────────────────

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

    /**
     * Toggles selection for all rows on the CURRENT page only.
     * Selection persists across pages, so the user can select rows from
     * multiple pages before downloading.
     */
    const handleSelectAll = useCallback(() => {
        const currentPageIds = new Set(paginatedData.map((r) => r.id))
        const allCurrentSelected = paginatedData.every((r) =>
            selectedIds.has(r.id)
        )
        if (allCurrentSelected) {
            setSelectedIds((prev) => {
                const next = new Set(prev)
                currentPageIds.forEach((id) => next.delete(id))
                return next
            })
        } else {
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

    /**
     * Validates required fields (regcode, fromDate, toDate) before fetching.
     * Shows inline errors below the relevant inputs if validation fails.
     * Snapshots the current filters on a successful fetch so we can detect
     * when the user modifies filters after data has been loaded.
     */
    const handleFetchClick = useCallback(async () => {
        const regcodeVal = filters.regcode.value
        const isRegcodeEmpty = Array.isArray(regcodeVal)
            ? regcodeVal.length === 0 || regcodeVal.every((v) => !v)
            : !regcodeVal

        const isDateValid = await dateForm.trigger(['fromDate', 'toDate'])

        if (isRegcodeEmpty) setShowRegcodeError(true)

        if (isRegcodeEmpty || !isDateValid) return

        setShowRegcodeError(false)
        setFilterSnapshot(JSON.stringify(filters))
        onFetchData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters, dateForm, onFetchData])

    /**
     * Collects all selected rows from the FULL fetchedData (not just current page)
     * and passes them to the parent's download handler.
     */
    const handleDownloadClick = useCallback(async () => {
        const selectedRows = fetchedData.filter((r) => selectedIds.has(r.id))
        onDownloadScript(selectedRows)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fetchedData, selectedIds, onDownloadScript])

    // ── Schema name — "All" smart handler ────────────────────────────────────
    /**
     * Handles schema name multi-select changes with "All" sentinel logic:
     *  - 'All' shown on load; disappears when user selects a real schema
     *  - User clearing all selections restores 'All'
     *  - User explicitly clicking 'All' resets to only 'All'
     * In the API, 'All' is converted to null (see handleFetchData in useDBExport).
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
            onFilterChange(
                'schemaName',
                resolveSchemaName(newValues, prevValues)
            )
        },
        [filters.schemaName, onFilterChange]
    )

    // ── Cascade-filtered sub-options ─────────────────────────────────────────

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

    // Shorthand updaters for IFilterField sub-properties
    const makeFieldUpdater =
        (field: keyof IDataChangesFilters) =>
        (sub: 'value' | 'allowNull') =>
        (v: string | string[] | boolean) =>
            onFilterChange(field, {
                ...(filters[field] as {
                    value: string | string[]
                    allowNull: boolean
                }),
                [sub]: v,
            })

    const rc = makeFieldUpdater('regcode')
    const cc = makeFieldUpdater('companyCode')
    const lob = makeFieldUpdater('lob')
    const sublob = makeFieldUpdater('subLob')
    const txCode = makeFieldUpdater('transactionCode')
    const prodId = makeFieldUpdater('productId')
    const riderId = makeFieldUpdater('riderId')
    const propId = makeFieldUpdater('proposalId')
    const mod = makeFieldUpdater('module')
    const modForm = makeFieldUpdater('moduleFormCode')
    const step = makeFieldUpdater('stepCode')
    const calc = makeFieldUpdater('calcStep')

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
                        leftError={regcodeError}
                        leftField={filters.regcode}
                        leftOptions={regcodeOptions}
                        onLeftValueChange={
                            rc('value') as (v: string | string[]) => void
                        }
                        onLeftNullChange={
                            rc('allowNull') as (v: boolean) => void
                        }
                        rightLabel="Company Code"
                        rightField={filters.companyCode}
                        rightOptions={companyOptions}
                        onRightValueChange={
                            cc('value') as (v: string | string[]) => void
                        }
                        onRightNullChange={
                            cc('allowNull') as (v: boolean) => void
                        }
                        thirdLabel="LOB"
                        thirdField={filters.lob}
                        thirdOptions={lobOptions}
                        onThirdValueChange={
                            lob('value') as (v: string | string[]) => void
                        }
                        onThirdNullChange={
                            lob('allowNull') as (v: boolean) => void
                        }
                    />
                    {/* Row 2: Sub LOB | Transaction Code | Product Id */}
                    <FilterRow
                        leftLabel="Sub LOB"
                        leftField={filters.subLob}
                        leftOptions={filteredSublobOptions}
                        onLeftValueChange={
                            sublob('value') as (v: string | string[]) => void
                        }
                        onLeftNullChange={
                            sublob('allowNull') as (v: boolean) => void
                        }
                        rightLabel="Transaction Code"
                        rightField={filters.transactionCode}
                        rightOptions={transactionCodeOptions}
                        onRightValueChange={
                            txCode('value') as (v: string | string[]) => void
                        }
                        onRightNullChange={
                            txCode('allowNull') as (v: boolean) => void
                        }
                        thirdLabel="Product Id"
                        thirdField={filters.productId}
                        thirdOptions={filteredProductOptions}
                        onThirdValueChange={
                            prodId('value') as (v: string | string[]) => void
                        }
                        onThirdNullChange={
                            prodId('allowNull') as (v: boolean) => void
                        }
                    />
                    {/* Row 3: Rider Id | Proposal Id | Module */}
                    <FilterRow
                        leftLabel="Rider Id"
                        leftField={filters.riderId}
                        leftOptions={filteredProductOptions}
                        onLeftValueChange={
                            riderId('value') as (v: string | string[]) => void
                        }
                        onLeftNullChange={
                            riderId('allowNull') as (v: boolean) => void
                        }
                        rightLabel="Proposal Id"
                        rightField={filters.proposalId}
                        rightOptions={proposalIdOptions}
                        onRightValueChange={
                            propId('value') as (v: string | string[]) => void
                        }
                        onRightNullChange={
                            propId('allowNull') as (v: boolean) => void
                        }
                        thirdLabel="Module"
                        thirdField={filters.module}
                        thirdOptions={moduleOptions}
                        onThirdValueChange={
                            mod('value') as (v: string | string[]) => void
                        }
                        onThirdNullChange={
                            mod('allowNull') as (v: boolean) => void
                        }
                    />
                    {/* Row 4: Module Form Code | Step Code | Calc Step */}
                    <FilterRow
                        leftLabel="Module Form Code"
                        leftField={filters.moduleFormCode}
                        leftOptions={filteredModuleFormCodeOptions}
                        onLeftValueChange={
                            modForm('value') as (v: string | string[]) => void
                        }
                        onLeftNullChange={
                            modForm('allowNull') as (v: boolean) => void
                        }
                        rightLabel="Step Code"
                        rightField={filters.stepCode}
                        rightOptions={stepCodeOptions}
                        onRightValueChange={
                            step('value') as (v: string | string[]) => void
                        }
                        onRightNullChange={
                            step('allowNull') as (v: boolean) => void
                        }
                        thirdLabel="Calc Step"
                        thirdField={filters.calcStep}
                        thirdOptions={calcStepOptions}
                        onThirdValueChange={
                            calc('value') as (v: string | string[]) => void
                        }
                        onThirdNullChange={
                            calc('allowNull') as (v: boolean) => void
                        }
                    />
                    {/* Row 5: API Code — Select with inline Allow Null checkbox */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                        <div className="flex items-end gap-2">
                            <div className="flex-1 min-w-0">
                                <Select
                                    label="API Code"
                                    value={
                                        filters.apiCode.value as
                                            | SelectValue
                                            | SelectValue[]
                                    }
                                    onChange={(v) =>
                                        onFilterChange('apiCode', {
                                            ...filters.apiCode,
                                            value: Array.isArray(v)
                                                ? v.map(String)
                                                : v != null
                                                  ? String(v)
                                                  : '',
                                        })
                                    }
                                    options={apiOptions}
                                    placeholder="Select..."
                                    multiSelect
                                    clearable
                                />
                            </div>
                            {/* Allow Null toggle — included/excluded null records from results */}
                            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none self-end pb-2 shrink-0">
                                <Checkbox
                                    size="sm"
                                    checked={filters.apiCode.allowNull}
                                    onChange={(e) =>
                                        onFilterChange('apiCode', {
                                            ...filters.apiCode,
                                            allowNull: e.target.checked,
                                        })
                                    }
                                />
                                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                    null
                                </span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── EXPORT CONFIG ── */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="px-4 pt-3 pb-2">
                    <SectionHeader
                        icon={
                            <FileCode className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                        }
                        title="Export Configuration"
                        subtitle="Select schema, API code, and output options"
                    />
                </div>
                {/* Schema Name | Is Single File | Export Type — single 3-column row
                    All three export-config controls sit on the same line for compactness */}
                <div className="px-4 pb-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
                        {/*
                         * Schema Name — defaults to 'All' (sentinel).
                         * handleSchemaNameChange removes 'All' when a real schema
                         * is selected, and restores it when the selection is cleared.
                         * 'All' maps to null in the API request (see useDBExport).
                         */}
                        <Select
                            label="Schema Name"
                            value={filters.schemaName as string | string[]}
                            onChange={handleSchemaNameChange}
                            options={schemaNameOptions}
                            placeholder="Select schema..."
                            clearable
                            multiSelect
                        />
                        {/* Is Single File — checkbox wrapped in a styled label to match input height */}
                        <label className="flex items-center gap-2 cursor-pointer h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/40">
                            <Checkbox
                                size="sm"
                                id="isSingleFile"
                                checked={filters.isSingleFile}
                                onChange={(e) =>
                                    onFilterChange(
                                        'isSingleFile',
                                        e.target.checked
                                    )
                                }
                            />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 select-none">
                                Is Single File
                            </span>
                        </label>
                        {/* Export Type — fills the 3rd column; buttons flex to fill available width */}
                        <ExportTypeSelector
                            value={filters.exportType}
                            onChange={onExportTypeChange}
                        />
                    </div>
                </div>
            </div>

            {/* ── DATE RANGE ── */}
            <FormProvider {...dateForm}>
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    <div className="flex items-center justify-between gap-2.5 px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                <CalendarDays className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                            </div>
                            <div>
                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    Date Range
                                </span>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                    Filter changes within a specific time window
                                </p>
                            </div>
                        </div>
                        {/* Quick presets — desktop */}
                        <div className="hidden sm:flex items-center gap-1.5">
                            {QUICK_PRESETS.map((preset, idx) => (
                                <Button
                                    key={preset.label}
                                    type="button"
                                    size="sm"
                                    variant={
                                        activePreset === idx
                                            ? 'primary'
                                            : 'ghost'
                                    }
                                    onClick={() =>
                                        applyPreset(preset.days, idx)
                                    }
                                >
                                    {preset.label}
                                </Button>
                            ))}
                        </div>
                    </div>
                    <div className="px-4 py-3 space-y-2.5">
                        {/* Quick presets — mobile */}
                        <div className="flex sm:hidden items-center gap-1.5 flex-wrap">
                            {QUICK_PRESETS.map((preset, idx) => (
                                <Button
                                    key={preset.label}
                                    type="button"
                                    size="sm"
                                    variant={
                                        activePreset === idx
                                            ? 'primary'
                                            : 'ghost'
                                    }
                                    onClick={() =>
                                        applyPreset(preset.days, idx)
                                    }
                                >
                                    {preset.label}
                                </Button>
                            ))}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            <RHFDateInput
                                name="fromDate"
                                label="From Date & Time"
                                required
                                storeAsString
                                showClear
                                enableTime
                            />
                            <RHFDateInput
                                name="toDate"
                                label="To Date & Time"
                                required
                                storeAsString
                                showClear
                                enableTime
                            />
                        </div>
                    </div>
                </div>
            </FormProvider>

            {/* ── ACTIONS ── */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm px-4 py-3">
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {isFetchMode ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleFetchClick}
                            loading={isFetchingData}
                            disabled={isDownloading || isDeploying}
                        >
                            <Search className="w-3.5 h-3.5 mr-1.5" />
                            Fetch Data
                        </Button>
                    ) : null}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadClick}
                        loading={isDownloading}
                        disabled={isDeploying || isFetchingData}
                    >
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                        Download Script
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            if (!filters.fromDate) {
                                toast.error('Please select the from date')
                                return
                            }
                            setIsDirectDeployModalOpen(true)
                        }}
                        loading={isDeploying}
                        disabled={isDownloading || isFetchingData}
                    >
                        <Rocket className="w-3.5 h-3.5 mr-1.5" />
                        Direct Deploy
                    </Button>
                </div>
            </div>

            {/* ── CHANGES DETECTED BANNER ──
                Shown when the user has fetched data and then modified any filter.
                Prompts the user to re-fetch to get updated results.
            ── */}
            {fetchedData.length > 0 && hasFilterChanges && (
                <div className="flex items-center gap-2.5 px-4 py-2.5 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/60 rounded-xl">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500 dark:text-amber-400" />
                    <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                        Changes detected — click{' '}
                        <span className="font-semibold">Fetch Data</span> to
                        refresh results with the updated filters.
                    </p>
                </div>
            )}

            {/* ── FETCH RESULTS TABLE ─────────────────────────────────────────────────
                Shown only when fetch mode is active and data exists (or is loading).
                Includes an external search bar, paginated table, and Pagination control.
            ─────────────────────────────────────────────────────────────────────────── */}
            {isFetchMode && (fetchedData.length > 0 || isFetchingData) ? (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    {/* Card header: title + search bar */}
                    <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                <Database className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                            </div>
                            <div>
                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    Results
                                </span>
                                {fetchedData.length > 0 ? (
                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                        {totalFilteredCount} record
                                        {totalFilteredCount !== 1 ? 's' : ''}
                                        {debouncedSearchQuery.trim()
                                            ? ` matching "${debouncedSearchQuery.trim()}"`
                                            : ''}
                                        {selectedIds.size > 0
                                            ? ` · ${selectedIds.size} selected`
                                            : ''}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        {/* External search bar */}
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

                    {/* Paginated table — receives the current page slice */}
                    <div className="p-3">
                        <ResultsTable
                            data={paginatedData}
                            exportType={filters.exportType}
                            isLoading={isFetchingData}
                            selectedIds={selectedIds}
                            onSelectAll={handleSelectAll}
                            onToggle={handleToggle}
                        />
                    </div>

                    {/* Pagination — shown only when there are more rows than PAGE_SIZE */}
                    {totalFilteredCount > PAGE_SIZE ? (
                        <div className="px-4 pb-3">
                            <Pagination
                                currentPage={currentPage}
                                pageSize={PAGE_SIZE}
                                totalCount={totalFilteredCount}
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    ) : null}
                </div>
            ) : null}

            {/*
             * DirectDeployModal
             * Opens when the user clicks "Direct Deploy".
             * regcodeOptions comes from the same master used in Entity Filters.
             * The actual deploy API call is wired in useDBExport via onDirectDeploy.
             */}
            <DirectDeployModal
                isOpen={isDirectDeployModalOpen}
                onClose={() => setIsDirectDeployModalOpen(false)}
                onDeploy={(deploymentServer) => {
                    const selectedRows = fetchedData.filter((r) =>
                        selectedIds.has(r.id)
                    )
                    onDirectDeploy(selectedRows, deploymentServer, () =>
                        setIsDirectDeployModalOpen(false)
                    )
                }}
                regcodeOptions={regcodeOptions}
                isDeploying={isDeploying}
            />
        </div>
    )
}

export { DataChangesTab }
