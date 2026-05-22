import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Link2 } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, getUser } from '@/store/authStore'
import type { IDraggableColumn } from '@/components/ui/DraggableTable'
import { toast } from '@/utils/toast'

import {
    formatColumnHeader,
    formatName,
    TEMPLATE_SECTIONS,
    STP_TEMPLATE_SECTIONS,
} from '../Source/useSourceConfig'
import {
    deleteTemplateAssignment,
    fetchFieldValueCodeMasters,
    saveSubsourceMaster,
    saveTemplateAssignment,
    useGetSourceTemp,
    useGetSubsourceDependency,
    useGetTemplateAssignments,
} from '../../services/Source/sourceService'
import {
    deleteSubSource,
    useGetSubSourceList,
} from '../../services/SubSource/subSourceService'
import type {
    IDeleteTemplateAssignmentPayload,
    IInputDataSource,
    ISaveUpdateTemplateAssignmentPayload,
    ISource,
    ISourceColumnDefinition,
    ISubSource,
    ITemplateAssignmentItem,
    ITemplateMasterItem,
    TSourceRowData,
} from '../../types/Source/source.types'
import type { ISubSourceKey } from '../../types/SubSource/subSource.types'

/** Case-insensitive field lookup for dynamic row data */
const getFieldValue = (row: ISubSource, keyword: string): string => {
    const direct = (row as Record<string, unknown>)[keyword]
    if (direct != null && direct !== '') return String(direct)
    const lower = keyword.toLowerCase()
    const key = Object.keys(row).find((k) => k.toLowerCase() === lower)
    return key &&
        (row as Record<string, unknown>)[key] != null &&
        (row as Record<string, unknown>)[key] !== ''
        ? String((row as Record<string, unknown>)[key])
        : '—'
}

