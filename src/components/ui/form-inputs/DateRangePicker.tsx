/**
 * DateRangePicker - Premium fintech date range selector
 * Design: Refined luxury fintech with glass morphism and precise typography
 */
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'

// ===== Types =====
export interface DateRange {
    from: Date | null
    to: Date | null
}

export interface DateRangePickerProps {
    value: DateRange
    onChange: (range: DateRange) => void
    label?: string
    placeholder?: string
    className?: string
    disabled?: boolean
}

// ===== Date Utilities =====
const DAYS_IN_WEEK = 7
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

function getMonthDays(year: number, month: number): (Date | null)[] {
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()

    // Adjust for Monday start (0 = Monday, 6 = Sunday)
    let startPadding = firstDay.getDay() - 1
    if (startPadding < 0) startPadding = 6

    const days: (Date | null)[] = []

    // Padding for start
    for (let i = 0; i < startPadding; i++) {
        days.push(null)
    }

    // Actual days
    for (let day = 1; day <= daysInMonth; day++) {
        days.push(new Date(year, month, day))
    }

    // Padding for end to complete grid
    const remaining =
        (DAYS_IN_WEEK - (days.length % DAYS_IN_WEEK)) % DAYS_IN_WEEK
    for (let i = 0; i < remaining; i++) {
        days.push(null)
    }

    return days
}

function isSameDay(d1: Date | null, d2: Date | null): boolean {
    if (!d1 || !d2) return false
    return (
        d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate()
    )
}

function isInRange(date: Date, from: Date | null, to: Date | null): boolean {
    if (!from || !to || !date) return false
    const time = date.getTime()
    return time >= from.getTime() && time <= to.getTime()
}

function isToday(date: Date): boolean {
    return isSameDay(date, new Date())
}

function formatDate(date: Date | null): string {
    if (!date) return ''
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function formatMonthYear(date: Date): string {
    return date.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
    })
}

// ===== Preset Type =====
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
    // FY starts in April (month 3)
    const fyStartYear = month >= 3 ? year : year - 1
    return {
        start: new Date(fyStartYear, 3, 1), // April 1st
        end: new Date(fyStartYear + 1, 2, 31), // March 31st
    }
}

// Get quarter boundaries (Indian FY: Q1=Apr-Jun, Q2=Jul-Sep, Q3=Oct-Dec, Q4=Jan-Mar)
function getQuarter(date: Date): { start: Date; end: Date } {
    const month = date.getMonth()
    let quarterStart: Date
    let quarterEnd: Date

    if (month >= 3 && month <= 5) {
        // Q1: Apr-Jun
        quarterStart = new Date(date.getFullYear(), 3, 1)
        quarterEnd = new Date(date.getFullYear(), 5, 30)
    } else if (month >= 6 && month <= 8) {
        // Q2: Jul-Sep
        quarterStart = new Date(date.getFullYear(), 6, 1)
        quarterEnd = new Date(date.getFullYear(), 8, 30)
    } else if (month >= 9 && month <= 11) {
        // Q3: Oct-Dec
        quarterStart = new Date(date.getFullYear(), 9, 1)
        quarterEnd = new Date(date.getFullYear(), 11, 31)
    } else {
        // Q4: Jan-Mar
        quarterStart = new Date(date.getFullYear(), 0, 1)
        quarterEnd = new Date(date.getFullYear(), 2, 31)
    }

    return { start: quarterStart, end: quarterEnd }
}

function getPreviousQuarter(date: Date): { start: Date; end: Date } {
    const month = date.getMonth()
    let quarterStart: Date
    let quarterEnd: Date

    if (month >= 3 && month <= 5) {
        // Currently Q1, previous is Q4 of previous FY
        quarterStart = new Date(date.getFullYear(), 0, 1)
        quarterEnd = new Date(date.getFullYear(), 2, 31)
    } else if (month >= 6 && month <= 8) {
        // Currently Q2, previous is Q1
        quarterStart = new Date(date.getFullYear(), 3, 1)
        quarterEnd = new Date(date.getFullYear(), 5, 30)
    } else if (month >= 9 && month <= 11) {
        // Currently Q3, previous is Q2
        quarterStart = new Date(date.getFullYear(), 6, 1)
        quarterEnd = new Date(date.getFullYear(), 8, 30)
    } else {
        // Currently Q4, previous is Q3 of same calendar year
        quarterStart = new Date(date.getFullYear() - 1, 9, 1)
        quarterEnd = new Date(date.getFullYear() - 1, 11, 31)
    }

    return { start: quarterStart, end: quarterEnd }
}

