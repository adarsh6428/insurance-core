import React, { useState, useCallback, useMemo } from 'react'
import {
    UserCircle,
    Mail,
    Phone,
    Calendar,
    Edit3,
    Save,
    X,
    MessageSquare,
    Loader2,
    BadgeCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'

import { ProfileNotifications } from './components/ProfileNotifications'
import type {
    INotifOption,
    ICommPreferences,
} from './components/ProfileNotifications'

// ============================================================================
// Types
// ============================================================================

interface IProfileData {
    name: string
    employeeId: string
    email: string
    phone: string
    dateOfBirth: string
    gender: string
}

// ============================================================================
// Constants
// ============================================================================

const MOCK_PROFILE: IProfileData = {
    name: 'Rajesh Kumar Sharma',
    employeeId: 'EMP-10042',
    email: 'rajesh.sharma@acmecorp.com',
    phone: '+91 98765 43210',
    dateOfBirth: '1988-06-15',
    gender: 'Male',
}

const NOTIFICATION_OPTIONS: INotifOption[] = [
    {
        key: 'emailNotifications',
        icon: Mail,
        iconBg: 'bg-blue-50 dark:bg-blue-900/30',
        iconColor: 'text-blue-600 dark:text-blue-400',
        titleKey: 'ghi.employeePortal.emailNotifications',
        titleFallback: 'Email Notifications',
        descKey: 'ghi.employeePortal.emailNotificationsDesc',
        descFallback: 'Receive claim updates and policy alerts via email',
    },
    {
        key: 'smsNotifications',
        icon: MessageSquare,
        iconBg: 'bg-emerald-50 dark:bg-emerald-900/30',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        titleKey: 'ghi.employeePortal.smsNotifications',
        titleFallback: 'SMS Notifications',
        descKey: 'ghi.employeePortal.smsNotificationsDesc',
        descFallback: 'Get critical alerts via text message',
    },
    {
        key: 'whatsappNotifications',
        icon: MessageSquare,
        iconBg: 'bg-green-50 dark:bg-green-900/30',
        iconColor: 'text-green-600 dark:text-green-400',
        titleKey: 'ghi.employeePortal.whatsappNotifications',
        titleFallback: 'WhatsApp Notifications',
        descKey: 'ghi.employeePortal.whatsappNotificationsDesc',
        descFallback: 'Receive updates and documents via WhatsApp',
    },
]

const INPUT_CLASS =
    'w-full rounded-lg border border-blue-300 px-3 py-2 text-sm text-slate-900 ' +
    'focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-blue-600 dark:bg-slate-700 dark:text-slate-100'

// ============================================================================
// Component
// ============================================================================

export const ProfilePage: React.FC = () => {
    const { t } = useTranslation()
    const [profile, setProfile] = useState<IProfileData>(MOCK_PROFILE)
    const [isEditing, setIsEditing] = useState(false)
    const [editEmail, setEditEmail] = useState(profile.email)
    const [editPhone, setEditPhone] = useState(profile.phone)
    const [isSaving, setIsSaving] = useState(false)
    const [preferences, setPreferences] = useState<ICommPreferences>({
        emailNotifications: true,
        smsNotifications: true,
        whatsappNotifications: false,
    })

    const initials = useMemo(
        () =>
            profile.name
                .split(' ')
                .filter(Boolean)
                .map((n) => n[0])
                .join('')
                .slice(0, 2),
        [profile.name]
    )

    const handleEdit = useCallback(() => {
        setEditEmail(profile.email)
        setEditPhone(profile.phone)
        setIsEditing(true)
    }, [profile])
    const handleCancelEdit = useCallback(() => {
        setIsEditing(false)
        setEditEmail(profile.email)
        setEditPhone(profile.phone)
    }, [profile])

    const handleSaveContact = useCallback(async () => {
        setIsSaving(true)
        try {
            logger.info('ProfilePage', 'Saving contact details', {
                email: editEmail,
                phone: editPhone,
            })
            await new Promise((resolve) => setTimeout(resolve, 1000))
            toast.success(
                t(
                    'ghi.employeePortal.contactUpdated',
                    'Contact details updated successfully.'
                )
            )
            setProfile((prev) =>
                prev ? { ...prev, email: editEmail, phone: editPhone } : prev
            )
            setIsEditing(false)
        } catch (err) {
            logger.error('ProfilePage', 'Failed to save contact details', err)
            toast.error(
                t(
                    'ghi.employeePortal.contactUpdateFailed',
                    'Failed to update contact details.'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [editEmail, editPhone, t])

    const togglePreference = useCallback(
        (key: keyof ICommPreferences) => {
            setPreferences((prev) => ({ ...prev, [key]: !prev[key] }))
            logger.info('ProfilePage', `Toggled ${key}`)
            toast.success(
                t(
                    'ghi.employeePortal.preferenceUpdated',
                    'Notification preference updated.'
                )
            )
        },
        [t]
    )

    return (
        <div className="space-y-5 p-6">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                    <UserCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {t('ghi.employeePortal.profile', 'My Profile')}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.profileSubtitle',
                            'View and manage your contact details'
                        )}
                    </p>
                </div>
            </div>

            {/* Profile Card */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-lg font-bold text-white">
                            {initials}
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                {profile.name}
                            </h3>
                            <div className="flex items-center gap-1.5">
                                <BadgeCheck className="h-3.5 w-3.5 text-blue-500" />
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {profile.employeeId}
                                </span>
                            </div>
                        </div>
                    </div>
                    {!isEditing && (
                        <button
                            type="button"
                            onClick={handleEdit}
                            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            <Edit3 className="h-3.5 w-3.5" />{' '}
                            {t('common.edit', 'Edit')}
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                    <ProfileField
                        icon={Mail}
                        label={t('ghi.employeePortal.email', 'Email')}
                        isEditing={isEditing}
                        value={profile.email}
                        editValue={editEmail}
                        onChange={setEditEmail}
                        inputType="email"
                    />
                    <ProfileField
                        icon={Phone}
                        label={t('ghi.employeePortal.phone', 'Phone')}
                        isEditing={isEditing}
                        value={profile.phone}
                        editValue={editPhone}
                        onChange={setEditPhone}
                        inputType="tel"
                    />
                    <ProfileField
                        icon={Calendar}
                        label={t(
                            'ghi.employeePortal.dateOfBirth',
                            'Date of Birth'
                        )}
                        value={formatDate(profile.dateOfBirth)}
                    />
                    <ProfileField
                        icon={UserCircle}
                        label={t('ghi.employeePortal.gender', 'Gender')}
                        value={profile.gender}
                    />
                </div>

                {isEditing && (
                    <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-3 dark:border-slate-700">
                        <button
                            type="button"
                            onClick={handleCancelEdit}
                            disabled={isSaving}
                            className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            <X className="h-4 w-4" />{' '}
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveContact}
                            disabled={isSaving}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
                        >
                            {isSaving ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Save className="h-4 w-4" />
                            )}
                            {t('common.save', 'Save')}
                        </button>
                    </div>
                )}
            </div>

            {/* Communication Preferences */}
            <ProfileNotifications
                options={NOTIFICATION_OPTIONS}
                preferences={preferences}
                onToggle={togglePreference}
            />
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

const ProfileField: React.FC<{
    icon: LucideIcon
    label: string
    value: string
    isEditing?: boolean
    editValue?: string
    onChange?: (val: string) => void
    inputType?: string
}> = ({
    icon: Icon,
    label,
    value,
    isEditing,
    editValue,
    onChange,
    inputType,
}) => (
    <div>
        <div className="mb-1 flex items-center gap-1.5">
            <Icon className="h-3.5 w-3.5 text-slate-400" />
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {label}
            </label>
        </div>
        {isEditing && onChange ? (
            <input
                type={inputType || 'text'}
                value={editValue ?? ''}
                onChange={(e) => onChange(e.target.value)}
                className={INPUT_CLASS}
            />
        ) : (
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {value}
            </p>
        )}
    </div>
)
