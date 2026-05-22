import { clsx } from 'clsx'
import {
    Upload,
    Download,
    Save,
    Pencil,
    Trash2,
    Link,
    Lock,
    CheckCircle2,
    FileText,
    FileEdit,
    FolderPlus,
    RotateCcw,
    FileCode2,
    FunctionSquare as FnSquareIcon,
} from 'lucide-react'
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react'

import { useNavigate } from 'react-router-dom'
import type { IOverflowAction } from '@/components/ui'
import { CopyButton, IconButton, Tooltip } from '@/components/ui'
import type {
    IDraggableColumn,
    IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { CustomFormulaDisplay } from '@/modules/config/components/Formula/CustomFormulaDisplay'
import { FORMULA_TABS } from '@/modules/config/components/Formula/FormulaTabBar'
import {
    useTabbedFormulas,
    useCategorizedKeywords,
    useSaveFormula,
    useSaveAndValidateFormulaPayload,
    useApplyFormulaTemplate,
    useCreateFormulaFile,
    useFormulaTemplateForLevel,
    useSaveFormulaGroup,
} from '@/modules/config/hooks/useFormulas'
import {
    useMultipleFieldValueCodeOptions,
    buildFieldValueCodeSelectOptions,
} from '@/modules/config/hooks/useKeywords'
import { useConfigStore } from '@/modules/config/store/configStore'
import type {
    FormulaTabKey,
    ICalculationFormula,
    IFormulaGroupItem,
    ISaveFormulaPayload,
    ISaveFormulaItem,
    IVariesOnItem,
    EditabilityFilter,
} from '@/modules/config/types'
import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import { downloadBase64File } from '@/services/bulkUploadService'
import { getSelectedConfig, useAuthStore } from '@/store/authStore'
import { buildFieldsToMatch } from '@/modules/config/utils/buildFieldsToMatch'
import type { SelectOption } from '@/components/ui/form-inputs/Select'
import toast from '@/utils/toast'

// ============================================================================
// Helpers (exported for use in page)
// ============================================================================

export function getUsedKeywords(groups: IFormulaGroupItem[]): Set<string> {
    const allFormulas = groups.flatMap((g) => g.calculationformula)
    const used = new Set<string>()
    for (const formula of allFormulas) {
        if (!formula.formulasetup) continue
        for (const other of allFormulas) {
            if (other.calculationformulaid === formula.calculationformulaid)
                continue
            if (formula.formulasetup.includes(other.formulakeyword)) {
                used.add(other.formulakeyword)
            }
        }
    }
    return used
}

export function getDependents(
    keyword: string,
    groups: IFormulaGroupItem[]
): string[] {
    const allFormulas = groups.flatMap((g) => g.calculationformula)
    return allFormulas
        .filter((f) => f.formulasetup?.includes(keyword))
        .map((f) => f.formulakeyword)
}

export function parseVariesOn(raw: unknown[]): IVariesOnItem[] {
    if (!Array.isArray(raw) || raw.length === 0) return []
    return raw
        .filter(
            (item): item is Record<string, unknown> =>
                !!item && typeof item === 'object'
        )
        .map((item) => ({
            keyword: String(
                item.keyword ??
                    item.dependentkeyword ??
                    item.dependentarray ??
                    ''
            ),
            direction: (item.isreverse === true || item.direction === 'Reverse'
                ? 'Reverse'
                : 'Straight') as 'Straight' | 'Reverse',
            zeroise: Boolean(item.initiateformula ?? item.zeroise ?? false),
        }))
}

function filterGroups(
    groups: IFormulaGroupItem[],
    searchValue: string,
    editabilityFilter: EditabilityFilter
): IFormulaGroupItem[] {
    const hasSearch = !!searchValue
    const hasEditFilter = editabilityFilter !== 'all'
    if (!hasSearch && !hasEditFilter) return groups

    const term = searchValue.toLowerCase()
    return groups
        .map((g) => ({
            ...g,
            calculationformula: g.calculationformula.filter((f) => {
                // Editability filter
                if (hasEditFilter) {
                    const isEditable = f.iseditable !== false
                    if (editabilityFilter === 'editable' && !isEditable)
                        return false
                    if (editabilityFilter === 'non-editable' && isEditable)
                        return false
                }
                // Search filter
                if (hasSearch) {
                    return (
                        (f.formulakeyword ?? '').toLowerCase().includes(term) ||
                        (f.formulasetup ?? '').toLowerCase().includes(term)
                    )
                }
                return true
            }),
        }))
        .filter((g) => g.calculationformula.length > 0)
}

// ============================================================================
// Helpers – build save payload items
// ============================================================================

function buildFormulaItem(
    f: ICalculationFormula,
    config: ReturnType<typeof getSelectedConfig>,
    apiParams: { productid: string; calcstep: string; transactioncode: string },
    overrides?: Partial<ISaveFormulaItem>
): ISaveFormulaItem {
    return {
        calculationformulaid: f.calculationformulaid,
        regcode: config.regcode,
        productid: config.productid
            ? Number(config.productid)
            : apiParams.productid
              ? Number(apiParams.productid)
              : null,
        riderid: config.riderid ?? null,
        calcstep: config.calcstep ?? apiParams.calcstep,
        transactioncode: config.transactioncode ?? apiParams.transactioncode,
        policystatus: f.policystatus ?? '',
        statecode: f.statecode ?? '',
        countrycode: f.countrycode ?? '',
        formulatype: f.formulatype ?? 'CUSTOM',
        rulesetcode: f.rulesetcode ?? null,
        rulesetycategory: null,
        formulakeyword: f.formulakeyword,
        referredruleset: f.rulesetcode ?? null,
        formulasetup: f.formulasetup,
        formulasdotnet: null,
        formulasjs: '',
        execsequence: f.execsequence,
        outputloop: f.outputloop === true || f.outputloop === 1 ? 1 : 0,
        sumoryearned: f.sumoryearned ?? null,
        unitornav: null,
        definedtransactioncode: null,
        payouttype: null,
        dependentkeywordids: null,
        calccategory: null,
        fromeffectivedate:
            f.fromeffectivedate ?? new Date().toISOString().split('T')[0],
        toeffectivedate: f.toeffectivedate ?? '',
        addeddate: new Date().toISOString(),
        updateddate: new Date().toISOString(),
        addedby: null,
        updatedby: null,
        datatype: f.datatype,
        dependentarray: f.dependentarray ?? null,
        isoutput: f.isoutput,
        isdeleted: false,
        status: null,
        isindividual: f.isindividual ?? false,
        ruleapplicability: f.ruleapplicability ?? null,
        metadata: f.metadata ?? null,
        companycode: config.companycode,
        ...overrides,
    }
}

// ============================================================================
// Hook
// ============================================================================

export function useFormulaListPage() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { selectedProduct } = useConfigStore()
    const config = getSelectedConfig()
    const lobCode = selectedProduct?.lobcode || config.lob || ''
    const subLobCode = selectedProduct?.sublobcode || config.sublob || ''

    const [activeTab, setActiveTab] = useState<FormulaTabKey>('generic')
    const [searchValue, setSearchValue] = useState('')
    const [editabilityFilter, setEditabilityFilter] = useState<
        'all' | 'editable' | 'non-editable'
    >(config.from === 'LOBLEVEL' ? 'non-editable' : 'editable')
    const [localGroups, setLocalGroups] = useState<IFormulaGroupItem[]>([])
    const [savedSnapshot, setSavedSnapshot] = useState('')
    const [editFormulaId, setEditFormulaId] = useState<string | null>(null)
    const [deleteFormulaTarget, setDeleteFormulaTarget] =
        useState<ICalculationFormula | null>(null)
    const [isAddGroupOpen, setIsAddGroupOpen] = useState(false)
    const [isGenerateTemplateOpen, setIsGenerateTemplateOpen] = useState(false)
    const [isUploadOpen, setIsUploadOpen] = useState(false)
    const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const excelInputRef = useRef<HTMLInputElement>(null)

    const fieldsToMatch = useMemo(
        () => buildFieldsToMatch(),
        [
            config.from,
            config.productid,
            config.lob,
            config.sublob,
            config.transactioncode,
            config.calcstep,
            config.prodtype,
            config.riderid,
        ]
    )

    const apiParams = useMemo(
        () => ({
            productid: String(
                config.productid ?? selectedProduct?.productid ?? ''
            ),
            lob: lobCode,
            sublob: subLobCode,
            transactioncode: config.transactioncode ?? '',
            calcstep: config.calcstep ?? '',
            prodtype: config.prodtype ?? '',
            riderid: config.riderid != null ? String(config.riderid) : null,
            versionid: config.versionid ?? '',
            fieldsToMatch,
            ignoreNullKeys: ['productid'],
            withrefformula: true,
            isformuladata: true,
            formulasgroupid: null,
        }),
        [config, selectedProduct, lobCode, subLobCode, fieldsToMatch]
    )

    // For getallkeyword API only: use product-level fieldsToMatch when at PRODUCTLEVEL
    const keywordApiParams = useMemo(
        () => ({
            ...apiParams,
            fieldsToMatch:
                config.from === 'PRODUCTLEVEL'
                    ? ['lob', 'transactioncode', 'calcstep', 'prodtype']
                    : config.from === 'LOBLEVEL'
                      ? ['lob']
                      : apiParams.fieldsToMatch,
        }),
        [apiParams, config.from]
    )

    const {
        data: formulaData,
        isLoading,
        isSuccess: isFormulaLoaded,
    } = useTabbedFormulas(apiParams)
    const { lookups: keywordLookups } = useCategorizedKeywords(keywordApiParams)

    // ============ Formula Group ID Management ============
    // Fetch formula template to check if formulasgroupid exists at this level
    // Build fieldsToMatch dynamically from non-empty selectedConfig values
    const templateLevelParams = useMemo(() => {
        const productid = apiParams.productid
        const lob = apiParams.lob
        const sublob = apiParams.sublob
        const transactioncode =
            config.transactioncode ?? apiParams.transactioncode ?? ''
        const calcstep = config.calcstep ?? apiParams.calcstep ?? ''
        const prodtype = config.prodtype ?? apiParams.prodtype ?? ''

        // Use level-appropriate fieldsToMatch
        let fieldsToMatch: string[]
        if (config.from === 'PRODUCTLEVEL') {
            fieldsToMatch = ['lob', 'transactioncode', 'calcstep', 'prodtype']
        } else if (config.from === 'LOBLEVEL') {
            fieldsToMatch = ['lob']
        } else {
            fieldsToMatch = []
            if (productid) fieldsToMatch.push('productid')
            if (lob) fieldsToMatch.push('lob')
            if (sublob) fieldsToMatch.push('sublob')
            if (transactioncode) fieldsToMatch.push('transactioncode')
            if (calcstep) fieldsToMatch.push('calcstep')
            if (prodtype) fieldsToMatch.push('prodtype')
        }

        return {
            productid,
            lob,
            sublob,
            transactioncode,
            calcstep,
            prodtype,
            fieldsToMatch,
        }
    }, [apiParams, config])

    const { data: templateLevelData, isSuccess: isTemplateLevelLoaded } =
        useFormulaTemplateForLevel(templateLevelParams)

    const saveFormulaGroup = useSaveFormulaGroup()

    // Resolve formulasgroupid from: formulaData response > template level response > sessionStorage
    const SESSION_KEY = `formulasgroupid_${apiParams.productid}_${apiParams.calcstep}_${apiParams.transactioncode ?? config.transactioncode}`

    const [formulasgroupid, setFormulasgroupid] = useState<string | null>(
        () => {
            try {
                return sessionStorage.getItem(SESSION_KEY) || null
            } catch {
                return null
            }
        }
    )

    // Track whether we've already attempted auto-creation to avoid duplicate calls
    const autoCreateAttemptedRef = useRef(false)
    // Track whether we've already attempted auto-apply template to avoid duplicate calls
    const autoApplyTemplateAttemptedRef = useRef(false)

    // Sync formulasgroupid from API responses to session + selectedConfig
    useEffect(() => {
        const fromFormula = formulaData?.formulasgroupid
        // templateLevelData may be an array (API returns array from getformulatemplate)
        const templateItem = Array.isArray(templateLevelData)
            ? templateLevelData[0]
            : templateLevelData
        const fromTemplate =
            templateItem?.formulagroupid ?? templateItem?.formulasgroupid

        const resolved = fromFormula || fromTemplate || null

        if (resolved) {
            setFormulasgroupid(resolved)
            try {
                sessionStorage.setItem(SESSION_KEY, resolved)
            } catch {
                // sessionStorage not available
            }
            // Also store in selectedConfig for global access
            const currentConfig = getSelectedConfig()
            if (currentConfig.formulasgroupid !== resolved) {
                useAuthStore.getState().setSelectedConfig({
                    ...currentConfig,
                    formulasgroupid: resolved,
                })
            }
        }
    }, [formulaData?.formulasgroupid, templateLevelData, SESSION_KEY])

    // Auto-create formula group when getFormulaByTemplate returns empty
    useEffect(() => {
        // Only proceed if template level query has loaded
        if (!isTemplateLevelLoaded) return
        // Skip if we already have a formulasgroupid (from API, session, or previous auto-create)
        if (formulasgroupid) return
        // Skip if formula data already has a group id
        if (formulaData?.formulasgroupid) return
        // Skip if template level returned data with a group id
        // templateLevelData may be an array (API returns array from getformulatemplate)
        const templateItem = Array.isArray(templateLevelData)
            ? templateLevelData[0]
            : templateLevelData
        const fromTemplate =
            templateItem?.formulagroupid ?? templateItem?.formulasgroupid
        if (fromTemplate) return
        // Skip if templateLevelData is a non-empty array (formulas exist at this level)
        if (Array.isArray(templateLevelData) && templateLevelData.length > 0)
            return
        // Skip if already attempted or mutation is in progress
        if (autoCreateAttemptedRef.current || saveFormulaGroup.isPending) return
        autoCreateAttemptedRef.current = true

        saveFormulaGroup.mutate(
            {
                companycode: config.companycode,
                productid: apiParams.productid
                    ? Number(apiParams.productid)
                    : null,
                lob: apiParams.lob,
                sublob: apiParams.sublob,
                prodtype: config.prodtype ?? apiParams.prodtype,
                calcstep: config.calcstep ?? apiParams.calcstep,
                transactioncode:
                    config.transactioncode ?? apiParams.transactioncode ?? '',
                formulagroup: {},
            },
            {
                onSuccess: (result) => {
                    const newGroupId =
                        result?.formulagroupid ??
                        result?.formulasgroupid ??
                        null
                    if (newGroupId) {
                        setFormulasgroupid(newGroupId)
                        try {
                            sessionStorage.setItem(SESSION_KEY, newGroupId)
                        } catch {
                            // sessionStorage not available
                        }
                        const currentConfig = getSelectedConfig()
                        useAuthStore.getState().setSelectedConfig({
                            ...currentConfig,
                            formulasgroupid: newGroupId,
                        })
                    }
                },
            }
        )
    }, [
        isTemplateLevelLoaded,
        formulasgroupid,
        formulaData?.formulasgroupid,
        templateLevelData,
        apiParams,
        config,
        saveFormulaGroup,
        SESSION_KEY,
    ])

    // Auto-apply formula template when formula list is empty (null or zero-length)
    const autoApplyTemplate = useApplyFormulaTemplate()

    useEffect(() => {
        // Only proceed once formula data has loaded
        if (!isFormulaLoaded) return
        // Skip if already attempted or mutation is in progress
        if (
            autoApplyTemplateAttemptedRef.current ||
            autoApplyTemplate.isPending
        )
            return
        // Skip if formulas already exist (check all tabs)
        const allTabs = ['generic', 'loop', 'individual', 'aggregate'] as const
        const totalFormulasCount = allTabs.reduce((sum, tab) => {
            const groups = formulaData?.[tab] ?? []
            return (
                sum +
                groups
                    .flatMap((g) => g.calculationformula)
                    .filter((f) => !f.isdeleted).length
            )
        }, 0)
        if (totalFormulasCount > 0) return

        autoApplyTemplateAttemptedRef.current = true

        autoApplyTemplate.mutate(
            {
                templateId: '',
                isformuladefined: false,
                formulagroupid: formulasgroupid ?? null,
            },
            {
                onSuccess: () => {
                    toast.success(
                        t(
                            'config.formula.templateApplied',
                            'Formula template applied successfully'
                        )
                    )
                },
                onError: (error: unknown) => {
                    const message =
                        error instanceof Error
                            ? error.message
                            : t(
                                  'common.somethingWentWrong',
                                  'Something went wrong'
                              )
                    toast.error(
                        `${t('config.formula.templateApplyFailed', 'Failed to apply formula template')}: ${message}`
                    )
                },
            }
        )
    }, [
        isFormulaLoaded,
        formulaData,
        formulasgroupid,
        apiParams.productid,
        autoApplyTemplate,
        t,
    ])

    // Fetch RTKD master options for VariesOn keyword dropdown
    const masterFilter = useMemo(
        () => ({
            productid: config.productid ?? apiParams.productid,
            fieldsToMatch: null,
            riderid:
                config.riderid != null
                    ? String(config.riderid)
                    : (apiParams.riderid ?? null),
            lob: apiParams.lob,
            transactioncode:
                config.transactioncode ?? apiParams.transactioncode,
            calcstep: config.calcstep ?? apiParams.calcstep,
            sublob: apiParams.sublob,
            prodtype: config.prodtype ?? apiParams.prodtype,
            companycode: config.companycode,
            versionid: config.versionid ?? apiParams.versionid,
            keywordsection: null,
            keywordgroupid: null,
            isdependacy: false,
            keyword: null,
        }),
        [apiParams, config]
    )

    const { data: masterOptions = {} } = useMultipleFieldValueCodeOptions(
        ['RTKD'],
        masterFilter
    )

    const saveFormula = useSaveFormula()
    const saveAndValidateFormula = useSaveAndValidateFormulaPayload()

    // Tabs allowed by LOB / SubLOB rules
    const lobAllowedTabs = useMemo<Set<FormulaTabKey>>(() => {
        if (lobCode === 'HLTH') return new Set(['individual', 'aggregate'])
        if (subLobCode === 'ULIP') return new Set(['generic', 'loop'])
        return new Set(['generic'])
    }, [lobCode, subLobCode])

    // Count formulas per tab from API data
    const tabDataCounts = useMemo<Record<FormulaTabKey, number>>(() => {
        if (!formulaData)
            return { generic: 0, loop: 0, individual: 0, aggregate: 0 }
        const count = (key: FormulaTabKey) =>
            (formulaData[key] ?? [])
                .flatMap((g) => g.calculationformula)
                .filter((f) => !f.isdeleted).length
        return {
            generic: count('generic'),
            loop: count('loop'),
            individual: count('individual'),
            aggregate: count('aggregate'),
        }
    }, [formulaData])

    // Tab is enabled if allowed by LOB rules OR has data from backend
    const enabledTabs = useMemo<Set<FormulaTabKey>>(() => {
        const enabled = new Set<FormulaTabKey>(lobAllowedTabs)
        for (const tab of FORMULA_TABS) {
            if (tabDataCounts[tab.id] > 0) {
                enabled.add(tab.id)
            }
        }
        return enabled
    }, [lobAllowedTabs, tabDataCounts])

    useEffect(() => {
        if (!enabledTabs.has(activeTab)) {
            const first = FORMULA_TABS.find((tab) => enabledTabs.has(tab.id))
            if (first) setActiveTab(first.id)
        }
    }, [enabledTabs, activeTab])

    const getTabDisabledReason = useCallback(
        (tabId: FormulaTabKey): string | null => {
            if (enabledTabs.has(tabId)) return null
            if (lobCode === 'HLTH')
                return t(
                    'config.formula.healthLobOnly',
                    'Only Individual & Aggregate available for Health LOB'
                )
            if (subLobCode === 'ULIP')
                return t(
                    'config.formula.ulipOnly',
                    'Only Generic & Loop available for ULIP Sub-LOB'
                )
            return t(
                'config.formula.genericOnly',
                'Only Generic tab is available for this configuration'
            )
        },
        [enabledTabs, lobCode, subLobCode]
    )

    const isFormulaDefined = formulaData?.isformuladefined ?? false

    // Sync local state when API data or active tab changes
    useEffect(() => {
        if (!formulaData) {
            setLocalGroups([])
            setSavedSnapshot('')
            return
        }
        const groups = (formulaData[activeTab] ?? [])
            .map((g) => ({
                ...g,
                calculationformula: [...g.calculationformula]
                    .filter((f) => !f.isdeleted)
                    .sort((a, b) => a.execsequence - b.execsequence),
            }))
            .filter((g) => g.calculationformula.length > 0)
            .sort((a, b) => {
                const aMin = a.calculationformula[0]?.execsequence ?? 0
                const bMin = b.calculationformula[0]?.execsequence ?? 0
                return aMin - bMin
            })

        setLocalGroups(groups)
        setSavedSnapshot(JSON.stringify(groups))
    }, [formulaData, activeTab])

    const isDirty = useMemo(
        () =>
            savedSnapshot !== '' &&
            JSON.stringify(localGroups) !== savedSnapshot,
        [localGroups, savedSnapshot]
    )

    const filteredGroups = useMemo(
        () => filterGroups(localGroups, searchValue, editabilityFilter),
        [localGroups, searchValue, editabilityFilter]
    )

    // Reuse tabDataCounts computed above for tab enablement
    const tabCounts = tabDataCounts

    const hasAnyFormulas = useMemo(
        () => Object.values(tabCounts).some((c) => c > 0),
        [tabCounts]
    )

    // Editability counts (computed from localGroups, before editability filter)
    const editabilityCounts = useMemo(() => {
        const allFormulas = localGroups.flatMap((g) => g.calculationformula)
        let editable = 0
        let nonEditable = 0
        for (const f of allFormulas) {
            if (f.iseditable !== false) {
                editable++
            } else {
                nonEditable++
            }
        }
        return { all: allFormulas.length, editable, nonEditable }
    }, [localGroups])

    const usedKeywords = useMemo(
        () => getUsedKeywords(localGroups),
        [localGroups]
    )

    // null = closed, 'new' = add mode, formula ID = edit mode
    const isPanelOpen = editFormulaId !== null
    const isEditMode = editFormulaId !== null && editFormulaId !== 'new'

    const existingFormula = useMemo(() => {
        if (!isEditMode || !editFormulaId) return null
        for (const group of localGroups) {
            const found = group.calculationformula.find(
                (f) => f.calculationformulaid === editFormulaId
            )
            if (found) return found
        }
        return null
    }, [isEditMode, editFormulaId, localGroups])

    const handleSearchChange = useCallback((v: string) => setSearchValue(v), [])
    const handleEditFormula = useCallback(
        (id?: string) => {
            // If editing an existing formula, check if it's editable
            if (id && id !== 'new') {
                const formula = localGroups
                    .flatMap((g) => g.calculationformula)
                    .find((f) => f.calculationformulaid === id)
                if (formula && formula.iseditable === false) {
                    toast.info(
                        t(
                            'config.formula.notEditableToast',
                            'This formula is not editable. It is defined at a higher level and cannot be modified here.'
                        )
                    )
                    return
                }
            }
            setEditFormulaId(id ?? 'new')
        },
        [localGroups, t]
    )
    const handleCloseEdit = useCallback(() => setEditFormulaId(null), [])

    // Handle "Start from Scratch" — create formula group if none exists
    const handleStartFromScratch = useCallback(async () => {
        // If formulasgroupid already exists, no need to create a group
        if (formulasgroupid) return

        try {
            const result = await saveFormulaGroup.mutateAsync({
                companycode: config.companycode,
                productid: Number(apiParams.productid),
                lob: apiParams.lob,
                sublob: apiParams.sublob,
                prodtype: config.prodtype ?? apiParams.prodtype,
                calcstep: config.calcstep ?? apiParams.calcstep,
                transactioncode:
                    config.transactioncode ?? apiParams.transactioncode ?? '',
                formulagroup: {},
            })

            const newGroupId =
                result?.formulagroupid ?? result?.formulasgroupid ?? null

            if (newGroupId) {
                setFormulasgroupid(newGroupId)
                try {
                    sessionStorage.setItem(SESSION_KEY, newGroupId)
                } catch {
                    // sessionStorage not available
                }
                // Store in selectedConfig for global access
                const currentConfig = getSelectedConfig()
                useAuthStore.getState().setSelectedConfig({
                    ...currentConfig,
                    formulasgroupid: newGroupId,
                })
            }

            toast.success(
                t(
                    'config.formula.formulaGroupCreated',
                    'Formula group created successfully'
                )
            )
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : t('common.somethingWentWrong', 'Something went wrong')
            toast.error(
                `${t('config.formula.failedToCreateGroup', 'Failed to create formula group')}: ${message}`
            )
        }
    }, [formulasgroupid, saveFormulaGroup, config, apiParams, SESSION_KEY, t])

    const isSavingFormulaGroup = saveFormulaGroup.isPending

    // Delete confirmation
    const handleRequestDelete = useCallback(
        (item: ICalculationFormula) => setDeleteFormulaTarget(item),
        []
    )
    const handleCloseDeleteConfirm = useCallback(
        () => setDeleteFormulaTarget(null),
        []
    )
    const handleConfirmDelete = useCallback(async () => {
        if (!deleteFormulaTarget) return

        const deleteItem = {
            calculationformulaid: deleteFormulaTarget.calculationformulaid,
            isdeleted: true,
            iseditable: String(deleteFormulaTarget.iseditable ?? true),
        }

        const payload: ISaveFormulaPayload = {
            productid: config.productid
                ? String(config.productid)
                : apiParams.productid || null,
            lob: apiParams.lob,
            sublob: apiParams.sublob,
            transactioncode:
                config.transactioncode ?? apiParams.transactioncode,
            calcstep: config.calcstep ?? apiParams.calcstep,
            companycode: config.companycode,
            regcode: config.regcode,
            prodtype: config.prodtype ?? apiParams.prodtype,
            riderid: config.riderid ?? null,
            versionid: config.versionid ?? apiParams.versionid,
            formulasgroupid: formulasgroupid ?? null,
            ...(apiParams.fieldsToMatch.length > 0
                ? { fieldsToMatch: apiParams.fieldsToMatch }
                : {}),
            ignoreNullKeys: ['productid'],
            formulalist: [deleteItem],
            param: {
                saveRequest: [deleteItem],
                isDeleted: true,
            },
        }

        try {
            await saveFormula.mutateAsync(payload)
            toast.success(
                t(
                    'config.formula.formulaDeleted',
                    'Formula deleted successfully'
                )
            )
            setDeleteFormulaTarget(null)
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : t('common.somethingWentWrong', 'Something went wrong')
            toast.error(
                `${t('config.formula.failedToDelete', 'Failed to delete formula')}: ${message}`
            )
        }
    }, [
        deleteFormulaTarget,
        config,
        apiParams,
        formulasgroupid,
        saveFormula,
        t,
    ])

    const isDeletingFormula = saveFormula.isPending

    const handleGroupReorder = useCallback(
        (groupname: number | null, reordered: ICalculationFormula[]) => {
            // Reassign execsequence based on new position order, update local state only
            const withUpdatedSequence = reordered.map((f, idx) => ({
                ...f,
                execsequence: idx + 1,
            }))
            setLocalGroups((prev) =>
                prev.map((g) =>
                    g.groupname === groupname
                        ? { ...g, calculationformula: withUpdatedSequence }
                        : g
                )
            )
        },
        []
    )

    const handleVariesOnChange = useCallback(
        (groupname: number | null, items: IVariesOnItem[]) => {
            setLocalGroups((prev) =>
                prev.map((g) =>
                    g.groupname === groupname
                        ? {
                              ...g,
                              groupproperties: {
                                  ...g.groupproperties,
                                  varieson: items as unknown[],
                              },
                          }
                        : g
                )
            )
        },
        []
    )

    const variesOnKeywordOptions = useMemo<SelectOption[]>(
        () =>
            buildFieldValueCodeSelectOptions(
                masterOptions['RTKD'] ?? [],
                'keyword',
                'keyword'
            ),
        [masterOptions]
    )

    // Save variesOn for all formulas in a group via the save formula API
    const handleSaveVariesOn = useCallback(
        async (groupname: number | null, items: IVariesOnItem[]) => {
            const group = localGroups.find((g) => g.groupname === groupname)
            if (!group || group.calculationformula.length === 0) return

            // Serialize variesOn items to JSON dependentarray
            const filledVariesOn = items.filter((i) => i.keyword)
            let dependentarrayValue: string | null = null
            if (filledVariesOn.length > 0) {
                const varieson = filledVariesOn.map((item) => ({
                    keyword: item.keyword,
                    isreverse: item.direction === 'Reverse',
                    initiateformula: item.zeroise,
                }))
                dependentarrayValue = JSON.stringify({ varieson })
            }

            // Build formula items from all formulas in the group
            const formulalist: ISaveFormulaItem[] =
                group.calculationformula.map((f) =>
                    buildFormulaItem(f, config, apiParams, {
                        dependentarray: dependentarrayValue,
                    })
                )

            const payload: ISaveFormulaPayload = {
                productid: config.productid
                    ? String(config.productid)
                    : apiParams.productid || null,
                lob: apiParams.lob,
                sublob: apiParams.sublob,
                transactioncode:
                    config.transactioncode ?? apiParams.transactioncode,
                calcstep: config.calcstep ?? apiParams.calcstep,
                companycode: config.companycode,
                regcode: config.regcode,
                prodtype: config.prodtype ?? apiParams.prodtype,
                riderid: config.riderid ?? null,
                versionid: config.versionid ?? apiParams.versionid,
                formulasgroupid: formulasgroupid ?? null,
                ...(apiParams.fieldsToMatch.length > 0
                    ? { fieldsToMatch: apiParams.fieldsToMatch }
                    : {}),
                ignoreNullKeys: ['productid'],
                formulalist,
            }

            try {
                await saveFormula.mutateAsync(payload)
                toast.success(
                    t(
                        'config.formula.variesOnSaved',
                        'Varies On saved successfully'
                    )
                )
            } catch (error: unknown) {
                const message =
                    error instanceof Error
                        ? error.message
                        : t('common.somethingWentWrong', 'Something went wrong')
                toast.error(
                    `${t('config.formula.failedToSaveVariesOn', 'Failed to save Varies On')}: ${message}`
                )
            }
        },
        [localGroups, config, apiParams, formulasgroupid, saveFormula, t]
    )

    const isSavingVariesOn = saveFormula.isPending

    const handleUpload = useCallback(() => setIsUploadOpen(true), [])
    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            if (e.target.files?.[0])
                alert(`Uploading: ${e.target.files[0].name}`)
            if (fileInputRef.current) fileInputRef.current.value = ''
        },
        []
    )
    const handleSave = useCallback(() => {
        const payload: ISaveFormulaPayload = {
            productid: config.productid
                ? String(config.productid)
                : apiParams.productid || null,
            lob: apiParams.lob,
            sublob: apiParams.sublob,
            transactioncode:
                config.transactioncode ?? apiParams.transactioncode,
            calcstep: config.calcstep ?? apiParams.calcstep,
            companycode: config.companycode,
            regcode: config.regcode,
            prodtype: config.prodtype ?? apiParams.prodtype,
            riderid: config.riderid ?? null,
            versionid: config.versionid ?? apiParams.versionid,
            formulasgroupid: formulasgroupid ?? null,
            ...(apiParams.fieldsToMatch.length > 0
                ? { fieldsToMatch: apiParams.fieldsToMatch }
                : {}),
            ignoreNullKeys: ['productid'],
            formulalist: [],
        }

        saveAndValidateFormula.mutate(payload, {
            onSuccess: () => {
                setSavedSnapshot(JSON.stringify(localGroups))
                toast.success(
                    t(
                        'config.formula.savedSuccessfully',
                        'Formulas saved successfully'
                    )
                )
            },
            onError: (error: unknown) => {
                const message =
                    error instanceof Error
                        ? error.message
                        : t('common.somethingWentWrong', 'Something went wrong')
                toast.error(
                    `${t('config.formula.failedToSave', 'Failed to save formulas')}: ${message}`
                )
            },
        })
    }, [
        localGroups,
        config,
        apiParams,
        formulasgroupid,
        saveAndValidateFormula,
        t,
    ])
    const handleValidate = useCallback(() => {
        const payload: ISaveFormulaPayload = {
            productid: config.productid
                ? String(config.productid)
                : apiParams.productid || null,
            lob: apiParams.lob,
            sublob: apiParams.sublob,
            transactioncode:
                config.transactioncode ?? apiParams.transactioncode,
            calcstep: config.calcstep ?? apiParams.calcstep,
            companycode: config.companycode,
            regcode: config.regcode,
            prodtype: config.prodtype ?? apiParams.prodtype,
            riderid: config.riderid ?? null,
            versionid: config.versionid ?? apiParams.versionid,
            formulasgroupid: formulasgroupid ?? null,
            ...(apiParams.fieldsToMatch.length > 0
                ? { fieldsToMatch: apiParams.fieldsToMatch }
                : {}),
            ignoreNullKeys: ['productid'],
            formulalist: [],
        }

        saveAndValidateFormula.mutate(payload, {
            onSuccess: () => {
                setSavedSnapshot(JSON.stringify(localGroups))
                toast.success(
                    t(
                        'config.formula.validatedSuccessfully',
                        'Formulas validated and saved successfully'
                    )
                )
            },
            onError: (error: unknown) => {
                const message =
                    error instanceof Error
                        ? error.message
                        : t('common.somethingWentWrong', 'Something went wrong')
                toast.error(
                    `${t('config.formula.failedToValidate', 'Failed to validate formulas')}: ${message}`
                )
            },
        })
    }, [
        localGroups,
        config,
        apiParams,
        formulasgroupid,
        saveAndValidateFormula,
        t,
    ])

    // Overflow action handlers
    const FORMULA_BASE64_SESSION_KEY = `formulaFileBase64_${apiParams.productid}_${apiParams.calcstep}`
    const createFormulaFile = useCreateFormulaFile()
    const handleGenerateFormulaFile = useCallback(async () => {
        try {
            const responseData = await createFormulaFile.mutateAsync({
                productid: config.productid
                    ? String(config.productid)
                    : apiParams.productid || null,
                riderid: config.riderid ?? null,
                lob: apiParams.lob,
                sublob: apiParams.sublob,
                transactioncode:
                    config.transactioncode ?? apiParams.transactioncode,
                calcstep: config.calcstep ?? apiParams.calcstep,
                companycode: config.companycode,
                regcode: config.regcode,
                prodtype: config.prodtype ?? apiParams.prodtype,
                base64required: true,
            })

            // Response is an array: [0] = DLL info, [1] = { fileName, fileContent (base64), filePath }
            const inner = responseData?.response
            let base64: string | null = null

            if (Array.isArray(inner)) {
                const fileItem = inner.find(
                    (item: Record<string, unknown>) => item?.fileContent
                )
                if (
                    fileItem?.fileContent &&
                    typeof fileItem.fileContent === 'string'
                ) {
                    base64 = fileItem.fileContent
                }
            }

            if (base64) {
                sessionStorage.setItem(FORMULA_BASE64_SESSION_KEY, base64)
            }

            toast.success(
                t(
                    'config.formula.formulaFileGenerated',
                    'Formula file generated successfully'
                )
            )
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : t('common.somethingWentWrong', 'Something went wrong')
            toast.error(
                `${t('config.formula.failedToGenerateFile', 'Failed to generate formula file')}: ${message}`
            )
        }
    }, [createFormulaFile, config, apiParams, t, FORMULA_BASE64_SESSION_KEY])
    const handleChangeFormulaTemplate = useCallback(
        () => setIsGenerateTemplateOpen(true),
        []
    )
    const handleOpenGenerateTemplate = handleChangeFormulaTemplate
    const handleAddGroup = useCallback(() => setIsAddGroupOpen(true), [])
    const resetFormulaTemplate = useApplyFormulaTemplate()
    const handleResetFormulaTemplate = useCallback(
        () => setIsResetConfirmOpen(true),
        []
    )
    const handleCloseResetConfirm = useCallback(
        () => setIsResetConfirmOpen(false),
        []
    )
    const handleConfirmReset = useCallback(() => {
        resetFormulaTemplate.mutate(
            { templateId: '', isformuladefined: false },
            {
                onSuccess: () => {
                    setIsResetConfirmOpen(false)
                    toast.success(
                        t(
                            'config.formula.resetSuccess',
                            'Formula template reset successfully'
                        )
                    )
                },
                onError: (error: unknown) => {
                    const message =
                        error instanceof Error
                            ? error.message
                            : t(
                                  'common.somethingWentWrong',
                                  'Something went wrong'
                              )
                    toast.error(
                        `${t('config.formula.resetFailed', 'Failed to reset formula template')}: ${message}`
                    )
                },
            }
        )
    }, [resetFormulaTemplate, t])
    const [isDownloadingExcel, setIsDownloadingExcel] = useState(false)
    const handleDownloadExcel = useCallback(async () => {
        setIsDownloadingExcel(true)
        try {
            const extraparams = JSON.stringify({
                param: {
                    withrefformula: false,
                    isformuladata: false,
                    formulasgroupid: null,
                    module: 'FORMULACONFIG',
                    moduleformcode: 'ESF',
                },
            })

            const response = await apiClient.post(
                API_ENDPOINTS.BULK_UPLOAD.CREATE_TEMPLATE,
                {
                    productid: config.productid
                        ? String(config.productid)
                        : apiParams.productid || null,
                    riderid: config.riderid ?? null,
                    lob: apiParams.lob,
                    sublob: apiParams.sublob,
                    regcode: config.regcode,
                    transactioncode:
                        config.transactioncode ?? apiParams.transactioncode,
                    calcstep: config.calcstep ?? apiParams.calcstep,
                    prodtype: config.prodtype ?? apiParams.prodtype,
                    companycode: config.companycode,
                    versionid:
                        Number(config.versionid ?? apiParams.versionid) || 1,
                    uploadtypecode: 'calculationformula',
                    uploadtemplatecode: 'tm_calculationformula',
                    extraparams,
                }
            )

            const filebase64 =
                response?.data?.response?.filebase64 ??
                response?.data?.response?.fileBase64 ??
                (typeof response?.data?.response === 'string'
                    ? response.data.response
                    : null)

            if (filebase64) {
                const filename =
                    response?.data?.response?.filename ??
                    response?.data?.response?.fileName ??
                    'formula_template.xlsx'
                downloadBase64File(filebase64, filename)
                toast.success(
                    t(
                        'config.formula.excelDownloaded',
                        'Formula Excel downloaded successfully'
                    )
                )
            } else {
                toast.error(
                    t(
                        'config.formula.excelDownloadEmpty',
                        'No file received from server'
                    )
                )
            }
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : t('common.somethingWentWrong', 'Something went wrong')
            toast.error(
                `${t('config.formula.failedToDownloadExcel', 'Failed to download formula Excel')}: ${message}`
            )
        } finally {
            setIsDownloadingExcel(false)
        }
    }, [config, apiParams, t])
    const handleExcelFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            if (e.target.files?.[0])
                alert(`Uploading Excel: ${e.target.files[0].name}`)
            if (excelInputRef.current) excelInputRef.current.value = ''
        },
        []
    )
    const handleDownloadCSharp = useCallback(() => {
        const base64 = sessionStorage.getItem(FORMULA_BASE64_SESSION_KEY)
        if (!base64) {
            toast.warning(
                t(
                    'config.formula.generateFirst',
                    'Please generate the formula file first, then you can download'
                )
            )
            return
        }
        downloadBase64File(base64, 'download.txt', 'text/plain')
    }, [FORMULA_BASE64_SESSION_KEY, t])
    const handleFunctions = useCallback(
        () => navigate('/config/functions'),
        [navigate]
    )
    const handleCloseUpload = useCallback(() => setIsUploadOpen(false), [])
    const handleCloseAddGroup = useCallback(() => setIsAddGroupOpen(false), [])
    const handleCloseGenerateTemplate = useCallback(
        () => setIsGenerateTemplateOpen(false),
        []
    )

    const primaryActions = useMemo(
        () => [
            {
                key: 'save',
                label: saveAndValidateFormula.isPending
                    ? t('common.saving', 'Saving...')
                    : t('common.save', 'Save'),
                icon: Save,
                onClick: handleSave,
                isPrimary: true,
                disabled: saveAndValidateFormula.isPending,
            },
            {
                key: 'validate',
                label: saveAndValidateFormula.isPending
                    ? t('common.validating', 'Validating...')
                    : t('common.validate', 'Validate'),
                icon: CheckCircle2,
                onClick: handleValidate,
                disabled: saveAndValidateFormula.isPending,
            },
            {
                key: 'upload',
                label: t('common.upload', 'Upload'),
                icon: Upload,
                onClick: handleUpload,
            },
            {
                key: 'download',
                label: isDownloadingExcel
                    ? t('config.formula.downloadingExcel', 'Downloading...')
                    : t('common.download', 'Download'),
                icon: Download,
                onClick: handleDownloadExcel,
                disabled: isDownloadingExcel,
            },
        ],
        [
            t,
            handleSave,
            handleValidate,
            handleUpload,
            handleDownloadExcel,
            isDownloadingExcel,
            isDirty,
            saveAndValidateFormula.isPending,
        ]
    )

    const overflowActions: IOverflowAction[] = useMemo(
        () => [
            {
                key: 'generate-formula-file',
                label: t(
                    'config.formula.generateFormulaFile',
                    'Generate Formula File'
                ),
                icon: FileText,
                onClick: handleGenerateFormulaFile,
            },
            {
                key: 'change-formula-template',
                label: t(
                    'config.formula.changeFormulaTemplate',
                    'Change Formula Template'
                ),
                icon: FileEdit,
                onClick: handleChangeFormulaTemplate,
            },
            {
                key: 'add-group',
                label: t('config.formula.addGroup', 'Add Group'),
                icon: FolderPlus,
                onClick: handleAddGroup,
            },
            {
                key: 'reset-formula-template',
                label: t(
                    'config.formula.resetFormulaTemplate',
                    'Reset Formula Template'
                ),
                icon: RotateCcw,
                onClick: handleResetFormulaTemplate,
            },
            {
                key: 'download-formula-csharp',
                label: t(
                    'config.formula.downloadFormulaCSharp',
                    'Download Formula C# File'
                ),
                icon: FileCode2,
                onClick: handleDownloadCSharp,
            },
            {
                key: 'functions',
                label: t('config.formula.functions', 'Functions'),
                icon: FnSquareIcon,
                onClick: handleFunctions,
            },
        ],
        [
            t,
            handleGenerateFormulaFile,
            handleChangeFormulaTemplate,
            handleAddGroup,
            handleResetFormulaTemplate,
            handleDownloadCSharp,
            handleFunctions,
        ]
    )

    const tableConfig: IDraggableTableConfig = useMemo(
        () => ({
            enableDragDrop: true,
            enableArrowReorder: true,
            enableSequenceInput: true,
            enableSearch: false,
            enableSave: false,
            enablePagination: false,
            enableExpandableRows: false,
        }),
        []
    )

    const columns: IDraggableColumn<ICalculationFormula>[] = useMemo(
        () => [
            {
                key: 'formulakeyword',
                header: t('formula.keyword', 'Keyword'),
                width: '150px',
                expandable: true,
                render: (item: ICalculationFormula) => {
                    const isUsed = usedKeywords.has(item.formulakeyword)
                    return (
                        <div className="group/kw flex items-center gap-1">
                            <code
                                className={clsx(
                                    'px-1.5 py-0.5 rounded text-[13px] font-mono font-bold',
                                    'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200',
                                    'border border-slate-200 dark:border-slate-600'
                                )}
                            >
                                {item.formulakeyword || (
                                    <span className="text-slate-400 italic font-sans">
                                        {t('config.formula.empty', 'empty')}
                                    </span>
                                )}
                            </code>
                            {item.formulakeyword ? (
                                <CopyButton
                                    text={item.formulakeyword}
                                    size="sm"
                                    title={t(
                                        'config.formula.copyKeyword',
                                        'Copy keyword'
                                    )}
                                    className="opacity-0 group-hover/kw:opacity-100 transition-opacity"
                                />
                            ) : null}
                            {isUsed ? (
                                <Tooltip
                                    content={`${t('config.formula.usedBy', 'Used by')}: ${getDependents(item.formulakeyword, localGroups).join(', ')}`}
                                >
                                    <Link className="w-3 h-3 text-primary-400 dark:text-primary-500 flex-shrink-0" />
                                </Tooltip>
                            ) : null}
                        </div>
                    )
                },
            },
            {
                key: 'formulasetup',
                header: t('formula.expression', 'Formula'),
                minWidth: '400px',
                expandable: true,
                render: (item: ICalculationFormula) => {
                    const hasFormula = !!item.formulasetup?.trim()
                    return (
                        <div
                            className={clsx(
                                'group/fm flex items-center gap-1.5 px-2 py-1 rounded-lg border',
                                hasFormula
                                    ? 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                                    : 'bg-slate-50/40 dark:bg-slate-800/30 border-dashed border-slate-200 dark:border-slate-600'
                            )}
                        >
                            {hasFormula ? (
                                <div className="flex-1 min-w-0 py-0.5 break-all whitespace-normal">
                                    <CustomFormulaDisplay
                                        formula={item.formulasetup}
                                        lookups={keywordLookups}
                                    />
                                </div>
                            ) : (
                                <span className="flex-1 text-xs text-slate-400 dark:text-slate-500 italic">
                                    {t(
                                        'config.formula.notDefined',
                                        'Not defined'
                                    )}
                                </span>
                            )}
                            {hasFormula ? (
                                <CopyButton
                                    text={item.formulasetup}
                                    size="sm"
                                    title={t(
                                        'config.formula.copyFormula',
                                        'Copy formula'
                                    )}
                                    className="opacity-0 group-hover/fm:opacity-100 transition-opacity flex-shrink-0"
                                />
                            ) : null}
                        </div>
                    )
                },
            },
            {
                key: '_actions',
                header: '',
                width: '70px',
                align: 'center' as const,
                render: (item: ICalculationFormula) => {
                    if (!isFormulaDefined) return null
                    const hasFormula = !!item.formulasetup?.trim()
                    const isEditable = item.iseditable !== false
                    return (
                        <div className="inline-flex items-center gap-0.5">
                            {!isEditable ? (
                                <Tooltip
                                    content={t(
                                        'config.formula.notEditable',
                                        'This formula is not editable'
                                    )}
                                >
                                    <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                                </Tooltip>
                            ) : hasFormula ? (
                                <Tooltip
                                    content={t(
                                        'config.formula.editFormula',
                                        'Edit formula'
                                    )}
                                >
                                    <IconButton
                                        variant="ghost-primary"
                                        size="sm"
                                        icon={<Pencil size={14} />}
                                        onClick={() =>
                                            handleEditFormula(
                                                item.calculationformulaid
                                            )
                                        }
                                        aria-label={t(
                                            'config.formula.editFormula',
                                            'Edit formula'
                                        )}
                                    />
                                </Tooltip>
                            ) : null}
                            {isEditable ? (
                                <Tooltip
                                    content={t(
                                        'config.formula.deleteFormula',
                                        'Delete formula'
                                    )}
                                >
                                    <IconButton
                                        variant="ghost"
                                        size="sm"
                                        icon={<Trash2 size={14} />}
                                        onClick={() =>
                                            handleRequestDelete(item)
                                        }
                                        aria-label={t(
                                            'config.formula.deleteFormula',
                                            'Delete formula'
                                        )}
                                        className="!rounded-md !text-slate-400 dark:!text-slate-500 hover:!text-slate-700 dark:hover:!text-slate-300 dark:hover:!bg-slate-700"
                                    />
                                </Tooltip>
                            ) : null}
                        </div>
                    )
                },
            },
        ],
        [
            t,
            usedKeywords,
            localGroups,
            keywordLookups,
            handleEditFormula,
            isFormulaDefined,
            handleRequestDelete,
        ]
    )

    const totalFormulas = filteredGroups.reduce(
        (sum, g) => sum + g.calculationformula.length,
        0
    )

    return {
        activeTab,
        setActiveTab,
        enabledTabs,
        getTabDisabledReason,
        tabCounts,
        searchValue,
        handleSearchChange,
        filteredGroups,
        totalFormulas,
        hasAnyFormulas,
        handleGroupReorder,
        isDirty,
        isLoading,
        primaryActions,
        overflowActions,
        fileInputRef,
        handleFileChange,
        excelInputRef,
        handleExcelFileChange,
        tableConfig,
        columns,
        t,
        usedKeywords,
        localGroups,
        keywordLookups,
        handleVariesOnChange,
        handleSaveVariesOn,
        isSavingVariesOn,
        variesOnKeywordOptions,
        editFormulaId,
        isPanelOpen,
        isEditMode,
        existingFormula,
        handleEditFormula,
        handleCloseEdit,
        isFormulaDefined,
        deleteFormulaTarget,
        isDeletingFormula,
        handleRequestDelete,
        handleCloseDeleteConfirm,
        handleConfirmDelete,
        editabilityFilter,
        setEditabilityFilter,
        editabilityCounts,
        isUploadOpen,
        handleCloseUpload,
        isResetConfirmOpen,
        isResettingFormula: resetFormulaTemplate.isPending,
        handleCloseResetConfirm,
        handleConfirmReset,
        isAddGroupOpen,
        handleCloseAddGroup,
        isGenerateTemplateOpen,
        handleOpenGenerateTemplate,
        handleCloseGenerateTemplate,
        apiParams,
        config,
        formulasgroupid,
        handleStartFromScratch,
        isSavingFormulaGroup,
    }
}
