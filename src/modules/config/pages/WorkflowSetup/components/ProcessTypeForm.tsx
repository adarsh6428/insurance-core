import { useState } from 'react'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { Button } from '@/components/ui/Button'
import type { WFProcessTypeMaster } from '../../../types/WorkflowConfig/workflowConfig.types'

interface ProcessTypeFormProps {
    initialData?: WFProcessTypeMaster | null
    onSubmit: (data: Partial<WFProcessTypeMaster>) => void
    onCancel: () => void
    isSubmitting?: boolean
}

export function ProcessTypeForm({
    initialData,
    onSubmit,
    onCancel,
    isSubmitting,
}: ProcessTypeFormProps) {
    const [processtypecode, setProcesstypecode] = useState(
        initialData?.processtypecode || ''
    )
    const [processtypedescription, setProcesstypedescription] = useState(
        initialData?.processtypedescription || ''
    )
    const [errors, setErrors] = useState<Record<string, string>>({})

    const validate = () => {
        const newErrors: Record<string, string> = {}
        if (!processtypecode.trim())
            newErrors.processtypecode = 'Process type code is required'
        if (!processtypedescription.trim())
            newErrors.processtypedescription = 'Description is required'
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        onSubmit({
            ...(initialData || {}),
            processtypecode: processtypecode.trim().toUpperCase(),
            processtypedescription: processtypedescription.trim(),
        })
    }

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
            <div className="flex-1 p-4 space-y-4">
                <FormLayout columns={1} gap="md">
                    <FormLayout.Item>
                        <FormField
                            label="Process Type Code"
                            required
                            error={errors.processtypecode}
                        >
                            <input
                                type="text"
                                value={processtypecode}
                                onChange={(e) =>
                                    setProcesstypecode(e.target.value)
                                }
                                disabled={!!initialData}
                                className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
                                placeholder="e.g., ENDR, PYOT, CLAI"
                            />
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField
                            label="Description"
                            required
                            error={errors.processtypedescription}
                        >
                            <input
                                type="text"
                                value={processtypedescription}
                                onChange={(e) =>
                                    setProcesstypedescription(e.target.value)
                                }
                                className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                                placeholder="e.g., Endorsement, Payout, Claim"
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
