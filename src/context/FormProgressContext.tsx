/**
 * FormProgressContext - Dynamic form progress tracking system
 *
 * Provides context-based auto-registration of form sections and fields
 * for calculating form completion progress dynamically.
 *
 * Features:
 * - Sections auto-register via TrackedFormSection
 * - Fields self-register via useFieldRegistry hook (works at any nesting depth)
 * - Supports field-level and section-level visibility
 * - Progress calculated based on form data vs registered fields
 */
import React, {
    createContext,
    useContext,
    useCallback,
    useState,
    useMemo,
    useRef,
    useEffect,
} from 'react'

// ============================================================================
// Types
// ============================================================================

export interface SectionInfo {
    id: string
    label: string
    requiredFields: string[] // field names
    order: number
}

export interface SectionProgress {
    id: string
    label: string
    isComplete: boolean
    filledCount: number
    totalCount: number
}

export interface Progress {
    sections: SectionProgress[]
    completed: number
    total: number
    percentage: number
}

// Registry context for section registration (internal use)
interface FormProgressRegistryContextValue {
    registerSection: (section: SectionInfo) => void
    unregisterSection: (sectionId: string) => void
    updateSection: (sectionId: string, requiredFields: string[]) => void
}

// Field registry context - provided by TrackedFormSection for field self-registration
interface FieldRegistryContextValue {
    registerField: (fieldName: string) => void
    unregisterField: (fieldName: string) => void
}

// Main progress context for reading progress
interface FormProgressContextValue {
    progress: Progress
    setFormData: (data: Record<string, unknown>) => void
    formData: Record<string, unknown>
}

// ============================================================================
// Contexts
// ============================================================================

const FormProgressRegistryContext =
    createContext<FormProgressRegistryContextValue | null>(null)
const FormProgressContext = createContext<FormProgressContextValue | null>(null)
const FieldRegistryContext = createContext<FieldRegistryContextValue | null>(
    null
)

// ============================================================================
// Hooks
// ============================================================================

/**
 * Hook for sections to register/unregister themselves
 * Used internally by TrackedFormSection
 */
export function useFormProgressRegistry() {
    const context = useContext(FormProgressRegistryContext)
    // Return null if no context - allows graceful fallback
    return context
}

/**
 * Hook for reading progress and setting form data
 * Used by form components to track progress
 */
export function useFormProgress() {
    const context = useContext(FormProgressContext)
    if (!context) {
        // Return default values when outside provider
        return {
            progress: {
                sections: [],
                completed: 0,
                total: 0,
                percentage: 0,
            },
            setFormData: () => {},
            formData: {},
        }
    }
    return context
}

/**
 * Hook for fields to self-register with their parent TrackedFormSection
 * Works at any nesting depth - Input/Select components use this
 */
export function useFieldRegistry(
    fieldName: string | undefined,
    required: boolean | undefined
) {
    const context = useContext(FieldRegistryContext)

    useEffect(() => {
        // Only register if we have a field name, it's required, and we're inside a TrackedFormSection
        if (!fieldName || !required || !context) return

        context.registerField(fieldName)
        return () => context.unregisterField(fieldName)
    }, [fieldName, required, context])
}

// Export the context for TrackedFormSection to provide
export { FieldRegistryContext }

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Check if a value is considered "filled" for progress tracking
 */
function isFieldFilled(value: unknown): boolean {
    if (value === undefined || value === null) return false
    if (typeof value === 'string') return value.trim() !== ''
    if (typeof value === 'number') return true // 0 is considered filled
    if (typeof value === 'boolean') return true // false is considered filled
    if (Array.isArray(value)) return value.length > 0
    if (typeof value === 'object') return Object.keys(value).length > 0
    return true
}

/**
 * Get a nested value from an object using dot notation
 * e.g., getNestedValue(obj, 'address.city') returns obj.address.city
 */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    return path.split('.').reduce((current, key) => {
        if (current === undefined || current === null) return undefined
        return (current as Record<string, unknown>)[key]
    }, obj as unknown)
}

// ============================================================================
// Provider Component
// ============================================================================

interface FormProgressProviderProps {
    children: React.ReactNode
    /** Optional initial form data */
    initialFormData?: Record<string, unknown>
}

