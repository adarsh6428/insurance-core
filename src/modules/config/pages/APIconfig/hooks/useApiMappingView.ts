import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { useParams, useLocation } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { useAuthStore, getUser } from '@/store/authStore'
import {
    useApiMappingData,
    useSuggestedKeys,
    useApiConfigMasters,
} from '../../../hooks'
import {
    createEmptyRow,
    createEmptyBodyRow,
    createEmptyPropertyRow,
    KEY_VALUE_OPTIONS_FALLBACK,
    isPersistedId,
} from '../constants/apiMappingDefaults'
import { toast } from '@/utils/toast'
import {
    saveApiMappingData,
    deleteApiMappingRow,
    downloadMappingFile,
} from '../../../services/APIconfig/ApiConfigService'
import { logger } from '@/utils/logger'
import type {
    ApiMappingRow,
    MapPropertyRow,
    ApiMappingRouteState,
    ApiMappingSaveRequestItem,
    MappingType,
} from '../../../types/apiConfig/apiConfig.types'

// ============================================================================
// Upload Parsers (Output tab)
// ============================================================================

/** Parse a boolean from CSV/Excel cell value (handles TRUE/true/1/false/FALSE/0) */
function parseBool(value: string | undefined, fallback: boolean): boolean {
    if (value === undefined || value === '') return fallback
    const lower = value.toLowerCase().trim()
    return lower === 'true' || lower === '1' || lower === 'yes'
}

/** Map a header-keyed record to an ApiMappingRow */
function recordToOutputRow(
    rec: Record<string, string>,
    seq: number
): ApiMappingRow {
    return {
        id: crypto.randomUUID(),
        keyname: rec['Key Name'] || rec['keyname'] || '',
        keyvalue: rec['Key Value'] || rec['keyvalue'] || '',
        keydatatype: rec['Key Data Type'] || rec['keydatatype'] || 'String',
        condition: rec['Condition'] || rec['condition'] || '',
        isapplicable: parseBool(
            rec['Is Applicable'] ?? rec['isapplicable'],
            true
        ),
        skipsaving: parseBool(rec['Skip Saving'] ?? rec['skipsaving'], false),
        sequenceno: seq,
    }
}

