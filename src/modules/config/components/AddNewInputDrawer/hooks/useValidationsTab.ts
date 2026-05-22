import { useState, useEffect, useCallback, useMemo } from 'react'
import { useMutation } from '@tanstack/react-query'

import { getSelectedConfig, getUser } from '@/store/authStore'
import toast from '@/utils/toast'

import {
    getKeywordPropertyOverride,
    saveKeywordPropertyOverride,
    fetchFieldValueCodeOptions,
    buildFieldValueCodeSelectOptions,
    getProductKeywords,
    getProductKeywordValueFull,
} from '../../../services/keywordService'
import {
    isFilterGroup,
    type ProductKeyword,
    type IKeywordPropertyOverride,
    type IFilterGroup,
    type IOverrideCondition,
    type IOverrideError,
    type IConditionError,
    type IUseValidationsTabProps,
} from '../../../types'

// ============================================================================
// Constants
// ============================================================================

const OP_SYMBOLS: Record<string, string> = {
    EQ: '=',
    NOTEQ: '!=',
    GT: '>',
    LT: '<',
    GTEQ: '>=',
    LTEQ: '<=',
    IN: 'IN',
    NIN: 'NOT IN',
    BET: 'BETWEEN',
    NOTBET: 'NOT BETWEEN',
    LIKE: 'LIKE',
    NLIKE: 'NOT LIKE',
    CONT: '∋',
    NOTCONT: '∌',
    CUSTOM: 'CUSTOM',
    INTRVL: 'INTERVAL',
}

// ============================================================================
// Helpers
// ============================================================================

const createEmptyOverride = (): IKeywordPropertyOverride => ({
    keywordoverrideid: '',
    keywordid: '',
    keyword: '',
    rulename: '',
    propertyname: '',
    propertyvalue: '',
    propertytype: '',
    displaypropertyname: '',
    conditionlogic: 'AND',
    priority: 10,
    status: 'ACTV',
    isdeleted: false,
    conditions: [],
})

const createEmptyCondition = (): IOverrideCondition => ({
    attribute: '',
    comparer: '',
    values: '',
})

const createEmptyGroup = (): IFilterGroup => ({
    logicalOperator: 'AND',
    conditions: [createEmptyCondition()],
})

// ── Condition Parsing ──

const normalizeCondition = (
    c: Record<string, unknown>
): IOverrideCondition => ({
    attribute: (c.attribute as string) || (c.keyword as string) || '',
    comparer: (c.comparer as string) || (c.operator as string) || '',
    values: (c.values as string) || (c.value as string) || '',
})

const parseRecursiveGroup = (group: Record<string, unknown>): IFilterGroup => {
    const items: (IOverrideCondition | IFilterGroup)[] = []
    const conditions = group.conditions as Record<string, unknown>[] | undefined

    if (Array.isArray(conditions)) {
        for (const item of conditions) {
            const hasConditionData = item.attribute || item.keyword
            const hasChildren =
                Array.isArray(item.conditions) &&
                (item.conditions as unknown[]).length > 0

            if (!hasConditionData && !hasChildren) {
                if (
                    item.logicalOperator &&
                    !item.attribute &&
                    !item.comparer &&
                    !item.values
                )
                    continue
            }

            if (hasConditionData && hasChildren) {
                items.push(normalizeCondition(item))
                items.push(parseRecursiveGroup(item))
            } else if (hasChildren) {
                items.push(parseRecursiveGroup(item))
            } else {
                items.push(normalizeCondition(item))
            }
        }
    }

    return {
        logicalOperator: (group.logicalOperator as 'AND' | 'OR') || 'AND',
        conditions: items.length > 0 ? items : [createEmptyCondition()],
    }
}

const convertOldFormatToNew = (
    parsed: Record<string, unknown>
): IFilterGroup => {
    const groups = parsed.groups as Record<string, unknown>[]
    if (groups.length === 1) {
        return {
            logicalOperator:
                (groups[0].logicalOperator as 'AND' | 'OR') || 'AND',
            conditions: (
                (groups[0].conditions as Record<string, unknown>[]) || []
            ).map(normalizeCondition),
        }
    }
    return {
        logicalOperator: (parsed.logicalOperator as 'AND' | 'OR') || 'AND',
        conditions: groups.map((g) => ({
            logicalOperator: (g.logicalOperator as 'AND' | 'OR') || 'AND',
            conditions: ((g.conditions as Record<string, unknown>[]) || []).map(
                normalizeCondition
            ),
        })),
    }
}

