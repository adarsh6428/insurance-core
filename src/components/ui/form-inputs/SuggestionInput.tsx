/**
 * SuggestionInput - Text input with a dropdown suggestion list
 * Supports free text entry + selection from suggestions
 * Works within FormProvider context (uses RHFTextInput internally)
 */
import { useState, useRef, useEffect, useMemo } from 'react'
import { useFormContext } from 'react-hook-form'

import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import type { RHFTextInputProps } from '@/components/ui/form-inputs/rhf/RHFTextInput'

const MAX_VISIBLE = 100

interface ISuggestionInputProps extends Omit<
    RHFTextInputProps,
    'defaultValue'
> {
    suggestions: string[]
}

export function SuggestionInput({
    suggestions,
    name,
    ...inputProps
}: ISuggestionInputProps) {
    const [isOpen, setIsOpen] = useState(false)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const listRef = useRef<HTMLUListElement>(null)
    const { watch, setValue } = useFormContext()
    const value: string = watch(name) ?? ''

    const filtered = useMemo(() => {
        if (!value.trim()) return suggestions.slice(0, MAX_VISIBLE)
        const lower = value.toLowerCase()
        return suggestions
            .filter((s) => s.toLowerCase().includes(lower))
            .slice(0, MAX_VISIBLE)
    }, [suggestions, value])

    // Close on click outside
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [])

    const handleSelect = (option: string) => {
        setValue(name, option, { shouldValidate: true })
        setIsOpen(false)
    }

    return (
        <div
            ref={wrapperRef}
            className="relative"
            onFocusCapture={() => setIsOpen(true)}
        >
            <RHFTextInput name={name} {...inputProps} />
            {isOpen && filtered.length > 0 && (
                <ul
                    ref={listRef}
                    className="absolute z-50 w-full mt-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg shadow-lg max-h-48 overflow-y-auto"
                >
                    {filtered.map((option) => (
                        <li
                            key={option}
                            onMouseDown={(e) => {
                                e.preventDefault()
                                handleSelect(option)
                            }}
                            className="px-3 py-1.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors"
                        >
                            {option}
                        </li>
                    ))}
                    {filtered.length === MAX_VISIBLE && (
                        <li className="px-3 py-1.5 text-xs text-slate-400 italic">
                            Type to filter more results…
                        </li>
                    )}
                </ul>
            )}
        </div>
    )
}
