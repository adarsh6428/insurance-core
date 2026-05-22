import { useState } from 'react'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { WFActionMaster } from '../../../types/WorkflowConfig/workflowConfig.types'

interface ActionFormProps {
    initialData?: WFActionMaster | null
    onSubmit: (data: Partial<WFActionMaster>) => void
    onCancel: () => void
    isSubmitting?: boolean
}

const ACTION_TYPES = ['NEEW', 'INPR', 'FINAL']
const SYSTEM_MANUAL = ['SYSTEM', 'MANUAL', 'BOTH']
const ACTION_CATEGORIES = ['FINALAPPR', 'FINALREJT', 'HOLD', 'ESCL', '']

type ScopeField = 'lob' | 'sublob' | 'transactioncode' | 'calcstep'

export function ActionForm({
    initialData,
    onSubmit,
    onCancel,
    isSubmitting,
}: ActionFormProps) {
    const { selectedConfig } = useAuthStore()
    const isEditMode = !!initialData

    const configValues: Record<ScopeField, string> = {
        lob: selectedConfig?.lob || '',
        sublob: selectedConfig?.sublob || '',
        transactioncode: selectedConfig?.transactioncode || '',
        calcstep: selectedConfig?.calcstep || '',
    }

    const getInitialScope = (field: ScopeField): 'config' | 'global' => {
        if (isEditMode) return initialData?.[field] ? 'config' : 'global'
        return configValues[field] ? 'config' : 'global'
    }

    const [formData, setFormData] = useState({
        actioncode: initialData?.actioncode || '',
        actionname: initialData?.actionname || '',
        actiontype: initialData?.actiontype || 'NEEW',
        systemmanual: initialData?.systemmanual || 'MANUAL',
        actioncategory: initialData?.actioncategory || '',
        linkedtoactivity: initialData?.linkedtoactivity || '',
        lob: initialData?.lob || configValues.lob,
        sublob: initialData?.sublob || configValues.sublob,
        calcstep: initialData?.calcstep || configValues.calcstep,
        transactioncode:
            initialData?.transactioncode || configValues.transactioncode,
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

    const updateField = (key: string, value: string) =>
        setFormData((prev) => ({ ...prev, [key]: value }))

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
        if (!formData.actioncode.trim())
            newErrors.actioncode = 'Action code is required'
        if (!formData.actionname.trim())
            newErrors.actionname = 'Action name is required'
        if (!formData.actiontype)
            newErrors.actiontype = 'Action type is required'
        if (!formData.systemmanual)
            newErrors.systemmanual = 'System/Manual is required'
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        onSubmit({
            ...(initialData || {}),
            actioncode: formData.actioncode.trim().toUpperCase(),
            actionname: formData.actionname.trim(),
            actiontype: formData.actiontype,
            systemmanual: formData.systemmanual,
            actioncategory: formData.actioncategory || null,
            linkedtoactivity: formData.linkedtoactivity || null,
            lob: formData.lob || null,
            sublob: formData.sublob || null,
            calcstep: formData.calcstep || null,
            transactioncode: formData.transactioncode || null,
        })
    }

    const inputClass =
        'w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
    const disabledInputClass =
        'w-full rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-3 py-2 text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed'
    const selectClass = inputClass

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
            <div className="flex-1 p-4 space-y-4 overflow-auto">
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
                                onChange={(e) =>
                                    updateField('actioncode', e.target.value)
                                }
                                className={inputClass}
                                placeholder="e.g., APPR, REJC"
                                disabled={isEditMode}
                            />
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField
                            label="Action Name"
                            required
                            error={errors.actionname}
                        >
                            <input
                                type="text"
                                value={formData.actionname}
                                onChange={(e) =>
                                    updateField('actionname', e.target.value)
                                }
                                className={inputClass}
                                placeholder="e.g., Approve, Reject"
                            />
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField
                            label="Action Type"
                            required
                            error={errors.actiontype}
                        >
                            <select
                                value={formData.actiontype}
                                onChange={(e) =>
                                    updateField('actiontype', e.target.value)
                                }
                                className={selectClass}
                            >
                                {ACTION_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                        {t}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField
                            label="System/Manual"
                            required
                            error={errors.systemmanual}
                        >
                            <select
                                value={formData.systemmanual}
                                onChange={(e) =>
                                    updateField('systemmanual', e.target.value)
                                }
                                className={selectClass}
                            >
                                {SYSTEM_MANUAL.map((t) => (
                                    <option key={t} value={t}>
                                        {t}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField label="Category">
                            <select
                                value={formData.actioncategory}
                                onChange={(e) =>
                                    updateField(
                                        'actioncategory',
                                        e.target.value
                                    )
                                }
                                className={selectClass}
                            >
                                <option value="">None</option>
                                {ACTION_CATEGORIES.filter(Boolean).map((t) => (
                                    <option key={t} value={t}>
                                        {t}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField label="Linked Activity">
                            <input
                                type="text"
                                value={formData.linkedtoactivity}
                                onChange={(e) =>
                                    updateField(
                                        'linkedtoactivity',
                                        e.target.value
                                    )
                                }
                                className={inputClass}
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
