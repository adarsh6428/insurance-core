/**
 * BlockFormModal Component
 * Modal for creating financial account blocks - uses shared Modal component
 * Supports multiple block items with add-to-list UX (similar to LimitModal)
 */
import {
    Calendar,
    AlertCircle,
    CheckCircle,
    Loader2,
    Info,
    Lock,
    Building2,
    Layers,
    Package,
    FileText,
    Plus,
    Trash2,
    Pencil,
    ArrowRight,
    X,
} from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'

import { Select, Input, CurrencyInput } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { formatCurrencyByCode } from '@/constants/currency'
import { getTodayApiFormat } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { useLobSubLobMaster, useProductsList } from '@/hooks/queries'
import {
    getUniqueLobs,
    getSubLobsByLob,
    getAllSubLobs,
} from '@/services/lobService'
import { getProductsByScope } from '@/services/productService'
import { feedbackModal } from '@/store/feedbackModalStore'
import { logger } from '@/utils/logger'
import { blockFinancialAccountAmount } from '@modules/banking/services/blockService'

interface ReceiptOption {
    receiptid: string
    totalBalance: number
    currencycode?: string
}

export interface BlockFormModalProps {
    isOpen: boolean
    accountType: 'ACD' | 'CCD' | 'FCD' | 'CD' | 'BG' | 'CL' | 'RECEIPT'
    accountNo: string
    availableBalance?: number
    onClose: () => void
    onSave: () => Promise<void>
    receiptAllocationMethod?: string
    receipts?: ReceiptOption[]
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

interface PendingBlock {
    id: string
    blockamount: number
    lob?: string
    sublob?: string
    productid?: number
    policyid?: string
    reference?: Record<string, string>
}

interface BlockFormData {
    blockamount: string
    scopeSelection: ScopeSelection
    lob: string
    sublob: string
    productid: string
    policyid: string
    referenceItems: ReferenceItem[]
}

interface SharedFormData {
    currencycode: string
    startdate: string
    enddate: string
    receiptid: string
}

interface ValidationErrors {
    [key: string]: string
}

const getInitialBlockFormData = (): BlockFormData => ({
    blockamount: '',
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

const BlockFormModal: React.FC<BlockFormModalProps> = ({
    isOpen,
    accountType,
    accountNo,
    availableBalance = 0,
    onClose,
    onSave,
    receiptAllocationMethod,
    receipts = [],
}) => {
    const { t } = useTranslation()

    const today = useMemo(() => getTodayApiFormat(), [])

    const isReceiptMode = receiptAllocationMethod === 'RECEIPT'

    // Shared fields (currency, dates, receiptid)
    const [sharedData, setSharedData] = useState<SharedFormData>({
        currencycode: 'INR',
        startdate: today,
        enddate: '',
        receiptid: '',
    })

    // Current block form data
    const [blockForm, setBlockForm] = useState<BlockFormData>(
        getInitialBlockFormData()
    )

    // Pending blocks list
    const [pendingBlocks, setPendingBlocks] = useState<PendingBlock[]>([])

    // Editing state
    const [editingIndex, setEditingIndex] = useState<number | null>(null)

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
                'finance.blocks.subLineOfBusiness',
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

    const [errors, setErrors] = useState<ValidationErrors>({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitSuccess, setSubmitSuccess] = useState(false)

    const { data: lobSubLobData = [], isLoading: isLoadingLOB } =
        useLobSubLobMaster()
    const { data: productsList = [], isLoading: isLoadingProducts } =
        useProductsList()

    const lobOptions = useMemo(
        () => getUniqueLobs(lobSubLobData),
        [lobSubLobData]
    )
    const allSubLobOptions = useMemo(
        () => getAllSubLobs(lobSubLobData),
        [lobSubLobData]
    )
    const filteredSublobList = useMemo(
        () => getSubLobsByLob(lobSubLobData, blockForm.lob),
        [lobSubLobData, blockForm.lob]
    )
    const filteredProductsList = useMemo(
        () =>
            getProductsByScope(
                productsList,
                blockForm.scopeSelection.lob ? blockForm.lob : undefined,
                blockForm.scopeSelection.sublob ? blockForm.sublob : undefined
            ),
        [
            productsList,
            blockForm.scopeSelection.lob,
            blockForm.lob,
            blockForm.scopeSelection.sublob,
            blockForm.sublob,
        ]
    )

    // Reset on open
    useEffect(() => {
        if (isOpen) {
            setSharedData({
                currencycode: 'INR',
                startdate: today,
                enddate: '',
                receiptid: '',
            })
            setBlockForm(getInitialBlockFormData())
            setPendingBlocks([])
            setEditingIndex(null)
            setErrors({})
            setSubmitSuccess(false)
        }
    }, [isOpen, today])

    const updateSharedField = (field: keyof SharedFormData, value: string) => {
        setSharedData((prev) => ({ ...prev, [field]: value }))
        if (errors[field]) {
            setErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        }
    }

    const updateBlockField = (
        field: keyof BlockFormData,
        value: string | ScopeSelection | ReferenceItem[]
    ) => {
        setBlockForm((prev) => {
            const updated = { ...prev, [field]: value }
            // Clear dependent fields when LOB changes
            if (field === 'lob') {
                updated.sublob = ''
                updated.productid = ''
            }
            if (field === 'sublob') {
                updated.productid = ''
            }
            return updated
        })
        if (errors[field]) {
            setErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        }
    }

    const toggleScopeSelection = (key: keyof ScopeSelection) => {
        const newSelection = {
            ...blockForm.scopeSelection,
            [key]: !blockForm.scopeSelection[key],
        }
        const updates: Partial<BlockFormData> = { scopeSelection: newSelection }

        if (!newSelection[key]) {
            if (key === 'lob') updates.lob = ''
            if (key === 'sublob') updates.sublob = ''
            if (key === 'product') updates.productid = ''
            if (key === 'policy') updates.policyid = ''
        }

        setBlockForm((prev) => ({ ...prev, ...updates }))
    }

    const addReferenceItem = () => {
        const newRef: ReferenceItem = {
            id: `ref_${Date.now()}`,
            key: '',
            value: '',
        }
        setBlockForm((prev) => ({
            ...prev,
            referenceItems: [...prev.referenceItems, newRef],
        }))
    }

    const removeReferenceItem = (refId: string) => {
        setBlockForm((prev) => ({
            ...prev,
            referenceItems: prev.referenceItems.filter((r) => r.id !== refId),
        }))
    }

    const updateReferenceItem = (
        refId: string,
        field: 'key' | 'value',
        value: string
    ) => {
        setBlockForm((prev) => ({
            ...prev,
            referenceItems: prev.referenceItems.map((r) =>
                r.id === refId ? { ...r, [field]: value } : r
            ),
        }))
    }

    const buildReferenceJson = (
        items: ReferenceItem[]
    ): Record<string, string> | undefined => {
        const validItems = items.filter(
            (item) => item.key.trim() && item.value.trim()
        )
        if (validItems.length === 0) return undefined
        const reference: Record<string, string> = {}
        validItems.forEach((item) => {
            reference[item.key.trim()] = item.value.trim()
        })
        return reference
    }

    const buildPendingBlock = (): PendingBlock => ({
        id: `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        blockamount: parseFloat(blockForm.blockamount || '0'),
        lob: blockForm.scopeSelection.lob
            ? blockForm.lob || undefined
            : undefined,
        sublob: blockForm.scopeSelection.sublob
            ? blockForm.sublob || undefined
            : undefined,
        productid:
            blockForm.scopeSelection.product && blockForm.productid
                ? Number(blockForm.productid)
                : undefined,
        policyid: blockForm.scopeSelection.policy
            ? blockForm.policyid || undefined
            : undefined,
        reference: buildReferenceJson(blockForm.referenceItems),
    })

    const validateBlockForm = (): boolean => {
        const v: ValidationErrors = {}

        const amount = parseFloat(blockForm.blockamount || '0')
        if (!amount || amount <= 0) {
            v.blockamount = t(
                'finance.blocks.errors.amountRequired',
                'Block amount is required and must be > 0'
            )
        }

        const { scopeSelection } = blockForm
        if (scopeSelection.lob && !blockForm.lob) {
            v.lob = t(
                'finance.blocks.errors.lobRequired',
                'Line of Business is required'
            )
        }
        if (scopeSelection.sublob && !blockForm.sublob) {
            v.sublob = t(
                'finance.blocks.errors.sublobRequired',
                'Sub-LOB is required'
            )
        }
        if (scopeSelection.product && !blockForm.productid) {
            v.productid = t(
                'finance.blocks.errors.productRequired',
                'Product ID is required'
            )
        }
        if (scopeSelection.policy && !blockForm.policyid) {
            v.policyid = t(
                'finance.blocks.errors.policyRequired',
                'Policy ID is required'
            )
        }

        // Check if adding this would exceed available balance
        const currentTotal = pendingBlocks.reduce(
            (sum, b) => sum + b.blockamount,
            0
        )
        const newTotal =
            editingIndex !== null
                ? currentTotal -
                  pendingBlocks[editingIndex].blockamount +
                  amount
                : currentTotal + amount
        if (availableBalance > 0 && newTotal > availableBalance) {
            v.blockamount = t(
                'finance.blocks.errors.exceedsBalance',
                'Total block amount exceeds available balance'
            )
        }

        if (isReceiptMode && sharedData.receiptid) {
            const selectedReceipt = receipts.find(
                (r) => r.receiptid === sharedData.receiptid
            )
            if (selectedReceipt && newTotal > selectedReceipt.totalBalance) {
                v.blockamount = t(
                    'finance.blocks.errors.exceedsReceiptBalance',
                    'Total block amount exceeds receipt balance'
                )
            }
        }

        setErrors(v)
        return Object.keys(v).length === 0
    }

    const handleAddOrUpdateBlock = () => {
        if (!validateBlockForm()) return

        const block = buildPendingBlock()

        if (editingIndex !== null) {
            // Update existing
            setPendingBlocks((prev) => {
                const updated = [...prev]
                updated[editingIndex] = { ...block, id: prev[editingIndex].id }
                return updated
            })
            setEditingIndex(null)
        } else {
            // Add new
            setPendingBlocks((prev) => [...prev, block])
        }

        setBlockForm(getInitialBlockFormData())
    }

    const handleEditBlock = (index: number) => {
        const block = pendingBlocks[index]
        if (!block) return

        // Parse reference back to items
        const referenceItems: ReferenceItem[] = []
        if (block.reference && typeof block.reference === 'object') {
            Object.entries(block.reference).forEach(([key, value]) => {
                referenceItems.push({
                    id: `ref_${Date.now()}_${key}`,
                    key,
                    value: String(value),
                })
            })
        }

        setBlockForm({
            blockamount: block.blockamount.toString(),
            scopeSelection: {
                lob: !!block.lob,
                sublob: !!block.sublob,
                product: !!block.productid,
                policy: !!block.policyid,
            },
            lob: block.lob || '',
            sublob: block.sublob || '',
            productid: block.productid?.toString() || '',
            policyid: block.policyid || '',
            referenceItems,
        })
        setEditingIndex(index)
    }

    const handleRemoveBlock = (index: number) => {
        setPendingBlocks((prev) => prev.filter((_, i) => i !== index))
        if (editingIndex === index) {
            setEditingIndex(null)
            setBlockForm(getInitialBlockFormData())
        }
    }

    const handleCancelEdit = () => {
        setEditingIndex(null)
        setBlockForm(getInitialBlockFormData())
    }

    const validateSubmit = (): boolean => {
        const v: ValidationErrors = {}

        if (!sharedData.startdate) {
            v.startdate = t(
                'finance.blocks.errors.startDateRequired',
                'Start date is required'
            )
        }

        if (
            sharedData.enddate &&
            sharedData.startdate &&
            new Date(sharedData.enddate) < new Date(sharedData.startdate)
        ) {
            v.enddate = t(
                'finance.blocks.errors.endDateBeforeStart',
                'End date must be after start date'
            )
        }

        if (isReceiptMode && !sharedData.receiptid) {
            v.receiptid = t(
                'finance.blocks.errors.receiptRequired',
                'Receipt ID is required'
            )
        }

        if (isReceiptMode && sharedData.receiptid) {
            const selectedReceipt = receipts.find(
                (r) => r.receiptid === sharedData.receiptid
            )
            const totalBlockAmount = pendingBlocks.reduce(
                (sum, b) => sum + b.blockamount,
                0
            )
            if (
                selectedReceipt &&
                totalBlockAmount > selectedReceipt.totalBalance
            ) {
                v.general = t(
                    'finance.blocks.errors.exceedsReceiptBalance',
                    'Total block amount exceeds receipt balance'
                )
            }
        }

        if (pendingBlocks.length === 0) {
            v.general = t(
                'finance.blocks.errors.atLeastOneBlock',
                'At least one block is required'
            )
        }

        setErrors(v)
        return Object.keys(v).length === 0
    }

    const handleSubmit = async () => {
        if (!validateSubmit()) return

        setIsSubmitting(true)
        try {
            const blocks = pendingBlocks.map((b) => ({
                lob: b.lob,
                sublob: b.sublob,
                productid: b.productid,
                policyid: b.policyid,
                reference: b.reference,
                blockamount: b.blockamount,
                blockpercentage: 0,
            }))

            await blockFinancialAccountAmount({
                accounttype: accountType,
                accountno: accountNo,
                financialaccountlimitno: null,
                ...(isReceiptMode && sharedData.receiptid
                    ? { receiptid: sharedData.receiptid }
                    : {}),
                startdate: sharedData.startdate,
                enddate: sharedData.enddate || undefined,
                currencycode: sharedData.currencycode,
                status: 'BLKD',
                blocks,
            })

            setSubmitSuccess(true)
            await onSave()
            setTimeout(() => {
                onClose()
            }, 500)
        } catch (error) {
            logger.error('BlockFormModal', 'Failed to save block:', error)
            feedbackModal.apiError(error, {
                title: t(
                    'finance.blocks.errors.saveFailed',
                    'Failed to Save Block'
                ),
                message: t(
                    'finance.blocks.errors.saveFailedDesc',
                    'An error occurred while saving the block.'
                ),
                onRetry: () => handleSubmit(),
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    const totalBlockAmount = pendingBlocks.reduce(
        (sum, b) => sum + b.blockamount,
        0
    )

    const customHeader = (
        <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-primary-500 to-primary-600">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                        <Lock className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h4 className="font-display text-base font-semibold text-white">
                            {t('finance.blocks.newBlock', 'New Block')}
                        </h4>
                        <p className="text-xs text-white/80 font-body">
                            {accountType} • {accountNo}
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

    const footer = (
        <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600 dark:text-gray-400">
                {pendingBlocks.length > 0 ? (
                    <>
                        {pendingBlocks.length}{' '}
                        {pendingBlocks.length === 1
                            ? t('finance.blocks.block', 'block')
                            : t('finance.blocks.blocks', 'blocks')}{' '}
                        • {t('finance.blocks.total', 'Total')}:{' '}
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {formatCurrencyByCode(
                                totalBlockAmount,
                                sharedData.currencycode
                            )}
                        </span>
                    </>
                ) : (
                    t(
                        'finance.blocks.addBlocksAbove',
                        'Add blocks using the form above'
                    )
                )}
            </div>
            <div className="flex items-center gap-2.5">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {t('common.cancel', 'Cancel')}
                </button>
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={
                        isSubmitting ||
                        submitSuccess ||
                        pendingBlocks.length === 0
                    }
                    className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-full text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {t('common.saving', 'Saving...')}
                        </>
                    ) : submitSuccess ? (
                        <>
                            <CheckCircle className="w-4 h-4" />
                            {t('common.saved', 'Saved')}
                        </>
                    ) : (
                        <>
                            <ArrowRight className="w-4 h-4" />
                            {t(
                                'finance.blocks.saveAllBlocks',
                                'Save All Blocks'
                            )}
                        </>
                    )}
                </button>
            </div>
        </div>
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            customHeader={customHeader}
            footer={footer}
            showCloseButton={false}
        >
            <div className="space-y-4">
                {errors.general && (
                    <div className="flex items-start gap-3 p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-xl">
                        <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                        <p className="text-sm text-rose-700 dark:text-rose-400">
                            {errors.general}
                        </p>
                    </div>
                )}

                {/* Pending Blocks List */}
                {pendingBlocks.length > 0 && (
                    <div className="mb-4">
                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                            {t('finance.blocks.addedBlocks', 'Added Blocks')} (
                            {pendingBlocks.length})
                        </h4>
                        <div className="space-y-2">
                            {pendingBlocks.map((block, index) => (
                                <div
                                    key={block.id}
                                    className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
                                            <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {formatCurrencyByCode(
                                                    block.blockamount,
                                                    sharedData.currencycode
                                                )}
                                            </div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                                {block.policyid
                                                    ? `Policy: ${block.policyid}`
                                                    : block.lob
                                                      ? `LOB: ${block.lob}`
                                                      : t(
                                                            'finance.blocks.noScope',
                                                            'No scope'
                                                        )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleEditBlock(index)
                                            }
                                            className="p-1.5 text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRemoveBlock(index)
                                            }
                                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Form Section */}
                <div
                    className={
                        pendingBlocks.length > 0
                            ? 'border-t border-slate-200 dark:border-slate-700 pt-4'
                            : ''
                    }
                >
                    {/* Shared Fields: Currency & Dates */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                {t('finance.currency', 'Currency')}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <Select
                                value={sharedData.currencycode}
                                onChange={(value) =>
                                    updateSharedField(
                                        'currencycode',
                                        value as string
                                    )
                                }
                                options={[
                                    { value: 'INR', label: 'INR' },
                                    { value: 'USD', label: 'USD' },
                                    { value: 'EUR', label: 'EUR' },
                                    { value: 'GBP', label: 'GBP' },
                                ]}
                                placeholder={t('common.select', 'Select...')}
                                size="md"
                                disabled={pendingBlocks.length > 0}
                            />
                        </div>

                        <Input
                            type="date"
                            label={t('finance.blocks.startDate', 'Start Date')}
                            required
                            value={sharedData.startdate}
                            onChange={(e) =>
                                updateSharedField('startdate', e.target.value)
                            }
                            leftIcon={<Calendar />}
                            error={errors.startdate}
                            disabled={pendingBlocks.length > 0}
                        />

                        <Input
                            type="date"
                            label={t('finance.blocks.endDate', 'End Date')}
                            value={sharedData.enddate}
                            onChange={(e) =>
                                updateSharedField('enddate', e.target.value)
                            }
                            min={sharedData.startdate}
                            leftIcon={<Calendar />}
                            error={errors.enddate}
                            disabled={pendingBlocks.length > 0}
                        />
                    </div>

                    {/* Receipt ID dropdown (when CDAccountConfig ReceiptAllocationMethod = RECEIPT) */}
                    {isReceiptMode && (
                        <div className="mb-4">
                            <Select
                                label={t(
                                    'finance.blocks.receiptId',
                                    'Receipt ID'
                                )}
                                required
                                value={sharedData.receiptid}
                                onChange={(value) =>
                                    updateSharedField(
                                        'receiptid',
                                        value as string
                                    )
                                }
                                options={receipts.map((r) => ({
                                    value: r.receiptid,
                                    label: `${r.receiptid} (Bal: ${formatCurrencyByCode(r.totalBalance, r.currencycode || sharedData.currencycode)})`,
                                }))}
                                placeholder={t(
                                    'finance.blocks.selectReceipt',
                                    'Select receipt...'
                                )}
                                size="md"
                                searchable
                                error={errors.receiptid}
                                disabled={pendingBlocks.length > 0}
                            />
                        </div>
                    )}

                    {/* Block Form */}
                    <div className="space-y-4 p-4 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800/50">
                        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                            {editingIndex !== null
                                ? t('finance.blocks.editBlock', 'Edit Block')
                                : t('finance.blocks.newBlock', 'New Block')}
                        </h4>

                        {/* Amount */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t(
                                    'finance.blocks.blockAmount',
                                    'Block Amount'
                                )}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <CurrencyInput
                                currency={sharedData.currencycode}
                                value={blockForm.blockamount}
                                onChange={(val) =>
                                    updateBlockField('blockamount', val)
                                }
                                error={!!errors.blockamount}
                                placeholder={t(
                                    'finance.blocks.placeholders.amount',
                                    'Enter amount'
                                )}
                            />
                            {availableBalance > 0 && !errors.blockamount && (
                                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                                    <Info className="w-3.5 h-3.5" />
                                    {t(
                                        'finance.blocks.maxAvailable',
                                        'Maximum available'
                                    )}
                                    :{' '}
                                    <span className="font-semibold">
                                        {formatCurrencyByCode(
                                            availableBalance - totalBlockAmount,
                                            sharedData.currencycode
                                        )}
                                    </span>
                                </p>
                            )}
                            {errors.blockamount && (
                                <p className="mt-1 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                    <AlertCircle className="w-4 h-4" />
                                    {errors.blockamount}
                                </p>
                            )}
                        </div>

                        {/* Scope Selection */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t('finance.blocks.scopeLevel', 'Scope Level')}
                                <span className="text-gray-400 dark:text-gray-500 font-normal ml-2">
                                    ({t('common.optional')})
                                </span>
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                {scopeOptions
                                    .filter((o) => o.key !== 'policy')
                                    .map((option) => {
                                        const Icon = option.icon
                                        const isSelected =
                                            blockForm.scopeSelection[option.key]
                                        const isDisabled =
                                            blockForm.scopeSelection.policy
                                        return (
                                            <button
                                                key={option.key}
                                                type="button"
                                                onClick={() =>
                                                    toggleScopeSelection(
                                                        option.key
                                                    )
                                                }
                                                disabled={isDisabled}
                                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                                                    isDisabled
                                                        ? 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-gray-400 cursor-not-allowed opacity-50'
                                                        : isSelected
                                                          ? 'border-primary-500 bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300'
                                                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-gray-600 dark:text-gray-400'
                                                }`}
                                            >
                                                <Icon className="w-3.5 h-3.5" />
                                                {option.label}
                                            </button>
                                        )
                                    })}
                                <div className="flex items-center gap-1.5 px-1.5">
                                    <div className="w-px h-4 bg-slate-300 dark:bg-slate-600" />
                                    <span className="text-2xs font-semibold text-slate-400 uppercase">
                                        {t('common.or', 'OR')}
                                    </span>
                                    <div className="w-px h-4 bg-slate-300 dark:bg-slate-600" />
                                </div>
                                {(() => {
                                    const policyOption = scopeOptions.find(
                                        (o) => o.key === 'policy'
                                    )!
                                    const Icon = policyOption.icon
                                    const isSelected =
                                        blockForm.scopeSelection.policy
                                    const isDisabled =
                                        blockForm.scopeSelection.lob ||
                                        blockForm.scopeSelection.sublob ||
                                        blockForm.scopeSelection.product
                                    return (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleScopeSelection('policy')
                                            }
                                            disabled={isDisabled}
                                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                                                isDisabled
                                                    ? 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-gray-400 cursor-not-allowed opacity-50'
                                                    : isSelected
                                                      ? 'border-primary-500 bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-300'
                                                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-gray-600 dark:text-gray-400'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5" />
                                            {policyOption.label}
                                        </button>
                                    )
                                })()}
                            </div>
                        </div>

