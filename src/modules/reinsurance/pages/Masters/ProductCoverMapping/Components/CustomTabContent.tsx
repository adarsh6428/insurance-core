/**
 * CustomTabContent - Custom tab content for MapRiGroupToProductModal
 * Features:
 * - Multi-select dropdown with chips display (max 2 visible + count badge)
 * - Dynamic listing table with selected items as dropdown columns
 * - RI Group and Cession Parameter dropdown columns
 * - Add row functionality
 *
 * Props:
 * - riGroups: Shared RI Groups data from parent
 * - isLoadingRiGroups: Loading state from parent
 * - selectedColumns: Selected columns state from parent
 * - onSelectedColumnsChange: Callback to update columns in parent
 * - rows: Table rows state from parent
 * - onRowsChange: Callback to update rows in parent
 */
import { clsx } from 'clsx'
import { AlertTriangle, Loader2, Plus, Trash2 } from 'lucide-react'
import {
    Fragment,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react'

import type { SelectDropdownOption, SelectOption } from '@/components/ui'
import { Select } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { keywordService } from '@/modules/config'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { RIGroup } from '@/types/reinsurance'

import { MultiSelectChipsDropdown } from './MultiSelectChipsDropdown'

// Default column to auto-select
const DEFAULT_COLUMN = 'COVERAGEGROUPCODE'

// ============================================================================
// Types & Interfaces (exported for parent component)
// ============================================================================

/** Extended option that carries the keyword type from the API */
export interface KeywordDropdownOption extends SelectOption {
    type?: string
}

export interface CustomMappingRow {
    id: string
    columnValues: Record<string, string | string[]>
    selectedRiGroupId: string
    selectedCessionParameter: string[]
}

interface CustomTabContentProps {
    riGroups: RIGroup[]
    isLoadingRiGroups: boolean
    selectedColumns: string[]
    onSelectedColumnsChange: (columns: string[]) => void
    rows: CustomMappingRow[]
    onRowsChange: (rows: CustomMappingRow[]) => void
    keywordOptions: SelectDropdownOption[]
    keywordMetaMap?: Record<string, string>
    productId: number
    lob?: string
    preloadedKeywordValues?: Record<string, SelectOption[]>
    onDeleteRow?: (rowId: string) => Promise<void>
    isDeletingRowId?: string | null
    hasProductTabData?: boolean
}

// Helper to create a new empty row (exported for parent)
let rowIdCounter = 0
export const createNewCustomRow = (): CustomMappingRow => ({
    id: `row_${++rowIdCounter}_${Date.now()}`,
    columnValues: {},
    selectedRiGroupId: '',
    selectedCessionParameter: [],
})

// ============================================================================
// Main Component
// ============================================================================

export const CustomTabContent = ({
    riGroups,
    isLoadingRiGroups,
    selectedColumns,
    onSelectedColumnsChange,
    rows,
    onRowsChange,
    keywordOptions,
    // keywordMetaMap, // Not used currently
    productId,
    lob,
    preloadedKeywordValues,
    onDeleteRow,
    isDeletingRowId,
    hasProductTabData,
}: CustomTabContentProps) => {
    const { t } = useTranslation()

    // If Product tab has data, show warning and disable inputs
    if (hasProductTabData) {
        return (
            <div className="space-y-4">
                {/* Warning Message */}
                <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
                    <AlertTriangle className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                            {t(
                                'reinsurance.pages.productCoverMapping.productTabHasData',
                                'Product-level mapping exists'
                            )}
                        </p>
                        <p className="text-sm text-amber-600 dark:text-amber-300 mt-1">
                            {t(
                                'reinsurance.pages.productCoverMapping.deleteProductFirst',
                                'Please delete the product-level mapping in the Product tab before adding custom mappings.'
                            )}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    // ========================================================================
    // State declarations
    // ========================================================================

    // Cache of fetched keyword values for list-type columns
    const [keywordValuesMap, setKeywordValuesMap] = useState<
        Record<string, SelectOption[]>
    >({})
    const fetchedColumnsRef = useRef<Set<string>>(new Set())

    // State for coverage groups from master API filtered by LOB
    const [productCoverageGroupCodes, setProductCoverageGroupCodes] = useState<
        Set<string>
    >(new Set())
    const hasFetchedProductCoverageGroups = useRef(false)

    // ========================================================================
    // Memos
    // ========================================================================

    // Convert SelectDropdownOption[] to SelectOption[] for MultiSelectChipsDropdown compatibility
    const convertedKeywordOptions = useMemo(
        () =>
            keywordOptions.map((opt) => ({
                value: String(opt.value),
                label: opt.label,
                isCustom: false,
            })),
        [keywordOptions]
    )

    // Build a lookup: keyword name → type (e.g. 'List', 'Decimal', etc.)
    const keywordTypeMap = useMemo(() => {
        const map: Record<string, string> = {}
        keywordOptions.forEach((opt) => {
            if (opt.type) {
                map[String(opt.value)] = opt.type
            }
        })
        return map
    }, [keywordOptions])

    // Filter coverage group options based on product-specific coverage groups
    const filteredPreloadedKeywordValues = useMemo(() => {
        if (!preloadedKeywordValues) return undefined

        const filtered: Record<string, SelectOption[]> = {
            ...preloadedKeywordValues,
        }

        // Filter COVERAGEGROUPCODE options if we have product-specific codes
        if (filtered[DEFAULT_COLUMN] && productCoverageGroupCodes.size > 0) {
            filtered[DEFAULT_COLUMN] = filtered[DEFAULT_COLUMN].filter(
                (option) => productCoverageGroupCodes.has(String(option.value))
            )
        }

        return filtered
    }, [preloadedKeywordValues, productCoverageGroupCodes])

    // ========================================================================
    // Callbacks
    // ========================================================================

    // Check if a column keyword is of type 'List'
    const isListType = useCallback(
        (col: string) => keywordTypeMap[col] === 'List',
        [keywordTypeMap]
    )

    // ========================================================================
    // Effects
    // ========================================================================

    // Auto-select COVERAGEGROUPCODE as default column if no columns are selected
    useEffect(() => {
        if (selectedColumns.length === 0 && keywordOptions.length > 0) {
            // Check if COVERAGEGROUPCODE exists in keyword options
            const hasDefaultColumn = keywordOptions.some(
                (opt) => String(opt.value) === DEFAULT_COLUMN
            )
            if (hasDefaultColumn) {
                onSelectedColumnsChange([DEFAULT_COLUMN])
            }
        }
    }, [keywordOptions]) // Only run when keywordOptions are loaded

    // Fetch all coverage groups for filtering (re-runs when lob changes)
    useEffect(() => {
        hasFetchedProductCoverageGroups.current = false
    }, [lob])

    useEffect(() => {
        if (hasFetchedProductCoverageGroups.current) return
        hasFetchedProductCoverageGroups.current = true

        const fetchProductCoverageGroups = async () => {
            try {
                const { companycode, regcode } = getSelectedConfig()
                const res = await apiClient.post<{
                    statusCode: number
                    response: { coveragegroupcode: string; lob?: string }[]
                }>(API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP, {
                    companycode,
                    regcode,
                    ...(lob ? { lob } : {}),
                })
                const codes = new Set<string>(
                    (res.data?.statusCode === 200
                        ? res.data.response || []
                        : []
                    )
                        .map((item) => item.coveragegroupcode)
                        .filter(Boolean)
                )
                setProductCoverageGroupCodes(codes)
            } catch {
                setProductCoverageGroupCodes(new Set())
            }
        }

        fetchProductCoverageGroups()
    }, [])

    // Fetch keyword values via getKeywordValues API for list-type selected columns
    // Skip columns that have preloaded values from the parent
    useEffect(() => {
        const listColumns = selectedColumns.filter(
            (col) =>
                isListType(col) &&
                !fetchedColumnsRef.current.has(col) &&
                !filteredPreloadedKeywordValues?.[col]
        )
        if (listColumns.length === 0) return

        // Mark as fetched immediately to prevent duplicate calls
        listColumns.forEach((col) => fetchedColumnsRef.current.add(col))

        const fetchValues = async () => {
            const results: Record<string, SelectOption[]> = {}
            await Promise.all(
                listColumns.map(async (keyword) => {
                    try {
                        const values = await keywordService.getValues(
                            productId,
                            keyword
                        )
                        results[keyword] = values.map((v) => ({
                            value: v.keywordvalue as string,
                            label: v.keyworddisplay as string,
                        }))
                    } catch {
                        results[keyword] = []
                    }
                })
            )
            setKeywordValuesMap((prev) => ({ ...prev, ...results }))
        }

        fetchValues()
    }, [selectedColumns, isListType, productId, filteredPreloadedKeywordValues])

    // Build RI Group dropdown options from parent data
    const riGroupOptions: SelectOption[] = useMemo(
        () =>
            riGroups.map((group) => ({
                value: group.id,
                label: `${group.groupName} (${group.groupCode})`,
                description:
                    group.groupType === 'PROP'
                        ? 'Proportional'
                        : 'Non-Proportional',
            })),
        [riGroups]
    )

    const getColumnLabel = useCallback(
        (columnValue: string) => {
            const option = keywordOptions.find(
                (o) => String(o.value) === columnValue
            )
            return option?.label || columnValue
        },
        [keywordOptions]
    )

    // Handle adding a new row
    const handleAddRow = useCallback(() => {
        onRowsChange([...rows, createNewCustomRow()])
    }, [rows, onRowsChange])

    // Handle dynamic column value change (string for text input, string[] for list multi-select)
    const handleColumnValueChange = useCallback(
        (rowId: string, columnKey: string, value: string | string[]) => {
            const updatedRows = rows.map((row) =>
                row.id === rowId
                    ? {
                          ...row,
                          columnValues: {
                              ...row.columnValues,
                              [columnKey]: value,
                          },
                      }
                    : row
            )
            onRowsChange(updatedRows)
        },
        [rows, onRowsChange]
    )

    const handleRiGroupChange = useCallback(
        (rowId: string, value: string) => {
            const updatedRows = rows.map((row) =>
                row.id === rowId ? { ...row, selectedRiGroupId: value } : row
            )
            onRowsChange(updatedRows)
        },
        [rows, onRowsChange]
    )

    const handleCessionParameterChange = useCallback(
        (rowId: string, value: string[]) => {
            const updatedRows = rows.map((row) =>
                row.id === rowId
                    ? { ...row, selectedCessionParameter: value }
                    : row
            )
            onRowsChange(updatedRows)
        },
        [rows, onRowsChange]
    )

    return (
        <div className="space-y-4">
            {/* Parameter Selection Dropdown */}
            <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    {t(
                        'reinsurance.pages.productCoverMapping.selectParameters',
                        'Select Parameters'
                    )}
                </label>
                <MultiSelectChipsDropdown
                    value={selectedColumns}
                    onChange={onSelectedColumnsChange}
                    options={convertedKeywordOptions}
                    placeholder={t(
                        'reinsurance.pages.productCoverMapping.selectParametersPlaceholder',
                        'Select parameters to display...'
                    )}
                    maxVisibleChips={2}
                />
            </div>

            {/* Table Section */}
            {selectedColumns.length === 0 && rows.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'reinsurance.pages.productCoverMapping.selectParametersToShowTable',
                            'Select parameters above to display the mapping table'
                        )}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                        {/* Table Container with horizontal scroll */}
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse">
                                {/* Table Header */}
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-slate-800">
                                        {selectedColumns.map((col, index) => (
                                            <Fragment key={col}>
                                                {index > 0 && (
                                                    <th className="px-2 py-3 w-10"></th>
                                                )}
                                                <th
                                                    className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap"
                                                    style={{
                                                        minWidth: '160px',
                                                    }}
                                                >
                                                    {getColumnLabel(col)}
                                                </th>
                                            </Fragment>
                                        ))}
                                        {selectedColumns.length > 0 && (
                                            <th className="px-2 py-3 w-10"></th>
                                        )}
                                        <th
                                            className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap"
                                            style={{ minWidth: '180px' }}
                                        >
                                            {t(
                                                'reinsurance.pages.productCoverMapping.riGroup',
                                                'RI Group'
                                            )}
                                        </th>
                                        <th
                                            className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap"
                                            style={{ minWidth: '180px' }}
                                        >
                                            {t(
                                                'reinsurance.pages.productCoverMapping.cessionParameter',
                                                'Cession Parameter'
                                            )}
                                        </th>
                                        {/* Actions Column */}
                                        <th
                                            className="px-4 py-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap"
                                            style={{ minWidth: '80px' }}
                                        >
                                            {t('common.actions', 'Actions')}
                                        </th>
                                    </tr>
                                </thead>

                                {/* Table Body */}
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                    {rows.map((row) => (
                                        <tr
                                            key={row.id}
                                            className="bg-white dark:bg-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                                        >
                                            {/* Dynamic Column Cells */}
                                            {selectedColumns.map(
                                                (col, index) => (
                                                    <Fragment key={col}>
                                                        {index > 0 && (
                                                            <td className="px-2 py-3 align-middle text-center">
                                                                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                                                    AND
                                                                </span>
                                                            </td>
                                                        )}
                                                        <td className="px-4 py-3 align-middle">
                                                            {isListType(col) ? (
                                                                <MultiSelectChipsDropdown
                                                                    value={
                                                                        (Array.isArray(
                                                                            row
                                                                                .columnValues[
                                                                                col
                                                                            ]
                                                                        )
                                                                            ? row
                                                                                  .columnValues[
                                                                                  col
                                                                              ]
                                                                            : []) as string[]
                                                                    }
                                                                    onChange={(
                                                                        val
                                                                    ) =>
                                                                        handleColumnValueChange(
                                                                            row.id,
                                                                            col,
                                                                            val
                                                                        )
                                                                    }
                                                                    options={
                                                                        filteredPreloadedKeywordValues?.[
                                                                            col
                                                                        ] ??
                                                                        keywordValuesMap[
                                                                            col
                                                                        ] ??
                                                                        []
                                                                    }
                                                                    placeholder={t(
                                                                        'common.select',
                                                                        'Select...'
                                                                    )}
                                                                />
                                                            ) : (
                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        row
                                                                            .columnValues[
                                                                            col
                                                                        ]
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        handleColumnValueChange(
                                                                            row.id,
                                                                            col,
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    placeholder={t(
                                                                        'common.enterValue',
                                                                        'Enter value...'
                                                                    )}
                                                                    className={clsx(
                                                                        'w-full h-9 px-3 text-sm rounded-lg',
                                                                        'bg-white dark:bg-slate-800',
                                                                        'border border-slate-200 dark:border-slate-600',
                                                                        'text-slate-900 dark:text-white',
                                                                        'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                                                                        'focus:outline-hidden focus:ring-2 focus:border-primary-500 dark:focus:border-primary-400',
                                                                        'transition-all duration-200'
                                                                    )}
                                                                    style={
                                                                        {
                                                                            '--tw-ring-color':
                                                                                'rgb(var(--color-primary-500) / 0.3)',
                                                                        } as React.CSSProperties
                                                                    }
                                                                />
                                                            )}
                                                        </td>
                                                    </Fragment>
                                                )
                                            )}

                                            {/* Separator */}
                                            {selectedColumns.length > 0 && (
                                                <td className="px-2 py-3 align-middle text-center">
                                                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                                        IS
                                                    </span>
                                                </td>
                                            )}

                                            {/* RI Group Dropdown */}
                                            <td className="px-4 py-3 align-middle">
                                                {isLoadingRiGroups ? (
                                                    <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                                                ) : (
                                                    <Select
                                                        value={
                                                            row.selectedRiGroupId
                                                        }
                                                        onChange={(val) =>
                                                            handleRiGroupChange(
                                                                row.id,
                                                                val as string
                                                            )
                                                        }
                                                        options={riGroupOptions}
                                                        placeholder={t(
                                                            'reinsurance.pages.productCoverMapping.selectRiGroupPlaceholder',
                                                            'Select RI Group...'
                                                        )}
                                                        searchable
                                                        clearable
                                                        size="sm"
                                                    />
                                                )}
                                            </td>

                                            {/* Cession Parameter Dropdown */}
                                            <td className="px-4 py-3 align-middle">
                                                <MultiSelectChipsDropdown
                                                    value={
                                                        row.selectedCessionParameter
                                                    }
                                                    onChange={(val) =>
                                                        handleCessionParameterChange(
                                                            row.id,
                                                            val
                                                        )
                                                    }
                                                    options={
                                                        convertedKeywordOptions
                                                    }
                                                    placeholder={t(
                                                        'reinsurance.pages.productCoverMapping.selectCessionParameter',
                                                        'Select parameter...'
                                                    )}
                                                />
                                            </td>

                                            {/* Delete Action */}
                                            <td className="px-4 py-3 align-middle text-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onDeleteRow?.(row.id)
                                                    }
                                                    disabled={
                                                        isDeletingRowId ===
                                                        row.id
                                                    }
                                                    className={clsx(
                                                        'p-2 rounded-lg',
                                                        'text-red-500 dark:text-red-400',
                                                        'hover:bg-red-50 dark:hover:bg-red-900/20',
                                                        'disabled:opacity-50 disabled:cursor-not-allowed',
                                                        'transition-colors'
                                                    )}
                                                    title={t(
                                                        'common.delete',
                                                        'Delete'
                                                    )}
                                                >
                                                    {isDeletingRowId ===
                                                    row.id ? (
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <Trash2 className="w-4 h-4" />
                                                    )}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Add Row Button */}
                    <button
                        type="button"
                        onClick={handleAddRow}
                        className={clsx(
                            'flex items-center justify-self-end gap-2 px-4 py-2 rounded-lg',
                            'text-sm font-medium',
                            'text-primary-600 dark:text-primary-400',
                            'bg-primary-50 dark:bg-slate-700',
                            'border border-primary-200 dark:border-slate-600',
                            'hover:bg-primary-100 dark:hover:bg-slate-600',
                            'transition-colors'
                        )}
                    >
                        <Plus className="w-4 h-4" />
                        {t(
                            'reinsurance.pages.productCoverMapping.addRow',
                            'Add Row'
                        )}
                    </button>
                </div>
            )}

            {/* Info text */}
            {(selectedColumns.length > 0 || rows.length > 0) && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-4">
                    {t(
                        'reinsurance.pages.productCoverMapping.customMappingInfo',
                        'Configure custom mappings by selecting values for each column. Changes will be saved when you submit.'
                    )}
                </p>
            )}
        </div>
    )
}

export default CustomTabContent
