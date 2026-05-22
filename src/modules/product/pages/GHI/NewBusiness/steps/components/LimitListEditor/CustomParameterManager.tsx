/**
 * CustomParameterManager
 * UW-only component for adding custom variation dimensions to limit rules.
 * Allows UW to define custom parameters like TENURE, DESIGNATION with manual options.
 */
import React, { useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Plus, X } from 'lucide-react'
import type { CustomParameterDef } from './types'

interface CustomParameterManagerProps {
    parameters: CustomParameterDef[]
    onAdd: (param: CustomParameterDef) => void
    onRemove: (keyword: string) => void
    readOnly?: boolean
}

export const CustomParameterManager: React.FC<CustomParameterManagerProps> = ({
    parameters,
    onAdd,
    onRemove,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const [isAdding, setIsAdding] = useState(false)
    const [newKeyword, setNewKeyword] = useState('')
    const [newLabel, setNewLabel] = useState('')
    const [newValues, setNewValues] = useState('')

    const handleAdd = useCallback(() => {
        if (!newKeyword.trim() || !newValues.trim()) return

        const options = newValues
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
            .map((v) => ({
                value: v.toUpperCase().replace(/\s+/g, '_'),
                label: v,
            }))

        if (options.length === 0) return

        onAdd({
            keyword: newKeyword.toUpperCase().replace(/\s+/g, '_'),
            label: newLabel.trim() || newKeyword.trim(),
            options,
        })

        setNewKeyword('')
        setNewLabel('')
        setNewValues('')
        setIsAdding(false)
    }, [newKeyword, newLabel, newValues, onAdd])

    const handleCancel = useCallback(() => {
        setIsAdding(false)
        setNewKeyword('')
        setNewLabel('')
        setNewValues('')
    }, [])

    if (readOnly) return null

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {t('ghi.limits.customParameters', 'Custom Parameters')}
                </label>
                {!isAdding && (
                    <button
                        type="button"
                        onClick={() => setIsAdding(true)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-700 rounded transition-colors"
                    >
                        <Plus className="w-3 h-3" />
                        {t('ghi.limits.addParameter', 'Add Parameter')}
                    </button>
                )}
            </div>

            {/* Existing parameters */}
            {parameters.length > 0 && (
                <div className="space-y-2">
                    {parameters.map((param) => (
                        <div
                            key={param.keyword}
                            className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-slate-700 rounded-lg"
                        >
                            <div>
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    {param.label}
                                </span>
                                <span className="text-xs text-gray-400 dark:text-slate-500 ml-2">
                                    (
                                    {param.options
                                        .map((o) => o.label)
                                        .join(', ')}
                                    )
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => onRemove(param.keyword)}
                                className="p-1 text-gray-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 rounded transition-colors"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Add new parameter form */}
            {isAdding && (
                <div className="p-3 bg-gray-50 dark:bg-slate-700 rounded-lg space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-0.5">
                                {t(
                                    'ghi.limits.parameterName',
                                    'Parameter Name'
                                )}
                            </label>
                            <input
                                type="text"
                                value={newKeyword}
                                onChange={(e) => setNewKeyword(e.target.value)}
                                placeholder="e.g., TENURE"
                                className="w-full h-8 px-2 text-xs border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-0.5">
                                {t('ghi.limits.displayLabel', 'Display Label')}
                            </label>
                            <input
                                type="text"
                                value={newLabel}
                                onChange={(e) => setNewLabel(e.target.value)}
                                placeholder="e.g., Tenure"
                                className="w-full h-8 px-2 text-xs border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary-500"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-0.5">
                            {t('ghi.limits.values', 'Values (comma-separated)')}
                        </label>
                        <input
                            type="text"
                            value={newValues}
                            onChange={(e) => setNewValues(e.target.value)}
                            placeholder="e.g., 0-2, 2-5, 5+"
                            className="w-full h-8 px-2 text-xs border border-gray-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 focus:outline-hidden focus:ring-1 focus:ring-primary-500"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-600 rounded-md transition-colors"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={handleAdd}
                            disabled={!newKeyword.trim() || !newValues.trim()}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-primary-500 hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
                        >
                            {t('common.add', 'Add')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
