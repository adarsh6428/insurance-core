import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import {
    Download,
    GitCompare,
    CalendarDays,
    ChevronRight,
    Info,
    AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { Switch } from '@/components/ui/form-inputs/Switch'
import { RHFDateInput } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import {
    SCHEMA_DESCRIPTIONS,
    QUICK_PRESETS,
} from '@modules/config/constants/ADMIN/dbExport.constants'
import type {
    ISchemaChangesTabProps,
    QuickPreset,
} from '@modules/config/types/ADMIN/dbExport.types'

// ============ HELPERS ============

/** Converts Select onChange value to a plain string array. */
const toStringArray = (v: SelectValue | SelectValue[]): string[] => {
    if (Array.isArray(v)) return v.map(String)
    return v != null && v !== '' ? [String(v)] : []
}

/**
 * Resolves the next schemaName state with "All" sentinel logic (shared with DataChangesTab / FullSchemaDownloadTab):
 *  - Empty selection            → restore 'All'
 *  - 'All' already selected +
 *    user adds real schemas     → remove 'All', keep new items
 *  - 'All' not present +
 *    user picks 'All'           → keep only 'All'
 *  - Normal selection           → use as-is
 */
const resolveSchemaName = (
    newValues: string[],
    prevValues: string[]
): string | string[] => {
    const prevHadAll = prevValues.some((s) => s.toLowerCase() === 'all')
    const newHasAll = newValues.some((s) => s.toLowerCase() === 'all')

    if (newValues.length === 0) return 'All'
    if (prevHadAll && newHasAll) {
        const withoutAll = newValues.filter((s) => s.toLowerCase() !== 'all')
        return withoutAll.length === 0 ? 'All' : withoutAll
    }
    if (!prevHadAll && newHasAll) return 'All'
    return newValues.length === 1 ? newValues[0] : newValues
}

const toLocalISO = (d: Date) => {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

const formatDisplay = (iso: string) => {
    if (!iso) return '—'
    // Strip time portion if present for display formatting
    const datePart = iso.split(' ')[0]
    const [y, m, d] = datePart.split('-')
    return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1]} ${y}`
}

/** Returns today's date as a datetime string with the given time (HH:mm:ss) */
const todayWithTime = (time: string) => `${toLocalISO(new Date())} ${time}`

/** Returns a date N days ago as a datetime string with the given time (HH:mm:ss) */
const subtractDaysWithTime = (days: number, time: string) => {
    const d = new Date()
    d.setDate(d.getDate() - days)
    return `${toLocalISO(d)} ${time}`
}

interface DateFormValues {
    fromDate: string
    toDate: string
}

// ============ MAIN COMPONENT ============
const SchemaChangesTab: React.FC<ISchemaChangesTabProps> = ({
    dropdownOptions,
    onDownload,
    isDownloadingDDL,
}) => {
    const { t } = useTranslation()

    // 'All' is the sentinel: shown in UI as "All", sent as null to API (means all schemas)
    const [schemaName, setSchemaName] = useState<string | string[]>('All')
    const [isSingleFile, setIsSingleFile] = useState(false)
    const [activePreset, setActivePreset] = useState<number | null>(null)

    const form = useForm<DateFormValues>({
        defaultValues: { fromDate: '', toDate: todayWithTime('23:59:00') },
    })
    const fromDate = form.watch('fromDate')
    const toDate = form.watch('toDate')

    const schemaOptions = dropdownOptions.schemaNameOptions

    // ---- Derived state ----
    const isFromAfterTo = useMemo(
        () => !!fromDate && !!toDate && fromDate > toDate,
        [fromDate, toDate]
    )
    const isReady = !!fromDate && !!toDate && !isFromAfterTo

    // Track if a preset is being applied to avoid clearing activePreset in the effect
    const isPresetChanging = useRef(false)

    const applyPreset = useCallback(
        (days: number, idx: number) => {
            isPresetChanging.current = true
            setActivePreset(idx)
            form.setValue(
                'fromDate',
                days === 0
                    ? todayWithTime('00:00:00')
                    : subtractDaysWithTime(days, '00:00:00')
            )
            form.setValue('toDate', todayWithTime('23:59:00'))
            // Reset flag after React has processed the setValue calls
            Promise.resolve().then(() => {
                isPresetChanging.current = false
            })
        },
        [form]
    )

    // Clear active preset when user manually changes a date (not via preset)
    useEffect(() => {
        if (!isPresetChanging.current) {
            setActivePreset(null)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fromDate, toDate])

    /**
     * Schema name change handler with "All" sentinel logic (mirrors DataChangesTab / FullSchemaDownloadTab):
     *  - Clearing all selections restores 'All'
     *  - Explicitly selecting 'All' resets to only 'All'
     *  - Selecting real schemas removes 'All'
     */
    const handleSchemaChange = useCallback(
        (v: SelectValue | SelectValue[]) => {
            const newValues = toStringArray(v)
            const prevRaw = schemaName
            const prevValues = Array.isArray(prevRaw)
                ? prevRaw.map(String)
                : prevRaw
                  ? [String(prevRaw)]
                  : []
            setSchemaName(resolveSchemaName(newValues, prevValues))
        },
        [schemaName]
    )

    const handleDownload = useCallback(() => {
        const { fromDate: fd, toDate: td } = form.getValues()
        // Convert 'All' sentinel → [] so the hook sends null to the API (all schemas)
        const raw = schemaName
        const schemaArray: string[] = Array.isArray(raw)
            ? raw
            : raw?.toLowerCase() === 'all'
              ? []
              : raw
                ? [raw]
                : []
        onDownload({
            fromDate: fd,
            toDate: td,
            schemaName: schemaArray,
            isSingleFile,
        })
    }, [form, onDownload, schemaName, isSingleFile])

    // Description chip: show info for single selection, count for multiple
    const schemaDescription = useMemo(() => {
        const names = Array.isArray(schemaName)
            ? schemaName
            : schemaName
              ? [String(schemaName)]
              : []
        if (names.length === 0)
            return t(
                'config.dbExport.schemaChanges.descDefault',
                'Select one or more schemas to export'
            )
        if (names.length === 1 && names[0].toLowerCase() === 'all') {
            return t(
                'config.dbExport.schemaChanges.descAll',
                'All schemas will be exported'
            )
        }
        if (names.length === 1) {
            return SCHEMA_DESCRIPTIONS[names[0]] ?? names[0]
        }
        return t(
            'config.dbExport.schemaChanges.descMultiple',
            '{{count}} schemas selected',
            { count: names.length }
        )
    }, [schemaName, t])

    const renderPresets = (preset: QuickPreset, idx: number) => {
        const presetKey = preset.days === 0 ? 'today' : `${preset.days}days`
        return (
            <Button
                key={preset.label}
                type="button"
                size="sm"
                variant={activePreset === idx ? 'primary' : 'ghost'}
                onClick={() => applyPreset(preset.days, idx)}
            >
                {t(
                    `config.dbExport.schemaChanges.presets.${presetKey}`,
                    preset.label
                )}
            </Button>
        )
    }

    return (
        <FormProvider {...form}>
            <div className="pt-3 space-y-2">
                {/* ── SCHEMA SELECTOR CARD ── */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    {/* Card header */}
                    <div className="flex items-center gap-2.5 px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-700">
                        <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                            <GitCompare className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        </div>
                        <div>
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {t(
                                    'config.dbExport.schemaChanges.targetSchemaTitle',
                                    'Target Schema'
                                )}
                            </span>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                {t(
                                    'config.dbExport.schemaChanges.targetSchemaSubtitle',
                                    "Select which schema's DDL change log to export"
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="px-4 py-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                            <Select
                                label={t(
                                    'config.dbExport.schemaChanges.schemaNameLabel',
                                    'Schema Name'
                                )}
                                value={schemaName as string | string[]}
                                onChange={handleSchemaChange}
                                options={schemaOptions}
                                multiSelect
                                clearable
                                placeholder={t(
                                    'config.dbExport.schemaChanges.schemaNamePlaceholder',
                                    'Select schemas...'
                                )}
                            />

                            {/* Schema description chip */}
                            <div className="flex items-start gap-2 mt-5 pt-1">
                                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 w-full">
                                    <Info className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                                    <span className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                        {schemaDescription}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── DATE RANGE CARD ── */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    <div className="flex items-center justify-between gap-2.5 px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                <CalendarDays className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                            </div>
                            <div>
                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {t(
                                        'config.dbExport.schemaChanges.dateRangeTitle',
                                        'Date Range'
                                    )}
                                </span>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                    {t(
                                        'config.dbExport.schemaChanges.dateRangeSubtitle',
                                        'Export DDL changes that occurred within this window'
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* Quick presets — desktop */}
                        <div className="hidden sm:flex items-center gap-1.5">
                            {QUICK_PRESETS.map(renderPresets)}
                        </div>
                    </div>

                    <div className="px-4 py-3 space-y-2.5">
                        {/* Quick presets — mobile */}
                        <div className="flex sm:hidden items-center gap-1.5 flex-wrap">
                            {QUICK_PRESETS.map(renderPresets)}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <RHFDateInput
                                name="fromDate"
                                label={t(
                                    'config.dbExport.schemaChanges.fromDate',
                                    'From Date & Time*'
                                )}
                                storeAsString
                                maxDate={
                                    toDate
                                        ? new Date(
                                              toDate.split(' ')[0] + 'T00:00:00'
                                          )
                                        : undefined
                                }
                                showClear
                                enableTime
                            />
                            <RHFDateInput
                                name="toDate"
                                label={t(
                                    'config.dbExport.schemaChanges.toDate',
                                    'To Date & Time*'
                                )}
                                storeAsString
                                minDate={
                                    fromDate
                                        ? new Date(
                                              fromDate.split(' ')[0] +
                                                  'T00:00:00'
                                          )
                                        : undefined
                                }
                                showClear
                                enableTime
                            />
                        </div>

                        {/* Date range error */}
                        {isFromAfterTo ? (
                            <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                {t(
                                    'config.dbExport.schemaChanges.dateError',
                                    'From date cannot be after the To date'
                                )}
                            </div>
                        ) : null}

                        {/* Date range preview */}
                        {isReady && !isFromAfterTo ? (
                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/40 rounded-lg px-3 py-2 border border-slate-100 dark:border-slate-700">
                                <CalendarDays className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                                <span>
                                    {t(
                                        'config.dbExport.schemaChanges.exportingFrom',
                                        'Exporting changes from'
                                    )}{' '}
                                    <span className="font-medium text-slate-700 dark:text-slate-200">
                                        {formatDisplay(fromDate)}
                                    </span>
                                </span>
                                <ChevronRight className="w-3 h-3 shrink-0" />
                                <span className="font-medium text-slate-700 dark:text-slate-200">
                                    {formatDisplay(toDate)}
                                </span>
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* ── OPTIONS & ACTION CARD ── */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm px-4 py-3">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        {/* Is Single File toggle */}
                        <div className="flex items-center gap-3">
                            <Switch
                                checked={isSingleFile}
                                onChange={setIsSingleFile}
                                label={t(
                                    'config.dbExport.schemaChanges.isSingleFile',
                                    'Is Single File'
                                )}
                                labelPosition="right"
                                size="sm"
                            />
                            {isSingleFile ? (
                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                    {t(
                                        'config.dbExport.schemaChanges.singleFileMerged',
                                        'All changes merged into one file'
                                    )}
                                </span>
                            ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500">
                                    {t(
                                        'config.dbExport.schemaChanges.singleFileSeparate',
                                        'Each schema will have its own file'
                                    )}
                                </span>
                            )}
                        </div>

                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleDownload}
                            loading={isDownloadingDDL}
                            disabled={!isReady}
                        >
                            <Download className="w-3.5 h-3.5 mr-1.5" />
                            {t(
                                'config.dbExport.schemaChanges.download',
                                'Download'
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </FormProvider>
    )
}

export { SchemaChangesTab }
