import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { useParams, useLocation } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import { useAuthStore } from '@/store/authStore'
import { exportToExcel } from '@/utils/exportUtils'
import { toast } from '@/utils/toast'
import { isPersistedId } from '../constants/apiMappingDefaults'
import { usePartnerMappingData } from '../../../hooks'
import {
    deletePartnerMappingRow,
    savePartnerMappingData,
} from '../../../services/APIconfig/ApiConfigService'
import type {
    PartnerMappingRow,
    PartnerMappingRouteState,
} from '../../../types/apiConfig/apiConfig.types'

// ============================================================================
// Helpers
// ============================================================================

function createEmptyPartnerRow(sequenceno: number): PartnerMappingRow {
    return {
        id: crypto.randomUUID(),
        keyname: '',
        keyvalue: '',
        partnervalue: '',
        sequenceno,
    }
}

function parseCsvToRows(text: string): PartnerMappingRow[] {
    const lines = text.split(/\r?\n/).filter((l) => l.trim())
    if (lines.length === 0) return []

    // Skip header row if first cell looks like a header (non-numeric text)
    const firstCell = lines[0]
        .split(',')[0]
        .trim()
        .replace(/^["']|["']$/g, '')
    const start = lines.length > 1 && isNaN(Number(firstCell)) ? 1 : 0

    const rows: PartnerMappingRow[] = []
    for (let i = start; i < lines.length; i++) {
        const cells = lines[i]
            .split(',')
            .map((c) => c.trim().replace(/^["']|["']$/g, ''))
        rows.push({
            id: crypto.randomUUID(),
            keyname: cells[0] || '',
            keyvalue: cells[1] || '',
            partnervalue: cells[2] || '',
            sequenceno: rows.length + 1,
        })
    }
    return rows
}

async function parseExcelToRows(file: File): Promise<PartnerMappingRow[]> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const buffer = await file.arrayBuffer()
    await workbook.xlsx.load(buffer)

    const worksheet = workbook.worksheets[0]
    if (!worksheet) throw new Error('No worksheet found in the file')

    const rows: PartnerMappingRow[] = []
    let isFirstRow = true

    worksheet.eachRow(
        (row: { getCell: (col: number) => { value: unknown } }) => {
            const cell1 = String(row.getCell(1).value ?? '').trim()
            const cell2 = String(row.getCell(2).value ?? '').trim()
            const cell3 = String(row.getCell(3).value ?? '').trim()

            // Skip header row
            if (isFirstRow) {
                isFirstRow = false
                const looksLikeHeader =
                    isNaN(Number(cell1)) && !/^\d/.test(cell1)
                if (looksLikeHeader) return
            }

            if (cell1 || cell2 || cell3) {
                rows.push({
                    id: crypto.randomUUID(),
                    keyname: cell1,
                    keyvalue: cell2,
                    partnervalue: cell3,
                    sequenceno: rows.length + 1,
                })
            }
        }
    )

    return rows
}

// ============================================================================
// Hook
// ============================================================================

export function usePartnerMappingView() {
    const { t } = useTranslation()
    const { apiName } = useParams<{ apiName: string }>()
    const location = useLocation()
    const { overrideCurrentTitle } = useNavigationBreadcrumb()

    const routeState = location.state as PartnerMappingRouteState | undefined
    const apicode = routeState?.apicode || apiName || ''
    const apiDisplayName = routeState?.apiname || apiName || ''
    const jsonuploadid = routeState?.jsonuploadid || ''

    useEffect(() => {
        overrideCurrentTitle(
            t('config.apiConfig.partnerMapping.title', 'Partner Mapping')
        )
    }, [overrideCurrentTitle, t])

    // ============================================================================
    // Data Fetching
    // ============================================================================

    const { data: partnerData, isLoading } = usePartnerMappingData(jsonuploadid)

    // ============================================================================
    // Row State
    // ============================================================================

    const [rows, setRows] = useState<PartnerMappingRow[]>([
        createEmptyPartnerRow(1),
    ])
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        if (partnerData?.length) {
            setRows(
                partnerData.map((r, i) => ({
                    ...r,
                    id: String(r.id || crypto.randomUUID()),
                    sequenceno: r.sequenceno ?? i + 1,
                }))
            )
        }
    }, [partnerData])

    // ============================================================================
    // Handlers
    // ============================================================================

    const handleCellChange = useCallback(
        (item: PartnerMappingRow, key: string, newValue: string) => {
            setRows((prev) =>
                prev.map((r) =>
                    r.id === item.id ? { ...r, [key]: newValue } : r
                )
            )
        },
        []
    )

    const handleAddRow = useCallback((afterIndex: number) => {
        setRows((prev) => {
            const newRow = createEmptyPartnerRow(prev.length + 1)
            const next = [...prev]
            next.splice(afterIndex + 1, 0, newRow)
            return next
        })
    }, [])

    const handleDelete = useCallback(
        (id: string) => {
            setRows((prev) => {
                const filtered = prev.filter((r) => r.id !== id)
                return filtered.length > 0
                    ? filtered
                    : [createEmptyPartnerRow(1)]
            })
            if (isPersistedId(id)) {
                deletePartnerMappingRow(id)
                    .then(() => {
                        toast.success(
                            t(
                                'config.apiConfig.partnerMapping.deleteSuccess',
                                'Row deleted successfully'
                            )
                        )
                    })
                    .catch(() => {
                        toast.error(
                            t(
                                'config.apiConfig.partnerMapping.deleteError',
                                'Failed to delete partner mapping row'
                            )
                        )
                    })
            }
        },
        [t]
    )

    const handleReorder = useCallback((newRows: PartnerMappingRow[]) => {
        setRows(newRows)
    }, [])

    const handleSave = useCallback(async () => {
        const user = useAuthStore.getState().user
        setIsSaving(true)
        try {
            const partnervaluelist = rows.map((r) => ({
                id: null,
                keyname: r.keyname,
                keyvalue: r.keyvalue,
                partnervalue: r.partnervalue,
                addedby: user?.email ?? '',
                apicode,
                jsonuploadid,
            }))
            await savePartnerMappingData({ partnervaluelist })
            toast.success(
                t(
                    'config.apiConfig.partnerMapping.saveSuccess',
                    'Partner mapping saved successfully'
                )
            )
        } catch {
            toast.error(
                t(
                    'config.apiConfig.partnerMapping.saveError',
                    'Failed to save partner mapping'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [apicode, jsonuploadid, rows, t])

    const handleDownload = useCallback(() => {
        const downloadData = partnerData?.length ? partnerData : rows
        const allCols = [
            { key: 'keyname', header: 'keyname' },
            { key: 'keyvalue', header: 'keyvalue' },
            { key: 'partnervalue', header: 'partnervalue' },
            { key: 'addeddate', header: 'addeddate' },
            { key: 'addedby', header: 'addedby' },
            { key: 'updateddate', header: 'updateddate' },
            { key: 'updatedby', header: 'updatedby' },
            { key: 'isdeleted', header: 'isdeleted' },
            { key: 'regcode', header: 'regcode' },
            { key: 'productid', header: 'productid' },
            { key: 'apicode', header: 'apicode' },
            { key: 'filterdataquery', header: 'filterdataquery' },
            { key: 'fromversionid', header: 'fromversionid' },
            { key: 'toversionid', header: 'toversionid' },
            { key: 'fromeffectivedate', header: 'fromeffectivedate' },
            { key: 'toeffectivedate', header: 'toeffectivedate' },
            { key: 'jsonuploadid', header: 'jsonuploadid' },
            { key: 'companycode', header: 'companycode' },
            {
                key: 'txt_apiconfigpartnermappingtablekeynamefield',
                header: 'txt_apiconfigpartnermappingtablekeynamefield',
                format: (_: unknown, row: PartnerMappingRow) =>
                    String(row.keyname ?? ''),
            },
            {
                key: 'txt_apiconfigpartnermappingtablenvestvaluefield',
                header: 'txt_apiconfigpartnermappingtablenvestvaluefield',
                format: (_: unknown, row: PartnerMappingRow) =>
                    String(row.keyvalue ?? ''),
            },
            {
                key: 'txt_apiconfigpartnermappingtablepartnervaluefield',
                header: 'txt_apiconfigpartnermappingtablepartnervaluefield',
                format: (_: unknown, row: PartnerMappingRow) =>
                    String(row.partnervalue ?? ''),
            },
        ]
        exportToExcel({
            filename: `${apicode}_partner-mapping`,
            columns: allCols,
            data: downloadData,
            includeTimestamp: true,
            sheetName: 'Partner Mapping',
        })
    }, [apicode, partnerData, rows])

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
                let parsed: PartnerMappingRow[] = []

                if (name.endsWith('.csv') || name.endsWith('.txt')) {
                    const text = await file.text()
                    parsed = parseCsvToRows(text)
                } else {
                    parsed = await parseExcelToRows(file)
                }

                if (parsed.length === 0) {
                    toast.warning(
                        t(
                            'config.apiConfig.partnerMapping.noDataInFile',
                            'No data found in the uploaded file'
                        )
                    )
                    return
                }

                setRows(parsed)
                toast.success(
                    `${parsed.length} ${t('config.apiConfig.partnerMapping.rowsLoaded', 'rows loaded from file')}`
                )
            } catch {
                toast.error(
                    t(
                        'config.apiConfig.partnerMapping.uploadError',
                        'Failed to read file. Please upload a valid .xlsx or .csv file.'
                    )
                )
            } finally {
                if (fileInputRef.current) fileInputRef.current.value = ''
            }
        },
        [t]
    )

    // ============================================================================
    // Table columns config
    // ============================================================================

    const tableConfig = useMemo(
        () => ({
            columns: [
                {
                    key: 'keyname',
                    header: t(
                        'config.apiConfig.partnerMapping.keyName',
                        'Key Name'
                    ),
                    cellType: 'input' as const,
                    inputType: 'text',
                    placeholder: t(
                        'config.apiConfig.partnerMapping.keyNamePlaceholder',
                        'Key Name'
                    ),
                    minWidth: '200px',
                    onCellChange: handleCellChange,
                },
                {
                    key: 'keyvalue',
                    header: t(
                        'config.apiConfig.partnerMapping.nvestValue',
                        'Nvest Value'
                    ),
                    cellType: 'input' as const,
                    inputType: 'text',
                    placeholder: t(
                        'config.apiConfig.partnerMapping.nvestValuePlaceholder',
                        'Nvest Value'
                    ),
                    minWidth: '200px',
                    onCellChange: handleCellChange,
                },
                {
                    key: 'partnervalue',
                    header: t(
                        'config.apiConfig.partnerMapping.partnerValue',
                        'Partner Value'
                    ),
                    cellType: 'input' as const,
                    inputType: 'text',
                    placeholder: t(
                        'config.apiConfig.partnerMapping.partnerValuePlaceholder',
                        'Partner Value'
                    ),
                    minWidth: '200px',
                    onCellChange: handleCellChange,
                },
            ],
            enableDragDrop: false,
            actionsType: 'property' as const,
        }),
        [t, handleCellChange]
    )

    return {
        t,
        apiDisplayName,
        rows,
        isLoading,
        isSaving,
        tableConfig,
        handleCellChange,
        handleAddRow,
        handleDelete,
        handleReorder,
        handleSave,
        handleDownload,
        handleUpload,
        handleFileChange,
        fileInputRef,
    }
}
