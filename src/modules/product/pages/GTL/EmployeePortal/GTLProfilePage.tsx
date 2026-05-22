/**
 * GTLProfilePage
 *
 * Employee profile with editable contact details,
 * employment info, and notification preferences.
 */
import {
    UserCircle,
    Mail,
    Phone,
    Calendar,
    Edit3,
    Save,
    X,
    BadgeCheck,
    Building2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import React, { useState, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { ProfileNotifications } from './components/ProfileNotifications'
import type {
    IGTLCommPreferences,
    IGTLNotifOption,
} from './components/ProfileNotifications'
import { useEmployeeProfile } from './hooks/useEmployeeProfile'

// ============================================================================
// Constants
// ============================================================================

const INPUT_CLASS =
    'w-full rounded-lg border border-blue-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-blue-600 dark:bg-slate-700 dark:text-slate-100'

const NOTIF_OPTIONS: IGTLNotifOption[] = [
    {
        key: 'emailNotifications',
        icon: Mail,
        iconBg: 'bg-blue-50 dark:bg-blue-900/30',
        iconColor: 'text-blue-600 dark:text-blue-400',
        titleKey: 'gtl.profile.emailNotif',
        titleFallback: 'Email Notifications',
        descKey: 'gtl.profile.emailNotifDesc',
        descFallback: 'Claim updates and policy alerts via email',
    },
    {
        key: 'smsNotifications',
        icon: Phone,
        iconBg: 'bg-emerald-50 dark:bg-emerald-900/30',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        titleKey: 'gtl.profile.smsNotif',
        titleFallback: 'SMS Notifications',
        descKey: 'gtl.profile.smsNotifDesc',
        descFallback: 'Important updates via text message',
    },
    {
        key: 'whatsappNotifications',
        icon: Phone,
        iconBg: 'bg-green-50 dark:bg-green-900/30',
        iconColor: 'text-green-600 dark:text-green-400',
        titleKey: 'gtl.profile.whatsappNotif',
        titleFallback: 'WhatsApp Notifications',
        descKey: 'gtl.profile.whatsappNotifDesc',
        descFallback: 'Receive updates on WhatsApp',
    },
]

// ============================================================================
// Component
// ============================================================================

export const GTLProfilePage: React.FC = () => {
    const { t } = useTranslation()
    const { profile, isLoading } = useEmployeeProfile()

    const [isEditing, setIsEditing] = useState(false)
    const [editEmail, setEditEmail] = useState('')
    const [editPhone, setEditPhone] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [preferences, setPreferences] = useState<IGTLCommPreferences>({
        emailNotifications: true,
        smsNotifications: true,
        whatsappNotifications: false,
    })

    const initials = useMemo(
        () =>
            (profile?.name || '')
                .split(' ')
                .filter(Boolean)
                .map((n) => n[0])
                .join('')
                .slice(0, 2),
        [profile?.name]
    )

    const handleEdit = useCallback(() => {
        if (!profile) return
        setEditEmail(profile.email)
        setEditPhone(profile.phone)
        setIsEditing(true)
    }, [profile])

    const handleCancelEdit = useCallback(() => {
        setIsEditing(false)
    }, [])

    const handleSaveContact = useCallback(async () => {
        setIsSaving(true)
        try {
            logger.info('GTLProfilePage', 'Saving contact details', {
                email: editEmail,
                phone: editPhone,
            })
            await new Promise((resolve) => setTimeout(resolve, 1000))
            toast.success(
                t(
                    'gtl.profile.contactUpdated',
                    'Contact details updated successfully.'
                )
            )
            setIsEditing(false)
        } catch (err) {
            logger.error(
                'GTLProfilePage',
                'Failed to save contact details',
                err
            )
            toast.error(
                t(
                    'gtl.profile.contactUpdateFailed',
                    'Failed to update contact details.'
                )
            )
        } finally {
            setIsSaving(false)
        }
    }, [editEmail, editPhone, t])

    const handleTogglePreference = useCallback(
        (key: keyof IGTLCommPreferences) => {
            setPreferences((prev) => ({ ...prev, [key]: !prev[key] }))
        },
        []
    )

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    if (!profile) return null

    return (
        <ErrorBoundary label="GTL Profile">
            <div className="space-y-5 p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                        <UserCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t('gtl.profile.title', 'My Profile')}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.profile.subtitle',
                                'View and manage your contact details'
                            )}
                        </p>
                    </div>
                </div>

                {/* Profile Card */}
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-700">
                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-lg font-bold text-white">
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
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Edit3 />}
                                onClick={handleEdit}
                            >
                                {t('common.edit', 'Edit')}
                            </Button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                        <ProfileField
                            icon={Mail}
                            label={t('gtl.profile.email', 'Email')}
                            isEditing={isEditing}
                            value={profile.email}
                            editValue={editEmail}
                            onChange={setEditEmail}
                            inputType="email"
                        />
                        <ProfileField
                            icon={Phone}
                            label={t('gtl.profile.phone', 'Phone')}
                            isEditing={isEditing}
                            value={profile.phone}
                            editValue={editPhone}
                            onChange={setEditPhone}
                            inputType="tel"
                        />
                        <ProfileField
                            icon={Calendar}
                            label={t(
                                'gtl.profile.dateOfBirth',
                                'Date of Birth'
                            )}
                            value={formatDate(profile.dateOfBirth)}
                        />
                        <ProfileField
                            icon={UserCircle}
                            label={t('gtl.profile.gender', 'Gender')}
                            value={profile.gender}
                        />
                        <ProfileField
                            icon={Building2}
                            label={t('gtl.profile.company', 'Company')}
                            value={profile.companyName}
                        />
                        <ProfileField
                            icon={UserCircle}
                            label={t('gtl.profile.designation', 'Designation')}
                            value={profile.designation}
                        />
                    </div>

                    {isEditing && (
                        <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-3 dark:border-slate-700">
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<X />}
                                onClick={handleCancelEdit}
                                disabled={isSaving}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<Save />}
                                onClick={handleSaveContact}
                                loading={isSaving}
                                loadingText={t('common.save', 'Save')}
                            >
                                {t('common.save', 'Save')}
                            </Button>
                        </div>
                    )}
                </div>

                {/* Notification Preferences */}
                <ProfileNotifications
                    options={NOTIF_OPTIONS}
                    preferences={preferences}
                    onToggle={handleTogglePreference}
                />
            </div>
        </ErrorBoundary>
    )
}

// ============================================================================
// Sub-component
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