function parseCsvToOutputRows(text: string): ApiMappingRow[] {
    const lines = text.split(/\r?\n/).filter((l) => l.trim())
    if (lines.length < 2) return []

    const headers = lines[0]
        .split(',')
        .map((h) => h.trim().replace(/^["']|["']$/g, ''))

    const rows: ApiMappingRow[] = []
    for (let i = 1; i < lines.length; i++) {
        const cells = lines[i]
            .split(',')
            .map((c) => c.trim().replace(/^["']|["']$/g, ''))
        const rec: Record<string, string> = {}
        headers.forEach((h, idx) => {
            rec[h] = cells[idx] || ''
        })
        rows.push(recordToOutputRow(rec, rows.length + 1))
    }
    return rows
}

async function parseExcelToOutputRows(file: File): Promise<ApiMappingRow[]> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const buffer = await file.arrayBuffer()
    await workbook.xlsx.load(buffer)

    const worksheet = workbook.worksheets[0]
    if (!worksheet) throw new Error('No worksheet found in the file')

    // Read headers from first row
    const headers: string[] = []
    const headerRow = worksheet.getRow(1)
    headerRow.eachCell((cell: { value: unknown }, colNumber: number) => {
        headers[colNumber] = String(cell.value ?? '').trim()
    })

    const rows: ApiMappingRow[] = []
    worksheet.eachRow(
        (row: {
            getCell: (col: number) => { value: unknown }
            number: number
        }) => {
            if (row.number === 1) return // skip header
            const rec: Record<string, string> = {}
            headers.forEach((h, colNumber) => {
                if (h)
                    rec[h] = String(row.getCell(colNumber).value ?? '').trim()
            })
            // Only add if at least keyname or keyvalue present
            if (
                rec['Key Name'] ||
                rec['keyname'] ||
                rec['Key Value'] ||
                rec['keyvalue']
            ) {
                rows.push(recordToOutputRow(rec, rows.length + 1))
            }
        }
    )
    return rows
}

export function useApiMappingView() {
    const { t } = useTranslation()
    const { apiName } = useParams<{ apiName: string }>()
    const location = useLocation()
    const { overrideCurrentTitle } = useNavigationBreadcrumb()
    const selectedConfig = useAuthStore((s) => s.selectedConfig)
    const [activeTab, setActiveTab] = useState('header')
    const [bodySubTab, setBodySubTab] = useState('map-list')

    // ============================================================================
    // Route State
    // ============================================================================

    const routeState = location.state as ApiMappingRouteState | undefined
    const apicode = routeState?.apicode || apiName || ''
    const jsonuploadid = routeState?.jsonuploadid || ''
    const companycode = selectedConfig?.companycode
    const productcode = routeState?.productcode || ''
    const apiDisplayName = routeState?.apiname || apiName || ''

    useEffect(() => {
        overrideCurrentTitle(t('config.apiConfig.mapping.title', 'Mapping'))
    }, [overrideCurrentTitle, t])

    // ============================================================================
    // Dropdown Options (masters + suggested keys)
    // ============================================================================

    const { data: masters } = useApiConfigMasters()

    const {
        dataTypeOptions,
        replaceTypeOptions,
        jsonTypeOptions,
        appendTypeOptions,
    } = useMemo(() => {
        const findMaster = (code: string) =>
            masters?.find((m) => m.mastertypecode === code)?.validoptions || []

        const dataTypeRaw = findMaster('KEYWORDTYPEAPICONFIG')
        const replaceTypeRaw = findMaster('APIREPLACETYPE')
        const jsonTypeRaw = findMaster('APIJSONTYPE')
        const appendTypeRaw = findMaster('APIAPPENDTYPE')

        const toCodeDisplay = (o: { code: string; display: string }) => ({
            value: String(o.code || ''),
            label: String(o.display || ''),
        })

        return {
            dataTypeOptions: dataTypeRaw.map(toCodeDisplay),
            jsonTypeOptions: jsonTypeRaw.map(toCodeDisplay),
            appendTypeOptions: appendTypeRaw.map(toCodeDisplay),
            replaceTypeOptions: replaceTypeRaw.map((o) => ({
                value: String(o.keywordvalue || ''),
                label: String(o.keyworddisplay || ''),
            })),
        }
    }, [masters])

    const currentMappingType = useMemo((): MappingType => {
        if (activeTab === 'header') return 'Header'
        if (activeTab === 'body' && bodySubTab === 'map-property')
            return 'Property'
        if (activeTab === 'body') return 'List'
        return 'Output'
    }, [activeTab, bodySubTab])

    const suggestedKeyParams = useMemo(
        () => ({
            productid: null,
            apicode: 'GASK',
            mappingtype: currentMappingType,
            lob: '^',
            sublob: '^',
            transactioncode: '^',
        }),
        [currentMappingType]
    )

    const { data: suggestedKeys } = useSuggestedKeys(
        suggestedKeyParams,
        !!apicode
    )

    const keyValueOptions = useMemo(() => {
        if (!suggestedKeys?.length) return KEY_VALUE_OPTIONS_FALLBACK
        return suggestedKeys.map((item) => ({
            value: item.key,
            label: item.key,
        }))
    }, [suggestedKeys])

    // ============================================================================
    // Mapping Data (lazy-loaded per tab)
    // ============================================================================

    const { data: headerData, isLoading: isHeaderLoading } = useApiMappingData(
        apicode,
        'Header',
        jsonuploadid,
        companycode,
        productcode,
        activeTab === 'header'
    )
    const { data: bodyListData, isLoading: isBodyListLoading } =
        useApiMappingData(
            apicode,
            'List',
            jsonuploadid,
            companycode,
            productcode,
            activeTab === 'body'
        )
    const { data: bodyPropertyData, isLoading: isBodyPropertyLoading } =
        useApiMappingData(
            apicode,
            'Property',
            jsonuploadid,
            companycode,
            productcode,
            activeTab === 'body'
        )
    const { data: outputData, isLoading: isOutputLoading } = useApiMappingData(
        apicode,
        'Output',
        jsonuploadid,
        companycode,
        productcode,
        activeTab === 'output'
    )

    // ============================================================================
    // Row State
    // ============================================================================

    const [headerRows, setHeaderRows] = useState<ApiMappingRow[]>([
        createEmptyRow(1),
    ])
    const [bodyRows, setBodyRows] = useState<ApiMappingRow[]>([
        createEmptyBodyRow(1),
    ])
    const [bodyPropertyRows, setBodyPropertyRows] = useState<MapPropertyRow[]>([
        createEmptyPropertyRow(1),
    ])
    const [outputRows, setOutputRows] = useState<ApiMappingRow[]>([
        createEmptyRow(1),
    ])

    useEffect(() => {
        if (headerData?.length)
            setHeaderRows(
                headerData.map((r, i) => ({
                    ...r,
                    id: r.id || crypto.randomUUID(),
                    sequenceno: r.sequenceno ?? i + 1,
                }))
            )
    }, [headerData])

    useEffect(() => {
        if (bodyListData?.length)
            setBodyRows(
                bodyListData.map((r, i) => ({
                    ...r,
                    id: r.id || crypto.randomUUID(),
                    sequenceno: r.sequenceno ?? i + 1,
                }))
            )
    }, [bodyListData])

    useEffect(() => {
        if (bodyPropertyData?.length)
            setBodyPropertyRows(
                bodyPropertyData.map((r, i) => ({
                    ...r,
                    id: r.id || crypto.randomUUID(),
                    replacetype:
                        (r as unknown as MapPropertyRow).replacetype ||
                        'ONLYREPLACE',
                    keydatatype:
                        (r as unknown as MapPropertyRow).keydatatype ||
                        'String',
                    appendtype:
                        (r as unknown as MapPropertyRow).appendtype || 'Body',
                    sequenceno: r.sequenceno ?? i + 1,
                }))
            )
    }, [bodyPropertyData])

    useEffect(() => {
        if (outputData?.length)
            setOutputRows(
                outputData.map((r, i) => ({
                    ...r,
                    id: r.id || crypto.randomUUID(),
                    sequenceno: r.sequenceno ?? i + 1,
                }))
            )
    }, [outputData])

    // ============================================================================
    // Tabs
    // ============================================================================

    const tabs = useMemo(
        () => [
            {
                id: 'header',
                label: t('config.apiConfig.mapping.header', 'Header'),
            },
            { id: 'body', label: t('config.apiConfig.mapping.body', 'Body') },
            {
                id: 'output',
                label: t('config.apiConfig.mapping.output', 'Output'),
            },
        ],
        [t]
    )

    // ============================================================================
    // Handlers
    // ============================================================================

    const handleCellChange = useCallback(
        (setter: React.Dispatch<React.SetStateAction<ApiMappingRow[]>>) =>
            (item: ApiMappingRow, key: string, newValue: string) => {
                setter((prev) =>
                    prev.map((r) => {
                        if (r.id !== item.id) return r
                        if (key === 'isapplicable' || key === 'skipsaving') {
                            return { ...r, [key]: newValue === 'true' }
                        }
                        return { ...r, [key]: newValue }
                    })
                )
            },
        []
    )

    const handleAdd = useCallback(
        (
            setter: React.Dispatch<React.SetStateAction<ApiMappingRow[]>>,
            rows: ApiMappingRow[]
        ) => {
            setter([...rows, createEmptyRow(rows.length + 1)])
        },
        []
    )

    const handleDelete = useCallback(
        (
            setter: React.Dispatch<React.SetStateAction<ApiMappingRow[]>>,
            id: string
        ) => {
            setter((prev) => {
                const filtered = prev.filter((r) => r.id !== id)
                return filtered.length > 0 ? filtered : [createEmptyRow(1)]
            })
            // Only call delete API for rows saved in DB (numeric id), skip client-generated UUIDs
            if (isPersistedId(id)) {
                deleteApiMappingRow(id)
                    .then(() => {
                        toast.success(
                            t(
                                'config.apiConfig.mapping.deleteSuccess',
                                'Row deleted successfully'
                            )
                        )
                    })
                    .catch(() => {
                        toast.error(
                            t(
                                'config.apiConfig.mapping.deleteError',
                                'Failed to delete mapping row'
                            )
                        )
                    })
            }
        },
        [t]
    )

    const handlePropertyChange = useCallback(
        (item: MapPropertyRow, key: string, newValue: string) => {
            setBodyPropertyRows((prev) =>
                prev.map((r) => {
                    if (r.id !== item.id) return r
                    if (key === 'isapplicable') {
                        return { ...r, [key]: newValue === 'true' }
                    }
                    return { ...r, [key]: newValue }
                })
            )
        },
        []
    )

    const handlePropertyAddRow = useCallback((afterIndex: number) => {
        setBodyPropertyRows((prev) => {
            const newRow = createEmptyPropertyRow(prev.length + 1)
            const next = [...prev]
            next.splice(afterIndex + 1, 0, newRow)
            return next
        })
    }, [])

    const handlePropertyDelete = useCallback(
        (id: string) => {
            setBodyPropertyRows((prev) => {
                const filtered = prev.filter((r) => r.id !== id)
                return filtered.length > 0
                    ? filtered
                    : [createEmptyPropertyRow(1)]
            })
            if (isPersistedId(id)) {
                deleteApiMappingRow(id)
                    .then(() => {
                        toast.success(
                            t(
                                'config.apiConfig.mapping.deleteSuccess',
                                'Row deleted successfully'
                            )
                        )
                    })
                    .catch(() => {
                        toast.error(
                            t(
                                'config.apiConfig.mapping.deleteError',
                                'Failed to delete mapping row'
                            )
                        )
                    })
            }
        },
        [t]
    )

    const [isSaving, setIsSaving] = useState(false)

    const handleSave = useCallback(async () => {
        // Determine mapping type and rows based on active tab/sub-tab
        let mappingtype: MappingType
        let rows: (ApiMappingRow | MapPropertyRow)[]

        if (activeTab === 'header') {
            mappingtype = 'Header'
            rows = headerRows
        } else if (activeTab === 'body' && bodySubTab === 'map-property') {
            mappingtype = 'Property'
            rows = bodyPropertyRows
        } else if (activeTab === 'body') {
            mappingtype = 'List'
            rows = bodyRows
        } else {
            mappingtype = 'Output'
            rows = outputRows
        }

        const request: ApiMappingSaveRequestItem[] = rows.map((row, index) => {
            const base: ApiMappingSaveRequestItem = {
                productid: null,
                apicode,
                condition: ('condition' in row ? row.condition : '') || null,
                parentkeyname: '',
                parentobjectname: '',
                jsontype: '',
                bodytype: '',
                requesttype: '',
                addedby: null,
                mappingtype,
                rowaddedbyuser: false,
                isapplicable: row.isapplicable,
                sequenceno: index,
                servicecode: '',
                lob: null,
                sublob: null,
                transactioncode: null,
                effectivedate: null,
                versionid: 1,
                jsonuploadid,
                regcode: '',
                updatedby: '',
                isdeleted: false,
            }

            // Add tab-specific fields
            if (
                mappingtype === 'Header' ||
                mappingtype === 'List' ||
                mappingtype === 'Output'
            ) {
                base.keyname = (row as ApiMappingRow).keyname || ''
                base.keyvalue = (row as ApiMappingRow).keyvalue || ''
                base.keydatatype =
                    (row as ApiMappingRow).keydatatype || 'String'
            }

            if (mappingtype === 'List') {
                base.jsontype = (row as ApiMappingRow).jsontype || ''
            }

            if (mappingtype === 'Output') {
                base.skipsaving = (row as ApiMappingRow).skipsaving
            }

            if (mappingtype === 'Property') {
                const propRow = row as MapPropertyRow
                base.keyname = propRow.keyname || ''
                base.keyvalue = propRow.keyvalue || ''
                base.keydatatype = propRow.keydatatype || 'String'
                base.replacetype = propRow.replacetype || 'ONLYREPLACE'
                base.appendtype = propRow.appendtype || 'BODY'
            }

            return base
        })

        setIsSaving(true)
        try {
            await saveApiMappingData({
                companycode: companycode || '',
                request,
            })
            toast.success(
                t(
                    'config.apiConfig.mapping.saveSuccess',
                    'Mapping saved successfully'
                )
            )
        } catch {
            toast.error(
                t(
                    'config.apiConfig.mapping.saveError',
                    'Failed to save mapping'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [
        activeTab,
        bodySubTab,
        headerRows,
        bodyRows,
        bodyPropertyRows,
        outputRows,
        apicode,
        jsonuploadid,
        companycode,
        t,
    ])

    const handleDownload = useCallback(async () => {
        const mappingTypeMap: Record<string, string> = {
            header: 'Header',
            body: bodySubTab === 'map-property' ? 'Property' : 'List',
            output: 'Output',
        }
        const mappingtype = mappingTypeMap[activeTab] || 'Header'
        const user = getUser()

        try {
            const { content, filename } = await downloadMappingFile({
                companycode: companycode || '',
                apicode,
                mappingtype,
                jsonuploadid,
                addedby: user?.email || '',
            })

            const blob = new Blob([content], { type: 'text/csv' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `${filename || `${apicode}_${mappingtype}`}.csv`
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)
        } catch {
            toast.error(
                t(
                    'config.apiConfig.mapping.downloadError',
                    'Failed to download mapping file'
                )
            )
        }
    }, [activeTab, bodySubTab, apicode, jsonuploadid, companycode, t])

    const scrollToLastRow = () => {
        requestAnimationFrame(() => {
            const tables = document.querySelectorAll('table')
            const lastTable = tables[tables.length - 1]
            const lastRow = lastTable?.querySelector('tbody tr:last-child')
            lastRow?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        })
    }

    const currentAdd = useCallback(() => {
        if (activeTab === 'header') {
            setHeaderRows((prev) => [...prev, createEmptyRow(prev.length + 1)])
        } else if (activeTab === 'body' && bodySubTab === 'map-property') {
            setBodyPropertyRows((prev) => [
                ...prev,
                createEmptyPropertyRow(prev.length + 1),
            ])
        } else if (activeTab === 'body') {
            setBodyRows((prev) => [
                ...prev,
                createEmptyBodyRow(prev.length + 1),
            ])
        } else if (activeTab === 'output') {
            setOutputRows((prev) => [...prev, createEmptyRow(prev.length + 1)])
        }
        scrollToLastRow()
    }, [activeTab, bodySubTab])

    // ============================================================================
    // Upload (Output tab)
    // ============================================================================

    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleUpload = useCallback(() => {
        fileInputRef.current?.click()
    }, [])

    const handleFileChange = useCallback(
        async (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (!file) return

            try {
                const name = file.name.toLowerCase()
                let parsed: ApiMappingRow[] = []

                if (name.endsWith('.csv') || name.endsWith('.txt')) {
                    const text = await file.text()
                    parsed = parseCsvToOutputRows(text)
                } else {
                    parsed = await parseExcelToOutputRows(file)
                }

                if (parsed.length === 0) {
                    toast.warning(
                        t(
                            'config.apiConfig.mapping.noDataInFile',
                            'No data found in the uploaded file'
                        )
                    )
                    return
                }

                if (activeTab === 'body' && bodySubTab === 'map-property') {
                    setBodyPropertyRows(
                        parsed.map((r, i) => ({
                            ...r,
                            replacetype:
                                (r as unknown as MapPropertyRow).replacetype ||
                                'ONLYREPLACE',
                            keydatatype: r.keydatatype || 'String',
                            appendtype:
                                (r as unknown as MapPropertyRow).appendtype ||
                                'Body',
                            sequenceno: r.sequenceno ?? i + 1,
                        }))
                    )
                } else {
                    setOutputRows(parsed)
                }
                toast.success(
                    `${parsed.length} ${t('config.apiConfig.mapping.rowsLoaded', 'rows loaded from file')}`
                )
            } catch {
                toast.error(
                    t(
                        'config.apiConfig.mapping.uploadError',
                        'Failed to read file. Please upload a valid .xlsx or .csv file.'
                    )
                )
            } finally {
                if (fileInputRef.current) fileInputRef.current.value = ''
            }
        },
        [t, activeTab, bodySubTab]
    )

    // ============================================================================
    // Return
    // ============================================================================

    return {
        t,
        apiDisplayName,
        activeTab,
        setActiveTab,
        bodySubTab,
        setBodySubTab,
        tabs,

        // Dropdown options
        dataTypeOptions,
        replaceTypeOptions,
        keyValueOptions,
        jsonTypeOptions,
        appendTypeOptions,

        // Row state
        headerRows,
        setHeaderRows,
        bodyRows,
        setBodyRows,
        bodyPropertyRows,
        setBodyPropertyRows,
        outputRows,
        setOutputRows,

        // Loading / saving
        isSaving,
        isHeaderLoading,
        isBodyListLoading,
        isBodyPropertyLoading,
        isOutputLoading,

        // Handlers
        handleCellChange,
        handleAdd,
        handleDelete,
        handlePropertyChange,
        handlePropertyAddRow,
        handlePropertyDelete,
        handleSave,
        handleDownload,
        currentAdd,
        handleUpload,
        handleFileChange,
        fileInputRef,
    }
}
