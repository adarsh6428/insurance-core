import { useState } from 'react'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { WFStateMaster } from '../../../types/WorkflowConfig/workflowConfig.types'

interface StateFormProps {
    initialData?: WFStateMaster | null
    onSubmit: (data: Partial<WFStateMaster>) => void
    onCancel: () => void
    isSubmitting?: boolean
}

type ScopeField = 'lob' | 'sublob' | 'transactioncode' | 'calcstep'

export function StateForm({
    initialData,
    onSubmit,
    onCancel,
    isSubmitting,
}: StateFormProps) {
    const { selectedConfig } = useAuthStore()
    const isEditMode = !!initialData

    const configValues: Record<ScopeField, string> = {
        lob: selectedConfig?.lob || '',
        sublob: selectedConfig?.sublob || '',
        transactioncode: selectedConfig?.transactioncode || '',
        calcstep: selectedConfig?.calcstep || '',
    }

    const getInitialScope = (field: ScopeField): 'config' | 'global' => {
        if (isEditMode) {
            return initialData?.[field] ? 'config' : 'global'
        }
        return configValues[field] ? 'config' : 'global'
    }

    const [formData, setFormData] = useState({
        statecode: initialData?.statecode || '',
        lob: initialData?.lob || configValues.lob,
        sublob: initialData?.sublob || configValues.sublob,
        transactioncode:
            initialData?.transactioncode || configValues.transactioncode,
        calcstep: initialData?.calcstep || configValues.calcstep,
    })

    const [scope, setScope] = useState<Record<ScopeField, 'config' | 'global'>>(
        {
            lob: getInitialScope('lob'),
            sublob: getInitialScope('sublob'),
            transactioncode: getInitialScope('transactioncode'),
            calcstep: getInitialScope('calcstep'),
        }
    )

    const [errors, setErrors] = useState<Record<string, string>>({})

    const updateField = (key: string, value: string) => {
        setFormData((prev) => ({ ...prev, [key]: value }))
    }

    const toggleScope = (field: ScopeField) => {
        const isGoingGlobal = scope[field] === 'config'
        setScope((prev) => ({
            ...prev,
            [field]: isGoingGlobal ? 'global' : 'config',
        }))
        setFormData((prev) => ({
            ...prev,
            [field]: isGoingGlobal ? '' : configValues[field],
        }))
    }

    const validate = () => {
        const newErrors: Record<string, string> = {}
        if (!formData.statecode.trim())
            newErrors.statecode = 'State code is required'
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        onSubmit({
            ...(initialData || {}),
            statecode: formData.statecode.trim().toUpperCase(),
            lob: formData.lob || null,
            sublob: formData.sublob || null,
            transactioncode: formData.transactioncode || null,
            calcstep: formData.calcstep || null,
        })
    }

    const inputClass =
        'w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
    const disabledInputClass =
        'w-full rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-3 py-2 text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed'

    const scopeFields: {
        key: ScopeField
        label: string
        placeholder: string
    }[] = [
        { key: 'lob', label: 'LOB', placeholder: 'Leave empty for all LOBs' },
        {
            key: 'sublob',
            label: 'Sub-LOB',
            placeholder: 'Leave empty for all Sub-LOBs',
        },
        {
            key: 'transactioncode',
            label: 'Transaction Code',
            placeholder: 'e.g., ENDR, NEWB',
        },
        {
            key: 'calcstep',
            label: 'Calc Step',
            placeholder: 'e.g., NBQUOTE, ENDRQUOTE',
        },
    ]

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
            <div className="flex-1 p-4 space-y-4">
                <FormLayout columns={1} gap="md">
                    <FormLayout.Item>
                        <FormField
                            label="State Code"
                            required
                            error={errors.statecode}
                        >
                            <input
                                type="text"
                                value={formData.statecode}
                                onChange={(e) =>
                                    updateField('statecode', e.target.value)
                                }
                                className={inputClass}
                                placeholder="e.g., PENDING_UW, APPROVED"
                                disabled={isEditMode}
                            />
                        </FormField>
                    </FormLayout.Item>
                    {scopeFields.map(({ key, label, placeholder }) => {
                        const hasConfigValue = !!configValues[key]
                        const isGlobal = scope[key] === 'global'
                        return (
                            <FormLayout.Item key={key}>
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                            {label}
                                        </label>
                                        {/* Global checkbox hidden — auto-populate from config */}
                                    </div>
                                    {hasConfigValue ? (
                                        <input
                                            type="text"
                                            value={formData[key]}
                                            className={disabledInputClass}
                                            disabled
                                        />
                                    ) : (
                                        <input
                                            type="text"
                                            value={formData[key]}
                                            onChange={(e) =>
                                                updateField(key, e.target.value)
                                            }
                                            className={inputClass}
                                            placeholder={placeholder}
                                        />
                                    )}
                                </div>
                            </FormLayout.Item>
                        )
                    })}
                </FormLayout>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-gray-200 dark:border-gray-700 p-4">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" variant="primary" loading={isSubmitting}>
                    {isEditMode ? 'Update' : 'Save'}
                </Button>
            </div>
        </form>
    )
}
