/**
 * ProfileNotifications Component (GTL)
 *
 * Toggle notification preferences for email, SMS, and WhatsApp.
 */
import { Bell } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

export interface IGTLCommPreferences {
    emailNotifications: boolean
    smsNotifications: boolean
    whatsappNotifications: boolean
}

export interface IGTLNotifOption {
    key: keyof IGTLCommPreferences
    icon: LucideIcon
    iconBg: string
    iconColor: string
    titleKey: string
    titleFallback: string
    descKey: string
    descFallback: string
}

interface IProfileNotificationsProps {
    options: IGTLNotifOption[]
    preferences: IGTLCommPreferences
    onToggle: (key: keyof IGTLCommPreferences) => void
}

// ============================================================================
// Component
// ============================================================================

export const ProfileNotifications: React.FC<IProfileNotificationsProps> = ({
    options,
    preferences,
    onToggle,
}) => {
    const { t } = useTranslation()

    return (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="border-b border-slate-100 px-5 py-3 dark:border-slate-700">
                <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'gtl.profile.communicationPreferences',
                            'Communication Preferences'
                        )}
                    </h3>
                </div>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {options.map((opt) => (
                    <div
                        key={opt.key}
                        className="flex items-center justify-between px-5 py-3.5"
                    >
                        <div className="flex items-center gap-3">
                            <div
                                className={`flex h-8 w-8 items-center justify-center rounded-lg ${opt.iconBg}`}
                            >
                                <opt.icon
                                    className={`h-4 w-4 ${opt.iconColor}`}
                                />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                    {t(opt.titleKey, opt.titleFallback)}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(opt.descKey, opt.descFallback)}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => onToggle(opt.key)}
                            className={
                                'relative h-6 w-11 rounded-full transition-colors ' +
                                (preferences[opt.key]
                                    ? 'bg-blue-600 dark:bg-blue-500'
                                    : 'bg-slate-200 dark:bg-slate-600')
                            }
                        >
                            <span
                                className={
                                    'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ' +
                                    (preferences[opt.key]
                                        ? 'left-[22px]'
                                        : 'left-0.5')
                                }
                            />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    )
}
