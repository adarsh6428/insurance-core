import { useQueryClient } from '@tanstack/react-query'
import { clsx } from 'clsx'
import { Plus } from 'lucide-react'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'

import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import { ActBtns, StatusDot } from '../../components/Source/SourceBadges'
import { SourceParamsPanel } from '../../components/Source/SourceParamsPanel'
import {
    deleteTemplateAssignment,
    fetchFieldValueCodeMasters,
    fetchSourceTemp,
    fetchSubsourceDependency,
    useDeleteSourceMaster,
    useGetComparorOptions,
    useGetSourceMasterData,
    useGetSourcesDynamicColumn,
    useGetSourceTemp,
    useGetSubsourceDependency,
    useGetTemplateAssignments,
    useSaveSourceMaster,
    useSaveSubsourceDependency,
    useSaveUpdateTemplateAssignment,
} from '../../services/Source/sourceService'
import type {
    IDeleteTemplateAssignmentPayload,
    IFieldValueCodeMastersPayload,
    IInputDataSource,
    ISaveSourceMasterPayload,
    ISaveSubsourceDependencyPayload,
    ISectionConfig,
    ISource,
    ISourceColumnDefinition,
    ISourceDynamicColumnPayload,
    ISourceMasterPayload,
    ISaveUpdateTemplateAssignmentPayload,
    ITemplateAssignmentItem,
    ITemplateMasterItem,
    TSourceRowData,
} from '../../types/Source/source.types'

/** Static template sections used across source config */
export const TEMPLATE_SECTIONS: ISectionConfig[] = [
    { key: 'JOUR', label: 'Journey', groupCode: 'JOUR' },
    { key: 'PRODACCESS', label: 'Product Access', groupCode: 'PRODACCESS' },
    { key: 'PRODCONFIG', label: 'Product Config', groupCode: 'PRODCONFIG' },
    { key: 'PROP', label: 'Proposal', groupCode: 'PROPOSAL' },
    { key: 'CONT', label: 'Content', groupCode: 'CONT' },
]

/** STP-specific template sections */
export const STP_TEMPLATE_SECTIONS: ISectionConfig[] = [
    {
        key: 'STP',
        label: 'STP Rule',
        groupCode: 'STP_MEDICAL',
        templatetypecode: 'STPRULE',
    },
    {
        key: 'MEDICAL',
        label: 'Medical Grid',
        groupCode: 'STP_MEDICAL',
        templatetypecode: 'MEDICALGRID',
    },
]

/** Format source name: replace underscores with spaces */
export const formatName = (s: string) => s?.replace(/_/g, ' ') || ''

/** Format column header: split concatenated keywords like "sourcename" → "Source Name" */
const HEADER_WORDS = [
    'source',
    'partner',
    'channel',
    'name',
    'key',
    'type',
    'code',
    'count',
    'date',
    'num',
    'status',
    'template',
    'sub',
    'tier',
    'maturity',
    'age',
    'premium',
    'paying',
    'term',
    'policy',
    'product',
    'region',
]
export const formatColumnHeader = (s: string): string => {
    const lower = s.toLowerCase().replace(/[_\s-]+/g, '')
    let result = ''
    let i = 0
    while (i < lower.length) {
        const remaining = lower.slice(i)
        const match = HEADER_WORDS.find((w) => remaining.startsWith(w))
        if (match) {
            if (result) result += ' '
            result += match.charAt(0).toUpperCase() + match.slice(1)
            i += match.length
        } else {
            if (!result) result = lower[i].toUpperCase()
            else result += lower[i]
            i++
        }
    }
    return result || s
}

/** Case-insensitive field lookup — API keywords may differ in casing from ISource keys */
const getFieldValue = (source: ISource, keyword: string): string => {
    if (source[keyword] != null && source[keyword] !== '')
        return String(source[keyword])
    const lower = keyword.toLowerCase()
    const key = Object.keys(source).find((k) => k.toLowerCase() === lower)
    return key && source[key] != null && source[key] !== ''
        ? String(source[key])
        : '—'
}

/** Fetch dynamic dropdown options for all List-type columns */
const fetchDynamicOptions = async (
    columnDefinitions: ISourceColumnDefinition[],
    companycode: string,
    setDynamicOptions: React.Dispatch<
        React.SetStateAction<Record<string, { value: string; label: string }[]>>
    >
) => {
    for (const col of columnDefinitions) {
        if (col.keywordtype !== 'List' || !col.inputdatasource) continue
        try {
            const raw = JSON.parse(col.inputdatasource)
            const parsed: IInputDataSource[] = Array.isArray(raw) ? raw : [raw]
            const validParsed = parsed.filter((item) => item.fieldvaluecode)
            if (validParsed.length === 0) continue

            const codes = validParsed.map((item) => item.fieldvaluecode)
            const codeField = validParsed[0].code
            const displayField = validParsed[0].display

            const payload: IFieldValueCodeMastersPayload = {
                fieldvaluecode: codes.map((code) => ({ fieldvaluecode: code })),
                param: { companycode, productid: 0 },
            }

            const response = await fetchFieldValueCodeMasters(payload)
            const fieldResponse =
                response?.data?.response?.fieldvaluecoderesponse?.[0]
            const validOptions: Record<string, unknown>[] =
                fieldResponse?.validoptions ?? []

            setDynamicOptions((prev) => ({
                ...prev,
                [col.dependencykeyword]: validOptions.map((item) => ({
                    value: String(item[codeField] ?? ''),
                    label: String(item[displayField] ?? ''),
                })),
            }))
        } catch {
            toast.error('Something went wrong. Please try again.')
        }
    }
}

