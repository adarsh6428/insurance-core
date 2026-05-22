/**
 * Loader Store - Section-based loader messages from template API
 *
 * Manages dynamic loader messages that can be customized per section/page.
 * Messages are fetched from the template API and rotated during loading states.
 *
 * Usage:
 *   - Set current section: `useLoaderStore.getState().setCurrentSection('RECEIPTS')`
 *   - Get messages: `useLoaderMessages()` hook returns current section's messages
 *   - Messages auto-rotate in the Loader component
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** A single loader message with display order */
export interface LoaderMessage {
    sequence: number
    message: string
    /** Optional: message type for styling variations */
    type?: 'info' | 'tip' | 'fact'
}

/** Loader configuration from template API */
export interface LoaderConfig {
    /** Unique loader code */
    loadercode: string
    /** JSON string of LoaderMessage[] */
    loaderdetails: string
    /** Section codes this loader applies to */
    sectioncodes: string[]
}

/** Default loader messages when no template is configured */
const DEFAULT_MESSAGES: LoaderMessage[] = [
    { sequence: 1, message: 'Loading...', type: 'info' },
    {
        sequence: 2,
        message: 'Please wait while we fetch your data',
        type: 'info',
    },
    { sequence: 3, message: 'Almost there...', type: 'info' },
]

/** Default messages for specific sections */
const SECTION_DEFAULT_MESSAGES: Record<string, LoaderMessage[]> = {
    LOGIN: [
        { sequence: 1, message: 'Authenticating...', type: 'info' },
        { sequence: 2, message: 'Verifying credentials', type: 'info' },
        { sequence: 3, message: 'Setting up your session', type: 'info' },
    ],
    DASHBOARD: [
        { sequence: 1, message: 'Loading dashboard...', type: 'info' },
        { sequence: 2, message: 'Fetching your latest data', type: 'info' },
        { sequence: 3, message: 'Preparing insights', type: 'tip' },
    ],
    RECEIPTS: [
        { sequence: 1, message: 'Loading receipts...', type: 'info' },
        { sequence: 2, message: 'Fetching transaction details', type: 'info' },
    ],
    CASH_DEPOSITS: [
        { sequence: 1, message: 'Loading cash deposits...', type: 'info' },
        {
            sequence: 2,
            message: 'Retrieving account information',
            type: 'info',
        },
    ],
    BANK_GUARANTEES: [
        { sequence: 1, message: 'Loading bank guarantees...', type: 'info' },
        { sequence: 2, message: 'Fetching guarantee details', type: 'info' },
    ],
    CREDIT_LINES: [
        { sequence: 1, message: 'Loading credit lines...', type: 'info' },
        { sequence: 2, message: 'Calculating available limits', type: 'info' },
    ],
    REPORTS: [
        { sequence: 1, message: 'Generating report...', type: 'info' },
        { sequence: 2, message: 'Processing data', type: 'info' },
        {
            sequence: 3,
            message: 'This may take a moment for large datasets',
            type: 'tip',
        },
    ],
}

interface LoaderState {
    /** Current section code for message selection */
    currentSection: string
    /** Loader configurations from template API */
    loaderConfigs: LoaderConfig[]
    /** Whether loader configs have been loaded */
    isLoaded: boolean
    /** Global loading state */
    isLoading: boolean
    /** Current message index for rotation */
    currentMessageIndex: number
    /** Show skeleton placeholders instead of spinner */
    showSkeleton: boolean
    /** Whether this is the initial load (for skeleton vs spinner decision) */
    isInitialLoad: boolean

    /** Set the current section code */
    setCurrentSection: (section: string) => void
    /** Set loader configurations from API */
    setLoaderConfigs: (configs: LoaderConfig[]) => void
    /** Set global loading state */
    setLoading: (loading: boolean) => void
    /** Advance to next message (for rotation) */
    nextMessage: () => void
    /** Reset message index */
    resetMessageIndex: () => void
    /** Get messages for current section */
    getCurrentMessages: () => LoaderMessage[]
    /** Set skeleton visibility */
    setShowSkeleton: (show: boolean) => void
    /** Mark initial load as complete */
    setInitialLoadComplete: () => void
    /** Clear loader state (on logout) */
    clear: () => void
}

