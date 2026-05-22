/**
 * DatePicker - Premium fintech single date selector
 * Design: Refined Swiss Financial with precise typography and elegant interactions
 *
 * Features:
 * - Month/Year dropdown selectors
 * - Today and Clear buttons
 * - Week starts on Sunday
 * - Full dark mode support
 * - i18n support with react-i18next
 * - Glass morphism dropdown panel
 */
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    X,
} from 'lucide-react'

// ===== Types =====
export interface DatePickerProps {
    value: Date | null
    onChange: (date: Date | null) => void
    /** String value in YYYY-MM-DD format (or YYYY-MM-DD HH:mm:ss when enableTime is true) for form compatibility */
    stringValue?: string
    onStringChange?: (value: string) => void
    label?: string
    placeholder?: string
    className?: string
    disabled?: boolean
    /** Minimum selectable date */
    minDate?: Date
    /** Maximum selectable date */
    maxDate?: Date
    /** Size variant */
    size?: 'sm' | 'md' | 'lg'
    /** Show clear button */
    showClear?: boolean
    /** Format for display */
    displayFormat?: 'short' | 'medium' | 'long'
    /** Dropdown alignment - use 'right' when picker is on right side of container */
    align?: 'left' | 'right'
    /** Override trigger button className (replaces default border/radius/bg styles) */
    triggerClassName?: string
    /** Allow manual typing in dd-mm-yyyy format alongside calendar picker */
    typeable?: boolean
    /**
     * Enable time selection alongside date.
     * When true, after selecting a date the picker shows a time selection panel.
     * The output string format becomes "YYYY-MM-DD HH:mm:ss" (e.g. "2026-04-01 14:30:00").
     * User can optionally set time or skip (defaults to 00:00:00).
     */
    enableTime?: boolean
    /**
     * Display format for the time portion.
     * - `'24h'` (default): shows 00–23 hours (e.g. 14:30)
     * - `'12h'`: shows 1–12 hours with AM/PM toggle (e.g. 02:30 PM)
     *
     * This is a **display-only** setting. The stored/API value is always 24-hour
     * format: "YYYY-MM-DD HH:mm:ss" regardless of this prop.
     */
    timeFormat?: '24h' | '12h'
}

// ===== Constants =====
const DAYS_IN_WEEK = 7

// Week starts on Sunday
const WEEKDAYS_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
]

// Generate years for dropdown (50 years back, 10 years forward) - descending order
const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 61 }, (_, i) => currentYear + 15 - i)

