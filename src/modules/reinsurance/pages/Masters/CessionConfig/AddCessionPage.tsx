/**
 * AddCessionPage - Full page for adding/editing cession configuration
 * Supports three basis types: Product, Coverage, Custom
 * Product is pre-selected before navigating to this page
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useParams, useLocation } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/context/LanguageContext'
import { queryKeys } from '@/lib/queryClient'
import {
    ArrowLeft,
    Save,
    X,
    Plus,
    Trash2,
    Layers,
    Package,
    Shield,
    Settings,
    ChevronDown,
    GitBranch,
    SplitSquareVertical,
    FileText,
} from 'lucide-react'
import { Button, IconButton, SectionLoader } from '@/components/ui'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'
import { useGoBack } from '@/hooks'
import { clsx } from 'clsx'
import type {
    CessionBasis,
    CessionFormData,
    CessionProductMapping,
    CessionWhereCondition,
    IProgramConditionGroup,
    IProgramConditionRule,
    ISplitParameterConfig,
} from './types'

// Type for product passed via route state
interface SelectedProduct {
    productCode: string
    productName: string
    productId: number
}

// RI Cession Group interface (from API)
interface RICessionGroup {
    ricessiongroupid: number
    cessiongroupcode: string
    cessionname: string | null
    cessionbasis: string | null
    riproductgroupcode: string
    riprogramgroupcode: string
    ricessiongrouprule: string | null
    cessionvariation: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromuwdate: string | null
    touwdate: string | null
    hasadditionalprogramvariation: boolean
    sitype: string | null
    siattribute: string | null
    premiumtype: string | null
    premiumattribute: string | null
    metadata: unknown
    regcode: string
    companycode: string
}

// Route state type
interface RouteState {
    product?: SelectedProduct
    productGroup?: {
        riproductgroupmasterid: number
        riproductgroupcode: string
        riproductgroupname: string
        description: string | null
        status: string
    }
    cessionGroup?: RICessionGroup
    lob?: string
    disallowProductBasis?: boolean
    disallowNonProductBasis?: boolean
}

// Program group interface from API
interface RIProgramGroup {
    riprogramgroupid: number
    riprogramgroupcode: string
    riprogramgroupname: string
    riprogramgrouptype: string
    description: string | null
    lob: string
    fromeffectivedate: string | null
    toeffectivedate: string | null
}

// Cession rule operators (used in all tabs)
const CESSION_RULE_OPERATORS = [
    { value: 'EQ', label: 'Equals to' },
    { value: 'NOTEQ', label: 'Does Not Equals to' },
    { value: 'GT', label: 'Greater Than' },
    { value: 'LT', label: 'Less Than' },
    { value: 'GTEQ', label: 'Greater Than Equals to' },
    { value: 'LTEQ', label: 'Less Than Equals to' },
    { value: 'IN', label: 'In' },
    { value: 'NOTIN', label: 'Not In' },
] as const

const initialFormData: CessionFormData = {
    cessionName: '',
    defaultCover: '',
    programVariation: false,
    programMap: '',
    cessionSplit: false,
    splitBy: '',
    splitCriteria: '',
    coverageGroups: [],
    // New structured fields
    effectiveFromDate: '',
    effectiveToDate: null,
    hasProgramVariation: false,
    programConditionGroups: [],
    hasCessionSplit: false,
    splitParameters: [],
    // Legacy fields
    canBeSplitted: false,
    splitByReference: '',
    programGroup: '',
    products: [],
    coverageGroup: '',
    hasAdditionalVariation: false,
    whereConditions: [],
    uwFromDate: null,
    uwToDate: null,
}

// Toggle Switch Component
interface ToggleSwitchProps {
    checked: boolean
    onChange: (checked: boolean) => void
    disabled?: boolean
    label?: string
}

function ToggleSwitch({
    checked,
    onChange,
    disabled,
    label,
}: ToggleSwitchProps) {
    return (
        <button
            type="button"
            onClick={() => !disabled && onChange(!checked)}
            disabled={disabled}
            aria-label={label}
            className={clsx(
                'relative inline-flex h-7 w-[58px] flex-shrink-0 cursor-pointer items-center rounded-full border-2 transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                checked
                    ? 'border-blue-600 bg-blue-600'
                    : 'border-slate-300 bg-slate-200 dark:border-slate-500 dark:bg-slate-700',
                disabled && 'cursor-not-allowed opacity-50'
            )}
        >
            {/* Yes label */}
            <span
                className={clsx(
                    'absolute left-1.5 select-none text-[10px] font-bold tracking-wide text-white transition-all duration-200',
                    checked
                        ? 'opacity-100 translate-x-0'
                        : 'opacity-0 -translate-x-1'
                )}
            >
                YES
            </span>
            {/* No label */}
            <span
                className={clsx(
                    'absolute right-1.5 select-none text-[10px] font-bold tracking-wide transition-all duration-200',
                    !checked
                        ? 'opacity-100 translate-x-0 text-slate-500 dark:text-slate-400'
                        : 'opacity-0 translate-x-1 text-slate-400'
                )}
            >
                NO
            </span>
            {/* Thumb */}
            <span
                className={clsx(
                    'inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-200 ease-in-out',
                    checked ? 'translate-x-[30px]' : 'translate-x-0'
                )}
            />
        </button>
    )
}

// ─── ProgramConditionValueCell ──────────────────────────────────────────────
interface ProgramConditionValueCellProps {
    rule: IProgramConditionRule
    fieldMeta: { keywordtype: string; productid: number } | null
    lob: string
    onUpdate: (val: string) => void
    isViewMode: boolean
    inputClassName: string
}

function ProgramConditionValueCell({
    rule,
    fieldMeta,
    lob,
    onUpdate,
    isViewMode,
    inputClassName,
}: ProgramConditionValueCellProps) {
    const { companycode, regcode } = getSelectedConfig()
    const isCoverageGroupCode = rule.field === 'COVERAGEGROUPCODE'
    const isList =
        isCoverageGroupCode || fieldMeta?.keywordtype?.toLowerCase() === 'list'
    const isMulti = rule.operator === 'IN' || rule.operator === 'NOTIN'

    // Fetch coverage groups from master filtered by LOB
    const { data: coverageGroupOptions = [], isLoading: isLoadingCoverage } =
        useQuery({
            queryKey: [
                'coverageGroupCodes',
                companycode,
                regcode,
                lob,
                'programCondition',
            ],
            queryFn: async () => {
                const res = await apiClient.post<{
                    statusCode: number
                    response: {
                        coveragegroupcode: string
                        coveragegroupname?: string
                        lob?: string
                    }[]
                }>(API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP, {
                    companycode,
                    regcode,
                    ...(lob ? { lob } : {}),
                })
                const seen = new Set<string>()
                return (res.data.response || [])
                    .filter(
                        (item) =>
                            item.coveragegroupcode &&
                            !seen.has(item.coveragegroupcode) &&
                            seen.add(item.coveragegroupcode)
                    )
                    .sort((a, b) =>
                        a.coveragegroupcode.localeCompare(b.coveragegroupcode)
                    )
            },
            enabled: isCoverageGroupCode,
            staleTime: 5 * 60 * 1000,
        })

    // Fetch values only when keyword type is List
    const { data: keywordValues = [], isLoading: isLoadingKeyword } = useQuery({
        queryKey: ['keywordValues', fieldMeta?.productid, rule.field],
        queryFn: async () => {
            const response = await apiClient.post<{
                statusCode: number
                response: Record<string, unknown>[]
            }>(API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_VALUES, {
                productid: fieldMeta!.productid,
                keyword: rule.field,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                companycode,
                regcode,
            })
            // Normalize response to handle both field name formats
            return (response.data.response || []).map((item) => ({
                keyvalue: String(
                    item.keyvalue ?? item.keywordvalue ?? item.value ?? ''
                ),
                keytext: String(
                    item.keytext ??
                        item.keyworddisplay ??
                        item.display ??
                        item.keyvalue ??
                        item.keywordvalue ??
                        ''
                ),
            }))
        },
        enabled:
            !isCoverageGroupCode &&
            isList &&
            !!fieldMeta?.productid &&
            !!rule.field,
        staleTime: 10 * 60 * 1000,
    })

    const isLoading = isLoadingCoverage || isLoadingKeyword

    // Build options depending on field type
    const options: { value: string; label: string }[] = isCoverageGroupCode
        ? coverageGroupOptions.map((c) => ({
              value: c.coveragegroupcode,
              label: c.coveragegroupname
                  ? `${c.coveragegroupname} (${c.coveragegroupcode})`
                  : c.coveragegroupcode,
          }))
        : keywordValues.map((v) => ({
              value: v.keyvalue,
              label: v.keytext || v.keyvalue,
          }))

    if (!isList) {
        return (
            <input
                type="text"
                value={rule.value}
                onChange={(e) => onUpdate(e.target.value)}
                disabled={isViewMode}
                className={clsx(inputClassName, 'w-full')}
                placeholder="Enter value"
            />
        )
    }

    if (isMulti) {
        return (
            <MultiSelectDropdown
                options={options}
                value={rule.value}
                onChange={onUpdate}
                isLoading={isLoading}
                isViewMode={isViewMode}
            />
        )
    }

    return (
        <select
            value={rule.value}
            onChange={(e) => onUpdate(e.target.value)}
            disabled={isViewMode || isLoading}
            className={clsx(inputClassName, 'w-full')}
        >
            <option value="">
                {isLoading ? 'Loading...' : 'Select value'}
            </option>
            {options.map((o) => (
                <option key={o.value} value={o.value}>
                    {o.label}
                </option>
            ))}
        </select>
    )
}

// Condition Builder Component for Program Mapping
interface ConditionBuilderProps {
    groups: IProgramConditionGroup[]
    onGroupsChange: (groups: IProgramConditionGroup[]) => void
    isViewMode: boolean
    programGroups: RIProgramGroup[]
    isLoadingProgramGroups: boolean
    productKeywordFields: {
        value: string
        label: string
        keywordtype: string
        productid: number
    }[]
    isLoadingKeywords: boolean
    lob: string
}

