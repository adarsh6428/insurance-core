/**
 * LanguageSwitcher Component
 * Professional insurance/fintech language selector with smooth animations
 * Supports dropdown and button variants with full dark mode and RTL support
 */
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { clsx } from 'clsx'
import { Globe, ChevronDown, Check, Languages } from 'lucide-react'
import {
    useLanguage,
    languages,
    isRTL,
    type LanguageCode,
} from '@/context/LanguageContext'

interface LanguageSwitcherProps {
    variant?: 'dropdown' | 'buttons'
    showLabel?: boolean
    className?: string
    /** Direction to open the dropdown */
    openDirection?: 'up' | 'down'
    /** Compact mode for mobile */
    compact?: boolean
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
    variant = 'dropdown',
    showLabel = true,
    className = '',
    openDirection = 'down',
    compact = false,
}) => {
    const { language, changeLanguage: setLanguage, t } = useLanguage()
    const [isOpen, setIsOpen] = useState(false)
    const [focusedIndex, setFocusedIndex] = useState(-1)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const listRef = useRef<HTMLDivElement>(null)

    const currentLang = useMemo(
        () => languages.find((l) => l.code === language) || languages[0],
        [language]
    )

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false)
                setFocusedIndex(-1)
            }
        }

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && isOpen) {
                setIsOpen(false)
                setFocusedIndex(-1)
                buttonRef.current?.focus()
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        document.addEventListener('keydown', handleEscape)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [isOpen])

    // Focus management when dropdown opens
    useEffect(() => {
        if (isOpen && focusedIndex >= 0) {
            const items = listRef.current?.querySelectorAll(
                'button[role="menuitem"]'
            )
            if (items && items[focusedIndex]) {
                ;(items[focusedIndex] as HTMLButtonElement).focus()
            }
        }
    }, [isOpen, focusedIndex])

    const handleLanguageChange = useCallback(
        (langCode: LanguageCode) => {
            setLanguage(langCode)
            setIsOpen(false)
            setFocusedIndex(-1)
            // Note: Document direction is handled by LanguageContext
        },
        [setLanguage]
    )

    const toggleDropdown = useCallback(() => {
        setIsOpen((prev) => {
            if (!prev) {
                // Find current language index when opening
                const currentIndex = languages.findIndex(
                    (l) => l.code === currentLang.code
                )
                setFocusedIndex(currentIndex >= 0 ? currentIndex : 0)
            }
            return !prev
        })
    }, [currentLang.code])

    // Keyboard navigation
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (!isOpen) {
                if (
                    e.key === 'ArrowDown' ||
                    e.key === 'ArrowUp' ||
                    e.key === 'Enter' ||
                    e.key === ' '
                ) {
                    e.preventDefault()
                    toggleDropdown()
                }
                return
            }

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault()
                    setFocusedIndex((prev) => (prev + 1) % languages.length)
                    break
                case 'ArrowUp':
                    e.preventDefault()
                    setFocusedIndex(
                        (prev) =>
                            (prev - 1 + languages.length) % languages.length
                    )
                    break
                case 'Enter':
                case ' ':
                    e.preventDefault()
                    if (focusedIndex >= 0) {
                        handleLanguageChange(languages[focusedIndex].code)
                    }
                    break
                case 'Tab':
                    setIsOpen(false)
                    setFocusedIndex(-1)
                    break
                case 'Home':
                    e.preventDefault()
                    setFocusedIndex(0)
                    break
                case 'End':
                    e.preventDefault()
                    setFocusedIndex(languages.length - 1)
                    break
            }
        },
        [isOpen, focusedIndex, handleLanguageChange, toggleDropdown]
    )

    // Button variant - shows all languages as buttons
    if (variant === 'buttons') {
        return (
            <div
                className={clsx('flex items-center gap-2 flex-wrap', className)}
                role="radiogroup"
                aria-label={t('language.selectLanguage', 'Select language')}
            >
                {languages.map((lang) => {
                    const isActive = currentLang.code === lang.code

                    return (
                        <button
                            key={lang.code}
                            onClick={() => handleLanguageChange(lang.code)}
                            role="radio"
                            aria-checked={isActive}
                            className={clsx(
                                // Base styles
                                'relative px-3 py-1.5 text-sm rounded-lg',
                                'transition-all duration-200 ease-out',
                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                                'focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
                                'active:scale-95',
                                // State styles
                                isActive
                                    ? clsx(
                                          'bg-primary-600 text-white shadow-md',
                                          'dark:bg-primary-500',
                                          'shadow-primary-500-25 dark:shadow-primary-500-20'
                                      )
                                    : clsx(
                                          'bg-slate-100 text-slate-700',
                                          'dark:bg-slate-700 dark:text-slate-300',
                                          'hover:bg-slate-200 dark:hover:bg-slate-600',
                                          'hover:text-slate-900 dark:hover:text-slate-100'
                                      )
                            )}
                        >
                            <span className="flex items-center gap-1.5">
                                <span className="text-base leading-none">
                                    {lang.flag}
                                </span>
                                <span className="font-medium">{lang.name}</span>
                            </span>
                            {isActive && (
                                <span
                                    className={clsx(
                                        'absolute -top-0.5 -right-0.5',
                                        'w-3 h-3 rounded-full',
                                        'bg-white dark:bg-slate-200',
                                        'flex items-center justify-center',
                                        'shadow-xs'
                                    )}
                                >
                                    <Check
                                        className="w-2 h-2 text-primary-600 dark:text-primary-700"
                                        strokeWidth={3}
                                    />
                                </span>
                            )}
                        </button>
                    )
                })}
            </div>
        )
    }

    // Dropdown variant (default)
    return (
        <div ref={dropdownRef} className={clsx('relative', className)}>
            {/* Trigger Button */}
            <button
                ref={buttonRef}
                onClick={toggleDropdown}
                onKeyDown={handleKeyDown}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-label={t('language.selectLanguage', 'Select language')}
                className={clsx(
                    // Base styles
                    'flex items-center gap-2 rounded-lg',
                    'transition-all duration-200 ease-out',
                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                    'focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
                    // Size
                    compact ? 'px-2 py-1.5' : 'px-3 py-2',
                    // Colors
                    'bg-white/80 dark:bg-slate-800 backdrop-blur-xs',
                    'border border-slate-200 dark:border-slate-700',
                    'text-slate-700 dark:text-slate-300',
                    // Hover
                    'hover:bg-slate-50 dark:hover:bg-slate-700',
                    'hover:border-slate-300 dark:hover:border-slate-600',
                    'hover:shadow-xs',
                    // Active
                    isOpen &&
                        clsx(
                            'bg-slate-50 dark:bg-slate-700',
                            'border-primary-300 dark:border-primary-600',
                            'ring-2 ring-primary-500-20 dark:ring-primary-400-20'
                        )
                )}
            >
                {/* Globe icon */}
                <div
                    className={clsx(
                        'flex items-center justify-center',
                        'w-6 h-6 rounded-md',
                        'bg-linear-to-br from-primary-100 to-primary-50',
                        'dark:from-slate-700 dark:to-slate-800',
                        'transition-transform duration-200',
                        isOpen && 'scale-110'
                    )}
                >
                    <Globe
                        className={clsx(
                            'w-3.5 h-3.5 text-primary-600 dark:text-primary-400',
                            'transition-transform duration-300',
                            isOpen && 'rotate-12'
                        )}
                    />
                </div>

                {/* Label */}
                {showLabel && (
                    <span
                        className={clsx(
                            'text-sm font-medium',
                            compact && 'hidden sm:inline'
                        )}
                    >
                        <span className="hidden sm:inline">
                            {currentLang.flag} {currentLang.name}
                        </span>
                        <span className="sm:hidden">{currentLang.flag}</span>
                    </span>
                )}

                {/* Chevron */}
                <ChevronDown
                    className={clsx(
                        'w-4 h-4 text-slate-400 dark:text-slate-500',
                        'transition-transform duration-200',
                        isOpen && 'rotate-180'
                    )}
                />
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div
                    ref={listRef}
                    role="listbox"
                    aria-activedescendant={
                        focusedIndex >= 0
                            ? `lang-${languages[focusedIndex].code}`
                            : undefined
                    }
                    onKeyDown={handleKeyDown}
                    className={clsx(
                        // Positioning
                        'absolute z-50',
                        openDirection === 'up'
                            ? 'bottom-full mb-2 left-0'
                            : 'top-full mt-2 right-0',
                        // Size
                        'min-w-[200px] max-w-[280px]',
                        // Appearance
                        'bg-white dark:bg-slate-800',
                        'border border-slate-200 dark:border-slate-700',
                        'rounded-xl overflow-hidden',
                        // Shadow
                        'shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50',
                        // Animation
                        'animate-in fade-in-0 zoom-in-95 duration-150',
                        openDirection === 'up'
                            ? 'slide-in-from-bottom-2'
                            : 'slide-in-from-top-2'
                    )}
                >
                    {/* Header */}
                    <div
                        className={clsx(
                            'flex items-center gap-2 px-3 py-2.5',
                            'border-b border-slate-100 dark:border-slate-700',
                            'bg-slate-50/50 dark:bg-slate-800/50'
                        )}
                    >
                        <Languages className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            {t('language.select', 'Select Language')}
                        </span>
                    </div>

                    {/* Language Options */}
                    <div className="py-1 max-h-[280px] overflow-y-auto">
                        {languages.map((lang, index) => {
                            const isActive = currentLang.code === lang.code
                            const isFocused = focusedIndex === index

                            return (
                                <button
                                    key={lang.code}
                                    id={`lang-${lang.code}`}
                                    role="menuitem"
                                    onClick={() =>
                                        handleLanguageChange(lang.code)
                                    }
                                    onMouseEnter={() => setFocusedIndex(index)}
                                    aria-selected={isActive}
                                    tabIndex={-1}
                                    className={clsx(
                                        // Base
                                        'w-full flex items-center justify-between px-3 py-2.5',
                                        'text-sm transition-colors duration-150',
                                        'focus:outline-hidden',
                                        // States
                                        isActive
                                            ? clsx(
                                                  'bg-primary-50 dark:bg-slate-700',
                                                  'text-primary-700 dark:text-primary-300'
                                              )
                                            : clsx(
                                                  'text-slate-700 dark:text-slate-300',
                                                  (isFocused || false) &&
                                                      'bg-slate-50 dark:bg-slate-700'
                                              ),
                                        // Hover
                                        !isActive &&
                                            'hover:bg-slate-50 dark:hover:bg-slate-700'
                                    )}
                                >
                                    <span className="flex items-center gap-3">
                                        {/* Flag with subtle background */}
                                        <span
                                            className={clsx(
                                                'w-8 h-8 rounded-lg flex items-center justify-center text-lg',
                                                'bg-slate-100 dark:bg-slate-700',
                                                isActive &&
                                                    'bg-primary-100 dark:bg-slate-600'
                                            )}
                                        >
                                            {lang.flag}
                                        </span>
                                        <span className="flex flex-col items-start">
                                            <span
                                                className={clsx(
                                                    'font-medium',
                                                    isActive &&
                                                        'text-primary-700 dark:text-primary-300'
                                                )}
                                            >
                                                {lang.name}
                                            </span>
                                            <span className="text-xs text-slate-400 dark:text-slate-500 uppercase">
                                                {lang.code}
                                            </span>
                                        </span>
                                    </span>

                                    {/* Check icon */}
                                    {isActive && (
                                        <span
                                            className={clsx(
                                                'w-5 h-5 rounded-full flex items-center justify-center',
                                                'bg-primary-500 dark:bg-primary-400'
                                            )}
                                        >
                                            <Check
                                                className="w-3 h-3 text-white"
                                                strokeWidth={3}
                                            />
                                        </span>
                                    )}
                                </button>
                            )
                        })}
                    </div>

                    {/* RTL indicator footer */}
                    {isRTL(currentLang.code) && (
                        <div
                            className={clsx(
                                'px-3 py-2 text-xs',
                                'border-t border-slate-100 dark:border-slate-700',
                                'bg-amber-50/50 dark:bg-amber-900/20',
                                'text-amber-700 dark:text-amber-400',
                                'flex items-center gap-1.5'
                            )}
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
                            {t(
                                'language.rtlEnabled',
                                'Right-to-left mode enabled'
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default LanguageSwitcher