export const useSubSource = (isSTP = false) => {
    const { t } = useTranslation()
    const sections = isSTP ? STP_TEMPLATE_SECTIONS : TEMPLATE_SECTIONS
    const [isSaving, setIsSaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    // ─── View / Edit / Delete modal state ───────────────────────────────────
    const [viewingSubSource, setViewingSubSource] = useState<ISubSource | null>(
        null
    )
    const [editingSubSource, setEditingSubSource] = useState<ISubSource | null>(
        null
    )
    const [deletingSubSource, setDeletingSubSource] =
        useState<ISubSource | null>(null)

    const queryClient = useQueryClient()
    const { sourceId } = useParams<{ sourceId: string }>()
    const location = useLocation()
    const source = (location?.state as { source?: ISource } | null)?.source
    const { regcode, companycode } = getSelectedConfig() ?? {}
    const user = getUser()

    const sourceName = source?.sourceName
        ? formatName(source?.sourceName)
        : (sourceId ?? '')

    const { overrideCurrentTitle } = useNavigationBreadcrumb()
    useEffect(() => {
        if (sourceName) overrideCurrentTitle(sourceName)
    }, [sourceName, overrideCurrentTitle])

    // ─── Fetch sourcetempcombinationid ─────────────────────────────────────
    const { data: sourceTempData } = useGetSourceTemp(
        sourceId ?? '',
        companycode
    )
    const sourcetempcombinationid: string | null =
        sourceTempData?.data?.response?.sourcetempcombinationid ?? null

    // ─── Fetch subsource dependency column definitions ─────────────────────
    const { data: dependencyData } = useGetSubsourceDependency(
        sourcetempcombinationid,
        companycode
    )

    // Column definitions sorted by priority
    const columnDefinitions: ISourceColumnDefinition[] = useMemo(() => {
        const response = dependencyData?.data?.response
        const raw = response?.listdepkeywords ?? response
        if (!Array.isArray(raw)) return []
        // Filter out the hidden subsourcename dependency
        return [...raw]
            .filter(
                (dep: ISourceColumnDefinition) =>
                    dep?.dependencykeyword !== 'subsourcename'
            )
            .sort(
                (a, b) =>
                    (Number(a?.priorityseq) || 0) -
                    (Number(b?.priorityseq) || 0)
            )
    }, [dependencyData])

    // ─── Fetch sub-sources from API ───────────────────────────────────────────
    const {
        data: subSourceData,
        isLoading,
        isError,
    } = useGetSubSourceList(sourceId, companycode)

    // ─── Table state ──────────────────────────────────────────────────────────
    const [searchQuery, setSearchQuery] = useState('')
    const [subSources, setSubSources] = useState<ISubSource[]>([])

    // Map API rowsdata to ISubSource[]
    useEffect(() => {
        const rows: TSourceRowData[] =
            subSourceData?.data?.response?.rowsdata ?? []
        if (!Array.isArray(rows)) return

        const mapped: ISubSource[] =
            rows?.map((row, idx) => {
                const r = (row as Record<string, unknown>) ?? {}
                return {
                    ...r,
                    id: String(r?.subsourceuid ?? `ss${idx}`),
                    name: String(r?.subsourcename ?? r?.name ?? ''),
                    channel: String(r?.channel ?? ''),
                    partner: String(r?.partner ?? ''),
                    region: String(r?.region ?? ''),
                    templateName: r?.templatename
                        ? String(r?.templatename)
                        : null,
                    status: (r?.status as 'active' | 'inactive') ?? 'active',
                    seq: Number(r?.sequence ?? idx + 1),
                }
            }) ?? []
        setSubSources(mapped)
    }, [subSourceData])

    // ─── Build dynamic table columns ──────────────────────────────────────────
    const dynamicColumns = useMemo<IDraggableColumn<ISubSource>[]>(() => {
        const cols: IDraggableColumn<ISubSource>[] = []

        // Static first column: Sub-Source Name
        cols.push({
            key: 'name',
            header: t('config.source.subSourceName', 'Sub-Source Name'),
            render: (subSource: ISubSource) => (
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {formatName(subSource?.name)}
                </span>
            ),
        })

        // Dynamic columns from subsource dependency definitions
        columnDefinitions?.forEach((col) => {
            cols.push({
                key: col?.dependencykeyword,
                header: formatColumnHeader(col?.dependencykeyword),
                expandable: true,
                render: (subSource: ISubSource) => {
                    const raw = getFieldValue(subSource, col?.dependencykeyword)
                    const items = raw
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)

                    if (items.length <= 3) {
                        return (
                            <span className="text-xs text-slate-700 dark:text-slate-200 font-medium">
                                {raw || '\u2014'}
                            </span>
                        )
                    }

                    const visible = items.slice(0, 3)
                    const remaining = items.length - 3
                    return (
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {visible.map((item, idx) => (
                                <span
                                    key={`${item}_${idx}`}
                                    className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                                >
                                    {item}
                                </span>
                            ))}
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-medium bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400 cursor-pointer">
                                +{remaining}
                                <ChevronDown className="w-3 h-3" />
                            </span>
                        </div>
                    )
                },
            })
        })

        return cols
    }, [columnDefinitions, t])

    // Expanded row renderer for columns with many values
    const renderExpandedRow = useCallback(
        (subSource: ISubSource, _index: number, columnKey: string) => {
            const raw = getFieldValue(subSource, columnKey)
            const items = raw
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)

            return (
                <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10 p-3">
                    <div className="flex items-center gap-2 mb-2.5">
                        <Link2 className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                        <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wider">
                            {formatColumnHeader(columnKey)} ({items.length})
                        </span>
                    </div>
                    {items.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 max-h-60 overflow-y-auto">
                            {items.map((item, idx) => (
                                <span
                                    key={`${item}_${idx}`}
                                    className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-white dark:bg-slate-800 border border-blue-100 dark:border-blue-900/40 text-slate-700 dark:text-slate-200"
                                >
                                    {item}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                            {t('common.noData', 'No data')}
                        </span>
                    )}
                </div>
            )
        },
        [t]
    )

    // Dynamic search keys from column definitions
    const searchKeys = useMemo<string[]>(() => {
        const keys = ['name']
        columnDefinitions?.forEach((col) => {
            keys.push(col?.dependencykeyword)
        })
        return keys
    }, [columnDefinitions])

    // ─── Add Sub-Source panel state ───────────────────────────────────────────
    const [isAddPanelOpen, setIsAddPanelOpen] = useState(false)
    const [subSourceName, setSubSourceName] = useState('')
    const [keyValues, setKeyValues] = useState<Record<string, string>>({})
    const [currentStep, setCurrentStep] = useState('name-keys')

    // ─── Dynamic dropdown options for List-type keys ────────────────────────
    const [dynamicKeyOptions, setDynamicKeyOptions] = useState<
        Record<string, { value: string; label: string }[]>
    >({})
    const hasFetchedOptionsRef = useRef(false)

    // Fetch dropdown options when columnDefinitions are available
    useEffect(() => {
        if (!columnDefinitions?.length || hasFetchedOptionsRef.current) return
        hasFetchedOptionsRef.current = true

        const fetchOptions = async () => {
            for (const col of columnDefinitions) {
                if (col?.keywordtype !== 'List' || !col?.inputdatasource)
                    continue
                try {
                    const raw = JSON.parse(col.inputdatasource)
                    const parsed: IInputDataSource[] = Array.isArray(raw)
                        ? raw
                        : [raw]
                    const validParsed = parsed.filter(
                        (item) => item.fieldvaluecode
                    )
                    if (validParsed.length === 0) continue

                    const codes = validParsed.map((item) => item.fieldvaluecode)
                    const codeField = validParsed[0].code
                    const displayField = validParsed[0].display

                    const response = await fetchFieldValueCodeMasters({
                        fieldvaluecode: codes.map((code) => ({
                            fieldvaluecode: code,
                        })),
                        param: { companycode, productid: 0 },
                    })
                    const fieldResponse =
                        response?.data?.response?.fieldvaluecoderesponse?.[0]
                    const validOptions: Record<string, unknown>[] =
                        fieldResponse?.validoptions ?? []

                    setDynamicKeyOptions((prev) => ({
                        ...prev,
                        [col.dependencykeyword]: validOptions.map((item) => ({
                            value: String(item[codeField] ?? ''),
                            label: String(item[displayField] ?? ''),
                        })),
                    }))
                } catch {
                    // Silently skip — key will render as text input
                }
            }
        }
        fetchOptions()
    }, [columnDefinitions, companycode])

    // Reset fetched flag when sourceId changes
    useEffect(() => {
        hasFetchedOptionsRef.current = false
        setDynamicKeyOptions({})
    }, [sourceId])

    // Derive keys for add panel from column definitions + dynamic options
    const keys: ISubSourceKey[] = useMemo(() => {
        return (
            columnDefinitions?.map((col) => ({
                keyword: col?.dependencykeyword,
                comparor: col?.comparer || 'Equal',
                label: formatColumnHeader(col?.dependencykeyword),
                options: dynamicKeyOptions[col?.dependencykeyword],
            })) ?? []
        )
    }, [columnDefinitions, dynamicKeyOptions])

    const handleOpenAddPanel = useCallback(() => {
        setSubSourceName('')
        setKeyValues({})
        setCurrentStep('name-keys')
        setIsAddPanelOpen(true)
    }, [])

    const handleCloseAddPanel = useCallback(() => {
        setIsAddPanelOpen(false)
        setSubSourceName('')
        setKeyValues({})
        setCurrentStep('name-keys')
    }, [])

    const handleKeyValueChange = useCallback(
        (keyword: string, value: string) => {
            setKeyValues((prev) => ({ ...prev, [keyword]: value }))
        },
        []
    )

    const handleStepChange = useCallback((stepId: string) => {
        setCurrentStep(stepId)
    }, [])

    const handleCreateSubSource = useCallback(
        async (
            checkedSections: Set<string>,
            templateMap: Record<string, string>
        ) => {
            if (!sourcetempcombinationid || !subSourceName.trim()) {
                toast.error(
                    t(
                        'config.source.subSourceNameRequired',
                        'Sub-source name is required'
                    )
                )
                return
            }

            setIsSaving(true)
            try {
                // 1. Build columnvalues from keyValues + subsourcename
                const columnvalues: Record<string, string> = {
                    subsourcename: subSourceName.trim(),
                }
                for (const key of keys) {
                    const val = keyValues[key.keyword]
                    if (val) columnvalues[key.keyword] = val
                }

                // 2. Save sub-source master and get the subsourceuid from response
                const saveResponse = await saveSubsourceMaster({
                    subsourceuid: null,
                    sourcetempcombinationuid: sourcetempcombinationid,
                    regcode: regcode ?? '',
                    companycode: companycode ?? '',
                    addedby: user?.email ?? 'System',
                    columnvalues,
                })

                const subsourceuid: string | undefined =
                    saveResponse?.data?.response?.subsourceuid

                // 3. Save template assignments for checked sections
                const templatePayloads: ISaveUpdateTemplateAssignmentPayload[] =
                    []
                for (const section of sections) {
                    if (!checkedSections.has(section.key)) continue
                    const templateName = templateMap[section.key]
                    if (!templateName) continue

                    // Look up templateuid from React Query cache
                    const cacheData = queryClient.getQueryData([
                        'template-master',
                        section?.groupCode,
                        section?.templatetypecode ?? null,
                    ]) as
                        | {
                              data?: { response?: ITemplateMasterItem[] }
                          }
                        | undefined
                    const templates = Array.isArray(cacheData?.data?.response)
                        ? cacheData.data.response.filter(
                              (item: ITemplateMasterItem) => !item.isdeleted
                          )
                        : []
                    const template = templates.find(
                        (tmpl: ITemplateMasterItem) =>
                            tmpl.templatename === templateName
                    )
                    if (!template) continue

                    templatePayloads.push({
                        templateid: template.templateuid,
                        companycode: companycode ?? '',
                        fktemplatetypecode: section?.templatetypecode ?? null,
                        fktemplategroupcode: section?.groupCode,
                        references: [
                            {
                                referencetype: 'subsource',
                                referenceid: subsourceuid ?? '',
                            },
                        ],
                    })
                }

                if (templatePayloads.length > 0) {
                    await Promise.all(
                        templatePayloads.map(saveTemplateAssignment)
                    )
                }

                toast.success(
                    t(
                        'config.source.subSourceCreated',
                        'Sub-source created successfully'
                    )
                )
                queryClient.invalidateQueries({
                    queryKey: ['sub-source-list'],
                })
                queryClient.removeQueries({
                    queryKey: ['source-master-data'],
                })
                handleCloseAddPanel()
            } catch (error: unknown) {
                const err = error as {
                    response?: {
                        data?: { statusMsg?: string; message?: string }
                    }
                    message?: string
                }
                toast.error(
                    err?.response?.data?.statusMsg ||
                        err?.response?.data?.message ||
                        err?.message ||
                        'Failed to create sub-source'
                )
            } finally {
                setIsSaving(false)
            }
        },
        [
            sourcetempcombinationid,
            subSourceName,
            keys,
            keyValues,
            regcode,
            companycode,
            user,
            queryClient,
            t,
            handleCloseAddPanel,
        ]
    )

    const handleNext = useCallback(
        (
            checkedSections?: Set<string>,
            templateMap?: Record<string, string>
        ) => {
            if (currentStep === 'name-keys') {
                setCurrentStep('sections-templates')
            } else {
                handleCreateSubSource(
                    checkedSections ?? new Set(),
                    templateMap ?? {}
                )
            }
        },
        [currentStep, handleCreateSubSource]
    )

    // ─── View / Edit / Delete handlers ────────────────────────────────────────
    const handleView = useCallback((subSource: ISubSource) => {
        setViewingSubSource(subSource)
    }, [])

    const handleCloseView = useCallback(() => {
        setViewingSubSource(null)
    }, [])

    // Derive key values for the view modal from the selected sub-source row
    const viewKeyValues = useMemo(() => {
        if (!viewingSubSource || !columnDefinitions?.length) return []
        return columnDefinitions.map((col) => ({
            keyword: formatColumnHeader(col.dependencykeyword),
            values: [getFieldValue(viewingSubSource, col.dependencykeyword)],
        }))
    }, [viewingSubSource, columnDefinitions])

    // ─── Fetch template assignments for the viewing sub-source ──────────────
    const viewingSubSourceId = viewingSubSource?.id ?? ''
    const isViewModalOpen = !!viewingSubSource
    const viewAssignmentPayloadBase = {
        companycode: companycode ?? '',
        templateids: [] as string[],
    }

    // Always call 5 hooks (max sections) — unused slots disabled via enabled flag
    const viewJourneyOrStpQuery = useGetTemplateAssignments(
        {
            ...viewAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: viewingSubSourceId,
                templatetypecode: sections[0]?.templatetypecode ?? null,
                templategroupcode: sections[0]?.groupCode ?? '',
            },
        },
        isViewModalOpen && !!viewingSubSourceId && !!sections[0]
    )
    const viewProdAccessOrMedicalQuery = useGetTemplateAssignments(
        {
            ...viewAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: viewingSubSourceId,
                templatetypecode: sections[1]?.templatetypecode ?? null,
                templategroupcode: sections[1]?.groupCode ?? '',
            },
        },
        isViewModalOpen && !!viewingSubSourceId && !!sections[1]
    )
    const viewProdConfigQuery = useGetTemplateAssignments(
        {
            ...viewAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: viewingSubSourceId,
                templatetypecode: sections[2]?.templatetypecode ?? null,
                templategroupcode: sections[2]?.groupCode ?? '',
            },
        },
        isViewModalOpen && !!viewingSubSourceId && !!sections[2]
    )
    const viewProposalQuery = useGetTemplateAssignments(
        {
            ...viewAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: viewingSubSourceId,
                templatetypecode: sections[3]?.templatetypecode ?? null,
                templategroupcode: sections[3]?.groupCode ?? '',
            },
        },
        isViewModalOpen && !!viewingSubSourceId && !!sections[3]
    )
    const viewContentQuery = useGetTemplateAssignments(
        {
            ...viewAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: viewingSubSourceId,
                templatetypecode: sections[4]?.templatetypecode ?? null,
                templategroupcode: sections[4]?.groupCode ?? '',
            },
        },
        isViewModalOpen && !!viewingSubSourceId && !!sections[4]
    )

    const viewSectionQueries = useMemo(
        () => [
            viewJourneyOrStpQuery,
            viewProdAccessOrMedicalQuery,
            viewProdConfigQuery,
            viewProposalQuery,
            viewContentQuery,
        ],
        [
            viewJourneyOrStpQuery,
            viewProdAccessOrMedicalQuery,
            viewProdConfigQuery,
            viewProposalQuery,
            viewContentQuery,
        ]
    )

    // Derive templateMap from assignment query results
    const viewTemplateMap = useMemo(() => {
        const map: Record<string, string | null> = {}
        sections.forEach((section, idx) => {
            const items: ITemplateAssignmentItem[] =
                viewSectionQueries[idx]?.data?.data?.response ?? []
            map[section.key] =
                Array.isArray(items) && items.length > 0
                    ? items[0].templatename
                    : null
        })
        return map
    }, [viewSectionQueries, sections])

    const handleEdit = useCallback((subSource: ISubSource) => {
        setEditingSubSource(subSource)
    }, [])

    const handleCloseEdit = useCallback(() => {
        setEditingSubSource(null)
    }, [])

    // ─── Fetch template assignments for the editing sub-source ──────────────
    const editingSubSourceId = editingSubSource?.id ?? ''
    const isEditModalOpen = !!editingSubSource
    const editAssignmentPayloadBase = {
        companycode: companycode ?? '',
        templateids: [] as string[],
    }

    // Always call 5 hooks (max sections) — disable unused ones via enabled flag
    const editJourneyOrStpQuery = useGetTemplateAssignments(
        {
            ...editAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: editingSubSourceId,
                templatetypecode: sections[0]?.templatetypecode ?? null,
                templategroupcode: sections[0]?.groupCode ?? '',
            },
        },
        isEditModalOpen && !!editingSubSourceId && !!sections[0]
    )
    const editProdAccessOrMedicalQuery = useGetTemplateAssignments(
        {
            ...editAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: editingSubSourceId,
                templatetypecode: sections[1]?.templatetypecode ?? null,
                templategroupcode: sections[1]?.groupCode ?? '',
            },
        },
        isEditModalOpen && !!editingSubSourceId && !!sections[1]
    )
    const editProdConfigQuery = useGetTemplateAssignments(
        {
            ...editAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: editingSubSourceId,
                templatetypecode: sections[2]?.templatetypecode ?? null,
                templategroupcode: sections[2]?.groupCode ?? '',
            },
        },
        isEditModalOpen && !!editingSubSourceId && !!sections[2]
    )
    const editProposalQuery = useGetTemplateAssignments(
        {
            ...editAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: editingSubSourceId,
                templatetypecode: sections[3]?.templatetypecode ?? null,
                templategroupcode: sections[3]?.groupCode ?? '',
            },
        },
        isEditModalOpen && !!editingSubSourceId && !!sections[3]
    )
    const editContentQuery = useGetTemplateAssignments(
        {
            ...editAssignmentPayloadBase,
            filterparam: {
                referencetype: 'subsource',
                referenceid: editingSubSourceId,
                templatetypecode: sections[4]?.templatetypecode ?? null,
                templategroupcode: sections[4]?.groupCode ?? '',
            },
        },
        isEditModalOpen && !!editingSubSourceId && !!sections[4]
    )

    const editSectionQueries = useMemo(
        () => [
            editJourneyOrStpQuery,
            editProdAccessOrMedicalQuery,
            editProdConfigQuery,
            editProposalQuery,
            editContentQuery,
        ],
        [
            editJourneyOrStpQuery,
            editProdAccessOrMedicalQuery,
            editProdConfigQuery,
            editProposalQuery,
            editContentQuery,
        ]
    )

    // Derive existing template map for the edit modal
    const editTemplateMap = useMemo(() => {
        const map: Record<string, string | null> = {}
        sections.forEach((section, idx) => {
            const items: ITemplateAssignmentItem[] =
                editSectionQueries[idx]?.data?.data?.response ?? []
            map[section.key] =
                Array.isArray(items) && items.length > 0
                    ? items[0].templatename
                    : null
        })
        return map
    }, [editSectionQueries, sections])

    // Derive existing template assignment ID map (fktemplateid) for deletes
    const editTemplateIdMap = useMemo(() => {
        const map: Record<string, string | null> = {}
        sections.forEach((section, idx) => {
            const items: ITemplateAssignmentItem[] =
                editSectionQueries[idx]?.data?.data?.response ?? []
            map[section.key] =
                Array.isArray(items) && items.length > 0
                    ? items[0]?.fktemplateid
                    : null
        })
        return map
    }, [editSectionQueries, sections])

    const handleEditSave = useCallback(
        async (data: {
            name: string
            keyValues: Record<string, string>
            sections: Record<
                string,
                { enabled: boolean; template: string | null }
            >
        }) => {
            if (!editingSubSource || !sourcetempcombinationid) return

            setIsSaving(true)
            try {
                const columnvalues: Record<string, string> = {
                    subsourcename: data.name.trim(),
                }
                // Use edited key values from the form
                for (const [keyword, val] of Object.entries(data.keyValues)) {
                    if (val) columnvalues[keyword] = val
                }

                // 1. Save sub-source master
                await saveSubsourceMaster({
                    subsourceuid: editingSubSource.id,
                    sourcetempcombinationuid: sourcetempcombinationid,
                    regcode: regcode ?? '',
                    companycode: companycode ?? '',
                    addedby: user?.email ?? 'System',
                    columnvalues,
                })

                // 2. Save/delete template assignments based on section state
                const templatePayloads: ISaveUpdateTemplateAssignmentPayload[] =
                    []
                const deletePayloads: IDeleteTemplateAssignmentPayload[] = []

                for (const section of sections) {
                    const sectionData = data.sections[section.key]
                    const savedId = editTemplateIdMap[section.key]

                    // Unchecked but had a saved assignment — delete it
                    if (!sectionData?.enabled && savedId) {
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

                    if (!sectionData?.enabled || !sectionData?.template)
                        continue

                    // Skip if template hasn't changed
                    if (sectionData.template === editTemplateMap[section.key])
                        continue

                    // Look up templateuid from React Query cache
                    const cacheData = queryClient.getQueryData([
                        'template-master',
                        section.groupCode,
                        section.templatetypecode ?? null,
                    ]) as
                        | {
                              data?: { response?: ITemplateMasterItem[] }
                          }
                        | undefined
                    const templates = Array.isArray(cacheData?.data?.response)
                        ? cacheData.data.response.filter(
                              (item: ITemplateMasterItem) => !item.isdeleted
                          )
                        : []
                    const template = templates.find(
                        (tmpl: ITemplateMasterItem) =>
                            tmpl.templatename === sectionData.template
                    )
                    if (!template) continue

                    templatePayloads.push({
                        templateid: template.templateuid,
                        companycode: companycode ?? '',
                        fktemplatetypecode: section?.templatetypecode ?? null,
                        fktemplategroupcode: section?.groupCode,
                        references: [
                            {
                                referencetype: 'subsource',
                                referenceid: editingSubSource.id,
                            },
                        ],
                    })
                }

                if (deletePayloads.length > 0) {
                    await Promise.all(
                        deletePayloads.map((p) => deleteTemplateAssignment(p))
                    )
                }
                if (templatePayloads.length > 0) {
                    await Promise.all(
                        templatePayloads.map(saveTemplateAssignment)
                    )
                }

                toast.success(
                    t(
                        'config.source.subSourceUpdated',
                        'Sub-source updated successfully'
                    )
                )
                queryClient.invalidateQueries({
                    queryKey: ['sub-source-list'],
                })
                queryClient.invalidateQueries({
                    queryKey: ['template-assignments'],
                })
                queryClient.removeQueries({
                    queryKey: ['source-master-data'],
                })
                handleCloseEdit()
            } catch (error: unknown) {
                const err = error as {
                    response?: {
                        data?: { statusMsg?: string; message?: string }
                    }
                    message?: string
                }
                toast.error(
                    err?.response?.data?.statusMsg ||
                        err?.response?.data?.message ||
                        err?.message ||
                        'Failed to update sub-source'
                )
            } finally {
                setIsSaving(false)
            }
        },
        [
            editingSubSource,
            sourcetempcombinationid,
            regcode,
            companycode,
            user,
            queryClient,
            t,
            handleCloseEdit,
            editTemplateIdMap,
            editTemplateMap,
            sections,
        ]
    )

    const handleDelete = useCallback((subSource: ISubSource) => {
        setDeletingSubSource(subSource)
    }, [])

    const handleCloseDelete = useCallback(() => {
        setDeletingSubSource(null)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingSubSource) return

        setIsDeleting(true)
        try {
            const subsourceuid = String(
                (deletingSubSource as Record<string, unknown>)[
                    'subsourceuid'
                ] ?? deletingSubSource.id
            )
            await deleteSubSource(subsourceuid)
            toast.success(
                t(
                    'config.source.subSourceDeleted',
                    'Sub-source deleted successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['sub-source-list'],
            })
            queryClient.removeQueries({
                queryKey: ['source-master-data'],
            })
            handleCloseDelete()
        } catch (error: unknown) {
            const err = error as {
                response?: {
                    data?: { statusMsg?: string; message?: string }
                }
                message?: string
            }
            toast.error(
                err?.response?.data?.statusMsg ||
                    err?.response?.data?.message ||
                    err?.message ||
                    'Failed to delete sub-source'
            )
        } finally {
            setIsDeleting(false)
        }
    }, [deletingSubSource, queryClient, t, handleCloseDelete])

    // Reorder handler
    const onReorder = useCallback((reorderedItems: ISubSource[]) => {
        setSubSources(reorderedItems)
    }, [])

    return {
        t,
        sourceId,
        sourceName,
        searchQuery,
        setSearchQuery,
        subSources,
        isLoading,
        isError,
        dynamicColumns,
        renderExpandedRow,
        searchKeys,
        onReorder,
        // Add panel
        isAddPanelOpen,
        handleOpenAddPanel,
        handleCloseAddPanel,
        subSourceName,
        setSubSourceName,
        keys,
        keyValues,
        handleKeyValueChange,
        companycode,
        isSaving,
        currentStep,
        handleStepChange,
        handleNext,
        sections,
        // View / Edit / Delete
        viewingSubSource,
        viewKeyValues,
        viewTemplateMap,
        handleView,
        handleCloseView,
        editingSubSource,
        editTemplateMap,
        handleEdit,
        handleCloseEdit,
        handleEditSave,
        deletingSubSource,
        handleDelete,
        handleCloseDelete,
        handleConfirmDelete,
        isDeleting,
    }
}
