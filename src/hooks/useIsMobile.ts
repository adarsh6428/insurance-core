import { useState, useEffect } from 'react'

/**
 * Hook to detect mobile viewport (< md breakpoint = 768px by default).
 * Uses `window.matchMedia` for efficient, event-driven detection.
 */
export const useIsMobile = (breakpoint: number = 768): boolean => {
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
    )

    useEffect(() => {
        if (typeof window === 'undefined') return

        const mediaQuery = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
        const handleChange = (e: MediaQueryListEvent | MediaQueryList) =>
            setIsMobile(e.matches)

        // Set initial value
        handleChange(mediaQuery)

        // Listen for changes
        mediaQuery.addEventListener('change', handleChange)
        return () => mediaQuery.removeEventListener('change', handleChange)
    }, [breakpoint])

    return isMobile
}
