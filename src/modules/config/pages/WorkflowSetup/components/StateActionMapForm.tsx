import { useState } from 'react'
import { Zap } from 'lucide-react'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { Button } from '@/components/ui/Button'
import type {
    WFStateActionMap,
    WFActionMaster,
} from '../../../types/WorkflowConfig/workflowConfig.types'

interface StateActionMapFormProps {
    initialData?: WFStateActionMap | null
    availableActions?: WFActionMaster[]
    existingActionCodes?: string[]
    onSubmit: (data: Partial<WFStateActionMap>) => void
    onSubmitMultiple?: (items: Partial<WFStateActionMap>[]) => void
    onCancel: () => void
    isSubmitting?: boolean
}

const TODAY = new Date().toISOString().split('T')[0]

export function StateActionMapForm({
    initialData,
    availableActions = [],
    existingActionCodes = [],
    onSubmit,
    onSubmitMultiple,
    onCancel,
    isSubmitting,
}: StateActionMapFormProps) {
    const isEditMode = !!initialData?.stateactionid

    const [formData, setFormData] = useState({
        statecode: initialData?.statecode || '',
        actioncode: initialData?.actioncode || '',
        fromeffectivedate: initialData?.fromeffectivedate || TODAY,
        toeffectivedate: initialData?.toeffectivedate || '',
    })

    const [selectedActions, setSelectedActions] = useState<Set<string>>(
        isEditMode && initialData?.actioncode
            ? new Set([initialData.actioncode])
            : new Set(existingActionCodes)
    )

    const [errors, setErrors] = useState<Record<string, string>>({})

    const updateField = (key: string, value: string) =>
        setFormData((prev) => ({ ...prev, [key]: value }))

    const toggleAction = (actioncode: string) => {
        setSelectedActions((prev) => {
            const next = new Set(prev)
            if (next.has(actioncode)) next.delete(actioncode)
            else next.add(actioncode)
            return next
        })
    }

    const uniqueActions = [
        ...new Map(availableActions.map((a) => [a.actioncode, a])).values(),
    ]
    const unmappedAvailableActions = uniqueActions.filter(
        (a) => !existingActionCodes.includes(a.actioncode)
    )

    const toggleAll = () => {
        if (selectedActions.size === unmappedAvailableActions.length) {
            setSelectedActions(new Set())
        } else {
            setSelectedActions(
                new Set(unmappedAvailableActions.map((a) => a.actioncode))
            )
        }
    }

    const buildPayload = (actioncode: string): Partial<WFStateActionMap> => ({
        statecode: formData.statecode.trim(),
        actioncode,
        fromeffectivedate: formData.fromeffectivedate || null,
        toeffectivedate: formData.toeffectivedate || null,
    })

    // Only new selections (not already mapped)
    const newlySelected = [...selectedActions].filter(
        (ac) => !existingActionCodes.includes(ac)
    )

    const validate = () => {
        const newErrors: Record<string, string> = {}
        if (!formData.statecode.trim())
            newErrors.statecode = 'State code is required'
        if (isEditMode && !formData.actioncode.trim())
            newErrors.actioncode = 'Action code is required'
        if (!isEditMode && newlySelected.length === 0)
            newErrors.actions = 'Select at least one new action'
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return

        if (isEditMode) {
            onSubmit({
                ...(initialData || {}),
                ...buildPayload(formData.actioncode),
            })
        } else if (onSubmitMultiple) {
            const items = newlySelected.map((ac) => buildPayload(ac))
            onSubmitMultiple(items)
        } else {
            for (const ac of newlySelected) {
                onSubmit(buildPayload(ac))
            }
        }
    }

    const inputClass =
        'w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
    const disabledInputClass =
        'w-full rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-3 py-2 text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed'

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
            <div className="flex-1 p-4 space-y-4 overflow-auto">
                {/* Action Selection */}
                {isEditMode ? (
                    <FormLayout columns={2} gap="md">
                        <FormLayout.Item>
                            <FormField
                                label="Action Code"
                                required
                                error={errors.actioncode}
                            >
                                <input
                                    type="text"
                                    value={formData.actioncode}
                                    className={disabledInputClass}
                                    disabled
                                />
                            </FormField>
                        </FormLayout.Item>
                    </FormLayout>
                ) : (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Select Actions{' '}
                                <span className="text-red-500">*</span>
                            </label>
                            <button
                                type="button"
                                onClick={toggleAll}
                                className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                            >
                                {selectedActions.size ===
                                unmappedAvailableActions.length
                                    ? 'Deselect All'
                                    : 'Select All'}
                            </button>
                        </div>
                        {errors.actions && (
                            <p className="text-xs text-red-500">
                                {errors.actions}
                            </p>
                        )}
                        <div className="border border-gray-200 dark:border-gray-700 rounded-lg max-h-48 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                            {uniqueActions.map((action) => {
                                const isSelected = selectedActions.has(
                                    action.actioncode
                                )
                                return (
                                    <label
                                        key={action.actioncode}
                                        className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors ${isSelected ? 'bg-primary-50/50 dark:bg-primary-900/10' : 'hover:bg-gray-50 dark:hover:bg-slate-800/30'}`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() =>
                                                toggleAction(action.actioncode)
                                            }
                                            className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                                        />
                                        <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                                            <Zap className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                {action.actionname ||
                                                    action.actioncode}
                                            </span>
                                            <span className="text-xs text-gray-400 font-mono ml-2">
                                                {action.actioncode}
                                            </span>
                                        </div>
                                    </label>
                                )
                            })}
                        </div>
                        {selectedActions.size > 0 && (
                            <p className="text-xs text-gray-500">
                                {selectedActions.size} action
                                {selectedActions.size !== 1 ? 's' : ''} selected
                            </p>
                        )}
                    </div>
                )}

                {/* Effective Dates */}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <FormLayout columns={2} gap="md">
                        <FormLayout.Item>
                            <FormField label="From Effective Date">
                                <input
                                    type="date"
                                    value={formData.fromeffectivedate}
                                    onChange={(e) =>
                                        updateField(
                                            'fromeffectivedate',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                        </FormLayout.Item>
                        <FormLayout.Item>
                            <FormField label="To Effective Date">
                                <input
                                    type="date"
                                    value={formData.toeffectivedate}
                                    onChange={(e) =>
                                        updateField(
                                            'toeffectivedate',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                />
                            </FormField>
                        </FormLayout.Item>
                    </FormLayout>
                </div>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-gray-200 dark:border-gray-700 p-4">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" variant="primary" loading={isSubmitting}>
                    {isEditMode
                        ? 'Update'
                        : `Map ${newlySelected.length > 1 ? `${newlySelected.length} Actions` : 'Action'}`}
                </Button>
            </div>
        </form>
    )
}