const parseFilterGroup = (raw: unknown): IFilterGroup => {
    if (!raw) return createEmptyGroup()
    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
        const p = parsed as Record<string, unknown>

        if (p?.logicalOperator && Array.isArray(p.conditions)) {
            return parseRecursiveGroup(p)
        }
        if (p?.groups && Array.isArray(p.groups)) {
            return convertOldFormatToNew(p)
        }
        if (Array.isArray(parsed) && (parsed as unknown[]).length > 0) {
            const arr = parsed as Record<string, unknown>[]
            const last = arr[arr.length - 1]
            const isTrailingLogicNode =
                last?.logicalOperator &&
                !last?.attribute &&
                !last?.comparer &&
                !last?.values &&
                !Array.isArray(last?.conditions)
            const rootLogic = isTrailingLogicNode
                ? (last.logicalOperator as 'AND' | 'OR')
                : 'AND'
            const items = isTrailingLogicNode ? arr.slice(0, -1) : arr
            return parseRecursiveGroup({
                logicalOperator: rootLogic,
                conditions: items,
            })
        }
    } catch {
        /* ignore */
    }
    return createEmptyGroup()
}

const collectFlatConditions = (group: IFilterGroup): IOverrideCondition[] => {
    const result: IOverrideCondition[] = []
    for (const item of group.conditions) {
        if (isFilterGroup(item)) {
            result.push(...collectFlatConditions(item))
        } else {
            result.push(item)
        }
    }
    return result
}

// ── Serialization ──

const serializeGroupChildren = (group: IFilterGroup): unknown[] => {
    const result: unknown[] = []
    let i = 0

    while (i < group.conditions.length) {
        const current = group.conditions[i]
        const next =
            i + 1 < group.conditions.length ? group.conditions[i + 1] : null

        if (!isFilterGroup(current) && next && isFilterGroup(next)) {
            const c = current as IOverrideCondition
            const g = next as IFilterGroup
            result.push({
                attribute: c.attribute || null,
                comparer: c.comparer || null,
                values: c.values || null,
                logicalOperator: g.logicalOperator,
                conditions: serializeGroupChildren(g),
            })
            i += 2
        } else if (!isFilterGroup(current)) {
            const c = current as IOverrideCondition
            if (c.attribute?.trim() || c.comparer?.trim() || c.values?.trim()) {
                result.push({
                    attribute: c.attribute || null,
                    comparer: c.comparer || null,
                    values: c.values || null,
                })
            }
            i++
        } else {
            const g = current as IFilterGroup
            result.push({
                attribute: null,
                comparer: null,
                values: null,
                logicalOperator: g.logicalOperator,
                conditions: serializeGroupChildren(g),
            })
            i++
        }
    }

    return result
}

const serializeFilterGroup = (
    group: IFilterGroup
): Record<string, unknown> => ({
    conditions: serializeGroupChildren(group),
    logicalOperator: group.logicalOperator,
})

// ── Property resolution ──

const resolvePropertyKeywordValue = (
    propertyname: string,
    propertyvalue: string
): string => {
    if (propertyname === 'defaultuibehaviour') {
        if (propertyvalue === 'ENABLE' || propertyvalue === 'DISABLE')
            return 'isreadonly'
        if (propertyvalue === 'SHOW' || propertyvalue === 'HIDE')
            return 'defaultuibehavior'
    }
    return propertyname
}

const getDisplayPropertyName = (
    propertyname: string,
    propertyvalue: string
): string => {
    if (propertyname === 'defaultuibehaviour') {
        if (propertyvalue === 'ENABLE' || propertyvalue === 'DISABLE')
            return 'IsReadOnly'
        if (propertyvalue === 'SHOW' || propertyvalue === 'HIDE')
            return 'IsHidden'
    }
    if (propertyname === 'defaultuibehavior') return 'IsHidden'
    if (propertyname === 'ismandatory') return 'IsMandatory'
    return propertyname
}