function ConditionBuilder({
    groups,
    onGroupsChange,
    isViewMode,
    programGroups,
    isLoadingProgramGroups,
    productKeywordFields,
    isLoadingKeywords,
    lob,
}: ConditionBuilderProps) {
    const addGroup = () => {
        const newGroup: IProgramConditionGroup = {
            id: `group-${Date.now()}`,
            rules: [
                {
                    id: `rule-${Date.now()}`,
                    conjunction: 'When',
                    field: '',
                    operator: '',
                    value: '',
                },
            ],
            programGroup: '',
        }
        onGroupsChange([...groups, newGroup])
    }

    const removeGroup = (groupId: string) => {
        onGroupsChange(groups.filter((g) => g.id !== groupId))
    }

    const addRule = (groupId: string) => {
        onGroupsChange(
            groups.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          rules: [
                              ...g.rules,
                              {
                                  id: `rule-${Date.now()}`,
                                  conjunction: 'And',
                                  field: '',
                                  operator: '',
                                  value: '',
                              },
                          ],
                      }
                    : g
            )
        )
    }

    const removeRule = (groupId: string, ruleId: string) => {
        onGroupsChange(
            groups.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          rules: g.rules.filter((r) => r.id !== ruleId),
                      }
                    : g
            )
        )
    }

    const updateRule = (
        groupId: string,
        ruleId: string,
        field: keyof IProgramConditionRule,
        value: string
    ) => {
        onGroupsChange(
            groups.map((g) =>
                g.id === groupId
                    ? {
                          ...g,
                          rules: g.rules.map((r) => {
                              if (r.id !== ruleId) return r
                              // Clear value when field or operator changes
                              if (field === 'field' || field === 'operator') {
                                  return { ...r, [field]: value, value: '' }
                              }
                              return { ...r, [field]: value }
                          }),
                      }
                    : g
            )
        )
    }

    const updateGroupProgramGroup = (groupId: string, programGroup: string) => {
        onGroupsChange(
            groups.map((g) => (g.id === groupId ? { ...g, programGroup } : g))
        )
    }

    const inputClassName =
        'px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors'
    const selectClassName =
        'px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 cursor-pointer'

    return (
        <div className="space-y-4">
            {groups.length === 0 ? (
                <div className="p-6 text-center border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl">
                    <GitBranch className="w-10 h-10 mx-auto mb-3 text-slate-400" />
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                        No conditions defined yet
                    </p>
                    {!isViewMode && (
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={addGroup}
                        >
                            Add Condition Group
                        </Button>
                    )}
                </div>
            ) : (
                <>
                    {groups.map((group, groupIndex) => (
                        <div
                            key={group.id}
                            className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden"
                        >
                            {/* Condition Group Header */}
                            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    Condition Group {groupIndex + 1}
                                </span>
                                {!isViewMode && (
                                    <IconButton
                                        icon={<Trash2 />}
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeGroup(group.id)}
                                        className="text-red-400 hover:text-red-600!"
                                        aria-label="Remove group"
                                    />
                                )}
                            </div>

                            {/* Condition Rules Table */}
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="bg-slate-100/50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                            <th className="px-4 py-2.5 text-left w-20">
                                                Type
                                            </th>
                                            <th className="px-4 py-2.5 text-left">
                                                Field
                                            </th>
                                            <th className="px-4 py-2.5 text-left">
                                                Operator
                                            </th>
                                            <th className="px-4 py-2.5 text-left">
                                                Value
                                            </th>
                                            {!isViewMode && (
                                                <th className="px-4 py-2.5 w-12"></th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                        {group.rules.map((rule, ruleIndex) => (
                                            <tr
                                                key={rule.id}
                                                className="bg-white dark:bg-slate-800/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <span
                                                        className={clsx(
                                                            'inline-flex items-center justify-center px-2.5 py-1 rounded text-xs font-semibold',
                                                            rule.conjunction ===
                                                                'When'
                                                                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                                                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                        )}
                                                    >
                                                        {rule.conjunction}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <select
                                                        value={rule.field}
                                                        onChange={(e) =>
                                                            updateRule(
                                                                group.id,
                                                                rule.id,
                                                                'field',
                                                                e.target.value
                                                            )
                                                        }
                                                        disabled={isViewMode}
                                                        className={clsx(
                                                            selectClassName,
                                                            'w-full'
                                                        )}
                                                    >
                                                        <option value="">
                                                            {isLoadingKeywords
                                                                ? 'Loading...'
                                                                : 'Select field'}
                                                        </option>
                                                        <option value="COVERAGEGROUPCODE">
                                                            Coverage Group
                                                        </option>
                                                        {productKeywordFields.map(
                                                            (f) => (
                                                                <option
                                                                    key={
                                                                        f.value
                                                                    }
                                                                    value={
                                                                        f.value
                                                                    }
                                                                >
                                                                    {f.label}
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <select
                                                        value={rule.operator}
                                                        onChange={(e) =>
                                                            updateRule(
                                                                group.id,
                                                                rule.id,
                                                                'operator',
                                                                e.target.value
                                                            )
                                                        }
                                                        disabled={isViewMode}
                                                        className={clsx(
                                                            selectClassName,
                                                            'w-full'
                                                        )}
                                                    >
                                                        <option value="">
                                                            Select operator
                                                        </option>
                                                        {CESSION_RULE_OPERATORS.map(
                                                            (op) => (
                                                                <option
                                                                    key={
                                                                        op.value
                                                                    }
                                                                    value={
                                                                        op.value
                                                                    }
                                                                >
                                                                    {op.label}
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <ProgramConditionValueCell
                                                        rule={rule}
                                                        fieldMeta={
                                                            productKeywordFields.find(
                                                                (f) =>
                                                                    f.value ===
                                                                    rule.field
                                                            ) ?? null
                                                        }
                                                        lob={lob}
                                                        onUpdate={(val) =>
                                                            updateRule(
                                                                group.id,
                                                                rule.id,
                                                                'value',
                                                                val
                                                            )
                                                        }
                                                        isViewMode={isViewMode}
                                                        inputClassName={
                                                            inputClassName
                                                        }
                                                    />
                                                </td>
                                                {!isViewMode && (
                                                    <td className="px-4 py-3">
                                                        {ruleIndex > 0 && (
                                                            <IconButton
                                                                icon={<X />}
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    removeRule(
                                                                        group.id,
                                                                        rule.id
                                                                    )
                                                                }
                                                                className="text-red-400 hover:text-red-600!"
                                                                aria-label="Remove rule"
                                                            />
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="border-t-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50">
                                            <td className="px-4 py-3 w-20">
                                                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded text-xs font-bold tracking-wide bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                                                    Then
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <select
                                                    value={group.programGroup}
                                                    onChange={(e) =>
                                                        updateGroupProgramGroup(
                                                            group.id,
                                                            e.target.value
                                                        )
                                                    }
                                                    disabled={isViewMode}
                                                    className={clsx(
                                                        selectClassName,
                                                        'w-full'
                                                    )}
                                                >
                                                    <option value="">
                                                        Select program group
                                                    </option>
                                                    {isLoadingProgramGroups ? (
                                                        <option
                                                            value=""
                                                            disabled
                                                        >
                                                            Loading...
                                                        </option>
                                                    ) : (
                                                        programGroups.map(
                                                            (pg) => (
                                                                <option
                                                                    key={
                                                                        pg.riprogramgroupid
                                                                    }
                                                                    value={
                                                                        pg.riprogramgroupcode
                                                                    }
                                                                >
                                                                    {
                                                                        pg.riprogramgroupname
                                                                    }
                                                                </option>
                                                            )
                                                        )
                                                    )}
                                                </select>
                                            </td>
                                            <td colSpan={isViewMode ? 2 : 3} />
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            {/* Add Rule Button */}
                            {!isViewMode && (
                                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        icon={<Plus className="w-3.5 h-3.5" />}
                                        onClick={() => addRule(group.id)}
                                        className="text-xs"
                                    >
                                        Add And Condition
                                    </Button>
                                </div>
                            )}
                        </div>
                    ))}

                    {/* Add New Group */}
                    {!isViewMode && (
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={addGroup}
                            fullWidth
                            className="border-2 border-dashed! py-3"
                        >
                            Add Another Condition Group
                        </Button>
                    )}
                </>
            )}
        </div>
    )
}

// ─── MultiSelectDropdown ─────────────────────────────────────────────────────
interface MultiSelectDropdownProps {
    options: { value: string; label: string }[]
    value: string
    onChange: (val: string) => void
    isLoading?: boolean
    isViewMode?: boolean
}

function MultiSelectDropdown({
    options,
    value,
    onChange,
    isLoading,
    isViewMode,
}: MultiSelectDropdownProps) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')
    const triggerRef = useRef<HTMLDivElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})

    const selectedValues = value
        ? value
              .split(',')
              .map((v) => v.trim())
              .filter(Boolean)
        : []

    const filtered = search
        ? options.filter((o) =>
              o.label.toLowerCase().includes(search.toLowerCase())
          )
        : options

    const toggle = (val: string) => {
        const next = selectedValues.includes(val)
            ? selectedValues.filter((v) => v !== val)
            : [...selectedValues, val]
        onChange(next.join(','))
    }

    const clearAll = () => onChange('')

    const openDropdown = () => {
        if (isViewMode) return
        if (triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect()
            setDropdownStyle({
                position: 'fixed',
                top: rect.bottom + 4,
                left: rect.left,
                width: Math.max(rect.width, 220),
                zIndex: 9999,
            })
        }
        setOpen(true)
    }

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (
                triggerRef.current?.contains(e.target as Node) ||
                dropdownRef.current?.contains(e.target as Node)
            )
                return
            setOpen(false)
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [])

    const dropdown = open && !isViewMode && (
        <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl"
        >
            {/* Search */}
            <div className="p-1.5 border-b border-slate-100 dark:border-slate-700">
                <input
                    autoFocus
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search"
                    className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-blue-500"
                />
            </div>

            {/* Options */}
            <div className="overflow-auto max-h-40">
                {isLoading ? (
                    <div className="px-3 py-2 text-xs text-slate-400">
                        Loading...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-slate-400">
                        No options
                    </div>
                ) : (
                    filtered.map((o) => (
                        <label
                            key={o.value}
                            className={clsx(
                                'flex items-center gap-2 px-3 py-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700',
                                selectedValues.includes(o.value) &&
                                    'bg-blue-50/60 dark:bg-blue-900/20'
                            )}
                        >
                            <input
                                type="checkbox"
                                checked={selectedValues.includes(o.value)}
                                onChange={() => toggle(o.value)}
                                className="accent-blue-600 w-3.5 h-3.5 shrink-0"
                            />
                            <span className="text-xs text-slate-700 dark:text-slate-300">
                                {o.label}
                            </span>
                        </label>
                    ))
                )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-3 py-1.5 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-500">
                <span>{selectedValues.length} selected</span>
                {selectedValues.length > 0 && (
                    <button
                        type="button"
                        onClick={clearAll}
                        className="text-blue-600 hover:text-blue-800 dark:text-blue-400"
                    >
                        Clear All
                    </button>
                )}
            </div>
        </div>
    )

    return (
        <div className="relative w-full text-xs">
            {/* Trigger */}
            <div
                ref={triggerRef}
                onClick={openDropdown}
                className={clsx(
                    'flex items-center flex-wrap gap-1 min-h-[30px] px-2 py-1 rounded-lg border cursor-pointer bg-white dark:bg-slate-800',
                    open
                        ? 'border-blue-500 ring-1 ring-blue-500'
                        : 'border-slate-300 dark:border-slate-600',
                    isViewMode && 'cursor-default opacity-70'
                )}
            >
                {selectedValues.length === 0 ? (
                    <span className="text-slate-400">Select values</span>
                ) : (
                    selectedValues.map((v) => {
                        const opt = options.find((o) => o.value === v)
                        return (
                            <span
                                key={v}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700 max-w-[110px]"
                            >
                                <span className="truncate text-xs">
                                    {opt?.label ?? v}
                                </span>
                                {!isViewMode && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            toggle(v)
                                        }}
                                        className="text-blue-400 hover:text-blue-700 dark:hover:text-blue-200 shrink-0"
                                    >
                                        ×
                                    </button>
                                )}
                            </span>
                        )
                    })
                )}
                <ChevronDown
                    className={clsx(
                        'ml-auto shrink-0 text-slate-400 transition-transform',
                        open && 'rotate-180'
                    )}
                    size={14}
                />
            </div>

            {createPortal(dropdown, document.body)}
        </div>
    )
}
// ─────────────────────────────────────────────────────────────────────────────

interface ConditionValueCellProps {
    condition: CessionWhereCondition
    fieldMeta: { keywordtype: string; productid: number } | null
    lob?: string
    onUpdate: (id: string, field: 'value', val: string) => void
    isViewMode: boolean
    inputClassName: string
}

function ConditionValueCell({
    condition,
    fieldMeta,
    lob,
    onUpdate,
    isViewMode,
    inputClassName,
}: ConditionValueCellProps) {
    const { companycode, regcode } = getSelectedConfig()
    const isCoverageGroupCode = condition.field === 'COVERAGEGROUPCODE'
    const isList =
        isCoverageGroupCode || fieldMeta?.keywordtype?.toLowerCase() === 'list'
    const isMulti =
        condition.operator === 'IN' || condition.operator === 'NOTIN'

    // Fetch coverage groups from master filtered by LOB
    const { data: coverageGroupOptions = [], isLoading: isLoadingCoverage } =
        useQuery({
            queryKey: ['coverageGroupCodes', companycode, regcode, lob],
            queryFn: async () => {
                const res = await apiClient.post<{
                    statusCode: number
                    response: {
                        coveragegroupcode: string
                        coveragegroupname?: string
                        lob?: string
                    }[]
                }>(API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP, {
                    companycode,
                    regcode,
                    ...(lob ? { lob } : {}),
                })
                const seen = new Set<string>()
                return (res.data.response || [])
                    .filter(
                        (item) =>
                            item.coveragegroupcode &&
                            !seen.has(item.coveragegroupcode) &&
                            seen.add(item.coveragegroupcode)
                    )
                    .sort((a, b) =>
                        a.coveragegroupcode.localeCompare(b.coveragegroupcode)
                    )
            },
            enabled: isCoverageGroupCode,
            staleTime: 5 * 60 * 1000,
        })

    // Fetch values only when keyword type is List
    const { data: keywordValues = [], isLoading: isLoadingKeyword } = useQuery({
        queryKey: ['keywordValues', fieldMeta?.productid, condition.field],
        queryFn: async () => {
            const response = await apiClient.post<{
                statusCode: number
                response: Record<string, unknown>[]
            }>(API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_VALUES, {
                productid: fieldMeta!.productid,
                keyword: condition.field,
                transactioncode: 'ISSU',
                calcstep: 'NBQUOTE',
                companycode,
                regcode,
            })
            // Normalize response to handle both field name formats
            return (response.data.response || []).map((item) => ({
                keyvalue: String(
                    item.keyvalue ?? item.keywordvalue ?? item.value ?? ''
                ),
                keytext: String(
                    item.keytext ??
                        item.keyworddisplay ??
                        item.display ??
                        item.keyvalue ??
                        item.keywordvalue ??
                        ''
                ),
            }))
        },
        enabled:
            !isCoverageGroupCode &&
            isList &&
            !!fieldMeta?.productid &&
            !!condition.field,
        staleTime: 10 * 60 * 1000,
    })

    const isLoading = isLoadingCoverage || isLoadingKeyword

    // Build options depending on field type
    const options: { value: string; label: string }[] = isCoverageGroupCode
        ? coverageGroupOptions.map((c) => ({
              value: c.coveragegroupcode,
              label: c.coveragegroupname
                  ? `${c.coveragegroupname} (${c.coveragegroupcode})`
                  : c.coveragegroupcode,
          }))
        : keywordValues.map((v) => ({
              value: v.keyvalue,
              label: v.keytext || v.keyvalue,
          }))

    if (!isList) {
        return (
            <input
                type="text"
                value={condition.value}
                onChange={(e) =>
                    onUpdate(condition.id, 'value', e.target.value)
                }
                disabled={isViewMode}
                className={clsx(inputClassName, 'w-full !py-1.5')}
                placeholder="Enter value"
            />
        )
    }

    if (isMulti) {
        return (
            <MultiSelectDropdown
                options={options}
                value={condition.value}
                onChange={(val) => onUpdate(condition.id, 'value', val)}
                isLoading={isLoading}
                isViewMode={isViewMode}
            />
        )
    }
    return (
        <select
            value={condition.value}
            onChange={(e) => onUpdate(condition.id, 'value', e.target.value)}
            disabled={isViewMode || isLoading}
            className={clsx(inputClassName, 'w-full !py-1.5')}
        >
            <option value="">
                {isLoading ? 'Loading...' : 'Select value'}
            </option>
            {options.map((o) => (
                <option key={o.value} value={o.value}>
                    {o.label}
                </option>
            ))}
        </select>
    )
}

// ─── Cession Split Config Sub-form ───────────────────────────────────────────

const SPLIT_BY_OPTIONS = [
    'Age',
    'Sum Assured Band',
    'Premium Band',
    'Policy',
    'Coverage Type',
    'Location',
]
const SPLIT_CRITERIA_OPTIONS = ['Top Location', 'Risk Zone']

interface CessionSplitConfigProps {
    splitBy: string
    wantProgramReference: boolean
    splitCriteria: string
    isViewMode: boolean
    onUpdate: (field: string, value: string | boolean) => void
}

function CessionSplitConfig({
    splitBy,
    wantProgramReference,
    splitCriteria,
    isViewMode,
    onUpdate,
}: CessionSplitConfigProps) {
    const selectCls =
        'w-full px-3 py-2.5 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 cursor-pointer'
    const labelCls =
        'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5'

    return (
        <div className="space-y-4 pl-4 border-l-2 border-blue-200 dark:border-blue-800 mt-2">
            {/* Row 1: SplitBy | Program Reference toggle | SplitCriteria */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                    <label className={labelCls}>Split By</label>
                    <select
                        value={splitBy}
                        onChange={(e) => onUpdate('splitBy', e.target.value)}
                        disabled={isViewMode}
                        className={selectCls}
                    >
                        <option value="">Select split by</option>
                        {SPLIT_BY_OPTIONS.map((o) => (
                            <option key={o} value={o}>
                                {o}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className={labelCls}>
                        Do You want to take Program reference?
                    </label>
                    <div className="flex items-center h-[42px]">
                        <ToggleSwitch
                            checked={wantProgramReference}
                            onChange={(v) => {
                                onUpdate('wantProgramReference', v)
                                // Set default splitCriteria when toggled to true
                                if (v && !splitCriteria) {
                                    onUpdate('splitCriteria', 'Top Location')
                                }
                            }}
                            disabled={isViewMode}
                            label="Program reference toggle"
                        />
                    </div>
                </div>

                {wantProgramReference && (
                    <div>
                        <label className={labelCls}>Split Criteria</label>
                        <select
                            value={splitCriteria}
                            onChange={(e) =>
                                onUpdate('splitCriteria', e.target.value)
                            }
                            disabled={isViewMode}
                            className={selectCls}
                        >
                            <option value="">Select criteria</option>
                            {SPLIT_CRITERIA_OPTIONS.map((o) => (
                                <option key={o} value={o}>
                                    {o}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────

interface CessionEntry {
    id: string
    ricessiongroupid?: number // set for existing records from API
    name: string
    fromDate: string
    toDate: string | null
    uwFromDate: string | null
    uwToDate: string | null
    whereConditions: CessionWhereCondition[]
    coverageGroups: string[] // for Coverage tab: coverage group codes
    hasProgramVariation: boolean
    programGroup: string
    hasCessionSplit: boolean
    splitBy: string
    wantProgramReference: boolean
    splitCriteria: string
    programConditionGroups: IProgramConditionGroup[]
    splitParameters: ISplitParameterConfig[]
}

const createCessionEntry = (index: number): CessionEntry => ({
    id: `cession-${Date.now()}-${index}`,
    name: '',
    fromDate: '',
    toDate: null,
    uwFromDate: null,
    uwToDate: null,
    whereConditions: [],
    coverageGroups: [],
    hasProgramVariation: false,
    programGroup: '',
    hasCessionSplit: false,
    splitBy: '',
    wantProgramReference: false,
    splitCriteria: '',
    programConditionGroups: [],
    splitParameters: [],
})

export function AddCessionPage() {
    const { id } = useParams<{ id: string }>()
    const location = useLocation()
    const goBack = useGoBack('/reinsurance/masters/reinsurance-product')
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    const { companycode, regcode } = getSelectedConfig()

    const isEditMode = !!id
    const isViewMode = location.pathname.includes('/view')

    // Get data from route state
    const routeState = location.state as RouteState | null
    const selectedProduct = routeState?.product
    const cessionGroupFromState = routeState?.cessionGroup
    const disallowProductBasis = routeState?.disallowProductBasis ?? false
    const disallowNonProductBasis = routeState?.disallowNonProductBasis ?? false

    const availableBasisOptions: CessionBasis[] = disallowProductBasis
        ? ['Coverage', 'Custom']
        : disallowNonProductBasis
          ? ['Product']
          : ['Product', 'Coverage', 'Custom']

    const [basis, setBasis] = useState<CessionBasis>(
        disallowProductBasis ? 'Coverage' : 'Product'
    )
    const [formData, setFormData] = useState<CessionFormData>(initialFormData)
    const [isLoading, setIsLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [cessionGroupId, setCessionGroupId] = useState<number | null>(null)
    const [programGroups, setProgramGroups] = useState<RIProgramGroup[]>([])
    const [isLoadingProgramGroups, setIsLoadingProgramGroups] = useState(false)
    const [cessions, setCessions] = useState<CessionEntry[]>([
        createCessionEntry(0),
    ])

    // Also get productGroup from route state for riproductgroupcode
    const productGroupFromState = routeState?.productGroup

    const riProductGroupCode =
        productGroupFromState?.riproductgroupcode ||
        cessionGroupFromState?.riproductgroupcode ||
        selectedProduct?.productCode ||
        ''

    // Fetch input keywords from all products in the RI Product Group
    const {
        data: productKeywordFields = [] as {
            value: string
            label: string
            keywordtype: string
            productid: number
        }[],
        isLoading: isLoadingKeywords,
    } = useQuery({
        queryKey: ['ri', 'cessionRuleFields', riProductGroupCode],
        queryFn: async () => {
            const { companycode, regcode } = getSelectedConfig()
            // Step 1: Get all products mapped to this RI product group
            const mapResponse = await apiClient.post<{
                statusCode: number
                response: { productid: number }[]
            }>(API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MAP, {
                riproductgroupcode: riProductGroupCode,
                companycode,
                regcode,
            })
            const productIds = (mapResponse.data.response || []).map(
                (m) => m.productid
            )
            if (productIds.length === 0) return []
            // Step 2: Fetch keywords for all products in parallel
            const keywordResults = await Promise.all(
                productIds.map((productid) =>
                    apiClient.post<{
                        statusCode: number
                        response: {
                            keyword: string
                            keywordcaption: string
                            keywordtype: string
                            productid: number
                        }[]
                    }>(API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST, {
                        productid,
                        transactioncode: 'ISSU',
                        calcstep: 'NBQUOTE',
                        companycode,
                        regcode,
                    })
                )
            )
            // Step 3: Combine, deduplicate by keyword, return label+value+meta
            const all = keywordResults.flatMap((r) => r.data.response || [])
            const seen = new Set<string>()
            return all
                .filter(
                    (k) =>
                        k.keyword && !seen.has(k.keyword) && seen.add(k.keyword)
                )
                .sort((a, b) => a.keyword.localeCompare(b.keyword))
                .map((k) => ({
                    value: k.keyword,
                    label: k.keywordcaption
                        ? `${k.keywordcaption} (${k.keyword})`
                        : k.keyword,
                    keywordtype: k.keywordtype || '',
                    productid: k.productid,
                }))
        },
        enabled: !!riProductGroupCode,
        staleTime: 5 * 60 * 1000,
    })

    // LOB comes from navigation state (passed from RIProductConfig via Products Mapped data)
    const riGroupLob = routeState?.lob ?? ''

    // Fetch coverage groups from CoverageGroupMaster filtered by LOB
    const { data: coverageGroups = [] } = useQuery({
        queryKey: ['ri', 'coverageGroups', companycode, regcode, riGroupLob],
        queryFn: async () => {
            const res = await apiClient.post<{
                statusCode: number
                response: {
                    coveragegroupcode: string
                    coveragegroupname?: string
                    lob?: string
                }[]
            }>(API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP, {
                companycode,
                regcode,
                ...(riGroupLob ? { lob: riGroupLob } : {}),
            })
            const seen = new Set<string>()
            return (res.data.response || [])
                .filter(
                    (item) =>
                        item.coveragegroupcode &&
                        !seen.has(item.coveragegroupcode) &&
                        seen.add(item.coveragegroupcode)
                )
                .sort((a, b) =>
                    a.coveragegroupcode.localeCompare(b.coveragegroupcode)
                )
        },
        enabled: true,
        staleTime: 5 * 60 * 1000,
    })

    // Fetch individual coverages from productcoveragemap for Default Cover dropdown
    const { data: defaultCoverOptions = [], isLoading: isLoadingDefaultCover } =
        useQuery({
            queryKey: ['ri', 'defaultCoverOptions', riProductGroupCode],
            queryFn: async () => {
                const { companycode, regcode } = getSelectedConfig()
                // Step 1: Get product IDs in this RI product group
                const mapResponse = await apiClient.post<{
                    statusCode: number
                    response: { productid: number }[]
                }>(API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MAP, {
                    riproductgroupcode: riProductGroupCode,
                    companycode,
                    regcode,
                })
                const productIds = (mapResponse.data.response || []).map(
                    (m) => m.productid
                )
                if (productIds.length === 0) return []
                // Step 2: Fetch product master details (lob/sublob) for each product
                const productDetails = await Promise.all(
                    productIds.map((productid) =>
                        apiClient.post<{
                            statusCode: number
                            response: {
                                productid: number
                                lob: string
                                sublob: string
                                producttype: string
                            }[]
                        }>(API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_LIST, {
                            filterparam: { productid },
                            inforequired: {},
                        })
                    )
                )
                const products = productDetails.flatMap(
                    (r) => r.data.response || []
                )
                if (products.length === 0) return []
                // Step 3: Fetch coverages for each product with lob/sublob
                const results = await Promise.all(
                    products.map((p) =>
                        apiClient.post<{
                            statusCode: number
                            response: {
                                coveragecode: string
                                coveragename?: string
                            }[]
                        }>(
                            API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE
                                .GET_PRODUCT_MAP,
                            {
                                productid: p.productid,
                                lob: p.lob,
                                sublob: p.sublob,
                                companycode,
                                regcode,
                                riderid: '0',
                                transactioncode: 'ISSU',
                                calcstep: 'NBQUOTE',
                                prodtype: p.producttype || 'PRODUCT',
                            }
                        )
                    )
                )
                const seen = new Set<string>()
                return results
                    .flatMap((r) => r.data.response || [])
                    .filter(
                        (item) =>
                            item.coveragecode &&
                            !seen.has(item.coveragecode) &&
                            seen.add(item.coveragecode)
                    )
                    .sort((a, b) =>
                        a.coveragecode.localeCompare(b.coveragecode)
                    )
            },
            enabled: !!riProductGroupCode,
            staleTime: 5 * 60 * 1000,
        })

    // Helper to map cession basis from API to UI
    // API values: PRODUCT | COVERAGEGROUPCODE | CUSTOM
    const mapCessionBasis = (apiBasis: string | null): CessionBasis => {
        if (!apiBasis) return 'Product'
        const upper = apiBasis.toUpperCase()
        if (upper === 'PRODUCT') return 'Product'
        if (upper === 'COVERAGEGROUPCODE') return 'Coverage'
        if (upper === 'CUSTOM') return 'Custom'
        return 'Product'
    }

    // Initialize form with selected product (Add mode)
    useEffect(() => {
        if (selectedProduct && !isEditMode) {
            const productMapping: CessionProductMapping = {
                productCode: selectedProduct.productCode,
                productName: selectedProduct.productName,
                effectiveFromDate: '',
                effectiveToDate: null,
                uwFromDate: null,
                uwToDate: null,
            }
            setFormData((prev) => ({
                ...prev,
                products: [productMapping],
            }))
        }
    }, [selectedProduct, isEditMode])

    // Load cession data for edit/view mode — load only the specific cession being edited
    useEffect(() => {
        if (isEditMode) {
            const pgCode =
                cessionGroupFromState?.riproductgroupcode ||
                productGroupFromState?.riproductgroupcode ||
                ''
            const specificId = cessionGroupFromState?.ricessiongroupid
            if (pgCode) {
                loadCessionData(pgCode, specificId)
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEditMode])

    // Fetch program groups from API
    useEffect(() => {
        const fetchProgramGroups = async () => {
            setIsLoadingProgramGroups(true)
            try {
                const { companycode, regcode } = getSelectedConfig()
                const response = await apiClient.post<{
                    statusCode: number
                    response: RIProgramGroup[]
                }>(API_ENDPOINTS.REINSURANCE.GET_RIGROUP, {
                    companycode,
                    regcode,
                })

                if (
                    response.data?.statusCode === 200 &&
                    response.data?.response
                ) {
                    setProgramGroups(response.data.response)
                }
            } catch (err) {
                console.error('Failed to fetch program groups:', err)
            } finally {
                setIsLoadingProgramGroups(false)
            }
        }

        fetchProgramGroups()
    }, [])

    // Parse ricessiongrouprule JSON into CessionWhereCondition[]
    // API format: {"conditions": [{"attribute": "FIELD", "comparer": "OP", "values": "VAL"}], "logicalOperator": "AND"}
    const parseCessionRule = (
        ruleJson: string | null
    ): CessionWhereCondition[] => {
        if (!ruleJson) return []
        try {
            const parsed = JSON.parse(ruleJson) as {
                conditions?: {
                    attribute?: string
                    comparer?: string
                    values?: string
                }[]
            }
            const conditions = parsed.conditions || []
            return conditions.map((c, i) => ({
                id: `rule-${Date.now()}-${i}`,
                field: c.attribute || '',
                operator: (c.comparer ||
                    '') as CessionWhereCondition['operator'],
                value: c.values || '',
            }))
        } catch {
            return []
        }
    }

    const parseProgramRule = (
        ruleJson: string | null
    ): IProgramConditionRule[] => {
        if (!ruleJson) return []
        try {
            const parsed = JSON.parse(ruleJson) as {
                conditions?: {
                    attribute?: string
                    comparer?: string
                    values?: string
                }[]
                logicalOperator?: string
            }
            const conditions = parsed.conditions
            if (!Array.isArray(conditions)) return []
            return conditions.map((c, i) => ({
                id: `prule-${Date.now()}-${i}`,
                conjunction: (i === 0 ? 'When' : 'And') as 'When' | 'And',
                field: c.attribute || '',
                operator: c.comparer || '',
                value: c.values || '',
            }))
        } catch {
            return []
        }
    }

    const loadProgramGroupMaps = async (cessionId: number) => {
        try {
            const { companycode, regcode } = getSelectedConfig()
            const response = await apiClient.post<{
                statusCode: number
                response: {
                    ricessionprogramgroupmapid: number
                    ricessiongroupid: number
                    riprogramgroup: string
                    ricessionprogramrule: string | null
                    fromeffectivedate: string | null
                    toeffectivedate: string | null
                }[]
            }>(API_ENDPOINTS.REINSURANCE.GET_RI_CESSION_PROGRAM_GROUP_MAP, {
                ricessiongroupid: cessionId,
                companycode,
                regcode,
            })

            const maps = response.data?.response || []
            if (maps.length === 0) return

            const groups: IProgramConditionGroup[] = maps.map((m) => ({
                id: `pg-${m.ricessionprogramgroupmapid}`,
                programGroup: m.riprogramgroup || '',
                rules: parseProgramRule(m.ricessionprogramrule),
            }))

            setFormData((prev) => ({
                ...prev,
                programConditionGroups: groups,
                hasProgramVariation: true,
            }))
            setCessions((prev) =>
                prev.map((c, i) =>
                    i === 0
                        ? {
                              ...c,
                              programConditionGroups: groups,
                              hasProgramVariation: true,
                          }
                        : c
                )
            )
        } catch (err) {
            console.error('Failed to load program group maps:', err)
        }
    }

    // Extract coverage group codes from rule JSON for Coverage tab pre-fill
    const extractCoverageGroupsFromRule = (
        ruleJson: string | null
    ): string[] => {
        if (!ruleJson) return []
        try {
            const parsed = JSON.parse(ruleJson) as {
                conditions?: { attribute?: string; values?: string }[]
            }
            const cgCondition = (parsed.conditions || []).find(
                (c) => c.attribute === 'COVERAGEGROUPCODE'
            )
            if (!cgCondition?.values) return []
            return cgCondition.values
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean)
        } catch {
            return []
        }
    }

    const populateAllCessions = (groups: RICessionGroup[]) => {
        if (groups.length === 0) return
        const first = groups[0]
        const parsedBasis = mapCessionBasis(first.cessionbasis)
        setBasis(parsedBasis)
        setCessionGroupId(first.ricessiongroupid)

        const parsedMetadata = (() => {
            try {
                return typeof first.metadata === 'string'
                    ? JSON.parse(first.metadata)
                    : (first.metadata as Record<string, string> | null) || {}
            } catch {
                return {}
            }
        })()

        setFormData((prev) => ({
            ...prev,
            cessionName: first.cessionname || '',
            programMap: first.riprogramgroupcode || '',
            programGroup: first.riprogramgroupcode || '',
            effectiveFromDate: first.fromeffectivedate?.split('T')[0] || '',
            effectiveToDate: first.toeffectivedate?.split('T')[0] || null,
            uwFromDate: first.fromuwdate?.split('T')[0] || null,
            uwToDate: first.touwdate?.split('T')[0] || null,
            hasProgramVariation: first.hasadditionalprogramvariation,
            hasAdditionalVariation: first.hasadditionalprogramvariation,
            whereConditions: parseCessionRule(first.ricessiongrouprule),
            defaultCover: parsedMetadata.defaultcover || '',
        }))

        setCessions(
            groups.map((g) => ({
                id: `cession-api-${g.ricessiongroupid}`,
                ricessiongroupid: g.ricessiongroupid,
                name: g.cessionname || '',
                fromDate: g.fromeffectivedate?.split('T')[0] || '',
                toDate: g.toeffectivedate?.split('T')[0] || null,
                uwFromDate: g.fromuwdate?.split('T')[0] || null,
                uwToDate: g.touwdate?.split('T')[0] || null,
                whereConditions: parseCessionRule(g.ricessiongrouprule),
                coverageGroups: extractCoverageGroupsFromRule(
                    g.ricessiongrouprule
                ),
                hasProgramVariation: g.hasadditionalprogramvariation,
                programGroup: g.riprogramgroupcode || '',
                ...(() => {
                    try {
                        const v = g.cessionvariation
                            ? (JSON.parse(g.cessionvariation) as {
                                  cessionsplit?: string
                                  isprogramreferred?: string
                                  cessionreferredpogram?: string
                              })
                            : null
                        return {
                            hasCessionSplit: !!v?.cessionsplit,
                            splitBy: v?.cessionsplit ?? '',
                            wantProgramReference: v?.isprogramreferred === 'Y',
                            splitCriteria: v?.cessionreferredpogram ?? '',
                        }
                    } catch {
                        return {
                            hasCessionSplit: false,
                            splitBy: '',
                            wantProgramReference: false,
                            splitCriteria: '',
                        }
                    }
                })(),
                programConditionGroups: [],
                splitParameters: [],
            }))
        )
    }

    const loadCessionData = async (
        productGroupCode: string,
        ricessiongroupid?: number
    ) => {
        setIsLoading(true)
        setError(null)
        try {
            const { companycode, regcode } = getSelectedConfig()
            const response = await apiClient.post<{
                statusCode: number
                response: RICessionGroup[]
                message?: Array<{ key: string; value: string }>
            }>(API_ENDPOINTS.REINSURANCE.GET_RI_CESSION_GROUP, {
                riproductgroupcode: productGroupCode,
                ...(ricessiongroupid ? { ricessiongroupid } : {}),
                companycode,
                regcode,
            })

            if (
                response.data?.statusCode === 200 &&
                response.data?.response?.length > 0
            ) {
                populateAllCessions(response.data.response)
                const first = response.data.response[0]
                if (first.hasadditionalprogramvariation) {
                    await loadProgramGroupMaps(first.ricessiongroupid)
                }
            } else {
                setError('No cession groups found')
            }
        } catch (err) {
            console.error('Failed to load cession data:', err)
            setError('Failed to load cession data')
        } finally {
            setIsLoading(false)
        }
    }

    const updateField = useCallback(
        <K extends keyof CessionFormData>(
            field: K,
            value: CessionFormData[K]
        ) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
        },
        []
    )

    const removeCession = useCallback((id: string) => {
        setCessions((prev) => prev.filter((c) => c.id !== id))
    }, [])

    const updateCessionField = useCallback(
        (
            id: string,
            field: keyof Omit<
                CessionEntry,
                | 'id'
                | 'whereConditions'
                | 'coverageGroups'
                | 'programConditionGroups'
                | 'splitParameters'
            >,
            value: string | boolean | null
        ) => {
            setCessions((prev) =>
                prev.map((c) => {
                    if (c.id !== id) return c
                    const updated = { ...c, [field]: value }
                    // Set default splitBy to "Location" when hasCessionSplit is toggled to true
                    if (
                        field === 'hasCessionSplit' &&
                        value === true &&
                        !c.splitBy
                    ) {
                        updated.splitBy = 'Location'
                    }
                    return updated
                })
            )
        },
        []
    )

    const addConditionToCession = useCallback((cessionId: string) => {
        const newCondition: CessionWhereCondition = {
            id: `cond-${Date.now()}`,
            field: '',
            operator: 'EQ',
            value: '',
        }
        setCessions((prev) =>
            prev.map((c) =>
                c.id === cessionId
                    ? {
                          ...c,
                          whereConditions: [...c.whereConditions, newCondition],
                      }
                    : c
            )
        )
    }, [])

    const removeConditionFromCession = useCallback(
        (cessionId: string, conditionId: string) => {
            setCessions((prev) =>
                prev.map((c) =>
                    c.id === cessionId
                        ? {
                              ...c,
                              whereConditions: c.whereConditions.filter(
                                  (w) => w.id !== conditionId
                              ),
                          }
                        : c
                )
            )
        },
        []
    )

    const updateConditionInCession = useCallback(
        (
            cessionId: string,
            conditionId: string,
            field: keyof CessionWhereCondition,
            value: string
        ) => {
            setCessions((prev) =>
                prev.map((c) =>
                    c.id === cessionId
                        ? {
                              ...c,
                              whereConditions: c.whereConditions.map((w) => {
                                  if (w.id !== conditionId) return w
                                  // Clear value when field or operator changes
                                  if (
                                      field === 'field' ||
                                      field === 'operator'
                                  ) {
                                      return { ...w, [field]: value, value: '' }
                                  }
                                  return { ...w, [field]: value }
                              }),
                          }
                        : c
                )
            )
        },
        []
    )

    const updateCessionProgramConditionGroups = useCallback(
        (cessionId: string, groups: IProgramConditionGroup[]) => {
            setCessions((prev) =>
                prev.map((c) =>
                    c.id === cessionId
                        ? { ...c, programConditionGroups: groups }
                        : c
                )
            )
        },
        []
    )

    const handleSave = async () => {
        setIsSubmitting(true)
        setError(null)

        // Validate required fields based on basis type
        const cessionName =
            basis === 'Product' ? formData.cessionName : cessions[0]?.name
        const fromDate =
            basis === 'Product'
                ? formData.effectiveFromDate
                : cessions[0]?.fromDate
        const toDate =
            basis === 'Product' ? formData.effectiveToDate : cessions[0]?.toDate

        if (!cessionName?.trim()) {
            setError(
                t(
                    'reinsurance.cessionConfig.cessionNameRequired',
                    'Cession Name is required'
                )
            )
            setIsSubmitting(false)
            return
        }

        if (!fromDate) {
            setError(
                t(
                    'reinsurance.cessionConfig.fromDateRequired',
                    'From Date is required'
                )
            )
            setIsSubmitting(false)
            return
        }

        if (!toDate) {
            setError(
                t(
                    'reinsurance.cessionConfig.toDateRequired',
                    'To Date is required'
                )
            )
            setIsSubmitting(false)
            return
        }

        try {
            const { companycode, regcode } = getSelectedConfig()

            // Build the payload for SaveRICessionGroup API
            // riproductgroupcode should come from:
            // 1. productGroup from route state (Add mode)
            // 2. cessionGroup from route state (Edit/View mode)
            // 3. selectedProduct's productCode as fallback
            const riProductGroupCode =
                productGroupFromState?.riproductgroupcode ||
                cessionGroupFromState?.riproductgroupcode ||
                selectedProduct?.productCode ||
                ''

            const riProgramGroupCode = cessions[0]?.programGroup || ''

            const payload = {
                id: cessionGroupId || 0, // 0 for insert, > 0 for update
                cessionname:
                    (basis === 'Product'
                        ? formData.cessionName
                        : cessions[0]?.name) || null,
                cessionbasis:
                    basis === 'Coverage'
                        ? 'COVERAGEGROUPCODE'
                        : basis.toUpperCase(),
                riproductgroupcode: riProductGroupCode,
                riprogramgroupcode: riProgramGroupCode,
                ricessiongrouprule: (() => {
                    if (basis === 'Coverage') {
                        const groups = cessions[0]?.coverageGroups ?? []
                        if (groups.length === 0) return null
                        return JSON.stringify({
                            conditions: [
                                {
                                    attribute: 'COVERAGEGROUPCODE',
                                    comparer: 'IN',
                                    values: groups.join(','),
                                },
                            ],
                            logicalOperator: 'AND',
                        })
                    }
                    if (basis === 'Custom') {
                        const conditions = cessions[0]?.whereConditions ?? []
                        if (conditions.length === 0) return null
                        return JSON.stringify({
                            conditions: conditions.map((c) => ({
                                attribute: c.field,
                                comparer: c.operator,
                                values: c.value,
                            })),
                            logicalOperator: 'AND',
                        })
                    }
                    return null
                })(),
                cessionvariation: (() => {
                    const cession = cessions[0]
                    if (!cession?.hasCessionSplit || !cession.splitBy)
                        return null
                    const v: Record<string, string> = {
                        cessionsplit: cession.splitBy,
                        isprogramreferred: cession.wantProgramReference
                            ? 'Y'
                            : 'N',
                    }
                    if (cession.wantProgramReference && cession.splitCriteria) {
                        v.cessionreferredpogram = cession.splitCriteria
                    }
                    return JSON.stringify(v)
                })(),
                fromeffectivedate:
                    (basis === 'Product'
                        ? formData.effectiveFromDate
                        : cessions[0]?.fromDate) || null,
                toeffectivedate:
                    (basis === 'Product'
                        ? formData.effectiveToDate
                        : cessions[0]?.toDate) || null,
                fromuwdate:
                    (basis === 'Product'
                        ? formData.effectiveFromDate
                        : cessions[0]?.fromDate) || null,
                touwdate:
                    (basis === 'Product'
                        ? formData.effectiveToDate
                        : cessions[0]?.toDate) || null,
                hasadditionalprogramvariation:
                    basis === 'Product'
                        ? formData.hasProgramVariation || false
                        : cessions[0]?.hasProgramVariation || false,
                sitype: null,
                siattribute: null,
                premiumtype: null,
                premiumattribute: null,
                metadata: JSON.stringify({
                    defaultcover: formData.defaultCover || '',
                }),
                regcode,
                companycode,
            }

            const response = await apiClient.post<{
                statusCode: number
                response: RICessionGroup
                message?: Array<{ key: string; value: string }>
            }>(API_ENDPOINTS.REINSURANCE.SAVE_RI_CESSION_GROUP, payload)

            if (response.data?.statusCode === 200) {
                const savedCessionId =
                    response.data.response?.ricessiongroupid ?? cessionGroupId

                // Collect all program condition groups across cessions
                const allConditionGroups: {
                    group: IProgramConditionGroup
                    mapId: number
                    fromDate: string | null
                    toDate: string | null
                }[] = []

                if (basis === 'Product') {
                    formData.programConditionGroups.forEach((group) => {
                        const existingId = group.id.startsWith('pg-')
                            ? parseInt(group.id.replace('pg-', ''), 10) || 0
                            : 0
                        allConditionGroups.push({
                            group,
                            mapId: existingId,
                            fromDate: formData.effectiveFromDate || null,
                            toDate: formData.effectiveToDate || null,
                        })
                    })
                } else {
                    cessions.forEach((cession) => {
                        cession.programConditionGroups.forEach((group) => {
                            const existingId = group.id.startsWith('pg-')
                                ? parseInt(group.id.replace('pg-', ''), 10) || 0
                                : 0
                            allConditionGroups.push({
                                group,
                                mapId: existingId,
                                fromDate: cession.fromDate || null,
                                toDate: cession.toDate || null,
                            })
                        })
                    })
                }

                // In edit mode, delete all existing maps then re-save
                if (isEditMode && savedCessionId) {
                    const existingMaps = await apiClient.post<{
                        statusCode: number
                        response: { ricessionprogramgroupmapid: number }[]
                    }>(
                        API_ENDPOINTS.REINSURANCE
                            .GET_RI_CESSION_PROGRAM_GROUP_MAP,
                        {
                            ricessiongroupid: savedCessionId,
                            companycode,
                            regcode,
                        }
                    )
                    const mapIds =
                        existingMaps.data?.response?.map(
                            (m) => m.ricessionprogramgroupmapid
                        ) ?? []
                    await Promise.all(
                        mapIds.map((mapId) =>
                            apiClient.post(
                                API_ENDPOINTS.REINSURANCE
                                    .DELETE_RI_CESSION_PROGRAM_GROUP_MAP,
                                {
                                    ricessionprogramgroupmapid: mapId,
                                    companycode,
                                    regcode,
                                }
                            )
                        )
                    )
                }

                // Save each condition group
                if (savedCessionId && allConditionGroups.length > 0) {
                    await Promise.all(
                        allConditionGroups.map(
                            ({ group, mapId, fromDate, toDate }) =>
                                apiClient.post(
                                    API_ENDPOINTS.REINSURANCE
                                        .SAVE_RI_CESSION_PROGRAM_GROUP_MAP,
                                    {
                                        ricessionprogramgroupmapid: mapId,
                                        ricessiongroupid: savedCessionId,
                                        riprogramgroup: group.programGroup,
                                        ricessionprogramrule: JSON.stringify({
                                            conditions: group.rules.map(
                                                (r) => ({
                                                    attribute: r.field,
                                                    comparer: r.operator,
                                                    values: r.value,
                                                })
                                            ),
                                            logicalOperator: 'AND',
                                        }),
                                        fromeffectivedate: fromDate,
                                        toeffectivedate: toDate,
                                        fromuwdate: fromDate,
                                        touwdate: toDate,
                                        regcode,
                                        companycode,
                                    }
                                )
                        )
                    )
                }

                // Invalidate all cession-related queries to refresh lists
                await Promise.all([
                    queryClient.invalidateQueries({
                        queryKey: queryKeys.reinsurance.riCessionGroups.all,
                        refetchType: 'all',
                    }),
                    // Invalidate product cessions list (used by ProductCessionListPage)
                    queryClient.invalidateQueries({
                        queryKey: ['ri', 'product-cessions'],
                        refetchType: 'all',
                    }),
                    // Invalidate cession counts (used by RIProductConfig page)
                    queryClient.invalidateQueries({
                        queryKey: ['ri', 'cession-counts-batch'],
                        refetchType: 'all',
                    }),
                ])

                // Show success message
                toast.success(
                    isEditMode
                        ? t(
                              'reinsurance.cessionConfig.updateSuccess',
                              'Cession group updated successfully'
                          )
                        : t(
                              'reinsurance.cessionConfig.createSuccess',
                              'Cession group created successfully'
                          )
                )

                // Navigate back
                goBack()
            } else {
                const errorMsg =
                    response.data?.message?.[0]?.value ||
                    'Failed to save cession'
                throw new Error(errorMsg)
            }
        } catch (err) {
            console.error('Save error:', err)
            setError(
                err instanceof Error ? err.message : 'Failed to save cession'
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    const title = isViewMode
        ? 'View Cession'
        : isEditMode
          ? 'Edit Cession'
          : 'Add Cession'

    const inputClassName =
        'w-full px-3 py-2.5 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors'
    const labelClassName =
        'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5'
    const selectClassName =
        'w-full px-3 py-2.5 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 focus:ring-2 focus:ring-blue-500 cursor-pointer'

    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="lg" />
            </div>
        )
    }

    return (
        <div className="p-6 space-y-5">
            {/* Page Header - Outside Card */}
            <div className="flex items-center justify-between gap-4">
                {/* Left: Back button + Title */}
                <div className="flex items-center gap-3 min-w-0">
                    <IconButton
                        icon={<ArrowLeft />}
                        variant="ghost"
                        size="md"
                        onClick={goBack}
                        className="text-slate-500 shrink-0"
                        aria-label="Back"
                    />
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg shrink-0">
                            <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-xl font-bold text-gray-900 dark:text-white truncate">
                                    {title}
                                </h1>
                                {selectedProduct && (
                                    <>
                                        <span className="text-slate-400 dark:text-slate-500">
                                            |
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-full text-sm font-semibold shadow-sm">
                                            <Package className="w-3.5 h-3.5" />
                                            {selectedProduct.productName}
                                        </span>
                                    </>
                                )}
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                Configure cession mapping for{' '}
                                {basis.toLowerCase()} basis
                            </p>
                        </div>
                    </div>
                </div>

                {/* Center: Tabs */}
                {/* Show tab switcher only in add mode, not in edit/view mode */}
                {availableBasisOptions.length > 1 &&
                    !isEditMode &&
                    !isViewMode && (
                        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1 shrink-0">
                            {availableBasisOptions.map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setBasis(tab)}
                                    className={clsx(
                                        'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all',
                                        basis === tab
                                            ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                    )}
                                >
                                    {tab === 'Product' && (
                                        <Package className="w-4 h-4" />
                                    )}
                                    {tab === 'Coverage' && (
                                        <Shield className="w-4 h-4" />
                                    )}
                                    {tab === 'Custom' && (
                                        <Settings className="w-4 h-4" />
                                    )}
                                    {tab}

                                    {tab === 'Coverage' ? ' Group ' : ''}
                                </button>
                            ))}
                        </div>
                    )}

                {/* Show current basis badge in edit/view mode */}
                {(isEditMode || isViewMode) && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                        {basis === 'Product' && (
                            <Package className="w-4 h-4 text-blue-500" />
                        )}
                        {basis === 'Coverage' && (
                            <Shield className="w-4 h-4 text-purple-500" />
                        )}
                        {basis === 'Custom' && (
                            <Settings className="w-4 h-4 text-amber-500" />
                        )}
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {basis}
                            {basis === 'Coverage' ? ' Group' : ''} Basis
                        </span>
                    </div>
                )}

                {/* Right: Action Buttons */}
                <div className="flex items-center gap-2 shrink-0">
                    {!isViewMode ? (
                        <>
                            <Button
                                variant="outline"
                                onClick={goBack}
                                disabled={isSubmitting}
                                icon={<X />}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                onClick={handleSave}
                                disabled={isSubmitting}
                                loading={isSubmitting}
                                icon={<Save />}
                            >
                                Save
                            </Button>
                        </>
                    ) : (
                        <Button
                            variant="outline"
                            onClick={goBack}
                            icon={<ArrowLeft />}
                        >
                            Back
                        </Button>
                    )}
                </div>
            </div>

            {/* Card - Form Content Only (Product = single card; Coverage/Custom = cards rendered at page level) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm">
                {/* Cession Name + Dates - Inline Card Header (Product tab only) */}
                {basis === 'Product' && (
                    <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                        <span className="flex-shrink-0 w-7 h-7 rounded-full border-2 border-slate-400 dark:border-slate-500 flex items-center justify-center text-sm font-semibold text-slate-600 dark:text-slate-400">
                            1
                        </span>
                        <div className="flex items-center gap-1">
                            <input
                                type="text"
                                value={formData.cessionName}
                                onChange={(e) =>
                                    updateField('cessionName', e.target.value)
                                }
                                disabled={isViewMode}
                                className="w-44 bg-transparent text-sm font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 border-0 border-b border-dashed border-slate-300 dark:border-slate-600 focus:outline-none focus:border-blue-500 pb-0.5"
                                placeholder="Cession 1 — Enter name..."
                            />
                            <span className="text-red-500">*</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-auto">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                From <span className="text-red-500">*</span>
                            </span>
                            <DatePicker
                                value={null}
                                onChange={() => {}}
                                stringValue={formData.effectiveFromDate}
                                onStringChange={(val) =>
                                    updateField('effectiveFromDate', val)
                                }
                                disabled={isViewMode}
                                displayFormat="medium"
                                showClear={false}
                                triggerClassName="flex items-center gap-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                To <span className="text-red-500">*</span>
                            </span>
                            <DatePicker
                                value={null}
                                onChange={() => {}}
                                stringValue={formData.effectiveToDate || ''}
                                onStringChange={(val) =>
                                    updateField('effectiveToDate', val || null)
                                }
                                disabled={isViewMode}
                                displayFormat="medium"
                                showClear={false}
                                triggerClassName="flex items-center gap-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                        </div>
                    </div>
                )}

                {error && (
                    <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                        {error}
                    </div>
                )}

                <div className={clsx(basis === 'Product' && 'p-6')}>
                    {/* Product Tab - Unified Section */}
                    {basis === 'Product' && (
                        <div className="space-y-6">
                            {/* Basic Information */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <label className={labelClassName}>
                                        Default Cover
                                    </label>
                                    <select
                                        value={formData.defaultCover}
                                        onChange={(e) =>
                                            updateField(
                                                'defaultCover',
                                                e.target.value
                                            )
                                        }
                                        disabled={isViewMode}
                                        className={selectClassName}
                                    >
                                        <option value="">
                                            {isLoadingDefaultCover
                                                ? 'Loading...'
                                                : 'Select default cover'}
                                        </option>
                                        {defaultCoverOptions.map((c) => (
                                            <option
                                                key={c.coveragecode}
                                                value={c.coveragecode}
                                            >
                                                {c.coveragename
                                                    ? `${c.coveragename} (${c.coveragecode})`
                                                    : c.coveragecode}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="border-t border-slate-200 dark:border-slate-700" />

                            {/* Program Mapping & Cession Split */}
                            {cessions[0] &&
                                (() => {
                                    const cession = cessions[0]
                                    return (
                                        <div className="space-y-4">
                                            {/* Row: Does Program Mapping Varies? + Program Group side by side */}
                                            <div className="flex items-start gap-6 flex-wrap">
                                                <div className="space-y-1.5">
                                                    <span
                                                        className={
                                                            labelClassName
                                                        }
                                                    >
                                                        Program Mapping
                                                    </span>
                                                    <div className="flex items-center gap-3 h-[42px]">
                                                        <GitBranch className="w-4 h-4 text-blue-500 shrink-0" />
                                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                                            Does Program Mapping
                                                            Varies?
                                                        </span>
                                                        <ToggleSwitch
                                                            checked={
                                                                cession.hasProgramVariation
                                                            }
                                                            onChange={(
                                                                checked
                                                            ) =>
                                                                updateCessionField(
                                                                    cession.id,
                                                                    'hasProgramVariation',
                                                                    checked
                                                                )
                                                            }
                                                            disabled={
                                                                isViewMode
                                                            }
                                                            label="Program mapping varies toggle"
                                                        />
                                                    </div>
                                                </div>

                                                {!cession.hasProgramVariation && (
                                                    <div className="w-52">
                                                        <label
                                                            className={
                                                                labelClassName
                                                            }
                                                        >
                                                            Program Group
                                                        </label>
                                                        <select
                                                            value={
                                                                cession.programGroup
                                                            }
                                                            onChange={(e) =>
                                                                updateCessionField(
                                                                    cession.id,
                                                                    'programGroup',
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                            disabled={
                                                                isViewMode
                                                            }
                                                            className={
                                                                selectClassName
                                                            }
                                                        >
                                                            <option value="">
                                                                Select program
                                                                group
                                                            </option>
                                                            {isLoadingProgramGroups ? (
                                                                <option
                                                                    value=""
                                                                    disabled
                                                                >
                                                                    Loading...
                                                                </option>
                                                            ) : (
                                                                programGroups.map(
                                                                    (pg) => (
                                                                        <option
                                                                            key={
                                                                                pg.riprogramgroupid
                                                                            }
                                                                            value={
                                                                                pg.riprogramgroupcode
                                                                            }
                                                                        >
                                                                            {
                                                                                pg.riprogramgroupname
                                                                            }
                                                                        </option>
                                                                    )
                                                                )
                                                            )}
                                                        </select>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Program Condition Builder (when varies) */}
                                            {cession.hasProgramVariation && (
                                                <div className="space-y-3">
                                                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                        Program Condition
                                                        Builder
                                                    </h4>
                                                    <ConditionBuilder
                                                        groups={
                                                            cession.programConditionGroups
                                                        }
                                                        onGroupsChange={(
                                                            groups
                                                        ) =>
                                                            updateCessionProgramConditionGroups(
                                                                cession.id,
                                                                groups
                                                            )
                                                        }
                                                        isViewMode={isViewMode}
                                                        programGroups={
                                                            programGroups
                                                        }
                                                        isLoadingProgramGroups={
                                                            isLoadingProgramGroups
                                                        }
                                                        productKeywordFields={
                                                            productKeywordFields
                                                        }
                                                        isLoadingKeywords={
                                                            isLoadingKeywords
                                                        }
                                                        lob={riGroupLob}
                                                    />
                                                </div>
                                            )}

                                            {/* Cession Split — after Program Condition Builder */}
                                            <div className="flex items-center gap-3">
                                                <SplitSquareVertical className="w-4 h-4 text-blue-500 shrink-0" />
                                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                                    Does Cession Split?
                                                </span>
                                                <ToggleSwitch
                                                    checked={
                                                        cession.hasCessionSplit
                                                    }
                                                    onChange={(checked) =>
                                                        updateCessionField(
                                                            cession.id,
                                                            'hasCessionSplit',
                                                            checked
                                                        )
                                                    }
                                                    disabled={isViewMode}
                                                    label="Cession split toggle"
                                                />
                                            </div>
                                            {cession.hasCessionSplit && (
                                                <CessionSplitConfig
                                                    splitBy={cession.splitBy}
                                                    wantProgramReference={
                                                        cession.wantProgramReference
                                                    }
                                                    splitCriteria={
                                                        cession.splitCriteria
                                                    }
                                                    isViewMode={isViewMode}
                                                    onUpdate={(field, value) =>
                                                        updateCessionField(
                                                            cession.id,
                                                            field as keyof Omit<
                                                                CessionEntry,
                                                                | 'id'
                                                                | 'whereConditions'
                                                                | 'coverageGroups'
                                                                | 'programConditionGroups'
                                                                | 'splitParameters'
                                                            >,
                                                            value
                                                        )
                                                    }
                                                />
                                            )}
                                        </div>
                                    )
                                })()}
                        </div>
                    )}

                    {/* Coverage Tab - Multiple Cession Cards */}
                    {basis === 'Coverage' && (
                        <div className="space-y-4">
                            {cessions.map((cession, index) => (
                                <div
                                    key={cession.id}
                                    className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden"
                                >
                                    {/* Cession header */}
                                    <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                                        <span className="flex-shrink-0 w-7 h-7 rounded-full border-2 border-slate-400 dark:border-slate-500 flex items-center justify-center text-sm font-semibold text-slate-600 dark:text-slate-400">
                                            {index + 1}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <input
                                                type="text"
                                                value={cession.name}
                                                onChange={(e) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        'name',
                                                        e.target.value
                                                    )
                                                }
                                                disabled={isViewMode}
                                                className="w-44 bg-transparent text-sm font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 border-0 border-b border-dashed border-slate-300 dark:border-slate-600 focus:outline-none focus:border-blue-500 pb-0.5"
                                                placeholder={`Cession ${index + 1} — Enter name...`}
                                            />
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0 ml-auto">
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                From{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </span>
                                            <DatePicker
                                                value={null}
                                                onChange={() => {}}
                                                stringValue={cession.fromDate}
                                                onStringChange={(val) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        'fromDate',
                                                        val
                                                    )
                                                }
                                                disabled={isViewMode}
                                                displayFormat="medium"
                                                showClear={false}
                                                triggerClassName="flex items-center gap-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            />
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                To{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </span>
                                            <DatePicker
                                                value={null}
                                                onChange={() => {}}
                                                stringValue={
                                                    cession.toDate || ''
                                                }
                                                onStringChange={(val) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        'toDate',
                                                        val || null
                                                    )
                                                }
                                                disabled={isViewMode}
                                                displayFormat="medium"
                                                showClear={false}
                                                triggerClassName="flex items-center gap-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            />
                                        </div>
                                        {index > 0 && !isViewMode && (
                                            <IconButton
                                                icon={<Trash2 />}
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    removeCession(cession.id)
                                                }
                                                className="text-red-400 hover:text-red-600! shrink-0"
                                                aria-label="Remove cession"
                                            />
                                        )}
                                    </div>

                                    {/* Coverage groups content */}
                                    <div className="p-4">
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                            Coverage Groups{' '}
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        </label>
                                        <div className="max-w-sm">
                                            <MultiSelectDropdown
                                                options={coverageGroups.map(
                                                    (cg) => ({
                                                        value: cg.coveragegroupcode,
                                                        label: cg.coveragegroupname
                                                            ? `${cg.coveragegroupname} (${cg.coveragegroupcode})`
                                                            : cg.coveragegroupcode,
                                                    })
                                                )}
                                                value={cession.coverageGroups.join(
                                                    ','
                                                )}
                                                onChange={(val) =>
                                                    setCessions((prev) =>
                                                        prev.map((c) =>
                                                            c.id === cession.id
                                                                ? {
                                                                      ...c,
                                                                      coverageGroups:
                                                                          val
                                                                              ? val.split(
                                                                                    ','
                                                                                )
                                                                              : [],
                                                                  }
                                                                : c
                                                        )
                                                    )
                                                }
                                                isViewMode={isViewMode}
                                            />
                                        </div>
                                    </div>

                                    {/* Program Mapping — inside card */}
                                    <div className="border-t border-slate-200 dark:border-slate-700 p-4 space-y-4">
                                        {/* Row: Does Program Mapping Varies? + Program Group + Cession Split side by side */}
                                        <div className="flex items-start gap-6 flex-wrap">
                                            <div className="space-y-1.5">
                                                <span
                                                    className={labelClassName}
                                                >
                                                    Program Mapping
                                                </span>
                                                <div className="flex items-center gap-3 h-[42px]">
                                                    <GitBranch className="w-4 h-4 text-blue-500 shrink-0" />
                                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                                        Does Program Mapping
                                                        Varies?
                                                    </span>
                                                    <ToggleSwitch
                                                        checked={
                                                            cession.hasProgramVariation
                                                        }
                                                        onChange={(checked) =>
                                                            updateCessionField(
                                                                cession.id,
                                                                'hasProgramVariation',
                                                                checked
                                                            )
                                                        }
                                                        disabled={isViewMode}
                                                        label="Program variation toggle"
                                                    />
                                                </div>
                                            </div>
                                            {!cession.hasProgramVariation && (
                                                <div className="w-52">
                                                    <label
                                                        className={
                                                            labelClassName
                                                        }
                                                    >
                                                        Program Group
                                                    </label>
                                                    <select
                                                        value={
                                                            cession.programGroup
                                                        }
                                                        onChange={(e) =>
                                                            updateCessionField(
                                                                cession.id,
                                                                'programGroup',
                                                                e.target.value
                                                            )
                                                        }
                                                        disabled={isViewMode}
                                                        className={
                                                            selectClassName
                                                        }
                                                    >
                                                        <option value="">
                                                            Select program group
                                                        </option>
                                                        {isLoadingProgramGroups ? (
                                                            <option value="">
                                                                Loading...
                                                            </option>
                                                        ) : (
                                                            programGroups.map(
                                                                (pg) => (
                                                                    <option
                                                                        key={
                                                                            pg.riprogramgroupid
                                                                        }
                                                                        value={
                                                                            pg.riprogramgroupcode
                                                                        }
                                                                    >
                                                                        {
                                                                            pg.riprogramgroupname
                                                                        }
                                                                    </option>
                                                                )
                                                            )
                                                        )}
                                                    </select>
                                                </div>
                                            )}
                                        </div>
                                        {/* Program Condition Builder (when varies) */}
                                        {cession.hasProgramVariation && (
                                            <div className="space-y-3">
                                                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                    Program Condition Builder
                                                </h4>
                                                <ConditionBuilder
                                                    groups={
                                                        cession.programConditionGroups
                                                    }
                                                    onGroupsChange={(groups) =>
                                                        updateCessionProgramConditionGroups(
                                                            cession.id,
                                                            groups
                                                        )
                                                    }
                                                    isViewMode={isViewMode}
                                                    programGroups={
                                                        programGroups
                                                    }
                                                    isLoadingProgramGroups={
                                                        isLoadingProgramGroups
                                                    }
                                                    productKeywordFields={
                                                        productKeywordFields
                                                    }
                                                    isLoadingKeywords={
                                                        isLoadingKeywords
                                                    }
                                                    lob={riGroupLob}
                                                />
                                            </div>
                                        )}
                                        {/* Cession Split — after Program Condition Builder */}
                                        <div className="flex items-center gap-3">
                                            <SplitSquareVertical className="w-4 h-4 text-blue-500 shrink-0" />
                                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                                Does Cession Split?
                                            </span>
                                            <ToggleSwitch
                                                checked={
                                                    cession.hasCessionSplit
                                                }
                                                onChange={(checked) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        'hasCessionSplit',
                                                        checked
                                                    )
                                                }
                                                disabled={isViewMode}
                                                label="Cession split toggle"
                                            />
                                        </div>
                                        {cession.hasCessionSplit && (
                                            <CessionSplitConfig
                                                splitBy={cession.splitBy}
                                                wantProgramReference={
                                                    cession.wantProgramReference
                                                }
                                                splitCriteria={
                                                    cession.splitCriteria
                                                }
                                                isViewMode={isViewMode}
                                                onUpdate={(field, value) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        field as keyof Omit<
                                                            CessionEntry,
                                                            | 'id'
                                                            | 'whereConditions'
                                                            | 'coverageGroups'
                                                            | 'programConditionGroups'
                                                            | 'splitParameters'
                                                        >,
                                                        value
                                                    )
                                                }
                                            />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Custom Tab - Multiple Cession Cards */}
                    {basis === 'Custom' && (
                        <div className="space-y-4">
                            {cessions.map((cession, index) => (
                                <div
                                    key={cession.id}
                                    className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden"
                                >
                                    {/* Cession header */}
                                    <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                                        <span className="flex-shrink-0 w-7 h-7 rounded-full border-2 border-slate-400 dark:border-slate-500 flex items-center justify-center text-sm font-semibold text-slate-600 dark:text-slate-400">
                                            {index + 1}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <input
                                                type="text"
                                                value={cession.name}
                                                onChange={(e) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        'name',
                                                        e.target.value
                                                    )
                                                }
                                                disabled={isViewMode}
                                                className="w-44 bg-transparent text-sm font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 border-0 border-b border-dashed border-slate-300 dark:border-slate-600 focus:outline-none focus:border-blue-500 pb-0.5"
                                                placeholder={`Cession ${index + 1} — Enter name...`}
                                            />
                                            <span className="text-red-500">
                                                *
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0 ml-auto">
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                From{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </span>
                                            <DatePicker
                                                value={null}
                                                onChange={() => {}}
                                                stringValue={cession.fromDate}
                                                onStringChange={(val) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        'fromDate',
                                                        val
                                                    )
                                                }
                                                disabled={isViewMode}
                                                displayFormat="medium"
                                                showClear={false}
                                                triggerClassName="flex items-center gap-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            />
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                To{' '}
                                                <span className="text-red-500">
                                                    *
                                                </span>
                                            </span>
                                            <DatePicker
                                                value={null}
                                                onChange={() => {}}
                                                stringValue={
                                                    cession.toDate || ''
                                                }
                                                onStringChange={(val) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        'toDate',
                                                        val || null
                                                    )
                                                }
                                                disabled={isViewMode}
                                                displayFormat="medium"
                                                showClear={false}
                                                triggerClassName="flex items-center gap-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            />
                                        </div>
                                        {index > 0 && !isViewMode && (
                                            <IconButton
                                                icon={<Trash2 />}
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    removeCession(cession.id)
                                                }
                                                className="text-red-400 hover:text-red-600! shrink-0"
                                                aria-label="Remove cession"
                                            />
                                        )}
                                    </div>

                                    {/* Define Cession Rule */}
                                    <div className="p-4 space-y-3">
                                        <div className="flex items-center gap-2">
                                            <FileText className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                                Define Cession Rule
                                            </span>
                                        </div>
                                        <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                            <table className="w-full">
                                                <thead>
                                                    <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-24">
                                                            LOGIC
                                                        </th>
                                                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-44">
                                                            FIELD
                                                        </th>
                                                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-40">
                                                            OPERATOR
                                                        </th>
                                                        <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                            VALUE
                                                        </th>
                                                        <th className="px-3 py-2 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-16">
                                                            ACTION
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                                    {cession.whereConditions
                                                        .length === 0 ? (
                                                        <tr>
                                                            <td
                                                                colSpan={5}
                                                                className="px-4 py-6 text-center text-sm text-slate-400 dark:text-slate-500"
                                                            >
                                                                No conditions
                                                                yet — click "+
                                                                Add Condition"
                                                                below
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        cession.whereConditions.map(
                                                            (
                                                                condition,
                                                                condIndex
                                                            ) => (
                                                                <tr
                                                                    key={
                                                                        condition.id
                                                                    }
                                                                    className="bg-white dark:bg-slate-800/30"
                                                                >
                                                                    <td className="px-3 py-2">
                                                                        <span
                                                                            className={clsx(
                                                                                'inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold',
                                                                                condIndex ===
                                                                                    0
                                                                                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                                                                                    : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                                                                            )}
                                                                        >
                                                                            {condIndex ===
                                                                            0
                                                                                ? 'Where'
                                                                                : 'And'}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-2 py-2">
                                                                        <select
                                                                            value={
                                                                                condition.field
                                                                            }
                                                                            onChange={(
                                                                                e
                                                                            ) =>
                                                                                updateConditionInCession(
                                                                                    cession.id,
                                                                                    condition.id,
                                                                                    'field',
                                                                                    e
                                                                                        .target
                                                                                        .value
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                isViewMode
                                                                            }
                                                                            className={clsx(
                                                                                inputClassName,
                                                                                'w-full !py-1.5'
                                                                            )}
                                                                        >
                                                                            <option value="">
                                                                                {isLoadingKeywords
                                                                                    ? 'Loading...'
                                                                                    : 'Select field'}
                                                                            </option>
                                                                            <option value="COVERAGEGROUPCODE">
                                                                                Coverage
                                                                                Group
                                                                            </option>
                                                                            {productKeywordFields.map(
                                                                                (
                                                                                    f
                                                                                ) => (
                                                                                    <option
                                                                                        key={
                                                                                            f.value
                                                                                        }
                                                                                        value={
                                                                                            f.value
                                                                                        }
                                                                                    >
                                                                                        {
                                                                                            f.label
                                                                                        }
                                                                                    </option>
                                                                                )
                                                                            )}
                                                                        </select>
                                                                    </td>
                                                                    <td className="px-2 py-2">
                                                                        <select
                                                                            value={
                                                                                condition.operator
                                                                            }
                                                                            onChange={(
                                                                                e
                                                                            ) =>
                                                                                updateConditionInCession(
                                                                                    cession.id,
                                                                                    condition.id,
                                                                                    'operator',
                                                                                    e
                                                                                        .target
                                                                                        .value
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                isViewMode
                                                                            }
                                                                            className={clsx(
                                                                                inputClassName,
                                                                                'w-full !py-1.5'
                                                                            )}
                                                                        >
                                                                            <option value="">
                                                                                Select
                                                                                operator
                                                                            </option>
                                                                            {CESSION_RULE_OPERATORS.map(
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
                                                                    </td>
                                                                    <td className="px-2 py-2">
                                                                        <ConditionValueCell
                                                                            condition={
                                                                                condition
                                                                            }
                                                                            fieldMeta={
                                                                                productKeywordFields.find(
                                                                                    (
                                                                                        f
                                                                                    ) =>
                                                                                        f.value ===
                                                                                        condition.field
                                                                                ) ??
                                                                                null
                                                                            }
                                                                            lob={
                                                                                riGroupLob
                                                                            }
                                                                            onUpdate={(
                                                                                condId,
                                                                                field,
                                                                                val
                                                                            ) =>
                                                                                updateConditionInCession(
                                                                                    cession.id,
                                                                                    condId,
                                                                                    field,
                                                                                    val
                                                                                )
                                                                            }
                                                                            isViewMode={
                                                                                isViewMode
                                                                            }
                                                                            inputClassName={
                                                                                inputClassName
                                                                            }
                                                                        />
                                                                    </td>
                                                                    <td className="px-2 py-2 text-right">
                                                                        {!isViewMode && (
                                                                            <IconButton
                                                                                icon={
                                                                                    <Trash2 />
                                                                                }
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                onClick={() =>
                                                                                    removeConditionFromCession(
                                                                                        cession.id,
                                                                                        condition.id
                                                                                    )
                                                                                }
                                                                                className="text-red-400 hover:text-red-600!"
                                                                                aria-label="Remove condition"
                                                                            />
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                        {!isViewMode && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                icon={
                                                    <Plus className="w-4 h-4" />
                                                }
                                                onClick={() =>
                                                    addConditionToCession(
                                                        cession.id
                                                    )
                                                }
                                            >
                                                Add Condition
                                            </Button>
                                        )}
                                    </div>

                                    {/* Program Mapping — inside card */}
                                    <div className="border-t border-slate-200 dark:border-slate-700 px-4 py-4 space-y-4">
                                        {/* Row: Does Program Mapping Varies? + Program Group + Cession Split side by side */}
                                        <div className="flex items-start gap-6 flex-wrap">
                                            <div className="space-y-1.5">
                                                <span
                                                    className={labelClassName}
                                                >
                                                    Program Mapping
                                                </span>
                                                <div className="flex items-center gap-3 h-[42px]">
                                                    <GitBranch className="w-4 h-4 text-blue-500 shrink-0" />
                                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                                        Does Program Mapping
                                                        Varies?
                                                    </span>
                                                    <ToggleSwitch
                                                        checked={
                                                            cession.hasProgramVariation
                                                        }
                                                        onChange={(checked) =>
                                                            updateCessionField(
                                                                cession.id,
                                                                'hasProgramVariation',
                                                                checked
                                                            )
                                                        }
                                                        disabled={isViewMode}
                                                        label="Program variation toggle"
                                                    />
                                                </div>
                                            </div>
                                            {!cession.hasProgramVariation && (
                                                <div className="w-52">
                                                    <label
                                                        className={
                                                            labelClassName
                                                        }
                                                    >
                                                        Program Group
                                                    </label>
                                                    <select
                                                        value={
                                                            cession.programGroup
                                                        }
                                                        onChange={(e) =>
                                                            updateCessionField(
                                                                cession.id,
                                                                'programGroup',
                                                                e.target.value
                                                            )
                                                        }
                                                        disabled={isViewMode}
                                                        className={
                                                            selectClassName
                                                        }
                                                    >
                                                        <option value="">
                                                            Select program group
                                                        </option>
                                                        {isLoadingProgramGroups ? (
                                                            <option value="">
                                                                Loading...
                                                            </option>
                                                        ) : (
                                                            programGroups.map(
                                                                (pg) => (
                                                                    <option
                                                                        key={
                                                                            pg.riprogramgroupid
                                                                        }
                                                                        value={
                                                                            pg.riprogramgroupcode
                                                                        }
                                                                    >
                                                                        {
                                                                            pg.riprogramgroupname
                                                                        }
                                                                    </option>
                                                                )
                                                            )
                                                        )}
                                                    </select>
                                                </div>
                                            )}
                                        </div>
                                        {/* Program Condition Builder (when varies) */}
                                        {cession.hasProgramVariation && (
                                            <div className="space-y-2">
                                                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                    Program Condition Builder
                                                </h4>
                                                <ConditionBuilder
                                                    groups={
                                                        cession.programConditionGroups
                                                    }
                                                    onGroupsChange={(groups) =>
                                                        updateCessionProgramConditionGroups(
                                                            cession.id,
                                                            groups
                                                        )
                                                    }
                                                    isViewMode={isViewMode}
                                                    programGroups={
                                                        programGroups
                                                    }
                                                    isLoadingProgramGroups={
                                                        isLoadingProgramGroups
                                                    }
                                                    productKeywordFields={
                                                        productKeywordFields
                                                    }
                                                    isLoadingKeywords={
                                                        isLoadingKeywords
                                                    }
                                                    lob={riGroupLob}
                                                />
                                            </div>
                                        )}
                                        {/* Cession Split — after Program Condition Builder */}
                                        <div className="flex items-center gap-3">
                                            <SplitSquareVertical className="w-4 h-4 text-blue-500 shrink-0" />
                                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                                Does Cession Split?
                                            </span>
                                            <ToggleSwitch
                                                checked={
                                                    cession.hasCessionSplit
                                                }
                                                onChange={(checked) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        'hasCessionSplit',
                                                        checked
                                                    )
                                                }
                                                disabled={isViewMode}
                                                label="Cession split toggle"
                                            />
                                        </div>
                                        {cession.hasCessionSplit && (
                                            <CessionSplitConfig
                                                splitBy={cession.splitBy}
                                                wantProgramReference={
                                                    cession.wantProgramReference
                                                }
                                                splitCriteria={
                                                    cession.splitCriteria
                                                }
                                                isViewMode={isViewMode}
                                                onUpdate={(field, value) =>
                                                    updateCessionField(
                                                        cession.id,
                                                        field as keyof Omit<
                                                            CessionEntry,
                                                            | 'id'
                                                            | 'whereConditions'
                                                            | 'coverageGroups'
                                                            | 'programConditionGroups'
                                                            | 'splitParameters'
                                                        >,
                                                        value
                                                    )
                                                }
                                            />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default AddCessionPage