// ===== Calendar Month Component =====
interface CalendarMonthProps {
    year: number
    month: number
    selectedRange: DateRange
    hoverDate: Date | null
    onDateClick: (date: Date) => void
    onDateHover: (date: Date | null) => void
    onNavigate: (direction: -1 | 1) => void
    showNavigation?: 'left' | 'right' | 'both'
}

const CalendarMonth: React.FC<CalendarMonthProps> = ({
    year,
    month,
    selectedRange,
    hoverDate,
    onDateClick,
    onDateHover,
    onNavigate,
    showNavigation = 'both',
}) => {
    const { t } = useTranslation()
    const days = useMemo(() => getMonthDays(year, month), [year, month])
    const monthDate = new Date(year, month, 1)

    // Determine the effective "to" for highlighting during selection
    const effectiveTo =
        selectedRange.from && !selectedRange.to && hoverDate
            ? hoverDate
            : selectedRange.to

    return (
        <div className="flex flex-col">
            {/* Month Header */}
            <div className="flex items-center justify-between mb-4 px-1">
                {showNavigation === 'left' || showNavigation === 'both' ? (
                    <button
                        type="button"
                        onClick={() => onNavigate(-1)}
                        className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center',
                            'text-slate-500 dark:text-slate-400',
                            'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                            'hover:text-slate-700 dark:hover:text-slate-200',
                            'transition-all duration-200 active:scale-95'
                        )}
                        aria-label={t('common.previousMonth', 'Previous month')}
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                ) : (
                    <div className="w-8" />
                )}

                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                    {formatMonthYear(monthDate)}
                </span>

                {showNavigation === 'right' || showNavigation === 'both' ? (
                    <button
                        type="button"
                        onClick={() => onNavigate(1)}
                        className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center',
                            'text-slate-500 dark:text-slate-400',
                            'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                            'hover:text-slate-700 dark:hover:text-slate-200',
                            'transition-all duration-200 active:scale-95'
                        )}
                        aria-label={t('common.nextMonth', 'Next month')}
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                ) : (
                    <div className="w-8" />
                )}
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-0.5 mb-2">
                {WEEKDAYS.map((day) => (
                    <div
                        key={day}
                        className="h-8 flex items-center justify-center text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider"
                    >
                        {day}
                    </div>
                ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-0.5">
                {days.map((date, idx) => {
                    if (!date) {
                        return <div key={`empty-${idx}`} className="h-9" />
                    }

                    const isSelected =
                        isSameDay(date, selectedRange.from) ||
                        isSameDay(date, selectedRange.to)
                    const isRangeStart = isSameDay(date, selectedRange.from)
                    const isRangeEnd = isSameDay(date, effectiveTo)
                    const inRange = isInRange(
                        date,
                        selectedRange.from,
                        effectiveTo
                    )
                    const isTodayDate = isToday(date)

                    return (
                        <button
                            key={date.toISOString()}
                            type="button"
                            onClick={() => onDateClick(date)}
                            onMouseEnter={() => onDateHover(date)}
                            onMouseLeave={() => onDateHover(null)}
                            className={clsx(
                                'h-9 text-sm font-medium rounded-lg relative',
                                'transition-all duration-150',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500-40 focus:ring-offset-1 dark:focus:ring-offset-slate-800',

                                // Range background (full width for middle days)
                                inRange &&
                                    !isSelected && [
                                        'bg-primary-50 dark:bg-slate-700',
                                        'text-primary-700 dark:text-primary-300',
                                    ],

                                // Selected day styling
                                isSelected && [
                                    'bg-primary-500 dark:bg-primary-600',
                                    'text-white',
                                    'shadow-xs shadow-primary-500-30',
                                    'hover:bg-primary-600 dark:hover:bg-primary-500',
                                ],

                                // Range start/end edge rounding
                                isRangeStart &&
                                    effectiveTo &&
                                    !isSameDay(
                                        selectedRange.from,
                                        effectiveTo
                                    ) &&
                                    'rounded-r-none',
                                isRangeEnd &&
                                    selectedRange.from &&
                                    !isSameDay(
                                        selectedRange.from,
                                        effectiveTo
                                    ) &&
                                    'rounded-l-none',

                                // Default state
                                !isSelected &&
                                    !inRange && [
                                        'text-slate-700 dark:text-slate-300',
                                        'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                                    ],

                                // Today indicator
                                isTodayDate &&
                                    !isSelected && [
                                        'ring-1 ring-inset ring-primary-400-50 dark:ring-slate-500',
                                    ]
                            )}
                        >
                            {date.getDate()}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

// ===== Main Component =====
export const DateRangePicker: React.FC<DateRangePickerProps> = ({
    value,
    onChange,
    label,
    placeholder,
    className,
    disabled = false,
}) => {
    const { t } = useTranslation()
    const containerRef = useRef<HTMLDivElement>(null)
    const [isOpen, setIsOpen] = useState(false)
    const [hoverDate, setHoverDate] = useState<Date | null>(null)

    // Internal selection state (committed on "Done")
    const [tempRange, setTempRange] = useState<DateRange>(value)

    // Calendar view state - show current and next month
    const [viewDate, setViewDate] = useState(() => {
        const base = value.from || new Date()
        return new Date(base.getFullYear(), base.getMonth(), 1)
    })

    // Sync temp range when value changes externally
    useEffect(() => {
        setTempRange(value)
    }, [value])

    // Reset view when opening
    useEffect(() => {
        if (isOpen) {
            const base = value.from || new Date()
            setViewDate(new Date(base.getFullYear(), base.getMonth(), 1))
            setTempRange(value)
        }
    }, [isOpen, value])

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false)
            }
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    // Close on Escape
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                setIsOpen(false)
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [isOpen])

    // Navigate months
    const handleNavigate = useCallback((direction: -1 | 1) => {
        setViewDate((prev) => {
            const newDate = new Date(prev)
            newDate.setMonth(newDate.getMonth() + direction)
            return newDate
        })
    }, [])

    // Handle date selection
    const handleDateClick = useCallback((date: Date) => {
        setTempRange((prev) => {
            // If no start date, or if we have both dates, start fresh
            if (!prev.from || (prev.from && prev.to)) {
                return { from: date, to: null }
            }

            // If clicking before the start date, swap
            if (date < prev.from) {
                return { from: date, to: prev.from }
            }

            // Set the end date
            return { from: prev.from, to: date }
        })
    }, [])

    // Apply preset
    const handlePreset = useCallback((preset: PresetKey) => {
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
            case 'last7Days': {
                from = new Date(today)
                from.setDate(from.getDate() - 6)
                to = new Date(today)
                break
            }
            case 'last30Days': {
                from = new Date(today)
                from.setDate(from.getDate() - 29)
                to = new Date(today)
                break
            }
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
            case 'lastMonth': {
                from = new Date(today.getFullYear(), today.getMonth() - 1, 1)
                to = new Date(today.getFullYear(), today.getMonth(), 0)
                break
            }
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
        setViewDate(new Date(from.getFullYear(), from.getMonth(), 1))
    }, [])

    // Handlers
    const handleClear = () => {
        setTempRange({ from: null, to: null })
    }

    const handleDone = () => {
        onChange(tempRange)
        setIsOpen(false)
    }

    // Display text
    const displayText = useMemo(() => {
        if (value.from && value.to) {
            if (isSameDay(value.from, value.to)) {
                return formatDate(value.from)
            }
            return `${formatDate(value.from)} - ${formatDate(value.to)}`
        }
        if (value.from) {
            return `${formatDate(value.from)} - ...`
        }
        return placeholder || t('common.selectDateRange', 'Select date range')
    }, [value, placeholder, t])

    // Second month
    const secondMonthDate = new Date(
        viewDate.getFullYear(),
        viewDate.getMonth() + 1,
        1
    )

    // Presets config
    const presets: { key: PresetKey; label: string }[] = [
        { key: 'today', label: t('dateRange.today', 'Today') },
        { key: 'yesterday', label: t('dateRange.yesterday', 'Yesterday') },
        { key: 'last7Days', label: t('dateRange.last7Days', 'Last 7 days') },
        { key: 'last30Days', label: t('dateRange.last30Days', 'Last 30 days') },
        { key: 'thisMonth', label: t('dateRange.thisMonth', 'This month') },
        { key: 'lastMonth', label: t('dateRange.lastMonth', 'Last month') },
        {
            key: 'thisQuarter',
            label: t('dateRange.thisQuarter', 'This quarter'),
        },
        {
            key: 'lastQuarter',
            label: t('dateRange.lastQuarter', 'Last quarter'),
        },
        { key: 'thisFY', label: t('dateRange.thisFY', 'This FY') },
        { key: 'lastFY', label: t('dateRange.lastFY', 'Last FY') },
    ]

    return (
        <div ref={containerRef} className={clsx('relative', className)}>
            {/* Label */}
            {label && (
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {label}
                </label>
            )}

            {/* Trigger Button */}
            <button
                type="button"
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className={clsx(
                    'w-full flex items-center gap-3 px-4 py-2.5',
                    'bg-white dark:bg-slate-800/80',
                    'border border-slate-200 dark:border-slate-700/80',
                    'rounded-xl',
                    'text-left text-sm',
                    'transition-all duration-200',
                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500-40 focus:border-primary-400',
                    disabled
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer',
                    isOpen && 'ring-2 ring-primary-500-40 border-primary-400'
                )}
            >
                <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                <span
                    className={clsx(
                        'flex-1 truncate',
                        value.from
                            ? 'text-slate-800 dark:text-slate-100 font-medium'
                            : 'text-slate-400 dark:text-slate-500'
                    )}
                >
                    {displayText}
                </span>
                {value.from && !disabled && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation()
                            onChange({ from: null, to: null })
                        }}
                        className={clsx(
                            'w-5 h-5 rounded-md flex items-center justify-center shrink-0',
                            'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300',
                            'hover:bg-slate-100 dark:hover:bg-slate-700',
                            'transition-colors duration-150'
                        )}
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
            </button>

            {/* Dropdown Panel */}
            {isOpen && (
                <div
                    className={clsx(
                        'absolute z-[100]',
                        'bg-white/95 dark:bg-slate-800/95',
                        'backdrop-blur-xl',
                        'border border-slate-200/80 dark:border-slate-700/80',
                        'rounded-2xl',
                        'shadow-2xl shadow-slate-900/10 dark:shadow-black/30',
                        'animate-fade-in',
                        'overflow-hidden',
                        // Position: open downward from top of page header
                        'top-full mt-2',
                        // Responsive positioning - right-aligned on mobile, left-aligned on desktop
                        'right-0 sm:right-auto sm:left-0'
                    )}
                >
                    <div className="flex flex-col sm:flex-row">
                        {/* Presets Panel */}
                        <div
                            className={clsx(
                                'flex flex-row sm:flex-col gap-1.5 p-3',
                                'border-b sm:border-b-0 sm:border-r border-slate-200/80 dark:border-slate-700/50',
                                'bg-slate-50/50 dark:bg-slate-900/30',
                                'overflow-x-auto sm:overflow-x-visible',
                                'sm:w-36'
                            )}
                        >
                            {presets.map((preset) => (
                                <button
                                    key={preset.key}
                                    type="button"
                                    onClick={() => handlePreset(preset.key)}
                                    className={clsx(
                                        'px-3 py-2 rounded-lg',
                                        'text-xs font-medium whitespace-nowrap',
                                        'transition-all duration-150',
                                        'hover:bg-white dark:hover:bg-slate-800',
                                        'hover:shadow-xs',
                                        'text-slate-600 dark:text-slate-400',
                                        'hover:text-slate-900 dark:hover:text-slate-100'
                                    )}
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>

                        {/* Calendars */}
                        <div className="p-4">
                            <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
                                {/* First Month */}
                                <CalendarMonth
                                    year={viewDate.getFullYear()}
                                    month={viewDate.getMonth()}
                                    selectedRange={tempRange}
                                    hoverDate={hoverDate}
                                    onDateClick={handleDateClick}
                                    onDateHover={setHoverDate}
                                    onNavigate={handleNavigate}
                                    showNavigation="left"
                                />

                                {/* Second Month */}
                                <CalendarMonth
                                    year={secondMonthDate.getFullYear()}
                                    month={secondMonthDate.getMonth()}
                                    selectedRange={tempRange}
                                    hoverDate={hoverDate}
                                    onDateClick={handleDateClick}
                                    onDateHover={setHoverDate}
                                    onNavigate={handleNavigate}
                                    showNavigation="right"
                                />
                            </div>

                            {/* Footer Actions */}
                            <div
                                className={clsx(
                                    'flex items-center justify-between gap-3 mt-5 pt-4',
                                    'border-t border-slate-200/80 dark:border-slate-700/50'
                                )}
                            >
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className={clsx(
                                        'px-4 py-2 rounded-lg',
                                        'text-sm font-medium',
                                        'text-slate-600 dark:text-slate-400',
                                        'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                                        'transition-all duration-150'
                                    )}
                                >
                                    {t('common.clear', 'Clear')}
                                </button>

                                <button
                                    type="button"
                                    onClick={handleDone}
                                    className={clsx(
                                        'px-5 py-2 rounded-lg',
                                        'text-sm font-semibold',
                                        'bg-primary-500 dark:bg-primary-600',
                                        'text-white',
                                        'hover:bg-primary-600 dark:hover:bg-primary-500',
                                        'shadow-xs shadow-primary-500-25',
                                        'transition-all duration-150',
                                        'active:scale-[0.98]'
                                    )}
                                >
                                    {t('common.done', 'Done')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default DateRangePicker
