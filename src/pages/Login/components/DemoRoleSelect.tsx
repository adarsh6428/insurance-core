import { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    SearchableSelect,
    type SearchableSelectOption,
} from '@/components/ui/form-inputs/SearchableSelect'
import type { UserRole } from '@/types'
import { ArrowRight, ChevronRight } from 'lucide-react'
import type { DemoUser } from '../types'

interface DemoRoleSelectProps {
    demoUsers: Partial<Record<UserRole, DemoUser>>
    roleOptions: SearchableSelectOption[]
    onSelectRole: (role: string) => void
    onBack: () => void
}

export const DemoRoleSelect = ({
    demoUsers,
    roleOptions,
    onSelectRole,
    onBack,
}: DemoRoleSelectProps) => {
    const { t } = useTranslation()
    const [selectedRole, setSelectedRole] = useState('')

    return (
        <>
            <button
                onClick={onBack}
                className="mb-4 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors flex items-center gap-1 rtl:flex-row-reverse"
            >
                <ChevronRight className="w-3.5 h-3.5 rotate-180 rtl:rotate-0" />
                {t('common.back')}
            </button>

            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">
                {t('auth.selectRole')}
            </h3>

            {/* Role select + login button */}
            <div className="flex items-end gap-2 mb-3">
                <div className="flex-1">
                    <SearchableSelect
                        value={selectedRole}
                        onChange={setSelectedRole}
                        options={roleOptions}
                        placeholder={t(
                            'auth.selectOrSearchRole',
                            'Search or select a role...'
                        )}
                        size="md"
                        creatable
                    />
                </div>
                <button
                    onClick={() => selectedRole && onSelectRole(selectedRole)}
                    disabled={!selectedRole}
                    className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-all disabled:opacity-40 disabled:pointer-events-none text-white bg-primary-600 hover:bg-primary-700 active:scale-[0.97]"
                >
                    {t('auth.login', 'Login')}
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </button>
            </div>

            <div className="relative mb-3">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200 dark:border-slate-700" />
                </div>
                <div className="relative flex justify-center text-xs">
                    <span className="px-2 bg-white dark:bg-slate-900 text-gray-400 dark:text-gray-500">
                        {t('common.or', 'or pick a role')}
                    </span>
                </div>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pe-1">
                {(Object.keys(demoUsers) as UserRole[]).map((role) => {
                    const user = demoUsers[role]
                    if (!user) return null
                    const Icon = user.icon
                    return (
                        <button
                            key={role}
                            onClick={() => onSelectRole(role)}
                            className="w-full flex items-center gap-3 p-2.5 border border-gray-200 dark:border-slate-600 rounded-lg text-start hover:bg-primary-50 dark:hover:bg-slate-700 hover:border-primary-400 dark:hover:border-primary-500 transition-colors group"
                        >
                            <div className="w-8 h-8 rounded-md bg-primary-100 dark:bg-primary-800 flex items-center justify-center group-hover:bg-primary-200 dark:group-hover:bg-primary-700 transition-colors">
                                <Icon className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                    {user.displayName}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                    {user.description}
                                </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500 group-hover:text-primary-500 transition-colors rtl:rotate-180" />
                        </button>
                    )
                })}
            </div>
        </>
    )
}
