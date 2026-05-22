import { clsx } from 'clsx'
import {
    Search,
    Info,
    ChevronLeft,
    Code2,
    Tag,
    Database,
    FileText,
    FunctionSquare,
    Plus,
    X,
    ChevronDown,
    ChevronUp,
    Table2,
    Check,
    PanelRightClose,
} from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'

import { Badge, CountBadge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/form-inputs/Input'
import { ListState } from '@/components/ui/ListState'
import { Tooltip } from '@/components/ui/Tooltip'
import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig } from '@/store/authStore'
import apiClient from '@/utils/apiClient'
import { buildFieldsToMatch } from '@/modules/config/utils/buildFieldsToMatch'
import type {
    ApiResponse,
    IKeywordItem,
    IKeywordSidebarProps,
    RateTableRawResponse,
    SidebarMode,
    KeywordTabKey,
    IKeywordTab,
} from '@/modules/config/types'

export type { IKeywordSidebarProps } from '@/modules/config/types'

// ============================================================================
// Constants
// ============================================================================

const KEYWORD_TABS: IKeywordTab[] = [
    {
        id: 'function',
        label: 'Func',
        icon: <FunctionSquare className="w-3 h-3" />,
        dataKey: 'functionkeyword',
        prefix: '',
        suffix: '()',
        badgeVariant: 'info',
    },
    {
        id: 'system',
        label: 'Sys',
        icon: <Code2 className="w-3 h-3" />,
        dataKey: 'systemkeyword',
        prefix: '$',
        suffix: '',
        badgeVariant: 'primary',
    },
    {
        id: 'input',
        label: 'Input',
        icon: <Tag className="w-3 h-3" />,
        dataKey: 'inputkeyword',
        prefix: '@',
        suffix: '',
        badgeVariant: 'success',
    },
    {
        id: 'output',
        label: 'Output',
        icon: <Database className="w-3 h-3" />,
        dataKey: 'outputkeyword',
        prefix: '[',
        suffix: ']',
        badgeVariant: 'warning',
    },
]

const DETAIL_FIELDS: Array<{
    key: keyof IKeywordItem | 'type'
    labelKey: string
    label: string
    icon: React.ReactNode
}> = [
    {
        key: 'keyword',
        labelKey: 'config.formula.keyName',
        label: 'Key Name',
        icon: <Tag className="w-3.5 h-3.5" />,
    },
    {
        key: 'type',
        labelKey: 'config.formula.keyType',
        label: 'Key Type',
        icon: <FunctionSquare className="w-3.5 h-3.5" />,
    },
    {
        key: 'keyworddatatype',
        labelKey: 'config.formula.keyDataType',
        label: 'Key Data Type',
        icon: <Database className="w-3.5 h-3.5" />,
    },
    {
        key: 'description',
        labelKey: 'config.formula.keyDescription',
        label: 'Key Description',
        icon: <FileText className="w-3.5 h-3.5" />,
    },
    {
        key: 'formula',
        labelKey: 'config.formula.formula',
        label: 'Formula',
        icon: <Code2 className="w-3.5 h-3.5" />,
    },
]

// ============================================================================
// Helpers
// ============================================================================

const buildInsertion = (tab: IKeywordTab, keyword: string): string =>
    `${tab.prefix}${keyword}${tab.suffix}`

/**
 * Check if a keyword exists in the formula.
 * For function keywords (suffix='()'), checks for `KEYWORD(` since user may have typed args inside parens.
 * For other types, checks for the exact insertion string.
 */
const isKeywordInFormula = (
    formula: string | undefined,
    tab: IKeywordTab,
    keyword: string
): boolean => {
    if (!formula) return false
    // Function keywords: match `KEYWORD(` because formula may contain `KEYWORD(arg1, arg2)`
    if (tab.suffix === '()') {
        return formula.includes(`${tab.prefix}${keyword}(`)
    }
    return formula.includes(buildInsertion(tab, keyword))
}

const isTableInFormula = (
    formula: string | undefined,
    filtercondition: string
): boolean => {
    if (!formula || !filtercondition) return false
    return formula.includes(filtercondition)
}

// ============================================================================
// Component
// ============================================================================