                        {/* Scope Fields */}
                        {(blockForm.scopeSelection.lob ||
                            blockForm.scopeSelection.sublob ||
                            blockForm.scopeSelection.product ||
                            blockForm.scopeSelection.policy) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {blockForm.scopeSelection.lob && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                            {t(
                                                'finance.limits.lob',
                                                'Line of Business'
                                            )}{' '}
                                            <span className="text-rose-500">
                                                *
                                            </span>
                                        </label>
                                        <Select
                                            value={blockForm.lob}
                                            onChange={(val) =>
                                                updateBlockField(
                                                    'lob',
                                                    val as string
                                                )
                                            }
                                            options={lobOptions.map((l) => ({
                                                value: l.value,
                                                label: l.label,
                                            }))}
                                            placeholder={t(
                                                'common.selectOption',
                                                'Select...'
                                            )}
                                            disabled={isLoadingLOB}
                                            error={errors.lob}
                                            size="sm"
                                            searchable
                                        />
                                        {errors.lob && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                {errors.lob}
                                            </p>
                                        )}
                                    </div>
                                )}
                                {blockForm.scopeSelection.sublob && (
                                    <div>
                                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                            {t(
                                                'finance.blocks.subLineOfBusiness',
                                                'Sub Line of Business'
                                            )}{' '}
                                            <span className="text-rose-500">
                                                *
                                            </span>
                                        </label>
                                        <Select
                                            value={blockForm.sublob}
                                            onChange={(val) =>
                                                updateBlockField(
                                                    'sublob',
                                                    val as string
                                                )
                                            }
                                            options={(blockForm.scopeSelection
                                                .lob
                                                ? filteredSublobList
                                                : allSubLobOptions
                                            ).map((s) => ({
                                                value: s.value,
                                                label: s.label,
                                            }))}
                                            placeholder={t(
                                                'common.selectOption',
                                                'Select...'
                                            )}
                                            disabled={
                                                isLoadingLOB ||
                                                (blockForm.scopeSelection.lob &&
                                                    !blockForm.lob)
                                            }
                                            error={errors.sublob}
                                            size="sm"
                                            searchable
                                        />
                                        {errors.sublob && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                {errors.sublob}
                                            </p>
                                        )}
                                    </div>
                                )}
                                {blockForm.scopeSelection.product && (
                                    <Select
                                        label={t(
                                            'finance.limits.productId',
                                            'Product'
                                        )}
                                        required
                                        value={blockForm.productid}
                                        onChange={(val) =>
                                            updateBlockField(
                                                'productid',
                                                val as string
                                            )
                                        }
                                        options={filteredProductsList.map(
                                            (p) => ({
                                                value: p.productid.toString(),
                                                label: p.productname,
                                            })
                                        )}
                                        placeholder={t(
                                            'common.selectOption',
                                            'Select...'
                                        )}
                                        disabled={
                                            isLoadingProducts ||
                                            (blockForm.scopeSelection.lob &&
                                                !blockForm.lob) ||
                                            (blockForm.scopeSelection.sublob &&
                                                !blockForm.sublob)
                                        }
                                        error={errors.productid}
                                        size="sm"
                                        searchable
                                    />
                                )}
                                {blockForm.scopeSelection.policy && (
                                    <Input
                                        label={t(
                                            'finance.limits.policyId',
                                            'Policy ID'
                                        )}
                                        required
                                        value={blockForm.policyid}
                                        onChange={(e) =>
                                            updateBlockField(
                                                'policyid',
                                                e.target.value
                                            )
                                        }
                                        placeholder={t(
                                            'finance.blocks.placeholders.policyId',
                                            'Enter policy ID'
                                        )}
                                        error={errors.policyid}
                                        size="sm"
                                    />
                                )}
                            </div>
                        )}

                        {/* Reference */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                                    {t('finance.blocks.reference', 'Reference')}
                                    <span className="text-gray-400 font-normal ml-1">
                                        ({t('common.optional')})
                                    </span>
                                </label>
                                <button
                                    type="button"
                                    onClick={addReferenceItem}
                                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                                >
                                    + {t('common.add', 'Add')}
                                </button>
                            </div>
                            {blockForm.referenceItems.length === 0 ? (
                                <p className="text-xs text-gray-400 italic">
                                    {t(
                                        'finance.blocks.noReferences',
                                        'No references added'
                                    )}
                                </p>
                            ) : (
                                <div className="space-y-1.5">
                                    {blockForm.referenceItems.map((ref) => (
                                        <div
                                            key={ref.id}
                                            className="flex items-center gap-2"
                                        >
                                            <Input
                                                value={ref.key}
                                                onChange={(e) =>
                                                    updateReferenceItem(
                                                        ref.id,
                                                        'key',
                                                        e.target.value
                                                    )
                                                }
                                                placeholder={t(
                                                    'finance.blocks.refKey',
                                                    'Key'
                                                )}
                                                size="sm"
                                                wrapperClassName="flex-1"
                                            />
                                            <Input
                                                value={ref.value}
                                                onChange={(e) =>
                                                    updateReferenceItem(
                                                        ref.id,
                                                        'value',
                                                        e.target.value
                                                    )
                                                }
                                                placeholder={t(
                                                    'finance.blocks.refValue',
                                                    'Value'
                                                )}
                                                size="sm"
                                                wrapperClassName="flex-1"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeReferenceItem(ref.id)
                                                }
                                                className="p-1 text-gray-400 hover:text-rose-600 rounded"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Add/Update Button */}
                        <div className="flex justify-end gap-2 pt-2">
                            {editingIndex !== null && (
                                <button
                                    type="button"
                                    onClick={handleCancelEdit}
                                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                    {t('common.cancel', 'Cancel')}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={handleAddOrUpdateBlock}
                                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors"
                            >
                                {editingIndex !== null ? (
                                    <>
                                        <Pencil className="w-4 h-4" />
                                        {t(
                                            'finance.blocks.updateBlock',
                                            'Update Block'
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <Plus className="w-4 h-4" />
                                        {t(
                                            'finance.blocks.addBlock',
                                            'Add Block'
                                        )}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default BlockFormModal
