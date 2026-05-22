/**
 * SkipLink - Accessibility skip navigation component
 *
 * Allows keyboard users to skip repetitive navigation and jump directly
 * to the main content. Hidden by default, visible on focus.
 *
 * WCAG 2.1 Level A: 2.4.1 Bypass Blocks
 */
import React from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'

export interface SkipLinkProps {
    /** Target element ID to skip to (without #) */
    targetId?: string
    /** Custom label */
    label?: string
    /** Additional class names */
    className?: string
}

export const SkipLink: React.FC<SkipLinkProps> = ({
    targetId = 'main-content',
    label,
    className,
}) => {
    const { t } = useTranslation()

    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault()
        const target = document.getElementById(targetId)
        if (target) {
            target.focus()
            target.scrollIntoView({ behavior: 'smooth' })
        }
    }

    return (
        <a
            href={`#${targetId}`}
            onClick={handleClick}
            className={clsx(
                // Position off-screen by default
                'sr-only focus:not-sr-only',
                // When focused, position at top of viewport
                'focus:fixed focus:top-4 focus:left-4 focus:z-[100]',
                // Visual styling
                'focus:px-4 focus:py-2 focus:rounded-lg',
                'focus:bg-primary-600 focus:text-white',
                'focus:shadow-lg focus:shadow-primary-500-30',
                'focus:outline-hidden focus:ring-2 focus:ring-primary-400 focus:ring-offset-2',
                'focus:ring-offset-white dark:focus:ring-offset-slate-900',
                // Animation
                'focus:animate-fade-in',
                'font-medium text-sm',
                className
            )}
        >
            {label || t('accessibility.skipToContent', 'Skip to main content')}
        </a>
    )
}

/**
 * SkipLinkTarget - Target element wrapper for skip link
 *
 * Wrap your main content with this to make it focusable and accessible
 * via the SkipLink component.
 */
export const SkipLinkTarget: React.FC<{
    id?: string
    children: React.ReactNode
    className?: string
}> = ({ id = 'main-content', children, className }) => {
    return (
        <div
            id={id}
            tabIndex={-1}
            className={clsx('outline-hidden', className)}
        >
            {children}
        </div>
    )
}

export default SkipLink
