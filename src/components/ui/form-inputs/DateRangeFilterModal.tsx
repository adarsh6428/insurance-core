/**
 * DateRangeFilterModal - Modal for selecting date range with presets
 * Follows the same styling as LimitModal/BlockFormModal
 * Used in StatementTab and other listing pages for date filtering
 */
import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Calendar, X, Check, RefreshCw } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { clsx } from 'clsx'
import type { DateRange } from './DateRangePicker'

export interface DateRangeFilterModalProps {
    isOpen: boolean
    onClose: () => void
    value: DateRange
    onChange: (range: DateRange) => void
    title?: string
}

// Preset type
type PresetKey =
    | 'today'
    | 'yesterday'
    | 'last7Days'
    | 'last30Days'
    | 'thisWeek'
    | 'lastWeek'
    | 'thisMonth'
    | 'lastMonth'
    | 'thisQuarter'
    | 'lastQuarter'
    | 'thisFY'
    | 'lastFY'

// Indian Financial Year runs April to March
function getFinancialYear(date: Date): { start: Date; end: Date } {
    const year = date.getFullYear()
    const month = date.getMonth()
    const fyStartYear = month >= 3 ? year : year - 1
    return {
        start: new Date(fyStartYear, 3, 1),
        end: new Date(fyStartYear + 1, 2, 31),
    }
}

// Get quarter boundaries (Indian FY: Q1=Apr-Jun, Q2=Jul-Sep, Q3=Oct-Dec, Q4=Jan-Mar)
function getQuarter(date: Date): { start: Date; end: Date } {
    const month = date.getMonth()
    if (month >= 3 && month <= 5) {
        return {
            start: new Date(date.getFullYear(), 3, 1),
            end: new Date(date.getFullYear(), 5, 30),
        }
    } else if (month >= 6 && month <= 8) {
        return {
            start: new Date(date.getFullYear(), 6, 1),
            end: new Date(date.getFullYear(), 8, 30),
        }
    } else if (month >= 9 && month <= 11) {
        return {
            start: new Date(date.getFullYear(), 9, 1),
            end: new Date(date.getFullYear(), 11, 31),
        }
    }
    return {
        start: new Date(date.getFullYear(), 0, 1),
        end: new Date(date.getFullYear(), 2, 31),
    }
}

function getPreviousQuarter(date: Date): { start: Date; end: Date } {
    const month = date.getMonth()
    if (month >= 3 && month <= 5) {
        return {
            start: new Date(date.getFullYear(), 0, 1),
            end: new Date(date.getFullYear(), 2, 31),
        }
    } else if (month >= 6 && month <= 8) {
        return {
            start: new Date(date.getFullYear(), 3, 1),
            end: new Date(date.getFullYear(), 5, 30),
        }
    } else if (month >= 9 && month <= 11) {
        return {
            start: new Date(date.getFullYear(), 6, 1),
            end: new Date(date.getFullYear(), 8, 30),
        }
    }
    return {
        start: new Date(date.getFullYear() - 1, 9, 1),
        end: new Date(date.getFullYear() - 1, 11, 31),
    }
}

