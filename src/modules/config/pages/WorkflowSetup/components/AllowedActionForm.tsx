import { useState } from 'react'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { Button } from '@/components/ui/Button'
import type {
    WFTransitionAllowedAction,
    WFTransitionMaster,
    WFActionMaster,
    WFStateActionMap,
} from '../../../types/WorkflowConfig/workflowConfig.types'

interface AllowedActionFormProps {
    initialData?: WFTransitionAllowedAction | null
    transitions: WFTransitionMaster[]
    availableActions: WFActionMaster[]
    stateActionMaps?: WFStateActionMap[]
    onSubmit: (data: Partial<WFTransitionAllowedAction>) => void
    onCancel: () => void
    isSubmitting?: boolean
}

export function AllowedActionForm({
    initialData,
    transitions,
    availableActions,
    stateActionMaps = [],
    onSubmit,
    onCancel,
    isSubmitting,
}: AllowedActionFormProps) {
    const isTransitionLocked = transitions.length === 1
    const [formData, setFormData] = useState({
        transitionid:
            initialData?.transitionid ||
            (isTransitionLocked ? transitions[0].transitionid : ''),
        actioncode: initialData?.actioncode || '',
        additionalconditions: initialData?.additionalconditions || '',
    })
    const [errors, setErrors] = useState<Record<string, string>>({})

    const updateField = (key: string, value: string) => {
        if (key === 'transitionid') {
            setFormData((prev) => ({
                ...prev,
                transitionid: value,
                actioncode: '',
            }))
        } else {
            setFormData((prev) => ({ ...prev, [key]: value }))
        }
    }

    const validate = () => {
        const newErrors: Record<string, string> = {}
        if (!formData.transitionid)
            newErrors.transitionid = 'Transition is required'
        if (!formData.actioncode) newErrors.actioncode = 'Action is required'
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        onSubmit({
            ...(initialData || {}),
            transitionid: formData.transitionid,
            actioncode: formData.actioncode,
            additionalconditions: formData.additionalconditions || null,
        })
    }

    // Filter actions to only those mapped to the selected transition's tostate
    const selectedTransition = transitions.find(
        (t) => t.transitionid === formData.transitionid
    )
    const toState = selectedTransition?.tostate
    const filteredActions =
        toState && stateActionMaps.length > 0
            ? availableActions.filter((a) =>
                  stateActionMaps.some(
                      (sam) =>
                          sam.statecode === toState &&
                          sam.actioncode === a.actioncode
                  )
              )
            : availableActions
    const uniqueActions = [...new Set(filteredActions.map((a) => a.actioncode))]
    const inputClass =
        'w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
    const disabledInputClass =
        'w-full rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-3 py-2 text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed'

    const lockedTransitionLabel = isTransitionLocked
        ? `${transitions[0].fromstate || 'NEW'} → ${transitions[0].tostate} (${transitions[0].actioncode})`
        : ''

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
            <div className="flex-1 p-4 space-y-4">
                <FormLayout columns={1} gap="md">
                    <FormLayout.Item>
                        <FormField
                            label="Transition"
                            required
                            error={errors.transitionid}
                        >
                            {isTransitionLocked ? (
                                <input
                                    type="text"
                                    value={lockedTransitionLabel}
                                    className={disabledInputClass}
                                    disabled
                                />
                            ) : (
                                <select
                                    value={formData.transitionid}
                                    onChange={(e) =>
                                        updateField(
                                            'transitionid',
                                            e.target.value
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option value="">
                                        Select transition...
                                    </option>
                                    {transitions.map((t) => (
                                        <option
                                            key={t.transitionid}
                                            value={t.transitionid}
                                        >
                                            {t.fromstate || 'NEW'} → {t.tostate}{' '}
                                            ({t.actioncode})
                                        </option>
                                    ))}
                                </select>
                            )}
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField
                            label="Allowed Action"
                            required
                            error={errors.actioncode}
                        >
                            <select
                                value={formData.actioncode}
                                onChange={(e) =>
                                    updateField('actioncode', e.target.value)
                                }
                                className={inputClass}
                            >
                                <option value="">Select action...</option>
                                {uniqueActions.map((a) => (
                                    <option key={a} value={a}>
                                        {a}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField label="Additional Conditions">
                            <textarea
                                value={formData.additionalconditions}
                                onChange={(e) =>
                                    updateField(
                                        'additionalconditions',
                                        e.target.value
                                    )
                                }
                                className={inputClass + ' min-h-[80px]'}
                                placeholder="JSON conditions (optional)"
                            />
                        </FormField>
                    </FormLayout.Item>
                </FormLayout>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-gray-200 dark:border-gray-700 p-4">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" variant="primary" loading={isSubmitting}>
                    {initialData ? 'Update' : 'Save'}
                </Button>
            </div>
        </form>
    )
}