export const FormProgressProvider: React.FC<FormProgressProviderProps> = ({
    children,
    initialFormData = {},
}) => {
    // Track registered sections
    const [sections, setSections] = useState<Map<string, SectionInfo>>(
        new Map()
    )
    const orderCounter = useRef(0)

    // Store form data in a ref to avoid re-renders on every keystroke.
    // Progress state is only updated when section completion actually changes.
    const formDataRef = useRef<Record<string, unknown>>(initialFormData)
    const [progress, setProgress] = useState<Progress>({
        sections: [],
        completed: 0,
        total: 0,
        percentage: 0,
    })

    // Ref for sections to use in calculateProgress without stale closures
    const sectionsRef = useRef(sections)
    sectionsRef.current = sections

    // Calculate progress and only update state if it actually changed
    const recalculateProgress = useCallback(() => {
        const currentSections = sectionsRef.current
        const data = formDataRef.current
        const sortedSections = Array.from(currentSections.values()).sort(
            (a, b) => a.order - b.order
        )

        const sectionProgresses: SectionProgress[] = sortedSections.map(
            (section) => {
                const filledCount = section.requiredFields.filter(
                    (fieldName) => {
                        const value = getNestedValue(data, fieldName)
                        return isFieldFilled(value)
                    }
                ).length

                return {
                    id: section.id,
                    label: section.label,
                    isComplete:
                        section.requiredFields.length > 0
                            ? filledCount === section.requiredFields.length
                            : true,
                    filledCount,
                    totalCount: section.requiredFields.length,
                }
            }
        )

        const completed = sectionProgresses.filter((s) => s.isComplete).length
        const total = sectionProgresses.length
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0

        setProgress((prev) => {
            // Only update if completion status actually changed
            if (
                prev.completed === completed &&
                prev.total === total &&
                prev.percentage === percentage &&
                prev.sections.length === sectionProgresses.length &&
                prev.sections.every(
                    (s, i) =>
                        s.isComplete === sectionProgresses[i]?.isComplete &&
                        s.filledCount === sectionProgresses[i]?.filledCount
                )
            ) {
                return prev // No change — skip re-render
            }
            return { sections: sectionProgresses, completed, total, percentage }
        })
    }, [])

    // Recalculate when sections change
    useEffect(() => {
        recalculateProgress()
    }, [sections, recalculateProgress])

    // Registry functions
    const registerSection = useCallback((section: SectionInfo) => {
        setSections((prev) => {
            const next = new Map(prev)
            const existingSection = prev.get(section.id)
            if (existingSection) {
                next.set(section.id, {
                    ...section,
                    order: existingSection.order,
                })
            } else {
                next.set(section.id, {
                    ...section,
                    order: orderCounter.current++,
                })
            }
            return next
        })
    }, [])

    const unregisterSection = useCallback((sectionId: string) => {
        setSections((prev) => {
            const next = new Map(prev)
            next.delete(sectionId)
            return next
        })
    }, [])

    const updateSection = useCallback(
        (sectionId: string, requiredFields: string[]) => {
            setSections((prev) => {
                const existing = prev.get(sectionId)
                if (!existing) return prev

                const existingFields = existing.requiredFields.join(',')
                const newFields = requiredFields.join(',')
                if (existingFields === newFields) return prev

                const next = new Map(prev)
                next.set(sectionId, { ...existing, requiredFields })
                return next
            })
        },
        []
    )

    // Form data setter — stores in ref (no re-render) and recalculates progress
    const setFormData = useCallback(
        (data: Record<string, unknown>) => {
            formDataRef.current = data
            recalculateProgress()
        },
        [recalculateProgress]
    )

    // Registry context value
    const registryValue = useMemo<FormProgressRegistryContextValue>(
        () => ({
            registerSection,
            unregisterSection,
            updateSection,
        }),
        [registerSection, unregisterSection, updateSection]
    )

    // Progress context value — only changes when progress or setFormData changes
    const progressValue = useMemo<FormProgressContextValue>(
        () => ({
            progress,
            setFormData,
            formData: formDataRef.current,
        }),
        [progress, setFormData]
    )

    return (
        <FormProgressRegistryContext.Provider value={registryValue}>
            <FormProgressContext.Provider value={progressValue}>
                {children}
            </FormProgressContext.Provider>
        </FormProgressRegistryContext.Provider>
    )
}

export default FormProgressProvider