export const useLoaderStore = create<LoaderState>()(
    persist(
        (set, get) => ({
            currentSection: 'DEFAULT',
            loaderConfigs: [],
            isLoaded: false,
            isLoading: false,
            currentMessageIndex: 0,
            showSkeleton: false,
            isInitialLoad: true,

            setCurrentSection: (section) => {
                set({
                    currentSection: section.toUpperCase(),
                    currentMessageIndex: 0,
                })
            },

            setLoaderConfigs: (configs) => {
                set({ loaderConfigs: configs, isLoaded: true })
            },

            setLoading: (loading) => {
                set({ isLoading: loading })
                if (loading) {
                    set({ currentMessageIndex: 0 })
                }
            },

            nextMessage: () => {
                const messages = get().getCurrentMessages()
                set((state) => ({
                    currentMessageIndex:
                        (state.currentMessageIndex + 1) % messages.length,
                }))
            },

            resetMessageIndex: () => {
                set({ currentMessageIndex: 0 })
            },

            getCurrentMessages: () => {
                const { currentSection, loaderConfigs, isLoaded } = get()

                // Try to find matching config from API
                if (isLoaded && loaderConfigs.length > 0) {
                    const matchingConfig = loaderConfigs.find((config) =>
                        config.sectioncodes?.some(
                            (code) => code.toUpperCase() === currentSection
                        )
                    )

                    if (matchingConfig) {
                        try {
                            const messages: LoaderMessage[] = JSON.parse(
                                matchingConfig.loaderdetails
                            )
                            if (
                                Array.isArray(messages) &&
                                messages.length > 0
                            ) {
                                return messages.sort(
                                    (a, b) => a.sequence - b.sequence
                                )
                            }
                        } catch {
                            // Fall through to defaults
                        }
                    }
                }

                // Fallback to section defaults
                if (SECTION_DEFAULT_MESSAGES[currentSection]) {
                    return SECTION_DEFAULT_MESSAGES[currentSection]
                }

                // Ultimate fallback
                return DEFAULT_MESSAGES
            },

            setShowSkeleton: (show) => {
                set({ showSkeleton: show })
            },

            setInitialLoadComplete: () => {
                set({ isInitialLoad: false })
            },

            clear: () => {
                set({
                    currentSection: 'DEFAULT',
                    loaderConfigs: [],
                    isLoaded: false,
                    isLoading: false,
                    currentMessageIndex: 0,
                    showSkeleton: false,
                    isInitialLoad: true,
                })
            },
        }),
        {
            name: 'loader-storage',
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({
                loaderConfigs: state.loaderConfigs,
                isLoaded: state.isLoaded,
            }),
        }
    )
)

/**
 * Hook to get current loader messages with rotation
 * Returns the current message based on rotation index
 */
export function useLoaderMessages() {
    const getCurrentMessages = useLoaderStore((s) => s.getCurrentMessages)
    const currentMessageIndex = useLoaderStore((s) => s.currentMessageIndex)
    const messages = getCurrentMessages()

    return {
        messages,
        currentMessage: messages[currentMessageIndex] || messages[0],
        currentIndex: currentMessageIndex,
        totalMessages: messages.length,
    }
}

/**
 * Hook to get loading state
 */
export function useIsLoading() {
    return useLoaderStore((s) => s.isLoading)
}

/**
 * Hook to get skeleton state
 */
export function useShowSkeleton() {
    return useLoaderStore((s) => s.showSkeleton || s.isInitialLoad)
}

// =============================================================================
// Standalone Utility Functions (for use outside React components)
// =============================================================================

/**
 * Show global loader (use in API calls, async operations)
 * @example
 * showLoader()
 * await fetchData()
 * hideLoader()
 */
export const showLoader = (): void => {
    useLoaderStore.getState().setLoading(true)
}

/**
 * Hide global loader
 */
export const hideLoader = (): void => {
    useLoaderStore.getState().setLoading(false)
}

/**
 * Set current section for contextual loader messages
 * @param section - Section code (e.g., 'RECEIPTS', 'DASHBOARD')
 */
export const setLoaderSection = (section: string): void => {
    useLoaderStore.getState().setCurrentSection(section)
}

/**
 * Set loader configurations from template API
 * @param configs - Array of loader configurations
 */
export const setLoaderDetails = (configs: LoaderConfig[]): void => {
    useLoaderStore.getState().setLoaderConfigs(configs)
}

/**
 * Show skeleton loading state
 */
export const showSkeleton = (): void => {
    useLoaderStore.getState().setShowSkeleton(true)
}

/**
 * Hide skeleton loading state
 */
export const hideSkeleton = (): void => {
    useLoaderStore.getState().setShowSkeleton(false)
}

/**
 * Mark initial load as complete (switches from skeleton to spinner for subsequent loads)
 */
export const markInitialLoadComplete = (): void => {
    useLoaderStore.getState().setInitialLoadComplete()
}
