/**
 * ReceiptMappingModal - Modal wrapper for receipt mapping
 *
 * This is a thin wrapper around ReceiptMappingSection for "Later Mapping" flow
 * from the receipts listing page. The actual mapping logic is in ReceiptMappingSection.
 *
 * Multi-purpose selection is controlled by ReceiptConfig:
 * - AllowMultiplePurposesForOrphanReceipt: For orphan receipts (isorphan=true)
 * - AllowMultiplePurposesForNonOrphanReceipt: For non-orphan receipts (isorphan=false)
 */
import { GitBranch, X } from 'lucide-react'
import React from 'react'

import { Modal } from '@/components/ui/Modal'
import { formatCurrency } from '@/constants/currency'
import { getTodayApiFormat } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { useConfigSettings } from '@/services/configService'
import type {
    Receipt,
    ReceiptMappingEntry,
    MapReceiptReferencesRequest,
    SelectedMappingEntry,
} from '@/types/receipt.types'
import { toast } from '@/utils/toast'
import { mapReceiptToReferences } from '@modules/banking/services/receiptService'

import { ReceiptMappingSection } from './ReceiptMapping'

/** Minimal receipt fields needed for mapping - supports draft receipts */
type ReceiptForMapping = Pick<
    Receipt,
    | 'receiptid'
    | 'receivedamount'
    | 'balanceamount'
    | 'currencycode'
    | 'effectivedate'
> & {
    payerdetails?: Receipt['payerdetails']
    /** Whether this is an orphan receipt (not mapped to any reference) */
    isorphan?: boolean
    /** Payment instrument type */
    instrument?: string
}

interface ReceiptMappingModalProps {
    isOpen: boolean
    onClose: () => void
    receipt: ReceiptForMapping
    /** Callback after successful save (for listing refresh) */
    onSuccess?: () => void
    /** Callback to handle mappings directly (for draft mode in SaveReceipt) */
    onSave?: (mappings: ReceiptMappingEntry[]) => Promise<void>
}

export const ReceiptMappingModal: React.FC<ReceiptMappingModalProps> = ({
    isOpen,
    onClose,
    receipt,
    onSuccess,
    onSave,
}) => {
    const { t } = useTranslation()

    // Fetch receipt config for multiple purposes setting
    const { data: receiptConfig } = useConfigSettings('ReceiptConfig')

    // Determine if this is a draft receipt (being created) or existing receipt (later mapping)
    const isDraft = receipt.receiptid === 'DRAFT'

    // Determine if multiple purposes are allowed based on receipt's orphan status
    const allowMultiplePurposes = React.useMemo(() => {
        if (!receiptConfig) return false

        const isOrphan = receipt.isorphan ?? true // Default to orphan for safety

        if (isOrphan) {
            const value = receiptConfig.getValue(
                'AllowMultiplePurposesForOrphanReceipt'
            )
            return value?.toLowerCase() === 'true'
        } else {
            const value = receiptConfig.getValue(
                'AllowMultiplePurposesForNonOrphanReceipt'
            )
            return value?.toLowerCase() === 'true'
        }
    }, [receiptConfig, receipt.isorphan])

    // Handle save - either direct callback (draft) or API call (existing receipt)
    const handleSave = async (
        mappings: SelectedMappingEntry[]
    ): Promise<void> => {
        // Transform to ReceiptMappingEntry format
        const mappedReceipts: ReceiptMappingEntry[] = mappings.map((m) => ({
            referenceid:
                typeof m.referenceid === 'string'
                    ? { referenceid: m.referenceid }
                    : m.referenceid,
            customerdetails: {
                customerid:
                    m.customerdetails?.customerid ||
                    receipt.payerdetails?.payerid ||
                    '',
            },
            amount: m.amount,
            purpose: m.purpose,
        }))

        // Draft mode - pass mappings back to parent
        if (onSave) {
            await onSave(mappedReceipts)
            onClose()
            return
        }

        // Later mapping mode - call API directly
        const request: MapReceiptReferencesRequest = {
            receiptid: receipt.receiptid,
            effectivedate: getTodayApiFormat(),
            receipts: mappedReceipts,
        }

        const success = await mapReceiptToReferences(request)
        if (success) {
            toast.success(
                t('receipts.mappingSuccess', 'Receipt mapped successfully')
            )
            onSuccess?.()
            onClose()
        } else {
            throw new Error('Mapping failed')
        }
    }

    // Custom header matching LimitFormModal/BlockFormModal style
    const customHeader = (
        <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-primary-500 to-primary-600">
            {/* Decorative blur orb */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                        <GitBranch className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h4 className="font-display text-base font-semibold text-white">
                            {t('receipts.mapReceipt', 'Map Receipt')}
                        </h4>
                        <p className="text-xs text-white/80 font-body">
                            {isDraft
                                ? t('receipts.draftReceipt', 'Draft Receipt')
                                : receipt.receiptid}{' '}
                            •{' '}
                            {formatCurrency(
                                receipt.receivedamount || 0,
                                true,
                                2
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

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="full"
            customHeader={customHeader}
            showCloseButton={false}
        >
            <div className="py-2">
                <ReceiptMappingSection
                    mode="modal"
                    payerId={receipt.payerdetails?.payerid || null}
                    payerType={receipt.payerdetails?.payertype || ''}
                    availableAmount={
                        receipt.balanceamount || receipt.receivedamount || 0
                    }
                    isMandatory={false}
                    currencyCode={receipt.currencycode}
                    allowMultiplePurposes={allowMultiplePurposes}
                    instrument={receipt.instrument}
                    onSave={handleSave}
                    onCancel={onClose}
                />
            </div>
        </Modal>
    )
}

export default ReceiptMappingModal