const parseOverrideEntry = (
    e: Record<string, unknown>
): IKeywordPropertyOverride => {
    const rawPropertyname = (e.propertyname as string) ?? ''
    const propertyvalue = (e.propertyvalue as string) ?? ''
    const propertyname = resolvePropertyKeywordValue(
        rawPropertyname,
        propertyvalue
    )

    return {
        keywordoverrideid:
            e.keywordoverrideid != null ? String(e.keywordoverrideid) : '',
        keywordid: e.keywordid != null ? String(e.keywordid) : '',
        keyword: (e.keyword as string) ?? '',
        rulename: (e.rulename as string) ?? '',
        propertyname,
        propertyvalue,
        propertytype: (e.propertytype as string) ?? '',
        displaypropertyname: getDisplayPropertyName(
            rawPropertyname,
            propertyvalue
        ),
        conditionlogic: (e.conditionlogic as string as 'AND' | 'OR') ?? 'AND',
        priority: (e.priority as number) ?? 10,
        status: (e.status as string) ?? 'ACTV',
        isdeleted: (e.isdeleted as boolean) ?? false,
        conditions: [],
    }
}

const parseOverrideList = (
    list: unknown[]
): {
    overrides: IKeywordPropertyOverride[]
    filterMap: Record<string, IFilterGroup>
} => {
    const filterMap: Record<string, IFilterGroup> = {}
    const overrides = list.map((item) => {
        const entry = item as Record<string, unknown>
        const override = parseOverrideEntry(entry)
        filterMap[override.keywordoverrideid] = parseFilterGroup(
            entry.conditions
        )
        override.conditions = collectFlatConditions(
            filterMap[override.keywordoverrideid]
        )
        return override
    })
    return { overrides, filterMap }
}

// ── Validation ──

const validateCondition = (condition: IOverrideCondition): IConditionError => {
    const errors: IConditionError = {}
    if (!condition.attribute?.trim()) errors.attribute = 'Required'
    if (!condition.comparer?.trim()) errors.comparer = 'Required'
    if (!condition.values?.trim()) errors.values = 'Required'
    return errors
}

const validateOverride = (
    override: IKeywordPropertyOverride
): IOverrideError => {
    const errors: IOverrideError = {}
    if (!override.rulename?.trim()) errors.rulename = 'Rule name is required'
    if (!override.propertyname?.trim())
        errors.propertyname = 'Property is required'

    const checkboxProperties = [
        'isreadonly',
        'defaultuibehavior',
        'defaultuibehaviour',
        'ismandatory',
    ]
    if (
        !checkboxProperties.includes(override.propertyname) &&
        !override.propertyvalue?.trim()
    ) {
        errors.propertyvalue = 'Value is required'
    }
    if (!override.priority || override.priority <= 0) {
        errors.priority = 'Must be a positive number'
    }

    const conditionsArray = Array.isArray(override.conditions)
        ? override.conditions
        : []
    if (conditionsArray.length > 0) {
        const conditionErrors = conditionsArray.map(validateCondition)
        if (conditionErrors.some((err) => Object.keys(err).length > 0)) {
            errors.conditions = conditionErrors
        }
    }

    return errors
}

// ── Save payload property mapping ──

const resolvePropertyForSave = (
    override: IKeywordPropertyOverride
): {
    propertyname: string
    propertyvalue: string
    propertytype: string
} => {
    let propertyType = 'string'
    if (
        [
            'isreadonly',
            'defaultuibehavior',
            'defaultuibehaviour',
            'ismandatory',
        ].includes(override.propertyname)
    ) {
        propertyType = 'Boolean'
    } else if (override.propertyname === 'priority') {
        propertyType = 'integer'
    }

    let propertyName = override.propertyname
    const propertyValue = override.propertyvalue

    if (
        override.propertyname === 'isreadonly' ||
        override.propertyname === 'defaultuibehavior'
    ) {
        propertyName = 'defaultuibehaviour'
    }

    return {
        propertyname: propertyName,
        propertyvalue: propertyValue,
        propertytype: propertyType,
    }
}

