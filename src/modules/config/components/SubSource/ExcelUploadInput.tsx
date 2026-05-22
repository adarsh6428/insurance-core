/* eslint-disable import-x/no-unresolved */
import {
    ChevronDown,
    ChevronUp,
    FileSpreadsheet,
    Loader2,
    Trash2,
    Upload,
} from 'lucide-react'
import React, { useCallback, useMemo, useRef, useState } from 'react'

import { RHFTextarea } from '@/components/ui/form-inputs/rhf/RHFTextarea'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

// ─── File readers ────────────────────────────────────────────────────────────
// eslint-disable-next-line no-control-regex
const NULL_CHAR_RE = /\u0000/g
const sanitize = (val: string) => val.replace(NULL_CHAR_RE, '').trim()

const readCsvFirstColumn = (text: string): string[] => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim())
    if (lines.length === 0) return []
    const start =
        lines.length > 1 && isNaN(Number(lines[0].split(',')[0].trim())) ? 1 : 0
    const values: string[] = []
    for (let i = start; i < lines.length; i++) {
        const cell = sanitize(
            lines[i].split(',')[0].replace(/^["']|["']$/g, '')
        )
        if (cell) values.push(cell)
    }
    return values
}

const readExcelFirstColumn = async (file: File): Promise<string[]> => {
    const XLSX = await import('xlsx')
    const buffer = await file.arrayBuffer()
    const workbook = XLSX.read(buffer, { type: 'array' })

    const sheetName = workbook.SheetNames[0]
    if (!sheetName) throw new Error('No worksheet found in the file')

    const worksheet = workbook.Sheets[sheetName]
    const rows: unknown[][] = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
    })

    const allValues: string[] = []
    for (const row of rows) {
        const cellValue = row[0]
        if (cellValue != null) {
            const clean = sanitize(String(cellValue))
            if (clean) allValues.push(clean)
        }
    }

    if (allValues.length === 0) throw new Error('No data found in column A')

    const first = allValues[0]
    const looksLikeHeader =
        isNaN(Number(first)) && !/^\d/.test(first) && allValues.length > 1
    return looksLikeHeader ? allValues.slice(1) : allValues
}

const readFileFirstColumn = async (file: File): Promise<string[]> => {
    const name = file.name.toLowerCase()

    if (name.endsWith('.csv') || name.endsWith('.txt')) {
        const text = await file.text()
        return readCsvFirstColumn(text)
    }

    try {
        return await readExcelFirstColumn(file)
    } catch {
        const text = await file.text()
        const csvValues = readCsvFirstColumn(text)
        if (csvValues.length > 0) return csvValues
        throw new Error(
            'Could not read the file. Please upload a valid .xlsx or .csv file.'
        )
    }
}

// ─── Component ───────────────────────────────────────────────────────────────
interface IExcelUploadInputProps {
    /** RHF field name — used by RHFTextarea for inline editing */
    name?: string
    displayLabel: string
    value: string
    onChange: (value: string) => void
}

export const ExcelUploadInput: React.FC<IExcelUploadInputProps> = ({
    name,
    displayLabel,
    value,
    onChange,
}) => {
    const { t } = useTranslation()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [fileName, setFileName] = useState<string | null>(null)
    const [isReading, setIsReading] = useState(false)

    const [isExpanded, setIsExpanded] = useState(true)

    const valueItems = useMemo(() => {
        if (!value || typeof value !== 'string') return []
        const parts = value.split(',')
        return Array.isArray(parts)
            ? parts.map((v) => v.trim()).filter(Boolean)
            : []
    }, [value])
    const valueCount = valueItems.length

    const processFile = useCallback(
        async (file: File) => {
            setIsReading(true)
            setFileName(file.name)
            try {
                const values = await readFileFirstColumn(file)
                if (values.length === 0) {
                    toast.warning('No values found in the uploaded file')
                    setFileName(null)
                    return
                }
                onChange(values.join(','))
                toast.success(`${values.length} values loaded from Excel`)
            } catch (err) {
                console.error('Excel upload failed:', err)
                const msg =
                    err instanceof Error ? err.message : 'Failed to read file'
                toast.error(msg)
                onChange('')
                setFileName(null)
            } finally {
                setIsReading(false)
                if (fileInputRef.current) fileInputRef.current.value = ''
            }
        },
        [onChange]
    )

    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0]
            if (file) processFile(file)
        },
        [processFile]
    )

    const handleClear = useCallback(() => {
        onChange('')
        setFileName(null)
        if (fileInputRef.current) fileInputRef.current.value = ''
    }, [onChange])

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
            />

            {isReading ? (
                <div className="h-9 flex items-center gap-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-500" />
                    <span className="text-xs text-slate-400">
                        {t('config.source.readingExcel', 'Reading...')}
                    </span>
                </div>
            ) : valueCount > 0 ? (
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-900/20 overflow-hidden">
                    {/* Header row */}
                    <div className="h-9 flex items-center gap-2 px-3">
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        {fileName && (
                            <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                                {fileName}
                            </span>
                        )}
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                            {valueCount} {t('common.values', 'values')}
                        </span>
                        <div className="ml-auto flex items-center gap-0.5 shrink-0">
                            <TooltipIconButton
                                tooltip={
                                    isExpanded
                                        ? t('common.collapse', 'Collapse')
                                        : t('common.expand', 'Expand')
                                }
                                icon={
                                    isExpanded ? (
                                        <ChevronUp className="w-3 h-3" />
                                    ) : (
                                        <ChevronDown className="w-3 h-3" />
                                    )
                                }
                                onClick={() => setIsExpanded((p) => !p)}
                                className="p-1! text-slate-400 hover:text-primary-600 dark:hover:text-primary-400"
                            />
                            <TooltipIconButton
                                tooltip={t('common.reupload', 'Re-upload')}
                                icon={<Upload className="w-3 h-3" />}
                                onClick={() => fileInputRef.current?.click()}
                                className="p-1! text-slate-400 hover:text-primary-600 dark:hover:text-primary-400"
                            />
                            <TooltipIconButton
                                tooltip={t('common.clear', 'Clear')}
                                icon={<Trash2 className="w-3 h-3" />}
                                onClick={handleClear}
                                className="p-1! text-slate-400 hover:text-red-500 dark:hover:text-red-400"
                            />
                        </div>
                    </div>

                    {/* Editable values + badge preview */}
                    {isExpanded ? (
                        <div className="px-3 pb-2.5 pt-2 border-t border-emerald-200/60 dark:border-emerald-700/60 space-y-2">
                            {name ? (
                                <RHFTextarea
                                    name={name}
                                    rows={2}
                                    size="sm"
                                    autoResize
                                    placeholder={t(
                                        'config.source.editValuesPlaceholder',
                                        'Edit comma-separated values...'
                                    )}
                                    inputClassName="font-mono"
                                />
                            ) : null}
                            <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                                {valueItems.map((v, i) => (
                                    <span
                                        key={i}
                                        className="inline-flex px-2 py-0.5 text-xs font-medium rounded-md border bg-white dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700"
                                    >
                                        {v}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ) : null}
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 w-full flex items-center gap-2 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800/60 text-xs text-slate-400 dark:text-slate-500 hover:border-primary-400 hover:text-primary-500 dark:hover:border-primary-500 dark:hover:text-primary-400 transition-colors cursor-pointer"
                >
                    <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                    <span>
                        {t(
                            'config.source.uploadExcelLabel',
                            `Upload .xlsx for ${displayLabel}`
                        )}
                    </span>
                </button>
            )}
        </>
    )
}
