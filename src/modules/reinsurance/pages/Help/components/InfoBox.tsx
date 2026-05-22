/**
 * InfoBox Component for Tips, Warnings, and Notes
 */
import { AlertCircle, AlertTriangle, Info, Lightbulb } from 'lucide-react'
import type React from 'react'

export type InfoBoxType = 'info' | 'tip' | 'warning' | 'note'

interface IInfoBoxProps {
    type: InfoBoxType
    title?: string
    children: React.ReactNode
}

const infoBoxConfig = {
    info: {
        icon: Info,
        bgColor: 'bg-blue-50 dark:bg-blue-900/20',
        borderColor: 'border-blue-200 dark:border-blue-800',
        iconColor: 'text-blue-600 dark:text-blue-400',
        titleColor: 'text-blue-900 dark:text-blue-100',
    },
    tip: {
        icon: Lightbulb,
        bgColor: 'bg-green-50 dark:bg-green-900/20',
        borderColor: 'border-green-200 dark:border-green-800',
        iconColor: 'text-green-600 dark:text-green-400',
        titleColor: 'text-green-900 dark:text-green-100',
    },
    warning: {
        icon: AlertTriangle,
        bgColor: 'bg-yellow-50 dark:bg-yellow-900/20',
        borderColor: 'border-yellow-200 dark:border-yellow-800',
        iconColor: 'text-yellow-600 dark:text-yellow-400',
        titleColor: 'text-yellow-900 dark:text-yellow-100',
    },
    note: {
        icon: AlertCircle,
        bgColor: 'bg-gray-50 dark:bg-gray-800/50',
        borderColor: 'border-gray-200 dark:border-gray-700',
        iconColor: 'text-gray-600 dark:text-gray-400',
        titleColor: 'text-gray-900 dark:text-gray-100',
    },
}

export const InfoBox: React.FC<IInfoBoxProps> = ({ type, title, children }) => {
    const config = infoBoxConfig[type]
    const Icon = config.icon

    const defaultTitles = {
        info: 'Information',
        tip: 'Tip',
        warning: 'Warning',
        note: 'Note',
    }

    return (
        <div
            className={`rounded-lg border ${config.bgColor} ${config.borderColor} p-4 my-4`}
        >
            <div className="flex gap-3">
                <Icon
                    className={`w-5 h-5 ${config.iconColor} shrink-0 mt-0.5`}
                />
                <div className="flex-1">
                    {title && (
                        <div
                            className={`font-semibold ${config.titleColor} mb-2`}
                        >
                            {title}
                        </div>
                    )}
                    {!title && (
                        <div
                            className={`font-semibold ${config.titleColor} mb-2`}
                        >
                            {defaultTitles[type]}
                        </div>
                    )}
                    <div className="text-sm text-gray-700 dark:text-gray-300 prose prose-sm max-w-none">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    )
}
