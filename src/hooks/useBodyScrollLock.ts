import { useEffect } from 'react'

/**
 * Hook to lock body scroll when a modal/sidebar is open.
 * Calculates scrollbar width and adds compensating padding to prevent layout shift.
 */
export function useBodyScrollLock(isOpen: boolean): void {
    useEffect(() => {
        if (isOpen) {
            const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
            document.body.style.overflow = 'hidden'
            document.body.style.paddingRight = `${scrollbarWidth}px`
        } else {
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
        }

        return () => {
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
        }
    }, [isOpen])
}
