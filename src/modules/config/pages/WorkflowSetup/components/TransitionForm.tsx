import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type {
    WFTransitionMaster,
    WFStateMaster,
    WFActionMaster,
} from '../../../types/WorkflowConfig/workflowConfig.types'

interface TransitionFormProps {
    initialData?: WFTransitionMaster | null
    availableStates: WFStateMaster[]
    availableActions: WFActionMaster[]
    onSubmit: (data: Partial<WFTransitionMaster>) => void
    onCancel: () => void
    isSubmitting?: boolean
}

type ScopeField =
    | 'lob'
    | 'sublob'
    | 'transactioncode'
    | 'calcstep'
    | 'productid'

const TODAY = new Date().toISOString().split('T')[0]
const ACTION_CATEGORIES = ['FINALAPPR', 'FINALREJT', 'HOLD', 'ESCL']
const ACTION_TYPES = ['NEEW', 'INPR', 'FINAL']

export function TransitionForm({
    initialData,
    availableStates,
    availableActions,
    onSubmit,
    onCancel,
    isSubmitting,
}: TransitionFormProps) {
    const { selectedConfig } = useAuthStore()
    const isEditMode = !!initialData?.transitionid

    const configValues: Record<ScopeField, string> = {
        lob: selectedConfig?.lob || '',
        sublob: selectedConfig?.sublob || '',
        transactioncode: selectedConfig?.transactioncode || '',
        calcstep: selectedConfig?.calcstep || '',
        productid:
            selectedConfig?.productid != null
                ? String(selectedConfig.productid)
                : '',
    }

    const getInitialScope = (field: ScopeField): 'config' | 'global' => {
        if (isEditMode)
            return initialData?.[field] != null ? 'config' : 'global'
        const val =
            initialData?.[field] != null
                ? String(initialData[field])
                : configValues[field]
        return val ? 'config' : 'global'
    }

    const getInitialValue = (field: ScopeField): string => {
        if (isEditMode)
            return initialData?.[field] != null
                ? String(initialData[field])
                : ''
        if (initialData?.[field] != null) return String(initialData[field])
        return configValues[field]
    }

    const safeStringify = (
        val: Record<string, unknown> | string | null | undefined
    ): string => {
        if (!val) return ''
        if (typeof val === 'string') return val
        return JSON.stringify(val, null, 2)
    }

    const [formData, setFormData] = useState({
        fromstate: initialData?.fromstate || '',
        tostate: initialData?.tostate || '',
        actioncode: initialData?.actioncode || '',
        actiontype: initialData?.actiontype || '',
        actioncategory: initialData?.actioncategory || '',
        additionalconditions: initialData?.additionalconditions || '',
        lob: getInitialValue('lob'),
        sublob: getInitialValue('sublob'),
        transactioncode: getInitialValue('transactioncode'),
        calcstep: getInitialValue('calcstep'),
        productid: getInitialValue('productid'),
        fromeffectivedate: initialData?.fromeffectivedate || TODAY,
        toeffectivedate: initialData?.toeffectivedate || '',
        fromversionid:
            initialData?.fromversionid != null
                ? String(initialData.fromversionid)
                : '',
        toversionid:
            initialData?.toversionid != null
                ? String(initialData.toversionid)
                : '',
        postrules: safeStringify(initialData?.postrules),
    })

    const [scope, setScope] = useState<Record<ScopeField, 'config' | 'global'>>(
        {
            lob: getInitialScope('lob'),
            sublob: getInitialScope('sublob'),
            transactioncode: getInitialScope('transactioncode'),
            calcstep: getInitialScope('calcstep'),
            productid: getInitialScope('productid'),
        }
    )

    const [errors, setErrors] = useState<Record<string, string>>({})
    const [showAdvanced, setShowAdvanced] = useState(isEditMode)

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
        if (!formData.tostate) newErrors.tostate = 'To state is required'
        if (!formData.actioncode) newErrors.actioncode = 'Action is required'
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const parseJson = (str: string): Record<string, unknown> | null => {
        if (!str.trim()) return null
        try {
            return JSON.parse(str)
        } catch {
            return null
        }
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!validate()) return
        onSubmit({
            ...(initialData || {}),
            fromstate: formData.fromstate || null,
            tostate: formData.tostate,
            actioncode: formData.actioncode,
            actiontype: formData.actiontype || null,
            actioncategory: formData.actioncategory || null,
            additionalconditions: formData.additionalconditions || null,
            lob: formData.lob || null,
            sublob: formData.sublob || null,
            transactioncode: formData.transactioncode || null,
            calcstep: formData.calcstep || null,
            productid: formData.productid ? Number(formData.productid) : null,
            fromeffectivedate: formData.fromeffectivedate || null,
            toeffectivedate: formData.toeffectivedate || null,
            fromversionid: formData.fromversionid
                ? Number(formData.fromversionid)
                : null,
            toversionid: formData.toversionid
                ? Number(formData.toversionid)
                : null,
            postrules: parseJson(formData.postrules),
        })
    }

    const uniqueStates = [...new Set(availableStates.map((s) => s.statecode))]
    const uniqueActions = [
        ...new Set(availableActions.map((a) => a.actioncode)),
    ]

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
        {
            key: 'productid',
            label: 'Product ID',
            placeholder: 'Leave empty for all products',
        },
    ]

    return (
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
            <div className="flex-1 p-4 space-y-5 overflow-auto">
                {/* ============ CORE FIELDS ============ */}
                <FormLayout columns={2} gap="md">
                    <FormLayout.Item>
                        <FormField
                            label="From State"
                            hint={
                                !isEditMode
                                    ? 'Leave empty for new transactions'
                                    : undefined
                            }
                        >
                            {isEditMode ? (
                                <input
                                    type="text"
                                    value={formData.fromstate || 'NEW (null)'}
                                    className={disabledInputClass}
                                    disabled
                                />
                            ) : (
                                <select
                                    value={formData.fromstate}
                                    onChange={(e) =>
                                        updateField('fromstate', e.target.value)
                                    }
                                    className={inputClass}
                                >
                                    <option value="">NEW (null)</option>
                                    {uniqueStates.map((s) => (
                                        <option key={s} value={s}>
                                            {s}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField
                            label="To State"
                            required
                            error={errors.tostate}
                        >
                            <select
                                value={formData.tostate}
                                onChange={(e) =>
                                    updateField('tostate', e.target.value)
                                }
                                className={inputClass}
                            >
                                <option value="">Select state...</option>
                                {uniqueStates.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField
                            label="Action"
                            required
                            error={errors.actioncode}
                        >
                            {isEditMode ? (
                                <input
                                    type="text"
                                    value={formData.actioncode}
                                    className={disabledInputClass}
                                    disabled
                                />
                            ) : (
                                <select
                                    value={formData.actioncode}
                                    onChange={(e) =>
                                        updateField(
                                            'actioncode',
                                            e.target.value
                                        )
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
                            )}
                        </FormField>
                    </FormLayout.Item>
                    <FormLayout.Item>
                        <FormField label="Action Type">
                            <select
                                value={formData.actiontype}
                                onChange={(e) =>
                                    updateField('actiontype', e.target.value)
                                }
                                className={inputClass}
                            >
                                <option value="">None</option>
                                {ACTION_TYPES.map((t) => (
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
                                className={inputClass}
                            >
                                <option value="">None</option>
                                {ACTION_CATEGORIES.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                    </FormLayout.Item>
                </FormLayout>

                {/* ============ SCOPE FIELDS ============ */}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
                        Scope
                    </h4>
                    <FormLayout columns={2} gap="md">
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
                                                    updateField(
                                                        key,
                                                        e.target.value
                                                    )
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

                {/* ============ ADVANCED (collapsible) ============ */}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                    <button
                        type="button"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                    >
                        {showAdvanced ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                        )}
                        Advanced Configuration
                    </button>

                    {showAdvanced && (
                        <div className="mt-3 space-y-4">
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
                                <FormLayout.Item>
                                    <FormField label="From Version ID">
                                        <input
                                            type="number"
                                            value={formData.fromversionid}
                                            onChange={(e) =>
                                                updateField(
                                                    'fromversionid',
                                                    e.target.value
                                                )
                                            }
                                            className={inputClass}
                                            placeholder="e.g., 1"
                                        />
                                    </FormField>
                                </FormLayout.Item>
                                <FormLayout.Item>
                                    <FormField label="To Version ID">
                                        <input
                                            type="number"
                                            value={formData.toversionid}
                                            onChange={(e) =>
                                                updateField(
                                                    'toversionid',
                                                    e.target.value
                                                )
                                            }
                                            className={inputClass}
                                            placeholder="Optional"
                                        />
                                    </FormField>
                                </FormLayout.Item>
                                <FormLayout.Item span="full">
                                    <FormField
                                        label="Additional Conditions"
                                        hint="JSON format"
                                    >
                                        <textarea
                                            value={
                                                formData.additionalconditions
                                            }
                                            onChange={(e) =>
                                                updateField(
                                                    'additionalconditions',
                                                    e.target.value
                                                )
                                            }
                                            className={
                                                inputClass +
                                                ' min-h-[60px] font-mono text-xs'
                                            }
                                            placeholder='e.g., {"condition": "value"}'
                                        />
                                    </FormField>
                                </FormLayout.Item>
                                <FormLayout.Item span="full">
                                    <FormField
                                        label="Post Rules"
                                        hint="JSON — executed after transition"
                                    >
                                        <textarea
                                            value={formData.postrules}
                                            onChange={(e) =>
                                                updateField(
                                                    'postrules',
                                                    e.target.value
                                                )
                                            }
                                            className={
                                                inputClass +
                                                ' min-h-[80px] font-mono text-xs'
                                            }
                                            placeholder='e.g., [{"isfatal": true, "ruletype": "EXCLUDE_ACTOR"}]'
                                        />
                                    </FormField>
                                </FormLayout.Item>
                            </FormLayout>
                        </div>
                    )}
                </div>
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
