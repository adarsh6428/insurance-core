import React, { useState, useCallback } from 'react'
import { Copy, Check } from 'lucide-react'
import { clsx } from 'clsx'
import { IconButton } from './Button'

// ============================================================================
// Types
// ============================================================================

type ICopyButtonSize = 'sm' | 'md'

interface ICopyButtonProps {
    text: string
    size?: ICopyButtonSize
    title?: string
    className?: string
}

// ============================================================================
// Constants
// ============================================================================

const COPY_FEEDBACK_DURATION = 1500

const SIZE_STYLES: Record<ICopyButtonSize, { button: string; icon: string }> = {
    sm: { button: 'w-5 h-5', icon: 'w-3 h-3' },
    md: { button: 'w-7 h-7', icon: 'w-3.5 h-3.5' },
}

// ============================================================================
// CopyButton
// ============================================================================

export const CopyButton: React.FC<ICopyButtonProps> = React.memo(
    ({ text, size = 'sm', title = 'Copy', className }) => {
        const [isCopied, setIsCopied] = useState(false)

        const handleCopy = useCallback(() => {
            navigator.clipboard.writeText(text)
            setIsCopied(true)
            setTimeout(() => setIsCopied(false), COPY_FEEDBACK_DURATION)
        }, [text])

        const sizeStyle = SIZE_STYLES[size]

        return (
            <IconButton
                variant="ghost"
                onClick={(e) => {
                    e.stopPropagation()
                    handleCopy()
                }}
                className={clsx(
                    'rounded transition-all',
                    sizeStyle.button,
                    isCopied
                        ? 'text-emerald-500'
                        : 'text-slate-400 dark:text-slate-500 hover:text-primary-600 dark:hover:text-primary-400',
                    className
                )}
                aria-label={isCopied ? 'Copied!' : title}
                icon={
                    isCopied ? (
                        <Check className={sizeStyle.icon} />
                    ) : (
                        <Copy className={sizeStyle.icon} />
                    )
                }
            />
        )
    }
)

CopyButton.displayName = 'CopyButton'