// ============================================================================
// Hook
// ============================================================================

export function useValidationsTab({
    apiFilter,
    keyword,
    isLobFlow = false,
}: IUseValidationsTabProps) {
    const [overrides, setOverrides] = useState<IKeywordPropertyOverride[]>([])
    const [filterMap, setFilterMap] = useState<Record<string, IFilterGroup>>({})
    const [modalOpen, setModalOpen] = useState(false)
    const [editIdx, setEditIdx] = useState<number | null>(null)

    // ── Dropdown options ──
    const [propertyOptions, setPropertyOptions] = useState<
        { value: string; label: string }[]
    >([])
    const [operatorOptions, setOperatorOptions] = useState<
        { value: string; label: string }[]
    >([])
    const [keywordOptions, setKeywordOptions] = useState<
        { value: string; label: string }[]
    >([])
    const [isPropertyLoading, setIsPropertyLoading] = useState(false)
    const [isOperatorLoading, setIsOperatorLoading] = useState(false)
    const [isKeywordLoading, setIsKeywordLoading] = useState(false)

    // ── All keywords metadata (for determining list type) ──
    const [allKeywords, setAllKeywords] = useState<ProductKeyword[]>([])

    // ── API mutations ──
    const getMutation = useMutation({
        mutationKey: ['GetKeywordPropertyOverride', keyword],
        mutationFn: (kw: string) => {
            const payload = {
                productid: apiFilter.productid
                    ? Number(apiFilter.productid)
                    : null,
                riderid: apiFilter.riderid ? Number(apiFilter.riderid) : null,
                lob: apiFilter.lob || null,
                sublob: apiFilter.sublob || null,
                transactioncode: apiFilter.transactioncode || null,
                calcstep: apiFilter.calcstep || null,
                companycode:
                    apiFilter.companycode || getSelectedConfig().companycode,
                versionid: apiFilter.versionid
                    ? Number(apiFilter.versionid)
                    : null,
                riderversionid: apiFilter.riderid
                    ? Number(apiFilter.riderid)
                    : null,
                service: 'productconfig',
                modelname: 'productkeyword',
                propertycontext: 'TRANSACTION',
                effectivedate: null,
                keyword: kw || null,
            }
            return getKeywordPropertyOverride(payload)
        },
        onError: () => {
            toast.error('Failed to fetch keyword property overrides')
        },
    })

    const saveMutation = useMutation({
        mutationKey: ['SaveKeywordPropertyOverride', keyword],
        mutationFn: (overrideList: unknown[]) => {
            const payload = {
                productid: apiFilter.productid
                    ? Number(apiFilter.productid)
                    : null,
                riderid: apiFilter.riderid ? Number(apiFilter.riderid) : null,
                lob: apiFilter.lob || null,
                sublob: apiFilter.sublob || null,
                transactioncode: apiFilter.transactioncode || null,
                calcstep: apiFilter.calcstep || null,
                companycode:
                    apiFilter.companycode || getSelectedConfig().companycode,
                versionid: apiFilter.versionid
                    ? Number(apiFilter.versionid)
                    : null,
                riderversionid: apiFilter.riderid
                    ? Number(apiFilter.riderid)
                    : null,
                service: 'productconfig',
                apiname: 'getproductkeyword',
                modelname: 'productkeyword',
                propertycontext: 'TRANSACTION',
                addedby: getUser()?.email || null,
                keywordpropertyoverridelist: overrideList,
            }
            return saveKeywordPropertyOverride(payload)
        },
        onSuccess: () => {
            toast.success('Keyword property overrides saved successfully')
        },
        onError: () => {
            toast.error('Failed to save keyword property overrides')
        },
    })

    // ── Fetch overrides on mount ──
    const fetchOverrides = useCallback(() => {
        if (!keyword) return
        getMutation.mutate(keyword, {
            onSuccess: (data) => {
                const list = (data?.response as unknown[]) ?? []
                if (Array.isArray(list)) {
                    const { overrides: o, filterMap: fm } =
                        parseOverrideList(list)
                    setOverrides(o)
                    setFilterMap(fm)
                }
            },
        })
    }, [keyword])

    useEffect(() => {
        fetchOverrides()
    }, [fetchOverrides])

    // ── Fetch dropdown options ──
    const fetchDropdownOptions = useCallback(async () => {
        setIsPropertyLoading(true)
        setIsOperatorLoading(true)
        setIsKeywordLoading(true)

        try {
            const propOptions = await fetchFieldValueCodeOptions(
                'KEYWORDOVERRIDEPROPERTY',
                apiFilter,
                {}
            )
            const activeProps = propOptions.filter(
                (o) => (o.status as string) === 'ACTV' || !o.status
            )
            setPropertyOptions(
                buildFieldValueCodeSelectOptions(
                    activeProps,
                    'keywordvalue',
                    'keyworddisplay'
                )
            )
        } catch {
            /* ignore */
        } finally {
            setIsPropertyLoading(false)
        }

        try {
            const opOptions = await fetchFieldValueCodeOptions(
                'COMPARERTYPE',
                apiFilter,
                {}
            )
            setOperatorOptions(
                buildFieldValueCodeSelectOptions(opOptions, 'code', 'display')
            )
        } catch {
            /* ignore */
        } finally {
            setIsOperatorLoading(false)
        }

        try {
            const kwResponse = await fetchFieldValueCodeOptions(
                'PRODUCTKEYWORD',
                apiFilter
            )
            setKeywordOptions(
                buildFieldValueCodeSelectOptions(
                    kwResponse,
                    'keyword',
                    'description'
                )
            )
        } catch {
            // Fallback: use getproductkeyword API
            try {
                const { default: apiClient } = await import('@/utils/apiClient')
                const { API_ENDPOINTS } = await import('@/constants/api')
                const response = await apiClient.post<{
                    response?: { keyword: string; keywordcaption: string }[]
                }>(API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_LIST, {
                    productid: apiFilter.productid
                        ? String(apiFilter.productid)
                        : null,
                    fieldsToMatch: null,
                    riderid: apiFilter.riderid || null,
                    lob: apiFilter.lob || null,
                    transactioncode: apiFilter.transactioncode || null,
                    calcstep: apiFilter.calcstep || null,
                    sublob: apiFilter.sublob || null,
                    prodtype: apiFilter.prodtype || 'PRODUCT',
                    companycode:
                        apiFilter.companycode ||
                        getSelectedConfig().companycode,
                    versionid: apiFilter.versionid
                        ? String(apiFilter.versionid)
                        : null,
                    keywordsection: null,
                    keywordgroupid: apiFilter.keywordgroupid || null,
                    isdependacy: true,
                    keyword: null,
                })
                const kwList = (response.data?.response ?? []) as {
                    keyword: string
                    keywordcaption: string
                }[]
                setKeywordOptions(
                    kwList.map((k) => ({
                        value: k.keyword,
                        label: k.keywordcaption || k.keyword,
                    }))
                )
            } catch {
                /* ignore */
            }
        } finally {
            setIsKeywordLoading(false)
        }

        // Fetch all keywords metadata (for list type detection) — skip in LOB flow
        if (!isLobFlow) {
            try {
                const keywords = await getProductKeywords(apiFilter)
                setAllKeywords(keywords)
            } catch {
                /* non-critical */
            }
        }
    }, [apiFilter, isLobFlow])

    // ── Fetch keyword values for list-type keywords (skip in LOB flow) ──
    const fetchKeywordValues = useCallback(
        async (kwName: string): Promise<{ value: string; label: string }[]> => {
            if (isLobFlow) return []
            const kw = allKeywords.find((k) => k.keyword === kwName)
            const isListType =
                (kw?.keywordtype || kw?.keyworddatatype) === 'List'
            if (!isListType) return []

            try {
                const values = await getProductKeywordValueFull(
                    apiFilter,
                    kwName,
                    false
                )
                return values.map((v) => ({
                    value: (v.keywordvalue as string) ?? v.keyvalue ?? '',
                    label:
                        (v.keyworddisplay as string) ??
                        v.keytext ??
                        v.keyvalue ??
                        '',
                }))
            } catch {
                return []
            }
        },
        [apiFilter, allKeywords]
    )

    // ── Modal handlers ──
    const openModal = useCallback((idx: number | null) => {
        setEditIdx(idx)
        setModalOpen(true)
    }, [])

    const closeModal = useCallback(() => {
        setModalOpen(false)
        setEditIdx(null)
    }, [])

    const handleModalSave = useCallback(
        (updated: IKeywordPropertyOverride, fg: IFilterGroup) => {
            const existingKeyword = allKeywords.find(
                (kw) => kw.keyword === keyword
            )
            if (!existingKeyword?.keywordid) {
                toast.error(
                    'Please save Basic Info first (Unique Identifier is required).'
                )
                return
            }

            const withKeyword = {
                ...updated,
                keyword: keyword || updated.keyword,
                keywordid: existingKeyword.keywordid,
            }

            const isNew = editIdx === null
            const resolved = resolvePropertyForSave(withKeyword)
            const savePayload = {
                ...withKeyword,
                ...resolved,
                keywordoverrideid: isNew ? null : withKeyword.keywordoverrideid,
                conditions: JSON.stringify(serializeFilterGroup(fg)),
            }
            saveMutation.mutate([savePayload], {
                onSuccess: () => {
                    closeModal()
                    fetchOverrides()
                },
            })
        },
        [editIdx, closeModal, keyword, allKeywords, fetchOverrides]
    )

    const handleDelete = useCallback(
        (i: number) => {
            const target = overrides[i]
            if (!target) return

            const fg = filterMap[target.keywordoverrideid]
            const resolved = resolvePropertyForSave(target)
            const savePayload = {
                ...target,
                ...resolved,
                isdeleted: true,
                conditions: fg
                    ? JSON.stringify(serializeFilterGroup(fg))
                    : '[]',
            }
            saveMutation.mutate([savePayload], {
                onSuccess: () => {
                    fetchOverrides()
                },
            })
        },
        [overrides, filterMap, fetchOverrides]
    )

    // ── Grouped display ──
    const keywordGroups = useMemo(() => {
        const active = overrides
            .map((o, i) => ({ override: o, originalIdx: i }))
            .filter(({ override }) => !override.isdeleted)

        const kwMap: Record<string, typeof active> = {}
        active.forEach((item) => {
            const kw = item.override.keyword || 'UNKNOWN'
            if (!kwMap[kw]) kwMap[kw] = []
            kwMap[kw].push(item)
        })

        return Object.entries(kwMap).map(([kw, rules]) => {
            const propMap: Record<string, typeof rules> = {}
            rules.forEach((item) => {
                const prop =
                    item.override.displaypropertyname ||
                    item.override.propertyname ||
                    'other'
                if (!propMap[prop]) propMap[prop] = []
                propMap[prop].push(item)
            })
            return {
                keyword: kw,
                ruleCount: rules.length,
                propertyGroups: Object.entries(propMap).map(
                    ([prop, items]) => ({
                        propertyname: prop,
                        rules: items,
                    })
                ),
            }
        })
    }, [overrides])

    return {
        // State
        overrides,
        filterMap,
        keywordGroups,
        modalOpen,
        editIdx,
        isLoading: getMutation.isPending,
        isSaving: saveMutation.isPending,

        // Dropdown options
        propertyOptions,
        operatorOptions,
        keywordOptions,
        isPropertyLoading,
        isOperatorLoading,
        isKeywordLoading,
        fetchDropdownOptions,
        allKeywords,
        fetchKeywordValues,

        // Actions
        openModal,
        closeModal,
        handleModalSave,
        handleDelete,
        fetchOverrides,

        // Utilities (exposed for modal)
        createEmptyOverride,
        createEmptyCondition,
        createEmptyGroup,
        collectFlatConditions,
        validateOverride,
        OP_SYMBOLS,
        isFilterGroup,
    }
}

export type UseValidationsTabReturn = ReturnType<typeof useValidationsTab>
