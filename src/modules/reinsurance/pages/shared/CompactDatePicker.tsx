import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
    CalendarDays,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react'
import { clsx } from 'clsx'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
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
const YEARS = Array.from({ length: 61 }, (_, i) => currentYear + 10 - i)

function getCalDays(year: number, month: number): (Date | null)[] {
    const firstDay = new Date(year, month, 1)
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days: (Date | null)[] = []
    for (let i = 0; i < firstDay.getDay(); i++) days.push(null)
    for (let d = 1; d <= daysInMonth; d++) days.push(new Date(year, month, d))
    const rem = (7 - (days.length % 7)) % 7
    for (let i = 0; i < rem; i++) days.push(null)
    return days
}

function formatDisplay(dateStr: string): string {
    if (!dateStr) return ''
    const d = new Date(dateStr + 'T00:00:00')
    const day = String(d.getDate()).padStart(2, '0')
    const months = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
    ]
    return `${day}-${months[d.getMonth()]}-${d.getFullYear()}`
}

function toIso(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

interface CompactDatePickerProps {
    label?: string
    value: string
    onChange: (value: string) => void
    placeholder?: string
    required?: boolean
    error?: string
    disabled?: boolean
    className?: string
}

export function CompactDatePicker({
    label,
    value,
    onChange,
    placeholder = 'DD-MMM-YYYY',
    required,
    error,
    disabled,
    className,
}: CompactDatePickerProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [calYear, setCalYear] = useState(new Date().getFullYear())
    const [calMonth, setCalMonth] = useState(new Date().getMonth())
    const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
    const [showMonthDropdown, setShowMonthDropdown] = useState(false)
    const [showYearDropdown, setShowYearDropdown] = useState(false)
    const triggerRef = useRef<HTMLDivElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const monthDropdownRef = useRef<HTMLDivElement>(null)
    const yearDropdownRef = useRef<HTMLDivElement>(null)

    const updatePosition = () => {
        if (!triggerRef.current) return
        const rect = triggerRef.current.getBoundingClientRect()
        const dropdownHeight = 320
        const spaceBelow = window.innerHeight - rect.bottom
        const top =
            spaceBelow >= dropdownHeight
                ? rect.bottom + window.scrollY + 4
                : rect.top + window.scrollY - dropdownHeight - 4
        setDropdownStyle({
            position: 'absolute',
            top,
            left: rect.left + window.scrollX,
            width: 280,
            zIndex: 10001,
        })
    }

    useEffect(() => {
        if (!isOpen) return
        updatePosition()
        const handleScroll = () => updatePosition()
        const handleResize = () => updatePosition()
        const handleClick = (e: MouseEvent) => {
            if (
                triggerRef.current &&
                !triggerRef.current.contains(e.target as Node) &&
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false)
                setShowMonthDropdown(false)
                setShowYearDropdown(false)
            }
        }
        document.addEventListener('mousedown', handleClick)
        window.addEventListener('scroll', handleScroll, true)
        window.addEventListener('resize', handleResize)
        return () => {
            document.removeEventListener('mousedown', handleClick)
            window.removeEventListener('scroll', handleScroll, true)
            window.removeEventListener('resize', handleResize)
        }
    }, [isOpen])

    // Scroll to current/selected year when dropdown opens
    useEffect(() => {
        if (showYearDropdown && yearDropdownRef.current) {
            const yearIndex = YEARS.indexOf(calYear)
            if (yearIndex !== -1) {
                // Each year button is approximately 32px
                const scrollTop = Math.max(0, yearIndex * 32 - 32)
                yearDropdownRef.current.scrollTop = scrollTop
            }
        }
    }, [showYearDropdown, calYear])

    const handleOpen = () => {
        if (disabled) return
        if (!isOpen && value) {
            const d = new Date(value + 'T00:00:00')
            setCalYear(d.getFullYear())
            setCalMonth(d.getMonth())
        }
        setIsOpen(!isOpen)
    }

    const handleSelect = (date: Date) => {
        onChange(toIso(date))
        setIsOpen(false)
    }

    const handleToday = () => {
        onChange(toIso(new Date()))
        setIsOpen(false)
    }

    const handleClear = () => {
        onChange('')
        setIsOpen(false)
    }

    const prevMonth = () => {
        const d = new Date(calYear, calMonth - 1)
        setCalYear(d.getFullYear())
        setCalMonth(d.getMonth())
    }

    const nextMonth = () => {
        const d = new Date(calYear, calMonth + 1)
        setCalYear(d.getFullYear())
        setCalMonth(d.getMonth())
    }

    const handleMonthSelect = (monthIndex: number) => {
        setCalMonth(monthIndex)
        setShowMonthDropdown(false)
    }

    const handleYearSelect = (year: number) => {
        setCalYear(year)
        setShowYearDropdown(false)
    }

    const calendar = isOpen
        ? createPortal(
              <div
                  ref={dropdownRef}
                  style={dropdownStyle}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden"
              >
                  <div className="p-3">
                      {/* Month/Year Navigation */}
                      <div className="flex items-center justify-between mb-3">
                          <button
                              type="button"
                              onClick={prevMonth}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                          >
                              <ChevronLeft className="w-4 h-4" />
                          </button>

                          {/* Month/Year Selectors */}
                          <div className="flex items-center gap-1">
                              {/* Month Dropdown */}
                              <div ref={monthDropdownRef} className="relative">
                                  <button
                                      type="button"
                                      onClick={() => {
                                          setShowMonthDropdown(
                                              !showMonthDropdown
                                          )
                                          setShowYearDropdown(false)
                                      }}
                                      className={clsx(
                                          'flex items-center gap-1 px-2 py-1 rounded-lg',
                                          'text-xs font-semibold text-slate-800 dark:text-slate-100',
                                          'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                                          'transition-all duration-200',
                                          showMonthDropdown &&
                                              'bg-slate-100 dark:bg-slate-700/50'
                                      )}
                                  >
                                      {MONTHS[calMonth]}
                                      <ChevronDown
                                          className={clsx(
                                              'w-3 h-3 transition-transform duration-200',
                                              showMonthDropdown && 'rotate-180'
                                          )}
                                      />
                                  </button>

                                  {showMonthDropdown && (
                                      <div
                                          className={clsx(
                                              'absolute top-full left-0 mt-1 z-20',
                                              'w-28 max-h-48 overflow-y-auto',
                                              'bg-white dark:bg-slate-800',
                                              'border border-slate-200 dark:border-slate-700',
                                              'rounded-lg shadow-xl'
                                          )}
                                      >
                                          {MONTHS.map((monthName, idx) => (
                                              <button
                                                  key={idx}
                                                  type="button"
                                                  onClick={() =>
                                                      handleMonthSelect(idx)
                                                  }
                                                  className={clsx(
                                                      'w-full px-3 py-1.5 text-left text-xs',
                                                      'transition-colors duration-150',
                                                      idx === calMonth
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
                              <div className="relative">
                                  <button
                                      type="button"
                                      onClick={() => {
                                          setShowYearDropdown(!showYearDropdown)
                                          setShowMonthDropdown(false)
                                      }}
                                      className={clsx(
                                          'flex items-center gap-1 px-2 py-1 rounded-lg',
                                          'text-xs font-semibold text-slate-800 dark:text-slate-100',
                                          'hover:bg-slate-100 dark:hover:bg-slate-700/50',
                                          'transition-all duration-200',
                                          showYearDropdown &&
                                              'bg-slate-100 dark:bg-slate-700/50'
                                      )}
                                  >
                                      {calYear}
                                      <ChevronDown
                                          className={clsx(
                                              'w-3 h-3 transition-transform duration-200',
                                              showYearDropdown && 'rotate-180'
                                          )}
                                      />
                                  </button>

                                  {showYearDropdown && (
                                      <div
                                          ref={yearDropdownRef}
                                          className={clsx(
                                              'absolute top-full right-0 mt-1 z-20',
                                              'w-20 max-h-48 overflow-y-auto',
                                              'bg-white dark:bg-slate-800',
                                              'border border-slate-200 dark:border-slate-700',
                                              'rounded-lg shadow-xl'
                                          )}
                                      >
                                          {YEARS.map((y) => (
                                              <button
                                                  key={y}
                                                  type="button"
                                                  onClick={() =>
                                                      handleYearSelect(y)
                                                  }
                                                  className={clsx(
                                                      'w-full px-3 py-1.5 text-center text-xs tabular-nums',
                                                      'transition-colors duration-150',
                                                      y === calYear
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

                          <button
                              type="button"
                              onClick={nextMonth}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                          >
                              <ChevronRight className="w-4 h-4" />
                          </button>
                      </div>

                      {/* Weekday Headers */}
                      <div className="grid grid-cols-7 gap-0.5 mb-1">
                          {WEEKDAYS.map((d) => (
                              <div
                                  key={d}
                                  className="h-7 flex items-center justify-center text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase"
                              >
                                  {d}
                              </div>
                          ))}
                      </div>

                      {/* Day Grid */}
                      <div className="grid grid-cols-7 gap-0.5">
                          {getCalDays(calYear, calMonth).map((date, idx) => {
                              if (!date)
                                  return (
                                      <div key={`e-${idx}`} className="h-8" />
                                  )
                              const iso = toIso(date)
                              const isSelected = value === iso
                              const isToday =
                                  new Date().toDateString() ===
                                  date.toDateString()
                              return (
                                  <button
                                      key={iso}
                                      type="button"
                                      onClick={() => handleSelect(date)}
                                      className={clsx(
                                          'h-8 text-xs font-medium rounded-lg transition-all',
                                          isSelected
                                              ? 'bg-primary-500 dark:bg-primary-600 text-white'
                                              : isToday
                                                ? 'ring-2 ring-inset ring-primary-400 dark:ring-primary-500 text-primary-600 dark:text-primary-400 font-bold'
                                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50'
                                      )}
                                  >
                                      {date.getDate()}
                                  </button>
                              )
                          })}
                      </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between px-3 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                      <button
                          type="button"
                          onClick={handleClear}
                          className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      >
                          Clear
                      </button>
                      <button
                          type="button"
                          onClick={handleToday}
                          className="text-xs font-medium text-primary-600 dark:text-primary-400 px-2 py-1 rounded hover:bg-primary-50 dark:hover:bg-slate-700 transition-colors"
                      >
                          Today
                      </button>
                  </div>
              </div>,
              document.body
          )
        : null

    return (
        <div ref={triggerRef} className={clsx('relative', className)}>
            {label && (
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {label}
                    {required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
            )}

            {/* Trigger */}
            <div
                onClick={handleOpen}
                className={clsx(
                    'w-full h-8 px-3 bg-white dark:bg-slate-800 border rounded-lg text-xs flex items-center justify-between transition-colors',
                    disabled
                        ? 'opacity-50 cursor-not-allowed'
                        : 'cursor-pointer hover:border-primary-400 dark:hover:border-primary-500',
                    error
                        ? 'border-red-500'
                        : 'border-gray-200 dark:border-slate-700'
                )}
            >
                <span
                    className={
                        value
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-400 dark:text-slate-500'
                    }
                >
                    {value ? formatDisplay(value) : placeholder}
                </span>
                <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>

            {calendar}

            {error && <p className="mt-0.5 text-xs text-red-500">{error}</p>}
        </div>
    )
}

export default CompactDatePicker