export const useSourceConfig = (
    isSTP: boolean = false,
    partnerKey?: string
) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { regcode, companycode } = getSelectedConfig()
    const sections = isSTP ? STP_TEMPLATE_SECTIONS : TEMPLATE_SECTIONS
    const user = getUser()
    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors },
    } = useForm<Record<string, string>>({ defaultValues: {} })

    // --- Dynamic dropdown options (fetched on modal open) ---
    const [dynamicOptions, setDynamicOptions] = useState<
        Record<string, { value: string; label: string }[]>
    >({})
    const [sources, setSources] = useState<ISource[]>([])

    // --- UI state ---
    const [searchQuery, setSearchQuery] = useState('')
    const [isFormModalOpen, setIsFormModalOpen] = useState(false)
    const [editingSource, setEditingSource] = useState<ISource | null>(null)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [deletingSource, setDeletingSource] = useState<ISource | null>(null)
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
    const [mappingSource, setMappingSource] = useState<ISource | null>(null)
    const [isGenerateKeysOpen, setIsGenerateKeysOpen] = useState(false)
    const [generateKeysSource, setGenerateKeysSource] =
        useState<ISource | null>(null)
    const [keyRows, setKeyRows] = useState<
        { keyword: string; comparor: string }[]
    >([{ keyword: '', comparor: '' }])

    // --- Template modal internal state ---
    const queryClient = useQueryClient()
    const [pendingMap, setPendingMap] = useState<Record<string, string | null>>(
        {}
    )
    const [activatedSections, setActivatedSections] = useState<Set<string>>(
        new Set()
    )
    const [searchMap, setSearchMap] = useState<Record<string, string>>({})
    const [editingSections, setEditingSections] = useState<Set<string>>(
        new Set()
    )
    const [hasSyncedAssignments, setHasSyncedAssignments] = useState(false)

    // Guard ref to prevent duplicate sskeyscount fetches
    const hasFetchedKeyCountsRef = useRef(false)

    // Derive source ID for the currently mapped source
    const mappingSourceId = useMemo(
        () =>
            mappingSource
                ? String(
                      (mappingSource as Record<string, unknown>)['rowid'] ??
                          mappingSource.id
                  )
                : '',
        [mappingSource]
    )

    const isModalEnabled = isTemplateModalOpen && !!mappingSource

    // Fetch each section's template assignments via the service hook (cached, 3-min staleTime)
    // Default 5 sections (disabled when isSTP)
    const jourQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'source',
                referenceid: mappingSourceId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[0].groupCode,
            },
            templateids: [],
        },
        isModalEnabled && !isSTP
    )
    const prodAccessQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'source',
                referenceid: mappingSourceId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[1].groupCode,
            },
            templateids: [],
        },
        isModalEnabled && !isSTP
    )
    const prodConfigQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'source',
                referenceid: mappingSourceId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[2].groupCode,
            },
            templateids: [],
        },
        isModalEnabled && !isSTP
    )
    const proposalQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'source',
                referenceid: mappingSourceId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[3].groupCode,
            },
            templateids: [],
        },
        isModalEnabled && !isSTP
    )
    const contentQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'source',
                referenceid: mappingSourceId,
                templatetypecode: null,
                templategroupcode: TEMPLATE_SECTIONS[4].groupCode,
            },
            templateids: [],
        },
        isModalEnabled && !isSTP
    )

    // STP-specific sections (enabled only when isSTP)
    const stpQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'source',
                referenceid: mappingSourceId,
                templatetypecode:
                    STP_TEMPLATE_SECTIONS[0].templatetypecode ?? null,
                templategroupcode: STP_TEMPLATE_SECTIONS[0].groupCode,
            },
            templateids: [],
        },
        isModalEnabled && isSTP
    )
    const medicalQuery = useGetTemplateAssignments(
        {
            companycode,
            filterparam: {
                referencetype: 'source',
                referenceid: mappingSourceId,
                templatetypecode:
                    STP_TEMPLATE_SECTIONS[1].templatetypecode ?? null,
                templategroupcode: STP_TEMPLATE_SECTIONS[1].groupCode,
            },
            templateids: [],
        },
        isModalEnabled && isSTP
    )

    const sectionQueries = useMemo(
        () =>
            isSTP
                ? [stpQuery, medicalQuery]
                : [
                      jourQuery,
                      prodAccessQuery,
                      prodConfigQuery,
                      proposalQuery,
                      contentQuery,
                  ],
        [
            isSTP,
            stpQuery,
            medicalQuery,
            jourQuery,
            prodAccessQuery,
            prodConfigQuery,
            proposalQuery,
            contentQuery,
        ]
    )

    const isLoadingAssignments = sectionQueries.some((q) => q.isLoading)

    // Derive savedMap (templatename) and savedIdMap (fktemplateid) from query results
    const { savedMap, savedIdMap } = useMemo(() => {
        const nameMap: Record<string, string | null> = {}
        const idMap: Record<string, string | null> = {}
        sections.forEach((section, idx) => {
            const items: ITemplateAssignmentItem[] =
                sectionQueries[idx]?.data?.data?.response ?? []
            if (Array.isArray(items) && items.length > 0) {
                nameMap[section.key] = items[0].templatename
                idMap[section.key] = items[0].fktemplateid
            } else {
                nameMap[section.key] = null
                idMap[section.key] = null
            }
        })
        return { savedMap: nameMap, savedIdMap: idMap }
    }, [sectionQueries, sections])

    const hasChanged = useMemo(() => {
        for (const s of sections) {
            const pendingVal = pendingMap[s.key] || null
            const savedVal = savedMap[s.key] || null
            if (pendingVal !== savedVal) return true
        }
        return false
    }, [pendingMap, savedMap, sections])

    const mappedCount = useMemo(
        () => sections.filter((s) => !!pendingMap[s.key]).length,
        [pendingMap, sections]
    )

    const activateSection = useCallback((key: string) => {
        setActivatedSections((prev) => {
            if (prev.has(key)) return prev
            const next = new Set(prev)
            next.add(key)
            return next
        })
    }, [])

    const handleDropdownSelect = useCallback(
        (sectionKey: string) => (value: string) => {
            setPendingMap((prev) => ({ ...prev, [sectionKey]: value || null }))
            if (value) {
                setEditingSections((prev) => {
                    if (!prev.has(sectionKey)) return prev
                    const next = new Set(prev)
                    next.delete(sectionKey)
                    return next
                })
            }
        },
        []
    )

    const handleStartEdit = useCallback(
        (key: string) => {
            activateSection(key)
            setEditingSections((prev) => {
                const next = new Set(prev)
                next.add(key)
                return next
            })
        },
        [activateSection]
    )

    const handleSearch = useCallback((key: string, term: string) => {
        setSearchMap((prev) => ({ ...prev, [key]: term }))
    }, [])

    // Sync pendingMap & UI state once when savedMap data arrives from React Query
    useEffect(() => {
        if (
            !isTemplateModalOpen ||
            !mappingSource ||
            isLoadingAssignments ||
            hasSyncedAssignments
        )
            return

        setPendingMap({ ...savedMap })
        const hasAny = Object.values(savedMap).some((v) => !!v)
        setActivatedSections(
            hasAny ? new Set(sections.map((s) => s.key)) : new Set()
        )
        setHasSyncedAssignments(true)
    }, [
        isTemplateModalOpen,
        mappingSource,
        savedMap,
        isLoadingAssignments,
        hasSyncedAssignments,
        sections,
    ])

    // Reset UI state when modal opens/closes
    useEffect(() => {
        if (!isTemplateModalOpen) {
            setHasSyncedAssignments(false)
            return
        }
        setSearchMap({})
        setEditingSections(new Set())
        queryClient.removeQueries({ queryKey: ['template-master'] })
    }, [isTemplateModalOpen, queryClient])

    // --- API calls ---
    const sourceMasterPayload: ISourceMasterPayload = {
        templatetypecode: null,
        productid: null,
        appliedbyregcode: regcode,
        appcode: 'DEFAULT',
        referencetype: 'tempcombinationid',
        companycode: companycode,
        param: {
            REGCODE: regcode,
            productid: null,
            ...(partnerKey ? { partnerkey: partnerKey } : {}),
        },
    }

    const sourceDynamicColumnPayload: ISourceDynamicColumnPayload = {
        appcode: 'DEFAULT',
        appliedbyregcode: regcode,
        referencetype: 'tempcombinationid',
        companycode: regcode,
    }

    const {
        data: sourceMasterData,
        isLoading: isLoadingSources,
        isError: isSourceError,
    } = useGetSourceMasterData(sourceMasterPayload)
    const {
        data: dynamicColumnData,
        isLoading: isLoadingDynamicColumns,
        isError: isDynamicColumnError,
    } = useGetSourcesDynamicColumn(sourceDynamicColumnPayload)
    const { data: comparorData, isLoading: isLoadingComparor } =
        useGetComparorOptions(isGenerateKeysOpen)

    // Derive source ID for generate keys panel
    const generateKeysSourceId = useMemo(
        () =>
            generateKeysSource
                ? String(
                      (generateKeysSource as Record<string, unknown>)[
                          'rowid'
                      ] ?? generateKeysSource.id
                  )
                : '',
        [generateKeysSource]
    )

    // Fetch source temp combination ID when panel opens
    const { data: sourceTempData, isLoading: isLoadingSourceTemp } =
        useGetSourceTemp(generateKeysSourceId, companycode, isGenerateKeysOpen)

    const sourceTempResponse = useMemo(
        () => sourceTempData?.data?.response ?? null,
        [sourceTempData]
    )

    const sourceTempCombinationId = useMemo(
        () => sourceTempResponse?.sourcetempcombinationid ?? null,
        [sourceTempResponse]
    )

    // Fetch saved subsource dependencies using sourcetempcombinationid
    const { data: subsourceDependencyData, isLoading: isLoadingSavedKeys } =
        useGetSubsourceDependency(
            sourceTempCombinationId,
            companycode,
            isGenerateKeysOpen && !!sourceTempCombinationId
        )

    const savedDependencies = useMemo(
        () => subsourceDependencyData?.data?.response ?? null,
        [subsourceDependencyData]
    )

    // Populate keyRows from saved dependencies when data arrives
    useEffect(() => {
        if (!isGenerateKeysOpen || !savedDependencies || !generateKeysSource)
            return
        const deps = savedDependencies.listdepkeywords
        if (!Array.isArray(deps) || deps.length === 0) return

        // Filter out backend-only hidden dependency (subsourcename)
        const visibleDeps = deps.filter(
            (dep: { dependencykeyword?: string }) =>
                dep?.dependencykeyword !== 'subsourcename'
        )

        // Sync sskeyscount on the source row so the listing stays accurate
        const count = visibleDeps.length
        setSources((prev) =>
            prev.map((s) =>
                s.id === generateKeysSource.id
                    ? { ...s, sskeyscount: count }
                    : s
            )
        )

        if (visibleDeps.length === 0) return

        const rows = visibleDeps.map(
            (dep: { dependencykeyword?: string; comparer?: string }) => ({
                keyword: dep.dependencykeyword ?? '',
                comparor: dep.comparer ?? '',
            })
        )
        setKeyRows(rows)
        setKeyRowErrors([])
    }, [isGenerateKeysOpen, savedDependencies, generateKeysSource])

    const comparorOptions = useMemo(() => {
        const items =
            comparorData?.data?.response?.fieldvaluecoderesponse?.[0]
                ?.validoptions ?? []
        return (items as Record<string, unknown>[]).map((item) => ({
            value: String(item.code ?? ''),
            label: String(item.display ?? ''),
        }))
    }, [comparorData])

    // API data
    const templatecombinationid =
        sourceMasterData?.data?.response?.templatecombinationid ?? null
    const sourceData: TSourceRowData[] =
        sourceMasterData?.data?.response?.rowsdata ?? []

    // --- Save mutation for source ---
    const { saveSourceMaster, isPending: isSaving } = useSaveSourceMaster({
        onSuccess: () => {
            setIsFormModalOpen(false)
            setEditingSource(null)
            reset({})
            hasFetchedKeyCountsRef.current = false
        },
    })

    // --- Delete mutation ---
    const { deleteSourceMaster, isPending: isDeleting } = useDeleteSourceMaster(
        {
            onSuccess: () => {
                setIsDeleteModalOpen(false)
                setDeletingSource(null)
                hasFetchedKeyCountsRef.current = false
            },
        }
    )

    // Column definitions sorted by priority
    const columnDefinitions: ISourceColumnDefinition[] = useMemo(() => {
        const raw = dynamicColumnData?.data?.response
        if (!Array.isArray(raw)) return []
        return [...raw].sort(
            (a, b) =>
                (Number(a.priorityseq) || 0) - (Number(b.priorityseq) || 0)
        )
    }, [dynamicColumnData])

    // True when dynamic columns API returned empty — page should show "no data"
    const hasNoDynamicColumns =
        !isLoadingDynamicColumns &&
        !!dynamicColumnData &&
        columnDefinitions.length === 0

    // First 3 mandatory columns (shown in Basic Information section)
    const mandatoryColumns = useMemo(
        () => columnDefinitions.filter((col) => col.ismandatory).slice(0, 3),
        [columnDefinitions]
    )

    // Dynamic keyword options for DefineKeysPanel (from GetSourcesDynamicColumn API)
    const keywordOptions = useMemo(
        () =>
            columnDefinitions.map((col) => ({
                value: col.dependencykeyword,
                label: formatColumnHeader(col.dependencykeyword),
            })),
        [columnDefinitions]
    )

    // Additional columns = all columns minus mandatory (shown in Additional Parameters section)
    const additionalColumns = useMemo(() => {
        const mandatoryKeys = new Set(
            mandatoryColumns.map((col) => col.dependencykeyword.toLowerCase())
        )
        return columnDefinitions.filter(
            (col) => !mandatoryKeys.has(col.dependencykeyword.toLowerCase())
        )
    }, [columnDefinitions, mandatoryColumns])

    // Populate sources from API data
    useEffect(() => {
        const rows = sourceMasterData?.data?.response?.rowsdata
        if (!Array.isArray(rows) || rows.length === 0) return

        const mapped: ISource[] = rows.map((row, idx) => {
            const r = row as Record<string, unknown>
            return {
                ...r,
                id: String(r.rowid ?? `r${idx}`),
                sourceName: String(r.sourcename ?? ''),
                status: 'active' as const,
                templateName: null,
                sequence: Number(r.sequence ?? idx + 1),
            } as ISource
        })
        setSources(mapped)

        // Fetch sskeyscount for each source in the background (only once)
        if (hasFetchedKeyCountsRef.current) return
        hasFetchedKeyCountsRef.current = true

        const fetchKeyCounts = async () => {
            const updates: Record<string, number> = {}
            await Promise.all(
                mapped.map(async (source) => {
                    try {
                        const sourceId = String(
                            (source as Record<string, unknown>)['rowid'] ??
                                source.id
                        )
                        const tempRes = await fetchSourceTemp(
                            sourceId,
                            companycode
                        )
                        const tempCombId =
                            tempRes?.data?.response?.sourcetempcombinationid ??
                            null
                        if (!tempCombId) return

                        const depRes = await fetchSubsourceDependency(
                            tempCombId,
                            companycode
                        )
                        const deps =
                            depRes?.data?.response?.listdepkeywords ?? []
                        if (!Array.isArray(deps)) return

                        const count = deps.filter(
                            (d: { dependencykeyword?: string }) =>
                                d?.dependencykeyword !== 'subsourcename'
                        ).length
                        if (count > 0) updates[source.id] = count
                    } catch {
                        // Silently skip — count stays at 0
                    }
                })
            )
            if (Object.keys(updates).length > 0) {
                setSources((prev) =>
                    prev.map((s) =>
                        updates[s.id] != null
                            ? { ...s, sskeyscount: updates[s.id] }
                            : s
                    )
                )
            }
        }
        fetchKeyCounts()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sourceMasterData])

    // Search keys for DraggableTable (mandatory column fields)
    const searchKeys = useMemo<(keyof ISource)[]>(
        () =>
            mandatoryColumns.map(
                (col) => col.dependencykeyword as keyof ISource
            ),
        [mandatoryColumns]
    )

    // Reorder handler — DraggableTable calls this with the full reordered array
    const onReorder = useCallback((reorderedItems: ISource[]) => {
        setSources(reorderedItems)
    }, [])

    // --- Actions ---

    const onSubSource = useCallback(
        (s: ISource) => {
            const keyCount = Number(s?.sskeyscount ?? 0)
            if (keyCount === 0) {
                toast.warning(
                    t(
                        'config.source.defineKeysFirst',
                        'Please define at least 1 sub-source key before opening sub-sources.'
                    )
                )
                return
            }
            const basePath = isSTP
                ? '/config/stp-rules/sources/sub-sources'
                : '/config/source/sub-sources'
            navigate(`${basePath}/${s.id}`, {
                state: { source: s },
            })
        },
        [navigate, isSTP, t]
    )

    const onAddSourceClick = useCallback(async () => {
        if (isSourceError || isDynamicColumnError) {
            toast.error(
                t(
                    'config.source.apiError',
                    'Something went wrong. Please contact administration.'
                )
            )
            return
        }
        setEditingSource(null)
        reset({})
        setDynamicOptions({})
        setIsFormModalOpen(true)
        await fetchDynamicOptions(
            columnDefinitions,
            companycode,
            setDynamicOptions
        )
    }, [
        columnDefinitions,
        companycode,
        reset,
        isSourceError,
        isDynamicColumnError,
        t,
    ])

    const onEditSource = useCallback(
        async (s: ISource) => {
            if (isSourceError || isDynamicColumnError) {
                toast.error(
                    t(
                        'config.source.apiError',
                        'Something went wrong. Please contact administration.'
                    )
                )
                return
            }
            setEditingSource(s)
            // Populate form with existing source data
            const values: Record<string, string> = {}
            for (const col of columnDefinitions) {
                const key = col.dependencykeyword
                const val = s[key]
                values[key] = val != null && val !== '' ? String(val) : ''
            }
            reset(values)
            setDynamicOptions({})
            setIsFormModalOpen(true)
            await fetchDynamicOptions(
                columnDefinitions,
                companycode,
                setDynamicOptions
            )
        },
        [
            columnDefinitions,
            companycode,
            reset,
            isSourceError,
            isDynamicColumnError,
            t,
        ]
    )

    // Save / Update source via API (sourceuid distinguishes create vs edit)
    const onSaveSource = useCallback(
        (formData: Record<string, string>) => {
            const columnvalues: Record<string, string | null> = {}

            for (const col of columnDefinitions) {
                const key = col.dependencykeyword
                const rawValue = formData[key] ?? null
                columnvalues[key] = rawValue || null

                // For List fields, include display_ prefixed label for readability
                if (col.keywordtype === 'List' && rawValue) {
                    const opts = dynamicOptions[key] ?? []
                    const matched = opts.find((o) => o.value === rawValue)
                    columnvalues[`display_${key}`] = matched?.label ?? rawValue
                }
            }

            const isEdit = !!editingSource

            // Calculate next sequence only for new sources
            let sequence: number | undefined
            if (!isEdit) {
                const maxSequence = sourceData.reduce((max, row) => {
                    const seq = Number(row['sequence'])
                    return !isNaN(seq) && seq > max ? seq : max
                }, 0)
                sequence = maxSequence + 1
            }

            const payload: ISaveSourceMasterPayload = {
                sourceuid: isEdit
                    ? String(editingSource['rowid'] ?? editingSource.id)
                    : null,
                templatecombinationuid: templatecombinationid,
                regcode: regcode,
                addedby: user?.email ?? 'System',
                companycode: companycode,
                isfrompartnerconfig: !!partnerKey,
                columnvalues,
                sequence,
            }

            saveSourceMaster(payload)
        },
        [
            editingSource,
            columnDefinitions,
            dynamicOptions,
            sourceData,
            templatecombinationid,
            regcode,
            companycode,
            user,
            saveSourceMaster,
            partnerKey,
        ]
    )

    const onCloseFormModal = useCallback(() => {
        setIsFormModalOpen(false)
        setEditingSource(null)
        reset({})
    }, [reset])

    const onDeleteSource = useCallback((s: ISource) => {
        setDeletingSource(s)
        setIsDeleteModalOpen(true)
    }, [])

    const onConfirmDelete = useCallback(() => {
        if (!deletingSource) return
        deleteSourceMaster({
            sourceuid: String(deletingSource['rowid'] ?? deletingSource.id),
            companycode: companycode,
            deletedby: user?.id ?? user?.email ?? 'System',
        })
    }, [deletingSource, companycode, user, deleteSourceMaster])

    const onMapTemplate = useCallback((s: ISource) => {
        setMappingSource(s)
        setIsTemplateModalOpen(true)
    }, [])

    const [keyRowErrors, setKeyRowErrors] = useState<
        { keyword?: string; comparor?: string }[]
    >([])

    const onGenerateKeys = useCallback(
        (s: ISource) => {
            // Clear stale query cache so previous source's data doesn't bleed in
            queryClient.removeQueries({ queryKey: ['source-temp'] })
            queryClient.removeQueries({ queryKey: ['subsource-dependency'] })
            setGenerateKeysSource(s)
            setKeyRows([{ keyword: '', comparor: '' }])
            setKeyRowErrors([])
            setIsGenerateKeysOpen(true)
        },
        [queryClient]
    )

    const addKeyRow = useCallback(() => {
        setKeyRows((prev) => [...prev, { keyword: '', comparor: '' }])
        setKeyRowErrors((prev) => [...prev, {}])
    }, [])

    const updateKeyRow = useCallback(
        (index: number, field: 'keyword' | 'comparor', value: string) => {
            setKeyRows((prev) =>
                prev.map((row, i) =>
                    i === index ? { ...row, [field]: value } : row
                )
            )
            setKeyRowErrors((prev) =>
                prev.map((err, i) =>
                    i === index ? { ...err, [field]: undefined } : err
                )
            )
        },
        []
    )

    const removeKeyRow = useCallback((index: number) => {
        setKeyRows((prev) => prev.filter((_, i) => i !== index))
        setKeyRowErrors((prev) => prev.filter((_, i) => i !== index))
    }, [])

    const validateKeyRows = useCallback((): boolean => {
        const errors = keyRows.map((row) => ({
            keyword: row.keyword
                ? undefined
                : t('config.source.keywordRequired', 'Keyword is required'),
            comparor: row.comparor
                ? undefined
                : t('config.source.comparorRequired', 'Comparor is required'),
        }))
        setKeyRowErrors(errors)
        return errors.every((e) => !e.keyword && !e.comparor)
    }, [keyRows, t])

    // --- Save subsource dependency mutation ---
    const { saveSubsourceDependency, isPending: isSavingKeys } =
        useSaveSubsourceDependency({
            onSuccess: () => {
                // Update sskeyscount on the source row immediately
                if (generateKeysSource) {
                    setSources((prev) =>
                        prev.map((s) =>
                            s.id === generateKeysSource.id
                                ? { ...s, sskeyscount: keyRows.length }
                                : s
                        )
                    )
                }
                queryClient.invalidateQueries({ queryKey: ['source-temp'] })
                queryClient.invalidateQueries({
                    queryKey: ['subsource-dependency'],
                })
                queryClient.invalidateQueries({
                    queryKey: ['source-master-data'],
                })
                setIsGenerateKeysOpen(false)
                setGenerateKeysSource(null)
                setKeyRows([{ keyword: '', comparor: '' }])
                setKeyRowErrors([])
            },
        })

    const handleSaveKeys = useCallback(() => {
        if (!validateKeyRows() || !generateKeysSourceId) return

        const payload: ISaveSubsourceDependencyPayload = {
            referenceid: generateKeysSourceId,
            appcode: 'DEFAULT',
            dependencies: [
                {
                    sourcesubsourcedependencyid: null,
                    inputorcustom: 'INPUT',
                    dependencykeyword: 'subsourcename',
                    datasource: null,
                    filterorfetch: 'FILTER',
                    datatype: 'String',
                    comparer: 'EQ',
                    ismandatory: true,
                    keywordtype: 'String',
                },
                ...keyRows.map((row) => ({
                    sourcesubsourcedependencyid: null,
                    inputorcustom: 'INPUT',
                    dependencykeyword: row.keyword,
                    datasource: null,
                    filterorfetch: 'FILTER',
                    datatype: 'String',
                    comparer: row.comparor,
                    ismandatory: false,
                    keywordtype: 'String',
                })),
            ],
            addedby: user?.email ?? 'System',
            groupcode: null,
            templatetypecode: null,
        }

        saveSubsourceDependency(payload)
    }, [
        validateKeyRows,
        generateKeysSourceId,
        keyRows,
        user,
        saveSubsourceDependency,
    ])

    // --- Save template assignment mutation ---
    const { saveUpdateTemplateAssignment, isPending: isSavingTemplate } =
        useSaveUpdateTemplateAssignment({
            onSuccess: () => {
                toast.success(
                    t(
                        'config.source.templateMappedSuccess',
                        'Template mapped successfully'
                    )
                )
                setIsTemplateModalOpen(false)
                setMappingSource(null)
            },
        })

    const handleTemplateSave = useCallback(async () => {
        if (!mappingSource) return

        const savePayloads: ISaveUpdateTemplateAssignmentPayload[] = []
        const deletePayloads: IDeleteTemplateAssignmentPayload[] = []

        for (const section of sections) {
            const pendingVal = pendingMap[section.key] || null
            const savedVal = savedMap[section.key] || null
            const savedId = savedIdMap[section.key] || null

            // Template was removed — need to delete
            if (!pendingVal && savedVal && savedId) {
                deletePayloads.push({
                    req: {
                        tablename: 'templateassignment',
                        conditions: `templateid = '${savedId}'`,
                        databasename: 'buysellconfig',
                    },
                    methodname: 'DeleteData',
                })
                continue
            }

            // Template was added or changed — need to save
            if (pendingVal && pendingVal !== savedVal) {
                const cacheData = queryClient.getQueryData([
                    'template-master',
                    section.groupCode,
                    section.templatetypecode ?? null,
                ]) as
                    | { data?: { response?: ITemplateMasterItem[] } }
                    | undefined
                const templates = Array.isArray(cacheData?.data?.response)
                    ? cacheData.data.response.filter(
                          (item: ITemplateMasterItem) => !item.isdeleted
                      )
                    : []
                const template = templates.find(
                    (t: ITemplateMasterItem) => t.templatename === pendingVal
                )
                if (!template) continue

                savePayloads.push({
                    templateid: template.templateuid,
                    companycode,
                    fktemplatetypecode: section.templatetypecode ?? null,
                    fktemplategroupcode: section.groupCode,
                    references: [
                        {
                            referencetype: 'source',
                            referenceid: mappingSourceId,
                        },
                    ],
                })
            }
        }

        if (savePayloads.length === 0 && deletePayloads.length === 0) {
            setIsTemplateModalOpen(false)
            setMappingSource(null)
            return
        }

        try {
            // Execute deletes first
            if (deletePayloads.length > 0) {
                await Promise.all(
                    deletePayloads.map((p) => deleteTemplateAssignment(p))
                )
            }

            // Then execute saves via mutation
            if (savePayloads.length > 0) {
                saveUpdateTemplateAssignment(savePayloads)
                return // mutation onSuccess handles invalidation & closing
            }

            // Only deletes were performed — handle success manually
            queryClient.invalidateQueries({
                queryKey: ['template-assignments'],
            })
            queryClient.invalidateQueries({ queryKey: ['source-master-data'] })
            toast.success(
                t(
                    'config.source.templateMappingUpdated',
                    'Template mapping updated successfully'
                )
            )
            setIsTemplateModalOpen(false)
            setMappingSource(null)
        } catch {
            toast.error(
                t(
                    'config.source.templateAssignmentFailed',
                    'Failed to update template assignment. Please try again.'
                )
            )
        }
    }, [
        t,
        mappingSource,
        mappingSourceId,
        pendingMap,
        savedMap,
        savedIdMap,
        companycode,
        queryClient,
        saveUpdateTemplateAssignment,
        sections,
    ])

    const headerActions = useMemo<ListingAction[]>(
        () => [
            {
                key: 'add-source',
                label: t('config.source.addSource', 'Add Source'),
                icon: <Plus className="w-4 h-4" />,
                onClick: onAddSourceClick,
                variant: 'primary',
                iconOnly: false,
            },
        ],
        [t, onAddSourceClick]
    )

    // --- DraggableTable column definitions ---
    const draggableColumns = useMemo<IDraggableColumn<ISource>[]>(() => {
        const cols: IDraggableColumn<ISource>[] = []

        // Dynamic mandatory columns
        mandatoryColumns.forEach((col) => {
            cols.push({
                key: col.dependencykeyword,
                header: formatColumnHeader(col.dependencykeyword),
                render: (item: ISource) => (
                    <span className="text-xs text-slate-700 font-medium">
                        {getFieldValue(item, col.dependencykeyword)}
                    </span>
                ),
            })
        })

        // Addl. Parameters (expandable — click to show params panel)
        cols.push({
            key: 'params',
            header: t('config.source.addlParameters', 'Addl. Parameters'),
            expandable: true,
            formula: (item: ISource) =>
                additionalColumns.reduce(
                    (n, col) =>
                        n +
                        (item[col.dependencykeyword] &&
                        item[col.dependencykeyword] !== '—'
                            ? 1
                            : 0),
                    0
                ),
            render: (_item: ISource, _idx: number, computedValue?: unknown) => (
                <span>
                    <span className="text-sm font-bold text-primary-700">
                        {String(computedValue ?? 0)}
                    </span>
                    <span className="text-2xs text-slate-400 ml-1 font-medium">
                        {t('config.source.mapped', 'mapped')}
                    </span>
                </span>
            ),
        })

        // Status
        cols.push({
            key: 'status',
            header: t('common.status', 'Status'),
            render: (item: ISource) => <StatusDot s={item.status} />,
        })

        // Sub-Source Keys
        cols.push({
            key: 'sskeys',
            header: t('config.source.subSourceKeys', 'Sub-Source Keys'),
            render: (item: ISource) => (
                <span
                    className="inline-flex items-center gap-1 cursor-pointer"
                    onClick={() => onGenerateKeys(item)}
                >
                    <span className="text-sm font-bold text-amber-600">
                        {String(item?.sskeyscount ?? 0)}
                    </span>
                    <span className="text-2xs text-slate-400 font-medium">
                        {t('config.source.defined', 'defined')}
                    </span>
                </span>
            ),
        })

        // Sub-Sources
        cols.push({
            key: 'subsources',
            header: t('config.source.subSources', 'Sub-Sources'),
            render: (item: ISource) => (
                <span
                    className="inline-flex items-center gap-1 cursor-pointer"
                    onClick={() => onSubSource(item)}
                >
                    <span className="text-sm font-bold text-violet-600">
                        {String(item?.subsourcecount ?? 0)}
                    </span>
                    <span className="text-2xs text-slate-400 font-medium">
                        {t('config.source.configured', 'configured')}
                    </span>
                </span>
            ),
        })

        // Template
        cols.push({
            key: 'hierarchy',
            header: t('config.source.template', 'Template'),
            render: (item: ISource) => (
                <span
                    className="inline-flex items-center gap-1 cursor-pointer"
                    onClick={() => onMapTemplate(item)}
                >
                    <span className="text-sm font-bold text-primary-600">
                        {String(item?.templatecount ?? 0)}
                    </span>
                    <span className="text-2xs text-slate-400 font-medium">
                        {t('config.source.mapped', 'mapped')}
                    </span>
                </span>
            ),
        })

        // Actions
        cols.push({
            key: 'actions',
            header: t('common.actions', 'Actions'),
            cellType: 'actions',
            align: 'center',
            width: '7rem',
            render: (item: ISource) => (
                <ActBtns
                    onEdit={() => onEditSource(item)}
                    onSubSource={() => onSubSource(item)}
                    onGenerateKeys={() => onGenerateKeys(item)}
                    onMap={() => onMapTemplate(item)}
                    onDelete={() => onDeleteSource(item)}
                />
            ),
        })

        return cols
    }, [
        mandatoryColumns,
        additionalColumns,
        t,
        onEditSource,
        onDeleteSource,
        onGenerateKeys,
        onMapTemplate,
        onSubSource,
    ])

    // --- Render expanded row panel based on which column was clicked ---
    const renderExpandedRow = useCallback(
        (item: ISource, _index: number, columnKey: string): React.ReactNode => {
            if (columnKey !== 'params') return null
            return (
                <div
                    className={clsx(
                        'animate-slide-down border-l-4 border-l-primary-600'
                    )}
                >
                    <SourceParamsPanel
                        source={item}
                        additionalColumns={additionalColumns}
                    />
                </div>
            )
        },
        [additionalColumns]
    )

    return {
        t,
        searchQuery,
        setSearchQuery,
        sources,
        searchKeys,
        headerActions,
        onReorder,
        isFormModalOpen,
        editingSource,
        onSaveSource,
        onCloseFormModal,
        isDeleteModalOpen,
        setIsDeleteModalOpen,
        deletingSource,
        onConfirmDelete,
        isDeleting,
        isTemplateModalOpen,
        setIsTemplateModalOpen,
        mappingSource,
        companycode,
        pendingMap,
        activatedSections,
        searchMap,
        editingSections,
        savedMap,
        hasChanged,
        mappedCount,
        isLoadingAssignments,
        activateSection,
        handleDropdownSelect,
        handleStartEdit,
        handleSearch,
        handleTemplateSave,
        isSavingTemplate,
        isGenerateKeysOpen,
        setIsGenerateKeysOpen,
        generateKeysSource,
        keyRows,
        keyRowErrors,
        addKeyRow,
        updateKeyRow,
        removeKeyRow,
        validateKeyRows,
        handleSaveKeys,
        isSavingKeys,
        sourceTempResponse,
        savedDependencies,
        isLoadingSavedKeys,
        sourceTempCombinationId,
        isLoadingSourceTemp,
        comparorOptions,
        isLoadingComparor,
        mandatoryColumns,
        additionalColumns,
        register,
        handleSubmit,
        setValue,
        watch,
        errors,
        dynamicOptions,
        isSaving,
        draggableColumns,
        renderExpandedRow,
        keywordOptions,
        isLoadingSources,
        isLoadingDynamicColumns,
        hasNoDynamicColumns,
        sections,
    }
}
