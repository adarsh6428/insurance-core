import { useState } from 'react'
import { Users, Crown } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useRoleMaster } from '../../../hooks/useKeywords'
import type {
    WFStateRoleMapping,
    WFStateMaster,
} from '../../../types/WorkflowConfig/workflowConfig.types'

interface RoleMappingFormProps {
    initialData?: WFStateRoleMapping | null
    availableStates: WFStateMaster[]
    existingRoleCodes?: string[]
    onSubmit: (data: Partial<WFStateRoleMapping>) => void
    onSubmitMultiple?: (items: Partial<WFStateRoleMapping>[]) => void
    onCancel: () => void
    isSubmitting?: boolean
}

interface RoleSelection {
    selected: boolean
    owner: boolean
}

export function RoleMappingForm({
    initialData,
    availableStates,
    existingRoleCodes = [],
    onSubmit,
    onSubmitMultiple,
    onCancel,
    isSubmitting,
}: RoleMappingFormProps) {
    const isStateLocked = availableStates.length === 1
    const isEditMode = !!initialData?.wfstateroleid
    const { data: roleOptions = [], isLoading: rolesLoading } = useRoleMaster()

    const wfstateid =
        initialData?.wfstateid ||
        (isStateLocked ? availableStates[0].wfstateid : '')

    // In edit mode, single role with owner toggle
    const [editOwner, setEditOwner] = useState(initialData?.owner === 'Y')

    // In create mode, multi-select with per-role owner toggle
    const [roleSelections, setRoleSelections] = useState<
        Record<string, RoleSelection>
    >(() => {
        const initial: Record<string, RoleSelection> = {}
        for (const code of existingRoleCodes) {
            initial[code] = { selected: true, owner: false }
        }
        return initial
    })

    const [errors, setErrors] = useState<Record<string, string>>({})

    const toggleRole = (rolecode: string) => {
        setRoleSelections((prev) => {
            const existing = prev[rolecode]
            if (existing?.selected) {
                const next = { ...prev }
                delete next[rolecode]
                return next
            }
            return { ...prev, [rolecode]: { selected: true, owner: false } }
        })
    }

    const toggleOwner = (rolecode: string) => {
        setRoleSelections((prev) => {
            const existing = prev[rolecode]
            if (!existing?.selected) return prev
            return {
                ...prev,
                [rolecode]: { ...existing, owner: !existing.owner },
            }
        })
    }

    const selectedCount = Object.values(roleSelections).filter(
        (r) => r.selected
    ).length
    const newSelections = Object.entries(roleSelections).filter(
        ([code, r]) => r.selected && !existingRoleCodes.includes(code)
    )

    const toggleAll = () => {
        const allSelected = roleOptions.every(
            (r) => roleSelections[r.value]?.selected
        )
        if (allSelected) {
            setRoleSelections({})
        } else {
            const next: Record<string, RoleSelection> = {}
            for (const r of roleOptions) {
                next[r.value] = roleSelections[r.value] || {
                    selected: true,
                    owner: false,
                }
            }
            setRoleSelections(next)
        }
    }

    const validate = () => {
        const newErrors: Record<string, string> = {}
        if (!wfstateid) newErrors.wfstateid = 'State is required'
        if (isEditMode && !initialData?.rolecode)
            newErrors.rolecode = 'Role is required'
        if (!isEditMode && newSelections.length === 0)
            newErrors.roles = 'Select at least one new role'
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return

        if (isEditMode) {
            onSubmit({
                ...(initialData || {}),
                wfstateid,
                rolecode: initialData?.rolecode || '',
                owner: editOwner ? 'Y' : null,
            })
        } else if (onSubmitMultiple) {
            const items = newSelections.map(([code, r]) => ({
                wfstateid,
                rolecode: code,
                owner: r.owner ? 'Y' : null,
            }))
            onSubmitMultiple(items as Partial<WFStateRoleMapping>[])
        } else {
            for (const [code, r] of newSelections) {
                onSubmit({
                    wfstateid,
                    rolecode: code,
                    owner: r.owner ? 'Y' : null,
                })
            }
        }
    }

    const disabledInputClass =
        'w-full rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-3 py-2 text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed'

    if (rolesLoading) {
        return (
            <div className="p-8 text-center text-sm text-gray-400">
                Loading roles...
            </div>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
            <div className="flex-1 p-4 space-y-4 overflow-auto">
                {isEditMode ? (
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Role
                            </label>
                            <input
                                type="text"
                                value={initialData?.rolecode || ''}
                                className={disabledInputClass}
                                disabled
                            />
                        </div>
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={editOwner}
                                onChange={() => setEditOwner(!editOwner)}
                                className="h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
                            />
                            <Crown className="h-4 w-4 text-amber-500" />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Owner
                            </span>
                        </label>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Select Roles{' '}
                                <span className="text-red-500">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={toggleAll}
                                className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                            >
                                {roleOptions.every(
                                    (r) => roleSelections[r.value]?.selected
                                )
                                    ? 'Deselect All'
                                    : 'Select All'}
                            </button>
                        </div>
                        {errors.roles && (
                            <p className="text-xs text-red-500">
                                {errors.roles}
                            </p>
                        )}
                        <div className="border border-gray-200 dark:border-gray-700 rounded-lg max-h-64 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                            {roleOptions.map((role) => {
                                const isSelected =
                                    !!roleSelections[role.value]?.selected
                                const isOwner =
                                    !!roleSelections[role.value]?.owner
                                return (
                                    <div
                                        key={role.value}
                                        className={`flex items-center gap-3 px-3 py-2.5 transition-colors ${isSelected ? 'bg-primary-50/50 dark:bg-primary-900/10' : 'hover:bg-gray-50 dark:hover:bg-slate-800/30'}`}
                                    >
                                        <label className="flex items-center gap-3 flex-1 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() =>
                                                    toggleRole(role.value)
                                                }
                                                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                                            />
                                            <div className="w-6 h-6 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center flex-shrink-0">
                                                <Users className="h-3 w-3 text-violet-600 dark:text-violet-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                    {role.label}
                                                </span>
                                                <span className="text-xs text-gray-400 font-mono ml-2">
                                                    {role.value}
                                                </span>
                                            </div>
                                        </label>
                                        {isSelected && (
                                            <label
                                                className="flex items-center gap-1.5 cursor-pointer select-none shrink-0"
                                                title="Set as owner"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isOwner}
                                                    onChange={() =>
                                                        toggleOwner(role.value)
                                                    }
                                                    className="h-3.5 w-3.5 rounded border-gray-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
                                                />
                                                <Crown className="h-3.5 w-3.5 text-amber-500" />
                                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                                    Owner
                                                </span>
                                            </label>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                        {selectedCount > 0 && (
                            <p className="text-xs text-gray-500">
                                {selectedCount} role
                                {selectedCount !== 1 ? 's' : ''} selected
                                {newSelections.length > 0 &&
                                    newSelections.length < selectedCount &&
                                    ` (${newSelections.length} new)`}
                            </p>
                        )}
                    </div>
                )}
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-gray-200 dark:border-gray-700 p-4">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" variant="primary" loading={isSubmitting}>
                    {isEditMode
                        ? 'Update'
                        : `Add ${newSelections.length > 1 ? `${newSelections.length} Roles` : 'Role'}`}
                </Button>
            </div>
        </form>
    )
}