// ===== Date Utilities =====
function getMonthDays(year: number, month: number): (Date | null)[] {
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()

    // Sunday start (0 = Sunday)
    const startPadding = firstDay.getDay()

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

function isToday(date: Date): boolean {
    return isSameDay(date, new Date())
}

function isDateDisabled(date: Date, minDate?: Date, maxDate?: Date): boolean {
    if (minDate && date < minDate) return true
    if (maxDate && date > maxDate) return true
    return false
}

function formatDateDisplay(
    date: Date | null,
    format: 'short' | 'medium' | 'long' = 'medium'
): string {
    if (!date) return ''

    const options: Intl.DateTimeFormatOptions =
        format === 'short'
            ? { day: '2-digit', month: '2-digit', year: 'numeric' }
            : format === 'long'
              ? { day: 'numeric', month: 'long', year: 'numeric' }
              : { day: '2-digit', month: 'short', year: 'numeric' }

    return date.toLocaleDateString('en-IN', options)
}

function dateToString(date: Date | null): string {
    if (!date) return ''
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

function stringToDate(str: string): Date | null {
    if (!str) return null
    const [year, month, day] = str.split('-').map(Number)
    if (!year || !month || !day) return null
    return new Date(year, month - 1, day)
}

/** Format YYYY-MM-DD → DD-MM-YYYY for typeable input display */
function toDisplayString(str: string): string {
    if (!str) return ''
    const [y, m, d] = str.split('-')
    if (!y || !m || !d) return str
    return `${d}-${m}-${y}`
}

/** Parse DD-MM-YYYY → YYYY-MM-DD, returns '' for invalid */
function fromDisplayString(display: string): string {
    if (!display) return ''
    const [d, m, y] = display.split('-')
    if (!d || !m || !y || y.length !== 4) return ''
    const day = parseInt(d, 10)
    const month = parseInt(m, 10)
    const year = parseInt(y, 10)
    if (isNaN(day) || isNaN(month) || isNaN(year)) return ''
    if (month < 1 || month > 12 || day < 1 || day > 31) return ''
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
}

/** Auto-insert dashes as user types digits: 2203 → 22-03- */
function autoFormatDateInput(raw: string): string {
    const digits = raw.replace(/[^0-9]/g, '').slice(0, 8)
    if (digits.length <= 2) return digits
    if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`
    return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`
}

/**
 * Combines a date string (YYYY-MM-DD) and time (HH:mm) into API datetime format.
 * Output: "YYYY-MM-DD HH:mm:ss" (e.g. "2026-04-01 14:30:00")
 */
function toDateTimeString(
    dateStr: string,
    hours: number,
    minutes: number
): string {
    const hh = String(hours).padStart(2, '0')
    const mm = String(minutes).padStart(2, '0')
    return `${dateStr} ${hh}:${mm}:00`
}

/**
 * Extracts date part (YYYY-MM-DD) from a datetime string "YYYY-MM-DD HH:mm:ss".
 * Falls back to the full string if no space separator is found.
 */
function extractDatePart(str: string): string {
    if (!str) return ''
    return str.split(' ')[0]
}

/**
 * Extracts hours and minutes from a datetime string "YYYY-MM-DD HH:mm:ss".
 * Returns { hours: 0, minutes: 0 } if no time component is found.
 */
function extractTimeParts(str: string): { hours: number; minutes: number } {
    if (!str) return { hours: 0, minutes: 0 }
    const parts = str.split(' ')
    if (parts.length < 2) return { hours: 0, minutes: 0 }
    const [hh, mm] = parts[1].split(':').map(Number)
    return { hours: hh || 0, minutes: mm || 0 }
}

// ===== 12h ↔ 24h conversion helpers =====

/** Convert 24h hours (0–23) to 12h display: { display: 1–12, period: 'AM'|'PM' } */
function to12h(h24: number): { display: number; period: 'AM' | 'PM' } {
    const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM'
    let display = h24 % 12
    if (display === 0) display = 12
    return { display, period }
}

/** Convert 12h display hour (1–12) + period back to 24h (0–23) */
function to24h(h12: number, period: 'AM' | 'PM'): number {
    if (period === 'AM') return h12 === 12 ? 0 : h12
    return h12 === 12 ? 12 : h12 + 12
}

/** Format time for display: "14:30" (24h) or "02:30 PM" (12h) */
function formatTimeDisplay(
    hours: number,
    minutes: number,
    format: '24h' | '12h'
): string {
    const mm = String(minutes).padStart(2, '0')
    if (format === '24h') {
        return `${String(hours).padStart(2, '0')}:${mm}`
    }
    const { display, period } = to12h(hours)
    return `${String(display).padStart(2, '0')}:${mm} ${period}`
}

// ===== Time Picker Panel — shown after date selection when enableTime is true =====

/** Generate an array of numbers from start..start+count-1 for time selector */
const range = (count: number, start = 0) =>
    Array.from({ length: count }, (_, i) => start + i)

interface TimePickerPanelProps {
    hours: number
    minutes: number
    onHoursChange: (h: number) => void
    onMinutesChange: (m: number) => void
    onConfirm: () => void
    onBack: () => void
    selectedDateLabel: string
    /** Display format: '24h' shows 0–23, '12h' shows 1–12 with AM/PM toggle */
    timeFormat: '24h' | '12h'
}

/**
 * Inline time selection panel displayed inside the DatePicker dropdown.
 * Supports both 24h (0–23) and 12h (1–12 + AM/PM) display formats.
 * Internal state always uses 24h — conversion happens at the display layer only.
 * Confirm applies the selected time; Back returns to calendar view.
 */
const TimePickerPanel: React.FC<TimePickerPanelProps> = ({
    hours,
    minutes,
    onHoursChange,
    onMinutesChange,
    onConfirm,
    onBack,
    selectedDateLabel,
    timeFormat,
}) => {
    const { t } = useTranslation()
    const hoursRef = useRef<HTMLDivElement>(null)
    const minutesRef = useRef<HTMLDivElement>(null)

    const is12h = timeFormat === '12h'

    // Derive 12h display values from the 24h source-of-truth
    const { display: display12h, period } = to12h(hours)

    // Scroll selected hour/minute into view on mount and when AM/PM toggles
    useEffect(() => {
        if (hoursRef.current) {
            const el = hoursRef.current.querySelector('[data-selected="true"]')
            if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' })
        }
        if (minutesRef.current) {
            const el = minutesRef.current.querySelector(
                '[data-selected="true"]'
            )
            if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' })
        }
    }, [period])

    /** Handle hour click — translates from display value back to 24h */
    const handleHourClick = useCallback(
        (displayHour: number) => {
            if (is12h) {
                onHoursChange(to24h(displayHour, period))
            } else {
                onHoursChange(displayHour)
            }
        },
        [is12h, period, onHoursChange]
    )

    /** Toggle AM ↔ PM — converts current hour to the opposite period */
    const handlePeriodToggle = useCallback(
        (newPeriod: 'AM' | 'PM') => {
            if (newPeriod === period) return
            onHoursChange(to24h(display12h, newPeriod))
        },
        [period, display12h, onHoursChange]
    )

    // Hour options: 0–23 for 24h, 1–12 for 12h
    const hourOptions = is12h ? range(12, 1) : range(24)
    const selectedDisplayHour = is12h ? display12h : hours

    return (
        <div className="flex flex-col">
            {/* ── Header: selected date + live time badge ── */}
            <div className="px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-700">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                            {t('calendar.selectedDate', 'Selected date')}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                            {selectedDateLabel}
                        </p>
                    </div>
                    {/* Live time badge — shows currently selected time with a pulse dot */}
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-700/50">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse" />
                        <span className="text-xs font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                            {formatTimeDisplay(hours, minutes, timeFormat)}
                        </span>
                    </div>
                </div>
            </div>

            {/* ── Time label + optional AM/PM toggle ── */}
            <div className="px-4 pt-3 pb-2 flex items-center justify-between">
                <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    {t('calendar.selectTime', 'Select time (optional)')}
                </p>

                {/* AM/PM toggle — only rendered in 12h mode */}
                {is12h && (
                    <div className="flex rounded-md border border-slate-200 dark:border-slate-600 overflow-hidden">
                        {(['AM', 'PM'] as const).map((p) => (
                            <button
                                key={p}
                                type="button"
                                onClick={() => handlePeriodToggle(p)}
                                className={clsx(
                                    'px-2.5 py-1 text-[11px] font-semibold transition-colors duration-100',
                                    p === period
                                        ? 'bg-primary-500 dark:bg-primary-600 text-white'
                                        : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                )}
                            >
                                {p}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* ── Hour & Minute scrollable columns with separator ── */}
            <div className="flex gap-2 px-4 pb-3">
                {/* Hours column */}
                <div className="flex-1 flex flex-col">
                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 mb-1 text-center">
                        {t('calendar.hour', 'Hour')}
                    </span>
                    <div
                        ref={hoursRef}
                        className="h-[160px] overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/40 scroll-smooth"
                    >
                        {hourOptions.map((h) => {
                            const isSelected = h === selectedDisplayHour
                            return (
                                <button
                                    key={h}
                                    type="button"
                                    data-selected={isSelected}
                                    onClick={() => handleHourClick(h)}
                                    className={clsx(
                                        'w-full py-1.5 text-center text-sm tabular-nums transition-all duration-100',
                                        isSelected
                                            ? 'bg-primary-500 dark:bg-primary-600 text-white font-semibold shadow-sm'
                                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50'
                                    )}
                                >
                                    {String(h).padStart(2, '0')}
                                </button>
                            )
                        })}
                    </div>
                </div>

                {/* Colon separator between columns */}
                <div className="flex items-center pt-4">
                    <span className="text-lg font-bold text-slate-300 dark:text-slate-600">
                        :
                    </span>
                </div>

                {/* Minutes column */}
                <div className="flex-1 flex flex-col">
                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 mb-1 text-center">
                        {t('calendar.minute', 'Minute')}
                    </span>
                    <div
                        ref={minutesRef}
                        className="h-[160px] overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/40 scroll-smooth"
                    >
                        {range(60).map((m) => {
                            const isSelected = m === minutes
                            return (
                                <button
                                    key={m}
                                    type="button"
                                    data-selected={isSelected}
                                    onClick={() => onMinutesChange(m)}
                                    className={clsx(
                                        'w-full py-1.5 text-center text-sm tabular-nums transition-all duration-100',
                                        isSelected
                                            ? 'bg-primary-500 dark:bg-primary-600 text-white font-semibold shadow-sm'
                                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50'
                                    )}
                                >
                                    {String(m).padStart(2, '0')}
                                </button>
                            )
                        })}
                    </div>
                </div>
            </div>

            {/* ── Footer: Back + Confirm ── */}
            <div
                className={clsx(
                    'flex items-center justify-between px-4 py-2.5',
                    'border-t border-slate-200 dark:border-slate-700',
                    'bg-slate-50 dark:bg-slate-900/50'
                )}
            >
                <button
                    type="button"
                    onClick={onBack}
                    className={clsx(
                        'px-3 py-1.5 rounded-lg',
                        'text-sm font-medium',
                        'text-slate-600 dark:text-slate-400',
                        'hover:bg-slate-100 dark:hover:bg-slate-800',
                        'transition-colors duration-150'
                    )}
                >
                    {t('calendar.back', 'Back')}
                </button>
                <button
                    type="button"
                    onClick={onConfirm}
                    className={clsx(
                        'px-4 py-1.5 rounded-lg',
                        'text-sm font-semibold',
                        'bg-primary-500 dark:bg-primary-600',
                        'text-white',
                        'hover:bg-primary-600 dark:hover:bg-primary-500',
                        'shadow-xs shadow-primary-500/25',
                        'transition-all duration-150',
                        'active:scale-[0.98]'
                    )}
                >
                    {t('calendar.confirm', 'Confirm')}
                </button>
            </div>
        </div>
    )
}

// ===== Month/Year Selector Component =====
interface MonthYearSelectorProps {
    year: number
    month: number
    onYearChange: (year: number) => void
    onMonthChange: (month: number) => void
    onNavigate: (direction: -1 | 1) => void
}

const MonthYearSelector: React.FC<MonthYearSelectorProps> = ({
    year,
    month,
    onYearChange,
    onMonthChange,
    onNavigate,
}) => {
    const { t } = useTranslation()
    const [showMonthDropdown, setShowMonthDropdown] = useState(false)
    const [showYearDropdown, setShowYearDropdown] = useState(false)
    const monthRef = useRef<HTMLDivElement>(null)
    const yearRef = useRef<HTMLDivElement>(null)
    const yearDropdownRef = useRef<HTMLDivElement>(null)

    // Close dropdowns on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                monthRef.current &&
                !monthRef.current.contains(e.target as Node)
            ) {
                setShowMonthDropdown(false)
            }
            if (
                yearRef.current &&
                !yearRef.current.contains(e.target as Node)
            ) {
                setShowYearDropdown(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // Scroll to current/selected year when dropdown opens
    useEffect(() => {
        if (showYearDropdown && yearDropdownRef.current) {
            // Find the index of the selected year in the YEARS array
            const yearIndex = YEARS.indexOf(year)
            if (yearIndex !== -1) {
                // Each year button is approximately 36px (py-2 = 8px*2 + text ~20px)
                const scrollTop = Math.max(0, yearIndex * 36 - 36) // Show one year above
                yearDropdownRef.current.scrollTop = scrollTop
            }
        }
    }, [showYearDropdown, year])

    const translatedMonths = useMemo(
        () => MONTHS.map((m) => t(`calendar.months.${m.toLowerCase()}`, m)),
        [t]
    )

    return (
        <div className="flex items-center justify-between mb-4">
            {/* Previous Month */}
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
                aria-label={t('calendar.previousMonth', 'Previous month')}
            >
                <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Month/Year Selectors */}
            <div className="flex items-center gap-1">
                {/* Month Dropdown */}
                <div ref={monthRef} className="relative">
                    <button
                        type="button"
                        onClick={() => {
                            setShowMonthDropdown(!showMonthDropdown)
                            setShowYearDropdown(false)
                        }}
                        className={clsx(
                            'flex items-center gap-1 px-2 py-1 rounded-lg',
                            'text-sm font-semibold text-slate-800 dark:text-slate-100',
                            'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                            'transition-all duration-200',
                            showMonthDropdown &&
                                'bg-slate-100 dark:bg-slate-700/50'
                        )}
                    >
                        {translatedMonths[month]}
                        <ChevronDown
                            className={clsx(
                                'w-3.5 h-3.5 transition-transform duration-200',
                                showMonthDropdown && 'rotate-180'
                            )}
                        />
                    </button>

                    {showMonthDropdown && (
                        <div
                            className={clsx(
                                'absolute top-full left-0 mt-1 z-20',
                                'w-36 max-h-48 overflow-y-auto',
                                'bg-white dark:bg-slate-800',
                                'border border-slate-200 dark:border-slate-700',
                                'rounded-xl shadow-xl shadow-slate-200/50 dark:shadow-black/30',
                                'animate-fade-in'
                            )}
                        >
                            {translatedMonths.map((monthName, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => {
                                        onMonthChange(idx)
                                        setShowMonthDropdown(false)
                                    }}
                                    className={clsx(
                                        'w-full px-3 py-2 text-left text-sm',
                                        'transition-colors duration-150',
                                        idx === month
                                            ? 'bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300 font-semibold'
                                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                    )}
                                >
                                    {monthName}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Year Dropdown */}
                <div ref={yearRef} className="relative">
                    <button
                        type="button"
                        onClick={() => {
                            setShowYearDropdown(!showYearDropdown)
                            setShowMonthDropdown(false)
                        }}
                        className={clsx(
                            'flex items-center gap-1 px-2 py-1 rounded-lg',
                            'text-sm font-semibold text-slate-800 dark:text-slate-100',
                            'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                            'transition-all duration-200',
                            showYearDropdown &&
                                'bg-slate-100 dark:bg-slate-700/50'
                        )}
                    >
                        {year}
                        <ChevronDown
                            className={clsx(
                                'w-3.5 h-3.5 transition-transform duration-200',
                                showYearDropdown && 'rotate-180'
                            )}
                        />
                    </button>

                    {showYearDropdown && (
                        <div
                            ref={yearDropdownRef}
                            className={clsx(
                                'absolute top-full right-0 mt-1 z-20',
                                'w-24 max-h-48 overflow-y-auto',
                                'bg-white dark:bg-slate-800',
                                'border border-slate-200 dark:border-slate-700',
                                'rounded-xl shadow-xl shadow-slate-200/50 dark:shadow-black/30',
                                'animate-fade-in'
                            )}
                        >
                            {YEARS.map((y) => (
                                <button
                                    key={y}
                                    type="button"
                                    onClick={() => {
                                        onYearChange(y)
                                        setShowYearDropdown(false)
                                    }}
                                    className={clsx(
                                        'w-full px-3 py-2 text-center text-sm tabular-nums',
                                        'transition-colors duration-150',
                                        y === year
                                            ? 'bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300 font-semibold'
                                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                    )}
                                >
                                    {y}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Next Month */}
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
                aria-label={t('calendar.nextMonth', 'Next month')}
            >
                <ChevronRight className="w-4 h-4" />
            </button>
        </div>
    )
}

// ===== Calendar Grid Component =====
interface CalendarGridProps {
    year: number
    month: number
    selectedDate: Date | null
    onDateSelect: (date: Date) => void
    minDate?: Date
    maxDate?: Date
}

const CalendarGrid: React.FC<CalendarGridProps> = ({
    year,
    month,
    selectedDate,
    onDateSelect,
    minDate,
    maxDate,
}) => {
    const { t } = useTranslation()
    const days = useMemo(() => getMonthDays(year, month), [year, month])

    const translatedWeekdays = useMemo(
        () =>
            WEEKDAYS_SHORT.map((d, i) =>
                t(
                    `calendar.weekdays.${['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][i]}`,
                    d
                )
            ),
        [t]
    )

    return (
        <>
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
                {translatedWeekdays.map((day, idx) => (
                    <div
                        key={idx}
                        className={clsx(
                            'h-8 flex items-center justify-center',
                            'text-[11px] font-semibold uppercase tracking-wider',
                            'text-slate-400 dark:text-slate-500'
                        )}
                    >
                        {day}
                    </div>
                ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1">
                {days.map((date, idx) => {
                    if (!date) {
                        return <div key={`empty-${idx}`} className="h-9" />
                    }

                    const isSelected = isSameDay(date, selectedDate)
                    const isTodayDate = isToday(date)
                    const isDisabled = isDateDisabled(date, minDate, maxDate)

                    return (
                        <button
                            key={date.toISOString()}
                            type="button"
                            onClick={() => !isDisabled && onDateSelect(date)}
                            disabled={isDisabled}
                            className={clsx(
                                'h-9 w-full text-sm font-medium rounded-lg relative',
                                'transition-all duration-150',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500-40 focus:ring-offset-1 dark:focus:ring-offset-slate-800',

                                // Disabled state
                                isDisabled && 'opacity-40 cursor-not-allowed',

                                // Selected day styling
                                isSelected &&
                                    !isDisabled && [
                                        'bg-primary-500 dark:bg-primary-600',
                                        'text-white',
                                        'shadow-xs shadow-primary-500-30',
                                        'hover:bg-primary-600 dark:hover:bg-primary-500',
                                    ],

                                // Today indicator (not selected)
                                isTodayDate &&
                                    !isSelected && [
                                        'ring-2 ring-inset ring-primary-400 dark:ring-primary-500',
                                        'text-primary-600 dark:text-primary-400 font-bold',
                                    ],

                                // Default state
                                !isSelected &&
                                    !isTodayDate &&
                                    !isDisabled && [
                                        'text-slate-700 dark:text-slate-300',
                                        'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                                    ]
                            )}
                        >
                            {date.getDate()}
                        </button>
                    )
                })}
            </div>
        </>
    )
}

// ===== Main DatePicker Component =====
// ===== Variant styles for the trigger button =====
const TRIGGER_VARIANTS = {
    default: {
        base: 'bg-white dark:bg-slate-800 border-2 rounded-xl',
        closed: 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600',
        open: 'border-primary-500 dark:border-primary-400 ring-2 ring-slate-500',
        disabled: 'border-slate-200 dark:border-slate-700',
    },
    // Matches the Input component's default variant 1:1
    outline: {
        base: 'bg-white/80 dark:bg-slate-800 backdrop-blur-sm border rounded-lg shadow-sm',
        closed: 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-500',
        open: 'border-primary-400 dark:border-primary-500 ring-4 ring-primary-100 dark:ring-primary-800',
        disabled:
            'border-slate-200 dark:border-slate-600 bg-slate-100/80 dark:bg-slate-700',
    },
    ghost: {
        base: 'bg-transparent border border-transparent rounded-lg',
        closed: 'hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:border-slate-200 dark:hover:border-slate-700',
        open: 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
        disabled: '',
    },
} as const

export const DatePicker: React.FC<DatePickerProps> = ({
    value,
    onChange,
    stringValue,
    onStringChange,
    label,
    placeholder,
    className,
    disabled = false,
    minDate,
    maxDate,
    size = 'md',
    showClear = true,
    displayFormat = 'medium',
    align = 'left',
    triggerClassName,
    typeable = false,
    enableTime = false,
    timeFormat = '24h',
}) => {
    const { t } = useTranslation()
    const containerRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const typeableWrapRef = useRef<HTMLDivElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const [isOpen, setIsOpen] = useState(false)
    const [typedValue, setTypedValue] = useState('')
    const [isTyping, setIsTyping] = useState(false)
    const [position, setPosition] = useState<{
        top: number
        left: number
    } | null>(null)

    // ── Time selection state (only used when enableTime is true) ──────────
    // showTimePicker: toggled to true after a date is selected in the calendar
    const [showTimePicker, setShowTimePicker] = useState(false)
    // Holds the date chosen in the calendar grid before time confirmation
    const [pendingDate, setPendingDate] = useState<Date | null>(null)
    // Selected hour (0-23) and minute (0-59)
    const [selectedHours, setSelectedHours] = useState(0)
    const [selectedMinutes, setSelectedMinutes] = useState(0)

    // Calculate position - called when opening
    const calculatePosition = useCallback(() => {
        const el = typeable ? typeableWrapRef.current : triggerRef.current
        if (!el) return null

        const rect = el.getBoundingClientRect()
        const dropdownWidth = 280
        const dropdownHeight = 380

        let left = align === 'right' ? rect.right - dropdownWidth : rect.left

        if (left < 8) left = 8
        if (left + dropdownWidth > window.innerWidth - 8) {
            left = window.innerWidth - dropdownWidth - 8
        }

        let top = rect.bottom + 8
        if (top + dropdownHeight > window.innerHeight - 8) {
            const topAbove = rect.top - dropdownHeight - 8
            if (topAbove > 8) {
                top = topAbove
            }
        }

        return { top, left }
    }, [align])

    // Handle open state change - calculate position before showing
    const handleOpen = useCallback(() => {
        if (disabled) return

        if (!isOpen) {
            // Calculate position first, then open
            const pos = calculatePosition()
            if (pos) {
                setPosition(pos)
                setIsOpen(true)
            }
        } else {
            setIsOpen(false)
            setPosition(null)
        }
    }, [disabled, isOpen, calculatePosition])

    // Update position on scroll/resize while open
    useEffect(() => {
        if (!isOpen) return

        const updatePosition = () => {
            const pos = calculatePosition()
            if (pos) setPosition(pos)
        }

        window.addEventListener('scroll', updatePosition, true)
        window.addEventListener('resize', updatePosition)

        return () => {
            window.removeEventListener('scroll', updatePosition, true)
            window.removeEventListener('resize', updatePosition)
        }
    }, [isOpen, calculatePosition])

    // Handle both Date and string values.
    // When enableTime is active, stringValue may include a time suffix ("YYYY-MM-DD HH:mm:ss")
    // — extractDatePart strips the time so stringToDate can parse the date portion.
    const effectiveValue = useMemo(() => {
        if (value) return value
        if (stringValue) return stringToDate(extractDatePart(stringValue))
        return null
    }, [value, stringValue])

    // Sync typed value when external value changes (not while user is typing)
    useEffect(() => {
        if (!isTyping) {
            setTypedValue(
                toDisplayString(
                    stringValue ||
                        (effectiveValue ? dateToString(effectiveValue) : '')
                )
            )
        }
    }, [stringValue, effectiveValue, isTyping])

    // Calendar view state
    const [viewDate, setViewDate] = useState(() => {
        const base = effectiveValue || new Date()
        return new Date(base.getFullYear(), base.getMonth(), 1)
    })

    // Reset view when opening
    useEffect(() => {
        if (isOpen && effectiveValue) {
            setViewDate(
                new Date(
                    effectiveValue.getFullYear(),
                    effectiveValue.getMonth(),
                    1
                )
            )
        }
    }, [isOpen, effectiveValue])

    // Close on outside click — also reset time picker state
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node
            // Check if click is outside both container and dropdown
            const isOutsideContainer =
                containerRef.current && !containerRef.current.contains(target)
            const isOutsideDropdown =
                dropdownRef.current && !dropdownRef.current.contains(target)

            if (isOutsideContainer && isOutsideDropdown) {
                setIsOpen(false)
                setShowTimePicker(false)
            }
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    // Close on Escape — also reset time picker state
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                setIsOpen(false)
                setShowTimePicker(false)
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [isOpen])

    // Handlers
    const handleNavigate = useCallback((direction: -1 | 1) => {
        setViewDate((prev) => {
            const newDate = new Date(prev)
            newDate.setMonth(newDate.getMonth() + direction)
            return newDate
        })
    }, [])

    const handleMonthChange = useCallback((month: number) => {
        setViewDate((prev) => new Date(prev.getFullYear(), month, 1))
    }, [])

    const handleYearChange = useCallback((year: number) => {
        setViewDate((prev) => new Date(year, prev.getMonth(), 1))
    }, [])

    const handleDateSelect = useCallback(
        (date: Date) => {
            if (enableTime) {
                // When time is enabled, don't close — show the time picker panel instead
                setPendingDate(date)
                // Preserve previously selected time (or extract from current stringValue)
                const existingTime = stringValue
                    ? extractTimeParts(stringValue)
                    : { hours: 0, minutes: 0 }
                setSelectedHours(existingTime.hours)
                setSelectedMinutes(existingTime.minutes)
                setShowTimePicker(true)
            } else {
                // Standard behaviour: select date and close
                onChange(date)
                onStringChange?.(dateToString(date))
                setIsOpen(false)
            }
        },
        [onChange, onStringChange, enableTime, stringValue]
    )

    /** Called when user confirms the time selection — commits date+time and closes */
    const handleTimeConfirm = useCallback(() => {
        if (!pendingDate) return
        const dateStr = dateToString(pendingDate)
        const dateTimeStr = toDateTimeString(
            dateStr,
            selectedHours,
            selectedMinutes
        )
        onChange(pendingDate)
        onStringChange?.(dateTimeStr)
        setShowTimePicker(false)
        setPendingDate(null)
        setIsOpen(false)
    }, [pendingDate, selectedHours, selectedMinutes, onChange, onStringChange])

    /** Go back from time picker to calendar view without losing selection */
    const handleTimeBack = useCallback(() => {
        setShowTimePicker(false)
    }, [])

    const handleClear = useCallback(
        (e: React.MouseEvent) => {
            e.stopPropagation()
            onChange(null)
            onStringChange?.('')
            // Reset time state when clearing
            setShowTimePicker(false)
            setPendingDate(null)
            setSelectedHours(0)
            setSelectedMinutes(0)
        },
        [onChange, onStringChange]
    )

    const handleToday = useCallback(() => {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        handleDateSelect(today)
    }, [handleDateSelect])

    // Typeable input handlers
    const handleTypeableChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const formatted = autoFormatDateInput(e.target.value)
            setTypedValue(formatted)
            setIsTyping(true)

            // If fully typed (dd-mm-yyyy = 10 chars), try to parse and apply
            if (formatted.length === 10) {
                const isoDate = fromDisplayString(formatted)
                if (isoDate) {
                    const parsed = stringToDate(isoDate)
                    if (parsed) {
                        onChange(parsed)
                        onStringChange?.(isoDate)
                        setViewDate(
                            new Date(parsed.getFullYear(), parsed.getMonth(), 1)
                        )
                    }
                }
            }
        },
        [onChange, onStringChange]
    )

    const handleTypeableBlur = useCallback(() => {
        setIsTyping(false)
        // On blur, if incomplete or invalid, revert to current value
        if (typedValue.length > 0 && typedValue.length < 10) {
            setTypedValue(
                toDisplayString(
                    stringValue ||
                        (effectiveValue ? dateToString(effectiveValue) : '')
                )
            )
        } else if (typedValue.length === 10) {
            const isoDate = fromDisplayString(typedValue)
            if (!isoDate) {
                setTypedValue(
                    toDisplayString(
                        stringValue ||
                            (effectiveValue ? dateToString(effectiveValue) : '')
                    )
                )
            }
        }
    }, [typedValue, stringValue, effectiveValue])

    // Display text
    const displayText = useMemo(() => {
        if (effectiveValue) {
            const dateDisplay = formatDateDisplay(effectiveValue, displayFormat)
            // When enableTime is active, append the time in the chosen display format (24h or 12h)
            if (enableTime && stringValue && stringValue.includes(' ')) {
                const { hours, minutes } = extractTimeParts(stringValue)
                return `${dateDisplay} ${formatTimeDisplay(hours, minutes, timeFormat)}`
            }
            return dateDisplay
        }
        return placeholder || t('calendar.selectDate', 'Select date')
    }, [effectiveValue, placeholder, displayFormat, t, enableTime, stringValue])

    // Size classes
    const sizeClasses = {
        sm: 'h-8 px-2.5 text-xs',
        md: 'h-10 px-3 text-sm',
        lg: 'h-12 px-4 text-base',
    }

    return (
        <div ref={containerRef} className={clsx('relative', className)}>
            {/* Label */}
            {label && (
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {label}
                </label>
            )}

            {/* Trigger — typeable input or click-only button */}
            {typeable ? (
                <div
                    ref={typeableWrapRef}
                    className={clsx(
                        'w-full flex items-center gap-2',
                        sizeClasses[size],
                        'bg-white dark:bg-slate-800',
                        'border rounded-lg',
                        'transition-all duration-200',
                        disabled
                            ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-600'
                            : isOpen
                              ? 'border-primary-400 dark:border-primary-500'
                              : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-500'
                    )}
                >
                    <input
                        type="text"
                        inputMode="numeric"
                        placeholder={placeholder || 'DD-MM-YYYY'}
                        value={typedValue}
                        onChange={handleTypeableChange}
                        onBlur={handleTypeableBlur}
                        onFocus={() => setIsTyping(true)}
                        disabled={disabled}
                        className={clsx(
                            'flex-1 min-w-0 bg-transparent outline-none',
                            'text-slate-900 dark:text-slate-100',
                            'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                            'tabular-nums'
                        )}
                        maxLength={10}
                    />
                    {showClear && effectiveValue && !disabled && (
                        <span
                            role="button"
                            tabIndex={0}
                            onClick={handleClear}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ')
                                    handleClear(
                                        e as unknown as React.MouseEvent
                                    )
                            }}
                            className="w-5 h-5 rounded flex items-center justify-center shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={handleOpen}
                        disabled={disabled}
                        tabIndex={-1}
                        className="shrink-0 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    >
                        <Calendar className="w-4 h-4" />
                    </button>
                </div>
            ) : (
                <button
                    ref={triggerRef}
                    type="button"
                    onClick={handleOpen}
                    disabled={disabled}
                    className={
                        triggerClassName ??
                        clsx(
                            'w-full flex items-center gap-3',
                            sizeClasses[size],
                            'bg-white dark:bg-slate-800',
                            'border rounded-lg',
                            'text-left',
                            'transition-all duration-200',
                            'focus:outline-hidden',
                            disabled
                                ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-600'
                                : [
                                      'cursor-pointer',
                                      isOpen
                                          ? 'border-primary-400 dark:border-primary-500'
                                          : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-500 focus:border-primary-400 dark:focus:border-primary-500',
                                  ]
                        )
                    }
                >
                    <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                    <span
                        className={clsx(
                            'flex-1 truncate',
                            effectiveValue
                                ? 'text-slate-900 dark:text-slate-100'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    >
                        {displayText}
                    </span>
                    {showClear && effectiveValue && !disabled && (
                        <span
                            role="button"
                            tabIndex={0}
                            onClick={handleClear}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ')
                                    handleClear(
                                        e as unknown as React.MouseEvent
                                    )
                            }}
                            className={clsx(
                                'w-6 h-6 rounded-md flex items-center justify-center shrink-0',
                                'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300',
                                'hover:bg-slate-100 dark:hover:bg-slate-700',
                                'transition-colors duration-150',
                                'cursor-pointer'
                            )}
                        >
                            <X className="w-4 h-4" />
                        </span>
                    )}
                </button>
            )}

            {/* Dropdown Panel - Rendered via Portal to escape overflow containers */}
            {isOpen &&
                position &&
                createPortal(
                    <div
                        ref={dropdownRef}
                        className={clsx(
                            'fixed z-[10000]',
                            'w-[280px]',
                            'bg-white dark:bg-slate-800',
                            'border border-slate-200 dark:border-slate-700',
                            'rounded-lg',
                            'shadow-2xl shadow-slate-900/10 dark:shadow-black/40',
                            'animate-fade-in',
                            'overflow-hidden'
                        )}
                        style={{
                            top: position.top,
                            left: position.left,
                        }}
                    >
                        {/* ── Time Picker Panel — shown after date selection when enableTime is active ── */}
                        {enableTime && showTimePicker && pendingDate ? (
                            <TimePickerPanel
                                hours={selectedHours}
                                minutes={selectedMinutes}
                                onHoursChange={setSelectedHours}
                                onMinutesChange={setSelectedMinutes}
                                onConfirm={handleTimeConfirm}
                                onBack={handleTimeBack}
                                selectedDateLabel={formatDateDisplay(
                                    pendingDate,
                                    displayFormat
                                )}
                                timeFormat={timeFormat}
                            />
                        ) : (
                            <>
                                {/* Calendar Content */}
                                <div className="p-4">
                                    {/* Month/Year Selector */}
                                    <MonthYearSelector
                                        year={viewDate.getFullYear()}
                                        month={viewDate.getMonth()}
                                        onYearChange={handleYearChange}
                                        onMonthChange={handleMonthChange}
                                        onNavigate={handleNavigate}
                                    />

                                    {/* Calendar Grid */}
                                    <CalendarGrid
                                        year={viewDate.getFullYear()}
                                        month={viewDate.getMonth()}
                                        selectedDate={
                                            pendingDate || effectiveValue
                                        }
                                        onDateSelect={handleDateSelect}
                                        minDate={minDate}
                                        maxDate={maxDate}
                                    />
                                </div>

                                {/* Footer Actions */}
                                <div
                                    className={clsx(
                                        'flex items-center justify-between px-4 py-3',
                                        'border-t border-slate-200 dark:border-slate-700',
                                        'bg-slate-50 dark:bg-slate-900/50'
                                    )}
                                >
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onChange(null)
                                            onStringChange?.('')
                                            setShowTimePicker(false)
                                            setPendingDate(null)
                                            setIsOpen(false)
                                        }}
                                        className={clsx(
                                            'px-3 py-1.5 rounded-lg',
                                            'text-sm font-medium',
                                            'text-slate-600 dark:text-slate-400',
                                            'hover:bg-slate-100 dark:hover:bg-slate-800',
                                            'transition-colors duration-150'
                                        )}
                                    >
                                        {t('common.clear', 'Clear')}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleToday}
                                        className={clsx(
                                            'px-3 py-1.5 rounded-lg',
                                            'text-sm font-semibold',
                                            'text-primary-600 dark:text-primary-400',
                                            'hover:bg-primary-50 dark:hover:bg-slate-700',
                                            'transition-colors duration-150'
                                        )}
                                    >
                                        {t('calendar.today', 'Today')}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>,
                    document.body
                )}
        </div>
    )
}

export default DatePicker
