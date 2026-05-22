/**
 * ThemePreview Component
 *
 * Isolated preview showing theme colors applied to mini UI elements.
 * Demonstrates how primary and secondary colors look in context.
 * Uses scoped CSS variables to not affect the main app.
 */

import React, { useMemo } from 'react'
import { clsx } from 'clsx'
import { Check, Bell, ArrowRight, Star, FileText } from 'lucide-react'
import { generateColorShades, type ColorShades } from '@/utils/colorUtils'

export interface ThemePreviewProps {
    /** Primary color hex value */
    primaryColor: string
    /** Secondary/accent color hex value */
    secondaryColor: string
    /** Optional theme name to display */
    themeName?: string
    /** Additional CSS classes */
    className?: string
}

interface PreviewThemeVars {
    primary: ColorShades
    secondary: ColorShades
}

export const ThemePreview: React.FC<ThemePreviewProps> = ({
    primaryColor,
    secondaryColor,
    themeName,
    className,
}) => {
    // Generate color shades for both colors
    const themeVars = useMemo<PreviewThemeVars>(() => {
        return {
            primary: generateColorShades(primaryColor),
            secondary: generateColorShades(secondaryColor),
        }
    }, [primaryColor, secondaryColor])

    // Build CSS variables object for scoped styling
    const cssVars = useMemo(() => {
        const vars: Record<string, string> = {}

        // Primary shades
        Object.entries(themeVars.primary).forEach(([shade, color]) => {
            vars[`--preview-primary-${shade}`] = color
        })

        // Secondary shades
        Object.entries(themeVars.secondary).forEach(([shade, color]) => {
            vars[`--preview-secondary-${shade}`] = color
        })

        return vars as React.CSSProperties
    }, [themeVars])

    return (
        <div className={clsx('space-y-4', className)}>
            {/* Preview Label */}
            <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Preview
                </span>
                {themeName && (
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {themeName}
                    </span>
                )}
            </div>

            {/* Light Mode Preview */}
            <div
                className={clsx(
                    'rounded-xl border border-slate-200 overflow-hidden',
                    'bg-linear-to-br from-slate-50 to-white'
                )}
                style={cssVars}
            >
                {/* Mini Header */}
                <div
                    className="h-8 flex items-center justify-between px-3"
                    style={{ backgroundColor: 'var(--preview-primary-600)' }}
                >
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-white/30" />
                        <span className="text-[10px] font-semibold text-white/90">
                            InsureApp
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Bell className="w-3 h-3 text-white/70" />
                        <div className="w-4 h-4 rounded-full bg-white/20" />
                    </div>
                </div>

                {/* Content Area */}
                <div className="p-3 space-y-2.5">
                    {/* Mini Card */}
                    <div className="bg-white rounded-lg border border-slate-100 p-2.5 shadow-xs">
                        <div className="flex items-start gap-2">
                            <div
                                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                                style={{
                                    backgroundColor:
                                        'var(--preview-primary-100)',
                                }}
                            >
                                <FileText
                                    className="w-3.5 h-3.5"
                                    style={{
                                        color: 'var(--preview-primary-600)',
                                    }}
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-[10px] font-semibold text-slate-800">
                                    Policy Application
                                </div>
                                <div className="text-[9px] text-slate-500">
                                    Premium: ₹12,500
                                </div>
                            </div>
                            {/* Status Badge */}
                            <span
                                className="px-1.5 py-0.5 rounded-full text-[8px] font-semibold"
                                style={{
                                    backgroundColor:
                                        'var(--preview-secondary-100)',
                                    color: 'var(--preview-secondary-700)',
                                }}
                            >
                                Pending
                            </span>
                        </div>
                    </div>

                    {/* Button Row */}
                    <div className="flex gap-2">
                        {/* Primary Button */}
                        <button
                            className="flex-1 h-7 rounded-lg text-[10px] font-semibold text-white flex items-center justify-center gap-1"
                            style={{
                                backgroundColor: 'var(--preview-primary-600)',
                            }}
                        >
                            Submit
                            <ArrowRight className="w-3 h-3" />
                        </button>
                        {/* Secondary Button */}
                        <button
                            className="h-7 px-3 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1"
                            style={{
                                backgroundColor: 'var(--preview-secondary-100)',
                                color: 'var(--preview-secondary-700)',
                            }}
                        >
                            <Star className="w-3 h-3" />
                            Save
                        </button>
                    </div>

                    {/* Progress Indicator */}
                    <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                                className="h-full w-2/3 rounded-full"
                                style={{
                                    backgroundColor:
                                        'var(--preview-primary-500)',
                                }}
                            />
                        </div>
                        <span
                            className="text-[9px] font-semibold"
                            style={{ color: 'var(--preview-primary-600)' }}
                        >
                            67%
                        </span>
                    </div>

                    {/* Checkbox */}
                    <div className="flex items-center gap-2">
                        <div
                            className="w-4 h-4 rounded flex items-center justify-center"
                            style={{
                                backgroundColor: 'var(--preview-primary-600)',
                            }}
                        >
                            <Check className="w-2.5 h-2.5 text-white" />
                        </div>
                        <span className="text-[10px] text-slate-600">
                            I agree to terms
                        </span>
                    </div>
                </div>
            </div>

            {/* Dark Mode Preview */}
            <div
                className={clsx(
                    'rounded-xl border border-slate-700 overflow-hidden',
                    'bg-linear-to-br from-slate-800 to-slate-900'
                )}
                style={cssVars}
            >
                {/* Mini Header */}
                <div
                    className="h-8 flex items-center justify-between px-3"
                    style={{ backgroundColor: 'var(--preview-primary-700)' }}
                >
                    <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-white/30" />
                        <span className="text-[10px] font-semibold text-white/90">
                            InsureApp
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Bell className="w-3 h-3 text-white/70" />
                        <div className="w-4 h-4 rounded-full bg-white/20" />
                    </div>
                </div>

                {/* Content Area */}
                <div className="p-3 space-y-2.5">
                    {/* Mini Card */}
                    <div className="bg-slate-800/50 rounded-lg border border-slate-700 p-2.5">
                        <div className="flex items-start gap-2">
                            <div
                                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                                style={{
                                    backgroundColor:
                                        'var(--preview-primary-900)',
                                }}
                            >
                                <FileText
                                    className="w-3.5 h-3.5"
                                    style={{
                                        color: 'var(--preview-primary-400)',
                                    }}
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-[10px] font-semibold text-slate-200">
                                    Policy Application
                                </div>
                                <div className="text-[9px] text-slate-400">
                                    Premium: ₹12,500
                                </div>
                            </div>
                            {/* Status Badge */}
                            <span
                                className="px-1.5 py-0.5 rounded-full text-[8px] font-semibold"
                                style={{
                                    backgroundColor:
                                        'var(--preview-secondary-900)',
                                    color: 'var(--preview-secondary-300)',
                                }}
                            >
                                Pending
                            </span>
                        </div>
                    </div>

                    {/* Button Row */}
                    <div className="flex gap-2">
                        {/* Primary Button */}
                        <button
                            className="flex-1 h-7 rounded-lg text-[10px] font-semibold text-white flex items-center justify-center gap-1"
                            style={{
                                backgroundColor: 'var(--preview-primary-600)',
                            }}
                        >
                            Submit
                            <ArrowRight className="w-3 h-3" />
                        </button>
                        {/* Secondary Button */}
                        <button
                            className="h-7 px-3 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1"
                            style={{
                                backgroundColor: 'var(--preview-secondary-900)',
                                color: 'var(--preview-secondary-300)',
                            }}
                        >
                            <Star className="w-3 h-3" />
                            Save
                        </button>
                    </div>

                    {/* Progress Indicator */}
                    <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-700 overflow-hidden">
                            <div
                                className="h-full w-2/3 rounded-full"
                                style={{
                                    backgroundColor:
                                        'var(--preview-primary-500)',
                                }}
                            />
                        </div>
                        <span
                            className="text-[9px] font-semibold"
                            style={{ color: 'var(--preview-primary-400)' }}
                        >
                            67%
                        </span>
                    </div>

                    {/* Checkbox */}
                    <div className="flex items-center gap-2">
                        <div
                            className="w-4 h-4 rounded flex items-center justify-center"
                            style={{
                                backgroundColor: 'var(--preview-primary-600)',
                            }}
                        >
                            <Check className="w-2.5 h-2.5 text-white" />
                        </div>
                        <span className="text-[10px] text-slate-400">
                            I agree to terms
                        </span>
                    </div>
                </div>
            </div>

            {/* Mode Labels */}
            <div className="flex justify-between text-[10px] text-slate-400 dark:text-slate-500 px-1">
                <span>Light Mode</span>
                <span>Dark Mode</span>
            </div>
        </div>
    )
}

ThemePreview.displayName = 'ThemePreview'

export default ThemePreview
