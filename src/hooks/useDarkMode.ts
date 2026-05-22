/**
 * Dark Mode Hook - Manages dark/light mode state
 * Persists preference to sessionStorage and syncs with system preference
 * Uses View Transitions API for smooth theme switching
 */
import { useState, useEffect, useCallback, useRef } from 'react'

const DARK_MODE_KEY = 'dark-mode'

export function useDarkMode() {
    const [isDark, setIsDark] = useState<boolean>(() => {
        // Check sessionStorage first (use direct access for correct storage type)
        const saved = sessionStorage.getItem(DARK_MODE_KEY)
        if (saved !== null) {
            return saved === 'true'
        }
        // Fall back to system preference
        return window.matchMedia('(prefers-color-scheme: dark)').matches
    })

    const isFirstRender = useRef(true)

    // Apply dark mode class (called directly or via View Transitions)
    const applyTheme = useCallback((dark: boolean) => {
        const root = document.documentElement
        if (dark) {
            root.classList.add('dark')
        } else {
            root.classList.remove('dark')
        }
        sessionStorage.setItem(DARK_MODE_KEY, String(dark))
    }, [])

    // Apply on state change
    useEffect(() => {
        // On first render, just apply without animation
        if (isFirstRender.current) {
            isFirstRender.current = false
            applyTheme(isDark)
        }
    }, [isDark, applyTheme])

    // Listen for system preference changes
    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
        const handleChange = (e: MediaQueryListEvent) => {
            // Only update if user hasn't set a preference
            if (sessionStorage.getItem(DARK_MODE_KEY) === null) {
                setIsDark(e.matches)
            }
        }
        mediaQuery.addEventListener('change', handleChange)
        return () => mediaQuery.removeEventListener('change', handleChange)
    }, [])

    // Toggle with smooth transition using View Transitions API
    const toggle = useCallback(() => {
        const newValue = !isDark

        // Use View Transitions API if available (Chrome 111+, Edge 111+)
        if (document.startViewTransition) {
            document.startViewTransition(() => {
                applyTheme(newValue)
                setIsDark(newValue)
            })
        } else {
            // Fallback: crossfade using opacity
            const root = document.documentElement
            root.style.transition = 'opacity 0.15s ease-out'
            root.style.opacity = '0.5'

            setTimeout(() => {
                applyTheme(newValue)
                setIsDark(newValue)
                root.style.opacity = '1'

                setTimeout(() => {
                    root.style.transition = ''
                    root.style.opacity = ''
                }, 150)
            }, 150)
        }
    }, [isDark, applyTheme])

    const setDarkMode = useCallback(
        (value: boolean) => {
            if (document.startViewTransition) {
                document.startViewTransition(() => {
                    applyTheme(value)
                    setIsDark(value)
                })
            } else {
                applyTheme(value)
                setIsDark(value)
            }
        },
        [applyTheme]
    )

    return { isDark, toggle, setDarkMode }
}

export default useDarkMode
