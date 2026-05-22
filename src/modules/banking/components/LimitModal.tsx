/**
 * LimitModal - Shared component for adding/editing financial account limits
 * Supports two modes:
 * - 'modal': Traditional modal popup (for add/edit)
 * - 'inline': Embedded form section (for create flow)
 */
import { FormSection } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { CurrencyInput } from '@/components/ui/form-inputs/CurrencyInput'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { formatCurrency } from '@/constants/currency'
import { formatApiDate, getTodayApiFormat } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { useLobSubLobMaster, useProductsList } from '@/hooks/queries'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import {
    getAllSubLobs,
    getSubLobsByLob,
    getUniqueLobs,
} from '@/services/lobService'
import { getProductsByScope } from '@/services/productService'
import type {
    FinancialAccountLimit,
    LimitUtilisationType,
} from '@/types/financialInstruments.types'
import {
    AlertCircle,
    ArrowRight,
    Building2,
    Calendar,
    CheckCircle,
    ChevronDown,
    ChevronUp,
    FileText,
    Layers,
    Loader2,
    Package,
    Pencil,
    Plus,
    Shield,
    SkipForward,
    Trash2,
    TrendingUp,
    X,
    Zap,
} from 'lucide-react'
import React, { useEffect, useImperativeHandle, useMemo, useState } from 'react'

// Icon mapping for limit utilisation types
const LIMIT_TYPE_ICONS: Record<string, React.FC<{ className?: string }>> = {
    ALIM: Shield,
    TRNS: Zap,
    AGGR: TrendingUp,
}

interface ScopeSelection {
    lob: boolean
    sublob: boolean
    product: boolean
    policy: boolean
}

interface ReferenceItem {
    id: string
    key: string
    value: string
}

interface LimitFormData {
    limitamount: string
    limitutilisationtype: LimitUtilisationType | ''
    currencycode: string
    startdate: string
    enddate: string
    scopeSelection: ScopeSelection
    lob: string
    sublob: string
    productid: string
    policyid: string
    referenceItems: ReferenceItem[]
}

/** Handle exposed by LimitModal via ref for parent form integration */
export interface LimitModalHandle {
    /** Returns the current unsaved form data as a FinancialAccountLimit, or null if the form is empty/invalid */
    getCurrentFormLimit: () => FinancialAccountLimit | null
    /** Resets the limit form fields to their initial state */
    clearForm: () => void
}

export interface LimitModalProps {
    mode?: 'modal' | 'inline'
    isOpen?: boolean
    onClose?: () => void
    onSkip?: () => void
    onSave: (limit: FinancialAccountLimit) => void | Promise<void>
    onSaveAll?: (limits: FinancialAccountLimit[]) => void | Promise<void>
    pendingLimits?: FinancialAccountLimit[]
    onRemoveLimit?: (index: number) => void
    onUpdate?: (index: number, limit: FinancialAccountLimit) => void
    currencyCode?: string
    effectiveDate?: string
    isSubmitting?: boolean
    collapsed?: boolean
    onToggleCollapse?: () => void
    editingLimit?: FinancialAccountLimit
    accountType?: string
    accountNo?: string
    /** Ref to access LimitModal methods (getCurrentFormLimit) from parent */
    limitModalRef?: React.Ref<LimitModalHandle>
}