function formatDate(date: Date | null): string {
    if (!date) return ''
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function formatDateForInput(date: Date): string {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

export const DateRangeFilterModal: React.FC<DateRangeFilterModalProps> = ({
    isOpen,
    onClose,
    value,
    onChange,
    title,
}) => {
    const { t } = useTranslation()
    const [tempRange, setTempRange] = useState<DateRange>(value)
    const [selectedPreset, setSelectedPreset] = useState<PresetKey | null>(null)

    // Sync temp range when value changes or modal opens
    useEffect(() => {
        if (isOpen) {
            setTempRange(value)
            setSelectedPreset(null)
        }
    }, [isOpen, value])

    // Presets configuration
    const presets: {
        key: PresetKey
        label: string
        group: 'days' | 'periods' | 'financial'
    }[] = useMemo(
        () => [
            {
                key: 'today',
                label: t('dateRange.today', 'Today'),
                group: 'days',
            },
            {
                key: 'yesterday',
                label: t('dateRange.yesterday', 'Yesterday'),
                group: 'days',
            },
            {
                key: 'last7Days',
                label: t('dateRange.last7Days', 'Last 7 days'),
                group: 'days',
            },
            {
                key: 'last30Days',
                label: t('dateRange.last30Days', 'Last 30 days'),
                group: 'days',
            },
            {
                key: 'thisWeek',
                label: t('dateRange.thisWeek', 'This week'),
                group: 'periods',
            },
            {
                key: 'lastWeek',
                label: t('dateRange.lastWeek', 'Last week'),
                group: 'periods',
            },
            {
                key: 'thisMonth',
                label: t('dateRange.thisMonth', 'This month'),
                group: 'periods',
            },
            {
                key: 'lastMonth',
                label: t('dateRange.lastMonth', 'Last month'),
                group: 'periods',
            },
            {
                key: 'thisQuarter',
                label: t('dateRange.thisQuarter', 'This quarter'),
                group: 'financial',
            },
            {
                key: 'lastQuarter',
                label: t('dateRange.lastQuarter', 'Last quarter'),
                group: 'financial',
            },
            {
                key: 'thisFY',
                label: t('dateRange.thisFY', 'This FY'),
                group: 'financial',
            },
            {
                key: 'lastFY',
                label: t('dateRange.lastFY', 'Last FY'),
                group: 'financial',
            },
        ],
        [t]
    )

    // Apply preset (click again to deselect)
    const handlePreset = useCallback(
        (preset: PresetKey) => {
            // Toggle off if same preset clicked
            if (selectedPreset === preset) {
                setTempRange({ from: null, to: null })
                setSelectedPreset(null)
                return
            }

            const today = new Date()
            today.setHours(0, 0, 0, 0)

            let from: Date
            let to: Date

            switch (preset) {
                case 'today':
                    from = to = new Date(today)
                    break
                case 'yesterday': {
                    const yesterday = new Date(today)
                    yesterday.setDate(yesterday.getDate() - 1)
                    from = to = yesterday
                    break
                }
                case 'last7Days':
                    from = new Date(today)
                    from.setDate(from.getDate() - 6)
                    to = new Date(today)
                    break
                case 'last30Days':
                    from = new Date(today)
                    from.setDate(from.getDate() - 29)
                    to = new Date(today)
                    break
                case 'thisWeek': {
                    const dayOfWeek = today.getDay()
                    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
                    from = new Date(today)
                    from.setDate(from.getDate() + mondayOffset)
                    to = new Date(today)
                    break
                }
                case 'lastWeek': {
                    const dayOfWeek = today.getDay()
                    const lastMonday = new Date(today)
                    const mondayOffset = dayOfWeek === 0 ? -13 : -6 - dayOfWeek
                    lastMonday.setDate(lastMonday.getDate() + mondayOffset)
                    const lastSunday = new Date(lastMonday)
                    lastSunday.setDate(lastSunday.getDate() + 6)
                    from = lastMonday
                    to = lastSunday
                    break
                }
                case 'thisMonth':
                    from = new Date(today.getFullYear(), today.getMonth(), 1)
                    to = new Date(today)
                    break
                case 'lastMonth':
                    from = new Date(
                        today.getFullYear(),
                        today.getMonth() - 1,
                        1
                    )
                    to = new Date(today.getFullYear(), today.getMonth(), 0)
                    break
                case 'thisQuarter': {
                    const quarter = getQuarter(today)
                    from = quarter.start
                    to = new Date(today)
                    break
                }
                case 'lastQuarter': {
                    const prevQuarter = getPreviousQuarter(today)
                    from = prevQuarter.start
                    to = prevQuarter.end
                    break
                }
                case 'thisFY': {
                    const fy = getFinancialYear(today)
                    from = fy.start
                    to = new Date(today)
                    break
                }
                case 'lastFY': {
                    const lastYear = new Date(today)
                    lastYear.setFullYear(lastYear.getFullYear() - 1)
                    const lastFy = getFinancialYear(lastYear)
                    from = lastFy.start
                    to = lastFy.end
                    break
                }
                default:
                    return
            }

            setTempRange({ from, to })
            setSelectedPreset(preset)
        },
        [selectedPreset]
    )

    const handleApply = useCallback(() => {
        onChange(tempRange)
        onClose()
    }, [tempRange, onChange, onClose])

    const handleClear = useCallback(() => {
        setTempRange({ from: null, to: null })
        setSelectedPreset(null)
    }, [])

    // Group presets
    const groupedPresets = useMemo(() => {
        const groups = {
            days: presets.filter((p) => p.group === 'days'),
            periods: presets.filter((p) => p.group === 'periods'),
            financial: presets.filter((p) => p.group === 'financial'),
        }
        return groups
    }, [presets])

    // Custom header
    const customHeader = (
        <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-primary-500 to-primary-600">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                        <Calendar className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h4 className="font-display text-base font-semibold text-white">
                            {title || t('finance.dateFilter', 'Date Filter')}
                        </h4>
                        <p className="text-xs text-white/80 font-body">
                            {t('finance.selectDateRange', 'Select date range')}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                >
                    <X className="w-4 h-4 text-white" />
                </button>
            </div>
        </div>
    )

    // Footer
    const footer = (
        <div className="flex items-center justify-between">
            <div className="text-sm text-slate-600 dark:text-slate-400">
                {tempRange.from && tempRange.to ? (
                    <span>
                        {formatDate(tempRange.from)} -{' '}
                        {formatDate(tempRange.to)}
                    </span>
                ) : (
                    <span className="text-slate-400 dark:text-slate-500">
                        {t('dateRange.noDateSelected', 'No date selected')}
                    </span>
                )}
            </div>
            <div className="flex items-center gap-2.5">
                <button
                    type="button"
                    onClick={handleClear}
                    className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5"
                >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {t('common.clear', 'Clear')}
                </button>
                <button
                    type="button"
                    onClick={handleApply}
                    disabled={!tempRange.from || !tempRange.to}
                    className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-full text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    <Check className="w-4 h-4" />
                    {t('common.apply', 'Apply')}
                </button>
            </div>
        </div>
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            customHeader={customHeader}
            footer={footer}
            showCloseButton={false}
        >
            <div className="space-y-5">
                {/* Quick Presets */}
                <div>
                    <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        {t('dateRange.quickPresets', 'Quick Presets')}
                    </h5>

                    {/* Days Group */}
                    <div className="mb-4">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
                            {t('dateRange.days', 'Days')}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {groupedPresets.days.map((preset) => (
                                <button
                                    key={preset.key}
                                    type="button"
                                    onClick={() => handlePreset(preset.key)}
                                    className={clsx(
                                        'px-3 py-1.5 rounded-full text-sm font-medium border',
                                        selectedPreset === preset.key
                                            ? 'bg-primary-600 text-white border-primary-600'
                                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400'
                                    )}
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Periods Group */}
                    <div className="mb-4">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
                            {t('dateRange.periods', 'Periods')}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {groupedPresets.periods.map((preset) => (
                                <button
                                    key={preset.key}
                                    type="button"
                                    onClick={() => handlePreset(preset.key)}
                                    className={clsx(
                                        'px-3 py-1.5 rounded-full text-sm font-medium border',
                                        selectedPreset === preset.key
                                            ? 'bg-primary-600 text-white border-primary-600'
                                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400'
                                    )}
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Financial Group */}
                    <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
                            {t('dateRange.financial', 'Financial')}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {groupedPresets.financial.map((preset) => (
                                <button
                                    key={preset.key}
                                    type="button"
                                    onClick={() => handlePreset(preset.key)}
                                    className={clsx(
                                        'px-3 py-1.5 rounded-full text-sm font-medium border',
                                        selectedPreset === preset.key
                                            ? 'bg-primary-600 text-white border-primary-600'
                                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400'
                                    )}
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Custom Date Range */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                    <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        {t('dateRange.customRange', 'Custom Range')}
                    </h5>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                                {t('dateRange.from', 'From')}
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                <input
                                    type="date"
                                    value={
                                        tempRange.from
                                            ? formatDateForInput(tempRange.from)
                                            : ''
                                    }
                                    onChange={(e) => {
                                        const date = e.target.value
                                            ? new Date(e.target.value)
                                            : null
                                        setTempRange((prev) => ({
                                            ...prev,
                                            from: date,
                                        }))
                                        setSelectedPreset(null)
                                    }}
                                    className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                                {t('dateRange.to', 'To')}
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                <input
                                    type="date"
                                    value={
                                        tempRange.to
                                            ? formatDateForInput(tempRange.to)
                                            : ''
                                    }
                                    min={
                                        tempRange.from
                                            ? formatDateForInput(tempRange.from)
                                            : undefined
                                    }
                                    onChange={(e) => {
                                        const date = e.target.value
                                            ? new Date(e.target.value)
                                            : null
                                        setTempRange((prev) => ({
                                            ...prev,
                                            to: date,
                                        }))
                                        setSelectedPreset(null)
                                    }}
                                    className="w-full pl-10 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default DateRangeFilterModal
