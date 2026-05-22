/**
 * LoaderPreview Component
 * Renders live animated preview of different loader styles
 */
import React from 'react'
import type { LoaderStyle } from '@/store/themeStore'

interface LoaderPreviewProps {
    style: LoaderStyle
    size?: 'sm' | 'md' | 'lg'
}

export const LoaderPreview: React.FC<LoaderPreviewProps> = ({
    style,
    size = 'sm',
}) => {
    const sizeClass =
        size === 'sm' ? 'loader-sm' : size === 'lg' ? 'loader-lg' : ''

    switch (style) {
        case 'spinner':
            return <div className={`loader-spinner ${sizeClass}`} />

        case 'pulse':
            return <div className={`loader-pulse ${sizeClass}`} />

        case 'dots':
            return (
                <div className={`loader-dots ${sizeClass}`}>
                    <span />
                    <span />
                    <span />
                </div>
            )

        case 'bars':
            return (
                <div className={`loader-bars ${sizeClass}`}>
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                </div>
            )

        case 'ring':
            return <div className={`loader-ring ${sizeClass}`} />

        case 'orbit':
            return (
                <div className={`loader-orbit ${sizeClass}`}>
                    <span />
                    <span />
                    <span />
                </div>
            )

        default:
            return <div className={`loader-spinner ${sizeClass}`} />
    }
}