export const LimitModal: React.FC<LimitModalProps> = ({
    mode = 'modal',
    isOpen = false,
    onClose,
    onSkip,
    onSave,
    onSaveAll,
    pendingLimits = [],
    onRemoveLimit,
    onUpdate,
    currencyCode = 'INR',
    effectiveDate,
    isSubmitting = false,
    collapsed = false,
    onToggleCollapse,
    editingLimit,
    accountType,
    accountNo,
    limitModalRef,
}) => {
    const { t } = useTranslation()
    const isEditMode = !!editingLimit

    const { getOptions } = useMasterKeywordOptions([
        'LIMITUTILISATIONTYPE',
        'FINANCIALACCOUNTSCOPEKEYS',
    ])
    const limitUtilisationOptions = getOptions('LIMITUTILISATIONTYPE')
    const refKeyOptions = useMemo(
        () =>
            getOptions('FINANCIALACCOUNTSCOPEKEYS').filter(
                (opt) =>
                    !['lob', 'sublob', 'policyid', 'productid'].includes(
                        String(opt.value).toLowerCase()
                    )
            ),
        [getOptions]
    )

    const today = useMemo(
        () => effectiveDate || getTodayApiFormat(),
        [effectiveDate]
    )

    const getInitialFormData = (): LimitFormData => ({
        limitamount: '',
        limitutilisationtype: '',
        currencycode: currencyCode,
        startdate: today,
        enddate: '',
        scopeSelection: {
            lob: false,
            sublob: false,
            product: false,
            policy: false,
        },
        lob: '',
        sublob: '',
        productid: '',
        policyid: '',
        referenceItems: [],
    })

    const [formData, setFormData] =
        useState<LimitFormData>(getInitialFormData())
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [editingPendingIndex, setEditingPendingIndex] = useState<
        number | null
    >(null)
    // Internal pending limits for modal mode (when onSaveAll is provided)
    const [modalPendingLimits, setModalPendingLimits] = useState<
        FinancialAccountLimit[]
    >([])
    const supportsMultiple = mode === 'modal' && !!onSaveAll && !editingLimit

    // Unified pending limits - use internal state for modal multi-limit mode, props for inline mode
    const effectivePendingLimits = supportsMultiple
        ? modalPendingLimits
        : pendingLimits
    const canEditPending = supportsMultiple || !!onUpdate
    const canRemovePending = supportsMultiple || !!onRemoveLimit

    // Reset modal pending limits when modal opens/closes
    useEffect(() => {
        if (!isOpen) {
            setModalPendingLimits([])
            setEditingPendingIndex(null)
        }
    }, [isOpen])

    // Pre-fill form when editing
    useEffect(() => {
        if (editingLimit && isOpen) {
            const formatDate = (dateStr: string | undefined | null): string => {
                if (!dateStr) return ''
                try {
                    const d = new Date(dateStr)
                    if (isNaN(d.getTime())) return dateStr.split('T')[0] || ''
                    return formatApiDate(d)
                } catch {
                    return dateStr.split('T')[0] || ''
                }
            }

            const lob = editingLimit.lob || ''
            const sublob = editingLimit.sublob || ''
            const productid = editingLimit.productid?.toString() || ''
            const policyid = editingLimit.policyid || ''

            setFormData({
                limitamount: (editingLimit.limitamount ?? 0).toString(),
                limitutilisationtype: editingLimit.limitutilisationtype || '',
                currencycode: editingLimit.currencycode || currencyCode,
                startdate: formatDate(editingLimit.startdate),
                enddate: formatDate(editingLimit.enddate),
                scopeSelection: {
                    lob: !!lob,
                    sublob: !!sublob,
                    product: !!productid,
                    policy: !!policyid,
                },
                lob,
                sublob,
                productid,
                policyid,
                referenceItems: [],
            })
        } else if (!editingLimit && isOpen) {
            setFormData(getInitialFormData())
        }
    }, [editingLimit, isOpen, currencyCode, today])

    const { data: lobSubLobData = [], isLoading: isLoadingLOB } =
        useLobSubLobMaster()

    // Fetch all products and filter by LOB/SubLOB on client side
    const { data: productsList = [], isLoading: isLoadingProducts } =
        useProductsList()

    const filteredProductsList = useMemo(() => {
        const lobFilter = formData.scopeSelection.lob ? formData.lob : undefined
        const sublobFilter = formData.scopeSelection.sublob
            ? formData.sublob
            : undefined
        return getProductsByScope(productsList, lobFilter, sublobFilter)
    }, [
        productsList,
        formData.scopeSelection.lob,
        formData.lob,
        formData.scopeSelection.sublob,
        formData.sublob,
    ])

    const scopeOptions = [
        {
            key: 'lob' as const,
            icon: Building2,
            label: t('finance.limits.lob', 'Line of Business'),
        },
        {
            key: 'sublob' as const,
            icon: Layers,
            label: t(
                'finance.limits.subLineOfBusiness',
                'Sub Line of Business'
            ),
        },
        {
            key: 'product' as const,
            icon: Package,
            label: t('finance.limits.productId', 'Product'),
        },
        {
            key: 'policy' as const,
            icon: FileText,
            label: t('finance.limits.policyId', 'Policy'),
        },
    ]

    const limitTypes = useMemo(() => {
        if (limitUtilisationOptions.length === 0) {
            return [
                {
                    value: 'ALIM',
                    icon: Shield,
                    label: t(
                        'finance.limits.utilisationTypes.ALIM',
                        'Allowed Limit'
                    ),
                    description: t(
                        'finance.limits.typeDescriptions.ALIM',
                        'No restriction'
                    ),
                },
                {
                    value: 'TRNS',
                    icon: Zap,
                    label: t(
                        'finance.limits.utilisationTypes.TRNS',
                        'Per Transaction'
                    ),
                    description: t(
                        'finance.limits.typeDescriptions.TRNS',
                        'Per transaction limit'
                    ),
                },
                {
                    value: 'AGGR',
                    icon: TrendingUp,
                    label: t(
                        'finance.limits.utilisationTypes.AGGR',
                        'Aggregate'
                    ),
                    description: t(
                        'finance.limits.typeDescriptions.AGGR',
                        'Cumulative limit'
                    ),
                },
            ]
        }
        return limitUtilisationOptions.map((opt) => ({
            value: opt.value,
            icon: LIMIT_TYPE_ICONS[opt.value] || Shield,
            label: opt.label,
            description: t(`finance.limits.typeDescriptions.${opt.value}`, ''),
        }))
    }, [limitUtilisationOptions, t])

    // Computed value: when single option, it's auto-selected (no useEffect needed)
    const effectiveLimitType =
        limitTypes.length === 1
            ? limitTypes[0].value
            : formData.limitutilisationtype

    const lobOptions = useMemo(
        () => getUniqueLobs(lobSubLobData),
        [lobSubLobData]
    )
    const allSubLobOptions = useMemo(
        () => getAllSubLobs(lobSubLobData),
        [lobSubLobData]
    )
    const filteredSublobList = useMemo(
        () => getSubLobsByLob(lobSubLobData, formData.lob),
        [lobSubLobData, formData.lob]
    )

    const updateField = (field: keyof LimitFormData, value: string) => {
        setFormData((prev) => {
            const updated = { ...prev, [field]: value }
            if (
                field === 'limitutilisationtype' &&
                value.toUpperCase() === 'ALIM'
            ) {
                updated.limitamount = ''
            }
            // Clear productid when LOB or SubLOB changes (product list will be different)
            if (field === 'lob' || field === 'sublob') {
                updated.productid = ''
            }
            // Clear sublob when LOB changes
            if (field === 'lob') {
                updated.sublob = ''
            }
            return updated
        })
        if (errors[field]) {
            setErrors((prev) => {
                const newErrors = { ...prev }
                delete newErrors[field]
                return newErrors
            })
        }
    }

    const toggleScopeSelection = (key: keyof ScopeSelection) => {
        setFormData((prev) => {
            const newSelection = {
                ...prev.scopeSelection,
                [key]: !prev.scopeSelection[key],
            }
            const updated = { ...prev, scopeSelection: newSelection }
            if (!newSelection[key]) {
                if (key === 'lob') updated.lob = ''
                if (key === 'sublob') updated.sublob = ''
                if (key === 'product') updated.productid = ''
                if (key === 'policy') updated.policyid = ''
            }
            return updated
        })
    }

    const addReferenceItem = () => {
        setFormData((prev) => ({
            ...prev,
            referenceItems: [
                ...prev.referenceItems,
                { id: `ref_${Date.now()}`, key: '', value: '' },
            ],
        }))
    }

    const removeReferenceItem = (id: string) => {
        setFormData((prev) => ({
            ...prev,
            referenceItems: prev.referenceItems.filter(
                (item) => item.id !== id
            ),
        }))
    }

    const updateReferenceItem = (
        id: string,
        field: 'key' | 'value',
        value: string
    ) => {
        setFormData((prev) => ({
            ...prev,
            referenceItems: prev.referenceItems.map((item) =>
                item.id === id ? { ...item, [field]: value } : item
            ),
        }))
    }

    const buildReferenceJson = (): Record<string, string> | null => {
        const validItems = formData.referenceItems.filter(
            (item) => item.key.trim() && item.value.trim()
        )
        if (validItems.length === 0) return null
        const reference: Record<string, string> = {}
        validItems.forEach((item) => {
            reference[item.key.trim()] = item.value.trim()
        })
        return reference
    }

    const validate = (): boolean => {
        const v: Record<string, string> = {}
        if (effectiveLimitType.toUpperCase() !== 'ALIM') {
            if (
                !formData.limitamount ||
                parseFloat(formData.limitamount) <= 0
            ) {
                v.limitamount = t(
                    'finance.limits.errors.invalidAmount',
                    'Please enter a valid amount'
                )
            }
        }
        if (!formData.startdate) {
            v.startdate = t(
                'finance.limits.errors.startDateRequired',
                'Start date is required'
            )
        }
        if (
            formData.enddate &&
            formData.startdate &&
            new Date(formData.enddate) < new Date(formData.startdate)
        ) {
            v.enddate = t(
                'finance.limits.errors.endDateBeforeStart',
                'End date must be after start date'
            )
        }
        // At least one reference field required (lob/sublob/productid/policyid OR custom reference)
        const hasStandardField =
            !!formData.lob ||
            !!formData.sublob ||
            !!formData.productid ||
            !!formData.policyid
        const hasCustomReference = formData.referenceItems.some(
            (item) => item.key.trim() && item.value.trim()
        )
        if (!hasStandardField && !hasCustomReference) {
            v.reference = t(
                'finance.limits.errors.referenceRequired',
                'At least one scope field or custom reference is required'
            )
        }
        setErrors(v)
        return Object.keys(v).length === 0
    }

    const buildLimitObject = (): FinancialAccountLimit => {
        const isALIM = effectiveLimitType.toUpperCase() === 'ALIM'
        const ref = buildReferenceJson()
        // ALIM type doesn't require currencycode/limitamount - backend rejects them
        return {
            startdate: formData.startdate,
            enddate: formData.enddate || undefined,
            limitutilisationtype: effectiveLimitType as LimitUtilisationType,
            lob: formData.lob || undefined,
            sublob: formData.sublob || undefined,
            productid: formData.productid
                ? Number(formData.productid)
                : undefined,
            policyid: formData.policyid || undefined,
            referenceid: ref ? JSON.stringify(ref) : null,
            reference: ref ?? null,
            ...(isALIM
                ? {}
                : {
                      currencycode: formData.currencycode,
                      limitamount: parseFloat(formData.limitamount || '0'),
                  }),
        } as FinancialAccountLimit
    }

    // Expose getCurrentFormLimit to parent via ref so parent can capture unsaved limit on form submit
    useImperativeHandle(
        limitModalRef,
        () => ({
            getCurrentFormLimit: (): FinancialAccountLimit | null => {
                // Only return if the user has started filling the form (has a limit type selected)
                if (!effectiveLimitType) return null
                // Check if user has filled meaningful data (scope fields or references)
                const hasStandardField =
                    !!formData.lob ||
                    !!formData.sublob ||
                    !!formData.productid ||
                    !!formData.policyid
                const hasCustomReference = formData.referenceItems.some(
                    (item) => item.key.trim() && item.value.trim()
                )
                if (!hasStandardField && !hasCustomReference) return null
                // Validate and show errors if invalid
                if (!validate()) return null
                return buildLimitObject()
            },
            clearForm: () => {
                setFormData({
                    ...getInitialFormData(),
                    limitutilisationtype: formData.limitutilisationtype,
                })
                setErrors({})
                setEditingPendingIndex(null)
            },
        }),
        [effectiveLimitType, formData]
    )

    const handleEditPendingLimit = (index: number) => {
        const limit = effectivePendingLimits[index]
        if (!limit) return

        const referenceItems: ReferenceItem[] = []
        const rawRef = limit.referenceid ?? limit.reference
        if (rawRef) {
            try {
                const parsed =
                    typeof rawRef === 'string' ? JSON.parse(rawRef) : rawRef
                if (parsed && typeof parsed === 'object') {
                    Object.entries(parsed as Record<string, unknown>).forEach(
                        ([key, value]) => {
                            referenceItems.push({
                                id: `ref_${key}`,
                                key,
                                value: String(value),
                            })
                        }
                    )
                }
            } catch {
                // malformed referenceid — start with empty list
            }
        }

        setFormData({
            limitamount: (limit.limitamount ?? 0).toString(),
            limitutilisationtype: limit.limitutilisationtype || '',
            currencycode: limit.currencycode || currencyCode,
            startdate: limit.startdate?.split('T')[0] || today,
            enddate: limit.enddate?.split('T')[0] || '',
            scopeSelection: {
                lob: !!limit.lob,
                sublob: !!limit.sublob,
                product: !!limit.productid,
                policy: !!limit.policyid,
            },
            lob: limit.lob || '',
            sublob: limit.sublob || '',
            productid: limit.productid?.toString() || '',
            policyid: limit.policyid || '',
            referenceItems,
        })
        setEditingPendingIndex(index)
    }

    const handleSave = () => {
        if (!validate()) return

        const limit: FinancialAccountLimit = {
            ...(isEditMode &&
                editingLimit?.financialaccountlimitno && {
                    financialaccountlimitno:
                        editingLimit.financialaccountlimitno,
                }),
            ...buildLimitObject(),
        }

        onSave(limit)
    }

    const customHeader = (
        <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-primary-500 to-primary-600">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                        <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h4 className="font-display text-base font-semibold text-white">
                            {isEditMode
                                ? t('finance.limits.editLimit', 'Edit Limit')
                                : t('finance.limits.addLimit', 'Add Limit')}
                        </h4>
                        <p className="text-xs text-white/80 font-body">
                            {accountType && accountNo
                                ? `${accountType} • ${accountNo}`
                                : t(
                                      'finance.limits.configureLimit',
                                      'Set up transaction limits'
                                  )}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                >
                    <X className="w-4 h-4 text-white" />
                </button>
            </div>
        </div>
    )

    const footerContent = (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 pt-4">
            {!isEditMode && onSkip ? (
                <button
                    type="button"
                    onClick={onSkip}
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2 text-sm font-medium rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 order-last sm:order-first"
                >
                    <SkipForward className="w-4 h-4" />
                    {t('common.skipAndCreate', 'Skip & Create')}
                </button>
            ) : (
                <div />
            )}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 text-sm"
                >
                    {t('common.cancel', 'Cancel')}
                </button>
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-linear-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {t('common.saving', 'Saving...')}
                        </>
                    ) : (
                        <>
                            <ArrowRight className="w-4 h-4" />
                            {t('common.save', 'Save')}
                        </>
                    )}
                </button>
            </div>
        </div>
    )

    const formContent = (
        <div className="space-y-4 sm:space-y-6">
            {/* Limit Type Selector */}
            <div>
                {limitTypes.length === 1 ? (
                    <div className="relative p-4 rounded-xl border-2 border-primary-500 bg-primary-50 dark:bg-slate-700">
                        <div className="flex items-center gap-3">
                            {(() => {
                                const type = limitTypes[0]
                                const Icon = type.icon
                                return (
                                    <>
                                        <div className="p-2.5 rounded-lg bg-primary-100 dark:bg-primary-900/40">
                                            <Icon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                                                {type.label}
                                            </div>
                                            {type.description && (
                                                <div className="text-xs text-gray-600 dark:text-gray-400">
                                                    {type.description}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )
                            })()}
                        </div>
                        <div className="absolute top-3 right-3">
                            <CheckCircle className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                    </div>
                ) : (
                    <>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                            {t('finance.limits.utilizationType', 'Limit Type')}{' '}
                            <span className="text-rose-500">*</span>
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {limitTypes.map((type) => {
                                const Icon = type.icon
                                const isSelected =
                                    effectiveLimitType === type.value
                                return (
                                    <button
                                        key={type.value}
                                        type="button"
                                        onClick={() =>
                                            updateField(
                                                'limitutilisationtype',
                                                type.value
                                            )
                                        }
                                        className={`relative p-4 rounded-xl border-2 transition-all duration-200 text-left ${isSelected ? 'border-primary-500 bg-primary-50 dark:bg-slate-700' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800'}`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div
                                                className={`p-2 rounded-lg ${isSelected ? 'bg-primary-100 dark:bg-primary-900/40' : 'bg-slate-100 dark:bg-slate-700'}`}
                                            >
                                                <Icon
                                                    className={`w-5 h-5 ${isSelected ? 'text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400'}`}
                                                />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div
                                                    className={`font-semibold text-sm mb-1 ${isSelected ? 'text-gray-900 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}
                                                >
                                                    {type.label}
                                                </div>
                                                <div
                                                    className={`text-xs ${isSelected ? 'text-gray-600 dark:text-gray-400' : 'text-gray-500'}`}
                                                >
                                                    {type.description}
                                                </div>
                                            </div>
                                        </div>
                                        {isSelected && (
                                            <div className="absolute top-3 right-3">
                                                <CheckCircle className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                            </div>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    </>
                )}
            </div>

            {/* Amount and Date - Amount hidden for ALIM type */}
            <div
                className={`grid grid-cols-1 ${effectiveLimitType.toUpperCase() !== 'ALIM' ? 'md:grid-cols-2' : ''} gap-4`}
            >
                {effectiveLimitType.toUpperCase() !== 'ALIM' && (
                    <CurrencyInput
                        label={t('finance.limits.limitAmount', 'Limit Amount')}
                        required
                        currency={formData.currencycode}
                        value={formData.limitamount || ''}
                        onChange={(val) =>
                            updateField('limitamount', val?.toString() || '')
                        }
                        placeholder={t(
                            'finance.limits.placeholders.amount',
                            'Enter amount'
                        )}
                        error={errors.limitamount}
                    />
                )}
                <Input
                    type="date"
                    label={t('finance.limits.startDate', 'Start Date')}
                    required
                    leftIcon={<Calendar className="w-4 h-4" />}
                    value={formData.startdate}
                    onChange={(e) => updateField('startdate', e.target.value)}
                    error={errors.startdate}
                />
            </div>

            {/* Scope Selection */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    {t('finance.limits.scopeSettings', 'Scope')}
                    <span className="text-gray-400 dark:text-gray-500 font-normal ml-2">
                        ({t('common.optional', 'Optional')})
                    </span>
                </h3>
                <div className="flex flex-wrap gap-2">
                    {scopeOptions.map((option) => {
                        const Icon = option.icon
                        const isSelected = formData.scopeSelection[option.key]
                        return (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => toggleScopeSelection(option.key)}
                                className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all duration-200 ${isSelected ? 'border-primary-500 bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-gray-700 dark:text-gray-300'}`}
                            >
                                <div
                                    className={`w-4 h-4 rounded border-2 flex items-center justify-center ${isSelected ? 'border-primary-500 bg-primary-500' : 'border-gray-300 dark:border-gray-600'}`}
                                >
                                    {isSelected && (
                                        <CheckCircle className="w-3 h-3 text-white" />
                                    )}
                                </div>
                                <Icon
                                    className={`w-4 h-4 ${isSelected ? 'text-primary-600 dark:text-primary-400' : ''}`}
                                />
                                <span className="text-sm font-medium">
                                    {option.label}
                                </span>
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Scope Fields */}
            {(formData.scopeSelection.lob ||
                formData.scopeSelection.sublob ||
                formData.scopeSelection.product ||
                formData.scopeSelection.policy) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {formData.scopeSelection.lob && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t('finance.limits.lob', 'Line of Business')}
                            </label>
                            <Select
                                value={formData.lob}
                                onChange={(val) =>
                                    updateField('lob', val as string)
                                }
                                disabled={isLoadingLOB}
                                options={[
                                    {
                                        value: '',
                                        label: t(
                                            'common.selectOption',
                                            'Select...'
                                        ),
                                    },
                                    ...lobOptions.map((lob) => ({
                                        value: lob.value,
                                        label: lob.label,
                                    })),
                                ]}
                                placeholder={t(
                                    'common.selectOption',
                                    'Select...'
                                )}
                            />
                        </div>
                    )}
                    {formData.scopeSelection.sublob && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t(
                                    'finance.limits.subLineOfBusiness',
                                    'Sub Line of Business'
                                )}
                            </label>
                            <Select
                                value={formData.sublob}
                                onChange={(val) =>
                                    updateField('sublob', val as string)
                                }
                                disabled={
                                    isLoadingLOB ||
                                    (formData.scopeSelection.lob &&
                                        !formData.lob)
                                }
                                options={[
                                    {
                                        value: '',
                                        label: t(
                                            'common.selectOption',
                                            'Select...'
                                        ),
                                    },
                                    ...(formData.scopeSelection.lob
                                        ? filteredSublobList
                                        : allSubLobOptions
                                    ).map((s) => ({
                                        value: s.value,
                                        label: s.label,
                                    })),
                                ]}
                                placeholder={t(
                                    'common.selectOption',
                                    'Select...'
                                )}
                            />
                        </div>
                    )}
                    {formData.scopeSelection.product && (
                        <Select
                            label={t('finance.limits.productId', 'Product')}
                            value={formData.productid}
                            onChange={(val) =>
                                updateField('productid', val as string)
                            }
                            disabled={
                                isLoadingProducts ||
                                (formData.scopeSelection.lob &&
                                    !formData.lob) ||
                                (formData.scopeSelection.sublob &&
                                    !formData.sublob)
                            }
                            options={[
                                {
                                    value: '',
                                    label: t(
                                        'common.selectOption',
                                        'Select...'
                                    ),
                                },
                                ...filteredProductsList.map((product) => ({
                                    value: product.productid.toString(),
                                    label: product.productname,
                                })),
                            ]}
                            placeholder={t('common.selectOption', 'Select...')}
                        />
                    )}
                    {formData.scopeSelection.policy && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t('finance.limits.policyId', 'Policy ID')}
                            </label>
                            <input
                                type="text"
                                value={formData.policyid}
                                onChange={(e) =>
                                    updateField('policyid', e.target.value)
                                }
                                className="input-base"
                            />
                        </div>
                    )}
                </div>
            )}

            {/* Reference Repeater */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {t('finance.limits.reference', 'Custom Reference')}
                    </h3>
                    <button
                        type="button"
                        onClick={addReferenceItem}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        {t('common.add', 'Add')}
                    </button>
                </div>
                {formData.referenceItems.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                        {t(
                            'finance.limits.noReferences',
                            'No custom references added.'
                        )}
                    </p>
                ) : (
                    <div className="space-y-2">
                        {formData.referenceItems.map((item) => {
                            const usedKeys = formData.referenceItems
                                .filter((r) => r.id !== item.id && r.key)
                                .map((r) => r.key)
                            const availableKeyOptions = refKeyOptions.filter(
                                (opt) => !usedKeys.includes(String(opt.value))
                            )
                            return (
                                <div
                                    key={item.id}
                                    className="flex items-center gap-2"
                                >
                                    <div className="flex-1 grid grid-cols-2 gap-2">
                                        <Select
                                            value={item.key}
                                            onChange={(val) =>
                                                updateReferenceItem(
                                                    item.id,
                                                    'key',
                                                    val as string
                                                )
                                            }
                                            options={availableKeyOptions}
                                            placeholder={t(
                                                'finance.limits.refKey',
                                                'Select Key'
                                            )}
                                            size="sm"
                                            clearable
                                            searchable={
                                                refKeyOptions.length > 6
                                            }
                                        />
                                        <Input
                                            value={item.value}
                                            onChange={(e) =>
                                                updateReferenceItem(
                                                    item.id,
                                                    'value',
                                                    e.target.value
                                                )
                                            }
                                            placeholder={t(
                                                'finance.limits.refValue',
                                                'Value'
                                            )}
                                            size="sm"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            removeReferenceItem(item.id)
                                        }
                                        className="p-2 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                )}
                {errors.reference && (
                    <p className="mt-2 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.reference}
                    </p>
                )}
            </div>
        </div>
    )

    // Add to internal modal pending list
    const addToModalPending = (limit: FinancialAccountLimit) => {
        setModalPendingLimits((prev) => [...prev, limit])
    }

    // Update item in internal modal pending list
    const updateModalPending = (
        index: number,
        limit: FinancialAccountLimit
    ) => {
        setModalPendingLimits((prev) => {
            const updated = [...prev]
            updated[index] = limit
            return updated
        })
    }

    // Remove from internal modal pending list
    const removeFromModalPending = (index: number) => {
        setModalPendingLimits((prev) => prev.filter((_, i) => i !== index))
    }

    // Unified handler for adding/updating limits (works for both inline and modal modes)
    const handleAddOrUpdateLimit = () => {
        if (!validate()) return

        const limit = buildLimitObject()

        if (editingPendingIndex !== null) {
            // Update existing pending limit
            if (supportsMultiple) {
                updateModalPending(editingPendingIndex, limit)
            } else if (onUpdate) {
                onUpdate(editingPendingIndex, limit)
            }
            setEditingPendingIndex(null)
        } else {
            // Add new limit
            if (supportsMultiple) {
                addToModalPending(limit)
            } else {
                handleSave()
            }
        }

        setFormData({
            ...getInitialFormData(),
            limitutilisationtype: formData.limitutilisationtype,
        })
    }

    // Handle remove - works for both modes
    const handleRemoveLimit = (index: number) => {
        if (supportsMultiple) {
            removeFromModalPending(index)
        } else if (onRemoveLimit) {
            onRemoveLimit(index)
        }
    }

    // Save all limits (modal mode with multiple limits)
    const handleSaveAll = async () => {
        if (onSaveAll && modalPendingLimits.length > 0) {
            await onSaveAll(modalPendingLimits)
        }
    }

    // Shared pending limits list component
    const pendingLimitsList = effectivePendingLimits.length > 0 && (
        <div className="mb-6">
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                {t('finance.limits.addedLimits', 'Added Limits')} (
                {effectivePendingLimits.length})
            </h4>
            <div className="space-y-2">
                {effectivePendingLimits.map((limit, index) => {
                    const TypeIcon =
                        LIMIT_TYPE_ICONS[limit.limitutilisationtype] || Shield
                    return (
                        <div
                            key={index}
                            className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
                                    <TypeIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                        {t(
                                            `finance.limits.utilisationTypes.${limit.limitutilisationtype}`,
                                            limit.limitutilisationtype
                                        )}
                                        {limit.limitutilisationtype?.toUpperCase() !==
                                            'ALIM' && limit.limitamount
                                            ? ` - ${formatCurrency(limit.limitamount)}`
                                            : ''}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                        {t('finance.limits.startDate', 'Start')}
                                        : {limit.startdate}
                                        {limit.lob && ` • LOB: ${limit.lob}`}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                {canEditPending && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleEditPendingLimit(index)
                                        }
                                        className="p-1.5 text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                )}
                                {canRemovePending && (
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveLimit(index)}
                                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )

    // Shared action buttons for add/update limit
    const limitActionButtons = (
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-2">
            {editingPendingIndex !== null && (
                <button
                    type="button"
                    onClick={() => {
                        setEditingPendingIndex(null)
                        setFormData({
                            ...getInitialFormData(),
                            limitutilisationtype: formData.limitutilisationtype,
                        })
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                    {t('common.cancel', 'Cancel')}
                </button>
            )}
            <button
                type="button"
                onClick={handleAddOrUpdateLimit}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
            >
                {editingPendingIndex !== null ? (
                    <>
                        <Pencil className="w-4 h-4" />
                        {t('finance.limits.updateLimit', 'Update Limit')}
                    </>
                ) : (
                    <>
                        <Plus className="w-4 h-4" />
                        {t('finance.limits.addLimitToList', 'Add Limit')}
                    </>
                )}
            </button>
        </div>
    )

    // Inline mode
    if (mode === 'inline') {
        return (
            <FormSection
                icon={<Shield />}
                title={t(
                    'finance.limits.limitConfiguration',
                    'Limit Configuration'
                )}
                subtitle={t(
                    'finance.limits.limitConfigurationDesc',
                    'Set up transaction limits for this account (optional)'
                )}
                theme="secondary"
                action={
                    onToggleCollapse && (
                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            className="flex items-center gap-1 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                        >
                            {collapsed ? (
                                <>
                                    <ChevronDown className="w-4 h-4" />
                                    {t('common.expand', 'Expand')}
                                </>
                            ) : (
                                <>
                                    <ChevronUp className="w-4 h-4" />
                                    {t('common.collapse', 'Collapse')}
                                </>
                            )}
                        </button>
                    )
                }
            >
                {!collapsed && (
                    <>
                        {pendingLimitsList}
                        <div
                            className={
                                effectivePendingLimits.length > 0
                                    ? 'border-t border-slate-200 dark:border-slate-700 pt-4'
                                    : ''
                            }
                        >
                            {formContent}
                            {limitActionButtons}
                        </div>
                    </>
                )}
            </FormSection>
        )
    }

    // Modal mode - supports single limit (default) or multiple limits (when onSaveAll provided)
    const modalContent = supportsMultiple ? (
        <div className="space-y-4">
            {pendingLimitsList}
            <div
                className={
                    effectivePendingLimits.length > 0
                        ? 'border-t border-slate-200 dark:border-slate-700 pt-4'
                        : ''
                }
            >
                {formContent}
                {limitActionButtons}
            </div>
        </div>
    ) : (
        formContent
    )

    const modalFooter = supportsMultiple ? (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 pt-4">
            <div className="text-sm text-slate-500 dark:text-slate-400">
                {modalPendingLimits.length > 0
                    ? t(
                          'finance.limits.limitsToSave',
                          '{{count}} limit(s) to save',
                          { count: modalPendingLimits.length }
                      )
                    : t(
                          'finance.limits.addLimitsAbove',
                          'Add limits using the form above'
                      )}
            </div>
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 text-sm"
                >
                    {t('common.cancel', 'Cancel')}
                </button>
                <button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={isSubmitting || modalPendingLimits.length === 0}
                    className="px-5 py-2 bg-linear-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {t('common.saving', 'Saving...')}
                        </>
                    ) : (
                        <>
                            <ArrowRight className="w-4 h-4" />
                            {t(
                                'finance.limits.saveAllLimits',
                                'Save All Limits'
                            )}
                        </>
                    )}
                </button>
            </div>
        </div>
    ) : (
        footerContent
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose ?? (() => {})}
            size="xl"
            bordered
            rawFooter
            customHeader={customHeader}
            footer={modalFooter}
            showCloseButton={false}
        >
            {modalContent}
        </Modal>
    )
}

export default LimitModal