export const KeywordSidebar: React.FC<IKeywordSidebarProps> = React.memo(
    ({
        categorizedData,
        isLoading,
        formulaValue,
        onInsertKeyword,
        onRemoveKeyword,
        onHide,
        apiParams,
    }) => {
        const { t } = useTranslation()
        const [sidebarMode, setSidebarMode] = useState<SidebarMode>('keywords')
        const [activeTab, setActiveTab] = useState<KeywordTabKey>('function')
        const [search, setSearch] = useState('')
        const [selectedKeyword, setSelectedKeyword] =
            useState<IKeywordItem | null>(null)
        const [showSelected, setShowSelected] = useState(true)

        const tabConfig = KEYWORD_TABS.find((t) => t.id === activeTab)!

        // ── Rate Table Data (for Tables mode) ──
        const config = getSelectedConfig()

        const rateTableParams = useMemo(
            () =>
                apiParams
                    ? {
                          productid: String(
                              config.productid ?? apiParams.productid ?? ''
                          ),
                          riderid: config.riderid ?? apiParams.riderid ?? null,
                          lob: apiParams.lob || null,
                          sublob: apiParams.sublob || null,
                          transactioncode:
                              config.transactioncode ??
                              apiParams.transactioncode ??
                              null,
                          calcstep:
                              config.calcstep ?? apiParams.calcstep ?? null,
                          effectivedate: null,
                          prodtype:
                              config.prodtype ?? apiParams.prodtype ?? null,
                          companycode: config.companycode,
                          versionid:
                              config.versionid ?? apiParams.versionid ?? null,
                          fieldsToMatch: buildFieldsToMatch(),
                      }
                    : null,
            [apiParams, config]
        )

        const { data: rateTables = [], isLoading: isLoadingTables } = useQuery({
            queryKey: [
                'config',
                'rateTables',
                'keywordSidebar',
                rateTableParams,
            ],
            queryFn: () =>
                apiClient
                    .post<
                        ApiResponse<RateTableRawResponse[]>
                    >(API_ENDPOINTS.PRODUCT_CONFIG.RATE_TABLE.GET_LIST, rateTableParams)
                    .then((res) => res.data.response || []),
            enabled: sidebarMode === 'tables' && !!rateTableParams,
            staleTime: 5 * 60 * 1000,
        })

        // ── Derived Data ──

        const keywords = useMemo<IKeywordItem[]>(() => {
            if (!categorizedData) return []
            const items = categorizedData[tabConfig.dataKey]
            if (!Array.isArray(items)) return []
            if (!search) return items
            const term = search.toLowerCase()
            return items.filter(
                (k) =>
                    k.keyword.toLowerCase().includes(term) ||
                    k.description?.toLowerCase().includes(term)
            )
        }, [categorizedData, tabConfig.dataKey, search])

        // Filtered tables by search
        const filteredTables = useMemo(() => {
            if (!search) return rateTables
            const term = search.toLowerCase()
            return rateTables.filter(
                (rt) =>
                    rt.validationratetype?.toLowerCase().includes(term) ||
                    rt.filtercondition?.toLowerCase().includes(term)
            )
        }, [rateTables, search])

        // Selected keywords across ALL keyword tabs (used in selected badges section + count)
        const allSelectedKeywords = useMemo(() => {
            if (!formulaValue || !categorizedData) return []
            const result: Array<{ keyword: string; tab: IKeywordTab }> = []
            for (const tab of KEYWORD_TABS) {
                const items = categorizedData[tab.dataKey]
                if (!Array.isArray(items)) continue
                for (const kw of items) {
                    if (isKeywordInFormula(formulaValue, tab, kw.keyword)) {
                        result.push({ keyword: kw.keyword, tab })
                    }
                }
            }
            return result
        }, [formulaValue, categorizedData])

        // ── Handlers ──

        const handleModeChange = useCallback((mode: SidebarMode) => {
            setSidebarMode(mode)
            setSearch('')
            setSelectedKeyword(null)
        }, [])

        const handleTabChange = useCallback((tab: KeywordTabKey) => {
            setActiveTab(tab)
            setSearch('')
            setSelectedKeyword(null)
        }, [])

        const handleInsert = useCallback(
            (keyword: string) => {
                const insertion = buildInsertion(tabConfig, keyword)
                onInsertKeyword(insertion)
            },
            [onInsertKeyword, tabConfig]
        )

        const handleRemove = useCallback(
            (keyword: string) => {
                if (!onRemoveKeyword) return
                const insertion = buildInsertion(tabConfig, keyword)
                onRemoveKeyword(insertion)
            },
            [onRemoveKeyword, tabConfig]
        )

        const handleRemoveFromTab = useCallback(
            (keyword: string, tab: IKeywordTab) => {
                if (!onRemoveKeyword) return
                const insertion = buildInsertion(tab, keyword)
                onRemoveKeyword(insertion)
            },
            [onRemoveKeyword]
        )

        const handleInsertTable = useCallback(
            async (ratetabletypeuid: string) => {
                try {
                    const res = await apiClient.post<ApiResponse<string>>(
                        API_ENDPOINTS.PRODUCT_CONFIG.FORMULA
                            .GET_BY_FILTER_CONDITION,
                        {
                            ratetabletypeuid,
                            companycode: config.companycode,
                            param: {
                                ratetabletypeuid,
                                companycode: config.companycode,
                            },
                        }
                    )
                    const formula = res.data.response
                    if (formula) {
                        onInsertKeyword(formula)
                    }
                } catch {
                    // Silently fail — user can still type manually
                }
            },
            [onInsertKeyword, config.companycode]
        )

        const handleRemoveTable = useCallback(
            (filtercondition: string) => {
                if (!onRemoveKeyword) return
                onRemoveKeyword(filtercondition)
            },
            [onRemoveKeyword]
        )

        const getFieldValue = (
            kw: IKeywordItem,
            key: string
        ): string | null | undefined => {
            if (key === 'type') return kw.keywordtype || tabConfig.label
            return kw[key as keyof IKeywordItem] as string | null | undefined
        }

        // ── Detail View (keywords only) ──
        if (selectedKeyword && sidebarMode === 'keywords') {
            const isUsed = isKeywordInFormula(
                formulaValue,
                tabConfig,
                selectedKeyword.keyword
            )

            return (
                <Card
                    variant="bordered"
                    padding="none"
                    className="flex flex-col h-full w-full overflow-hidden !rounded-xl"
                >
                    <Button
                        variant="ghost"
                        size="sm"
                        icon={<ChevronLeft />}
                        onClick={() => setSelectedKeyword(null)}
                        className="!rounded-none !justify-start border-b border-slate-200 dark:border-slate-700 !text-primary-600 dark:!text-primary-400"
                    >
                        {t('config.formula.backToKeywords', 'Back to keywords')}
                    </Button>

                    <div className="flex-1 overflow-y-auto scrollbar-hide">
                        <div className="px-4 py-3 space-y-0">
                            {DETAIL_FIELDS.map((field) => {
                                const val = getFieldValue(
                                    selectedKeyword,
                                    field.key
                                )
                                return (
                                    <div
                                        key={field.key}
                                        className="py-4 border-b border-slate-100 dark:border-slate-800 last:border-0"
                                    >
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-slate-400 dark:text-slate-500">
                                                {field.icon}
                                            </span>
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                                                {t(field.labelKey, field.label)}
                                            </span>
                                        </div>
                                        <p
                                            className={clsx(
                                                'text-sm pl-6 leading-relaxed',
                                                val
                                                    ? 'font-semibold text-slate-800 dark:text-slate-100'
                                                    : 'text-slate-300 dark:text-slate-600 italic text-xs'
                                            )}
                                        >
                                            {val ||
                                                t(
                                                    'config.formula.noFieldValue',
                                                    `No ${field.label.toLowerCase()}`
                                                )}
                                        </p>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                        {isUsed ? (
                            <Button
                                variant="danger"
                                size="sm"
                                fullWidth
                                icon={<X />}
                                onClick={() => {
                                    handleRemove(selectedKeyword.keyword)
                                    setSelectedKeyword(null)
                                }}
                            >
                                {t(
                                    'config.formula.removeFromFormula',
                                    'Remove from Formula'
                                )}
                            </Button>
                        ) : (
                            <Button
                                variant="primary"
                                size="sm"
                                fullWidth
                                icon={<Plus />}
                                onClick={() => {
                                    handleInsert(selectedKeyword.keyword)
                                    setSelectedKeyword(null)
                                }}
                            >
                                {t(
                                    'config.formula.addToFormula',
                                    'Add to Formula'
                                )}
                            </Button>
                        )}
                    </div>
                </Card>
            )
        }

        // ── List View ──
        return (
            <Card
                variant="bordered"
                padding="none"
                className="flex flex-col h-full w-full overflow-hidden !rounded-xl"
            >
                {/* Header with Keywords/Tables toggle */}
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                            <button
                                type="button"
                                onClick={() => handleModeChange('keywords')}
                                className={clsx(
                                    'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all',
                                    sidebarMode === 'keywords'
                                        ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                                )}
                            >
                                {t('config.formula.keywords', 'Keywords')}
                            </button>
                            <button
                                type="button"
                                onClick={() => handleModeChange('tables')}
                                className={clsx(
                                    'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all flex items-center gap-1',
                                    sidebarMode === 'tables'
                                        ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                                )}
                            >
                                <Table2 className="w-3 h-3" />
                                {t('config.formula.tables', 'Tables')}
                            </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <CountBadge
                                count={allSelectedKeywords.length}
                                variant="primary"
                                size="sm"
                            />
                            {onHide ? (
                                <Tooltip
                                    content={t(
                                        'config.formula.hideKeywords',
                                        'Hide Keywords'
                                    )}
                                    position="left"
                                >
                                    <IconButton
                                        variant="ghost"
                                        size="xs"
                                        aria-label={t(
                                            'config.formula.hideKeywords',
                                            'Hide Keywords'
                                        )}
                                        icon={
                                            <PanelRightClose className="w-3.5 h-3.5" />
                                        }
                                        onClick={onHide}
                                        className="!text-slate-400 hover:!text-primary-600 dark:hover:!text-primary-400"
                                    />
                                </Tooltip>
                            ) : null}
                        </div>
                    </div>
                </div>

                {/* ── KEYWORDS MODE ── */}
                {sidebarMode === 'keywords' ? (
                    <>
                        {/* Tabs — compact pill row */}
                        <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-100 dark:border-slate-800 overflow-x-auto scrollbar-hide">
                            {KEYWORD_TABS.map((tab) => {
                                const isActive = activeTab === tab.id
                                return (
                                    <Button
                                        key={tab.id}
                                        variant="ghost"
                                        size="xs"
                                        icon={tab.icon}
                                        onClick={() => handleTabChange(tab.id)}
                                        className={clsx(
                                            '!px-2.5 !py-1.5 !rounded-lg !text-[11px] !font-semibold !whitespace-nowrap',
                                            '!transition-all !duration-150',
                                            isActive
                                                ? '!bg-primary-600 !text-white !shadow-sm dark:!bg-primary-500'
                                                : '!text-slate-500 dark:!text-slate-400 hover:!bg-slate-100 dark:hover:!bg-slate-800'
                                        )}
                                    >
                                        {tab.label}
                                    </Button>
                                )
                            })}
                        </div>

                        {/* Selected Keywords across all tabs (collapsible) */}
                        {allSelectedKeywords.length > 0 ? (
                            <div className="px-3 pt-2 border-b border-slate-100 dark:border-slate-800">
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => setShowSelected((s) => !s)}
                                    icon={
                                        showSelected ? (
                                            <ChevronUp />
                                        ) : (
                                            <ChevronDown />
                                        )
                                    }
                                    iconPosition="right"
                                    className="!w-full !justify-between !px-1 !py-1 !text-[10px] !font-bold !uppercase !tracking-widest !text-slate-400 dark:!text-slate-500 !rounded-md"
                                >
                                    {t('config.formula.selected', 'Selected')} (
                                    {allSelectedKeywords.length})
                                </Button>
                                {showSelected ? (
                                    <div className="flex flex-wrap gap-1.5 pb-2.5 pt-1 max-h-[120px] overflow-y-auto scrollbar-hide">
                                        {allSelectedKeywords.map(
                                            ({ keyword, tab }) => (
                                                <Badge
                                                    key={`${tab.id}-${keyword}`}
                                                    variant={tab.badgeVariant}
                                                    size="xs"
                                                    removable
                                                    onRemove={() =>
                                                        handleRemoveFromTab(
                                                            keyword,
                                                            tab
                                                        )
                                                    }
                                                >
                                                    {tab.prefix}
                                                    {keyword}
                                                    {tab.suffix}
                                                </Badge>
                                            )
                                        )}
                                    </div>
                                ) : null}
                            </div>
                        ) : null}

                        {/* Search */}
                        <div className="px-3 py-2">
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t(
                                    'config.formula.searchKeywords',
                                    `Search ${tabConfig.label.toLowerCase()} keywords...`
                                )}
                                leftIcon={<Search />}
                                size="sm"
                            />
                        </div>

                        {/* Keyword list */}
                        <div className="flex-1 overflow-y-auto scrollbar-hide">
                            <ListState
                                isLoading={isLoading}
                                isEmpty={keywords.length === 0}
                                emptyIcon={<Search />}
                                emptyMessage={
                                    search
                                        ? t(
                                              'config.formula.noResults',
                                              `No results for "${search}"`
                                          )
                                        : t(
                                              'config.formula.noKeywordsFound',
                                              'No keywords found'
                                          )
                                }
                                size="sm"
                            >
                                <div>
                                    {keywords.map((kw) => {
                                        const isUsed = isKeywordInFormula(
                                            formulaValue,
                                            tabConfig,
                                            kw.keyword
                                        )
                                        return (
                                            <div
                                                key={kw.keyword}
                                                className={clsx(
                                                    'group flex items-center gap-1 border-b border-slate-100 dark:border-slate-800',
                                                    'transition-colors duration-150',
                                                    isUsed
                                                        ? 'bg-primary-50/50 dark:bg-primary-900/15'
                                                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                                                )}
                                            >
                                                {/* Selected checkmark */}
                                                {isUsed ? (
                                                    <span className="pl-3 shrink-0">
                                                        <Check className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400" />
                                                    </span>
                                                ) : null}

                                                {/* Keyword text */}
                                                <span
                                                    className={clsx(
                                                        'flex-1 py-2.5 text-[13px] font-semibold truncate select-none',
                                                        isUsed
                                                            ? 'pl-1.5'
                                                            : 'pl-4',
                                                        isUsed
                                                            ? 'text-primary-600 dark:text-primary-400'
                                                            : 'text-slate-700 dark:text-slate-200'
                                                    )}
                                                >
                                                    {kw.keyword}
                                                </span>

                                                {/* Add / Remove action */}
                                                {isUsed ? (
                                                    <Tooltip
                                                        content={t(
                                                            'config.formula.removeFromFormula',
                                                            'Remove from formula'
                                                        )}
                                                        position="left"
                                                    >
                                                        <IconButton
                                                            variant="ghost"
                                                            size="xs"
                                                            aria-label={`Remove ${kw.keyword}`}
                                                            icon={<X />}
                                                            onClick={() =>
                                                                handleRemove(
                                                                    kw.keyword
                                                                )
                                                            }
                                                            className="!text-red-400 hover:!text-red-600 hover:!bg-red-50 dark:hover:!text-red-400 dark:hover:!bg-red-900/20"
                                                        />
                                                    </Tooltip>
                                                ) : (
                                                    <Tooltip
                                                        content={t(
                                                            'config.formula.addToFormula',
                                                            'Add to formula'
                                                        )}
                                                        position="left"
                                                    >
                                                        <IconButton
                                                            variant="ghost"
                                                            size="xs"
                                                            aria-label={`Add ${kw.keyword}`}
                                                            icon={<Plus />}
                                                            onClick={() =>
                                                                handleInsert(
                                                                    kw.keyword
                                                                )
                                                            }
                                                            className="!text-slate-400 hover:!text-primary-600 hover:!bg-primary-50 dark:hover:!text-primary-400 dark:hover:!bg-primary-900/20 opacity-0 group-hover:opacity-100 transition-opacity"
                                                        />
                                                    </Tooltip>
                                                )}

                                                {/* Info button */}
                                                <Tooltip
                                                    content={t(
                                                        'config.formula.viewDetails',
                                                        'View details'
                                                    )}
                                                    position="left"
                                                >
                                                    <IconButton
                                                        variant="ghost"
                                                        size="xs"
                                                        aria-label={`Info ${kw.keyword}`}
                                                        icon={<Info />}
                                                        onClick={() =>
                                                            setSelectedKeyword(
                                                                kw
                                                            )
                                                        }
                                                        className="!text-slate-300 dark:!text-slate-600 hover:!text-primary-500 dark:hover:!text-primary-400 mr-1"
                                                    />
                                                </Tooltip>
                                            </div>
                                        )
                                    })}
                                </div>
                            </ListState>
                        </div>

                        {/* Footer */}
                        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                            <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                {keywords.length}{' '}
                                {t('config.formula.keywords', 'keywords')}{' '}
                                &middot; {allSelectedKeywords.length}{' '}
                                {t('config.formula.selectedLower', 'selected')}
                            </p>
                        </div>
                    </>
                ) : null}

                {/* ── TABLES MODE ── */}
                {sidebarMode === 'tables' ? (
                    <>
                        {/* Search */}
                        <div className="px-3 py-2">
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t(
                                    'config.formula.searchTables',
                                    'Search tables...'
                                )}
                                leftIcon={<Search />}
                                size="sm"
                            />
                        </div>

                        {/* Table list */}
                        <div className="flex-1 overflow-y-auto scrollbar-hide">
                            <ListState
                                isLoading={isLoadingTables}
                                isEmpty={filteredTables.length === 0}
                                emptyIcon={<Table2 />}
                                emptyMessage={
                                    search
                                        ? t(
                                              'config.formula.noTablesFound',
                                              `No tables found for "${search}"`
                                          )
                                        : t(
                                              'config.formula.noTablesAvailable',
                                              'No tables available'
                                          )
                                }
                                size="sm"
                            >
                                <div>
                                    {filteredTables.map((rt) => {
                                        const tableName =
                                            rt.validationratetype || ''
                                        const filterValue =
                                            rt.filtercondition || ''
                                        const isUsed = isTableInFormula(
                                            formulaValue,
                                            filterValue
                                        )

                                        return (
                                            <div
                                                key={String(
                                                    rt.ratetabletypeuid ??
                                                        rt.ratetableid ??
                                                        tableName
                                                )}
                                                className={clsx(
                                                    'group flex items-center gap-1 border-b border-slate-100 dark:border-slate-800',
                                                    'transition-colors duration-150',
                                                    isUsed
                                                        ? 'bg-primary-50/50 dark:bg-primary-900/15'
                                                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                                                )}
                                            >
                                                {/* Used indicator */}
                                                {isUsed ? (
                                                    <span className="pl-3 shrink-0">
                                                        <Check className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400" />
                                                    </span>
                                                ) : null}

                                                {/* Table info: label=validationratetype, value=filtercondition */}
                                                <div
                                                    className={clsx(
                                                        'flex-1 py-2.5 min-w-0',
                                                        isUsed
                                                            ? 'pl-1.5'
                                                            : 'pl-4'
                                                    )}
                                                >
                                                    <p
                                                        className={clsx(
                                                            'text-[13px] font-semibold truncate select-none',
                                                            isUsed
                                                                ? 'text-primary-600 dark:text-primary-400'
                                                                : 'text-slate-700 dark:text-slate-200'
                                                        )}
                                                    >
                                                        {tableName}
                                                    </p>
                                                    {filterValue ? (
                                                        <p
                                                            className="text-[10px] text-slate-400 dark:text-slate-500 truncate"
                                                            title={filterValue}
                                                        >
                                                            {filterValue}
                                                        </p>
                                                    ) : null}
                                                </div>

                                                {/* Add / Remove */}
                                                {isUsed ? (
                                                    <Tooltip
                                                        content={t(
                                                            'config.formula.removeFromFormula',
                                                            'Remove from formula'
                                                        )}
                                                        position="left"
                                                    >
                                                        <IconButton
                                                            variant="ghost"
                                                            size="xs"
                                                            aria-label={`Remove ${tableName}`}
                                                            icon={<X />}
                                                            onClick={() =>
                                                                handleRemoveTable(
                                                                    filterValue
                                                                )
                                                            }
                                                            className="!text-red-400 hover:!text-red-600 hover:!bg-red-50 dark:hover:!text-red-400 dark:hover:!bg-red-900/20 mr-1"
                                                        />
                                                    </Tooltip>
                                                ) : (
                                                    <Tooltip
                                                        content={t(
                                                            'config.formula.addToFormula',
                                                            'Add to formula'
                                                        )}
                                                        position="left"
                                                    >
                                                        <IconButton
                                                            variant="ghost"
                                                            size="xs"
                                                            aria-label={`Add ${tableName}`}
                                                            icon={<Plus />}
                                                            onClick={() =>
                                                                handleInsertTable(
                                                                    String(
                                                                        rt.ratetabletypeuid ??
                                                                            ''
                                                                    )
                                                                )
                                                            }
                                                            className="!text-slate-400 hover:!text-primary-600 hover:!bg-primary-50 dark:hover:!text-primary-400 dark:hover:!bg-primary-900/20 opacity-0 group-hover:opacity-100 transition-opacity mr-1"
                                                        />
                                                    </Tooltip>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            </ListState>
                        </div>

                        {/* Footer */}
                        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                            <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                {filteredTables.length}{' '}
                                {t('config.formula.tablesAvailable', 'tables')}
                            </p>
                        </div>
                    </>
                ) : null}
            </Card>
        )
    }
)

KeywordSidebar.displayName = 'KeywordSidebar'
