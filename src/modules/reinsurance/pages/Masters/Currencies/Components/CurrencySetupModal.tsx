/**
 * CurrencySetupModal - Modal for editing individual currency settings
 */
import { Button } from '@/components/ui/Button'
import { RHFCheckbox, RHFTextInput } from '@/components/ui/form-inputs/rhf'
import type { RiCurrency } from '@/types/reinsurance'
import { zodResolver } from '@hookform/resolvers/zod'
import { clsx } from 'clsx'
import { Coins, Plus, Save, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Resolver } from 'react-hook-form'
import { FormProvider, useForm } from 'react-hook-form'

import {
    currencySchema,
    type CurrencyFormData,
} from '../schemas/currency.schema'

interface CurrencySetupModalProps {
    isOpen: boolean
    currency: RiCurrency | null
    onClose: () => void
    onSave: (currency: RiCurrency) => Promise<void>
    onCreate?: (currency: Omit<RiCurrency, 'id'>) => Promise<void>
    mode?: 'edit' | 'create'
}

const defaultValues: CurrencyFormData = {
    currencyCode: '',
    currencyName: '',
    currencyShortName: '',
    symbol: '',
    decimalPlaces: 2,
    isBaseCurrency: false,
    isActive: true,
}

export function CurrencySetupModal({
    isOpen,
    currency,
    onClose,
    onSave,
    onCreate,
    mode = 'edit',
}: CurrencySetupModalProps) {
    const isCreateMode = mode === 'create'
    const [saving, setSaving] = useState(false)
    const [apiError, setApiError] = useState<string | null>(null)

    const form = useForm<CurrencyFormData>({
        resolver: zodResolver(
            currencySchema
        ) as unknown as Resolver<CurrencyFormData>,
        defaultValues,
        mode: 'onSubmit',
    })

    const {
        handleSubmit,
        reset,
        formState: { isDirty },
    } = form

    // Reset form when currency changes or modal opens
    useEffect(() => {
        if (isOpen) {
            if (isCreateMode) {
                reset(defaultValues)
            } else if (currency) {
                reset({
                    currencyCode: currency.currencyCode,
                    currencyName: currency.currencyName,
                    currencyShortName: currency.currencyShortName,
                    symbol: currency.symbol,
                    decimalPlaces: currency.decimalPlaces,
                    isBaseCurrency: currency.isBaseCurrency,
                    isActive: currency.isActive,
                })
            }
            setApiError(null)
        }
    }, [currency, isOpen, isCreateMode, reset])

    // Handle escape key
    const handleEscape = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose()
            }
        },
        [isOpen, onClose]
    )

    useEffect(() => {
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [handleEscape])

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            const scrollbarWidth =
                window.innerWidth - document.documentElement.clientWidth
            document.body.style.overflow = 'hidden'
            document.body.style.paddingRight = `${scrollbarWidth}px`
        } else {
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
        }
        return () => {
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
        }
    }, [isOpen])

    const onValid = async (data: CurrencyFormData) => {
        setSaving(true)
        setApiError(null)

        try {
            if (isCreateMode && onCreate) {
                await onCreate(data as Omit<RiCurrency, 'id'>)
            } else if (currency) {
                await onSave({
                    ...currency,
                    ...data,
                } as RiCurrency)
            }
            onClose()
        } catch (err) {
            setApiError(
                err instanceof Error
                    ? err.message
                    : `Failed to ${isCreateMode ? 'create' : 'save'} currency`
            )
        } finally {
            setSaving(false)
        }
    }

    if (!isOpen || (!isCreateMode && !currency)) return null

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs transition-all duration-300"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Modal */}
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="currency-modal-title"
                className={clsx(
                    'relative w-full max-w-lg',
                    'bg-white dark:bg-slate-800',
                    'rounded-2xl',
                    'shadow-2xl shadow-slate-900/20 dark:shadow-black/40',
                    'border border-white/20 dark:border-slate-700/50',
                    'animate-fade-in'
                )}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-slate-700/80">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400">
                            <Coins className="w-5 h-5" />
                        </div>
                        <div>
                            <h3
                                id="currency-modal-title"
                                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
                            >
                                {isCreateMode
                                    ? 'Add Currency'
                                    : 'Edit Currency'}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {isCreateMode
                                    ? 'Create a new currency'
                                    : `${currency?.currencyCode} - ${currency?.currencyName}`}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/80 hover:text-slate-700 dark:hover:text-slate-200 transition-all duration-200"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <FormProvider {...form}>
                    <form onSubmit={handleSubmit(onValid)}>
                        <div className="p-6 space-y-4">
                            {apiError && (
                                <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                                    {apiError}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <RHFTextInput<CurrencyFormData>
                                    name="currencyCode"
                                    label="Currency Code"
                                    required
                                    placeholder="USD"
                                    maxLength={3}
                                    inputClassName="font-mono"
                                    transform={(v) => v.toUpperCase()}
                                />

                                <RHFTextInput<CurrencyFormData>
                                    name="symbol"
                                    label="Symbol"
                                    placeholder="$"
                                    maxLength={5}
                                />
                            </div>

                            <RHFTextInput<CurrencyFormData>
                                name="currencyName"
                                label="Currency Name"
                                required
                                placeholder="US Dollar"
                            />

                            <RHFTextInput<CurrencyFormData>
                                name="decimalPlaces"
                                label="Decimal Places"
                                fieldType="number"
                            />

                            {/* Toggles */}
                            <div className="flex items-center gap-6 pt-2">
                                <RHFCheckbox<CurrencyFormData>
                                    name="isBaseCurrency"
                                    label="Base Currency"
                                />

                                <RHFCheckbox<CurrencyFormData>
                                    name="isActive"
                                    label="Active"
                                />
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 rounded-b-2xl">
                            <Button
                                variant="outline"
                                onClick={onClose}
                                disabled={saving}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="warning"
                                icon={isCreateMode ? <Plus /> : <Save />}
                                disabled={!isCreateMode && !isDirty}
                                loading={saving}
                            >
                                {isCreateMode
                                    ? 'Create Currency'
                                    : 'Save Changes'}
                            </Button>
                        </div>
                    </form>
                </FormProvider>
            </div>
        </div>,
        document.body
    )
}
