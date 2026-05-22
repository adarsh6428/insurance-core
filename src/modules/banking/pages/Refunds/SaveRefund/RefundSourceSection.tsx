/**
 * RefundSourceSection - Source selection with inline reference fields
 * Uses InlineSelectionField for consistent selection UX
 */
import React from 'react'
import { useController, useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    RefreshCcw,
    FileText,
    Receipt,
    Wallet,
    Landmark,
    CreditCard,
    Loader2,
    CheckCircle2,
    type LucideIcon,
} from 'lucide-react'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import { RHFTextInput, RHFDropdown } from '@/components/ui/form-inputs/rhf'
import { InlineSelectionField } from '@/modules/banking/components/shared'
import { REFUND_SOURCE_COLORS } from './constants'
import type { RefundFormData } from './schemas/refund.schema'
import type { RefundSourceConfig } from './types'
import type { KeywordOption } from '@/services/masterKeywordService'

// Icon mapping for refund sources
const REFUND_SOURCE_ICONS: Record<string, LucideIcon> = {
    RCPT: Receipt,
    CD: CreditCard,
    BG: Landmark,
    CL: CreditCard,
}

interface ReceiptOption {
    receiptid: string
    totalBalance: number
}

interface RefundSourceSectionProps {
    refundSources: KeywordOption[]
    selectedSource?: RefundSourceConfig & { icon: React.ElementType }
    isFieldDisabled?: (field: keyof RefundFormData) => boolean
    onReferenceBlur?: () => void
    isLoadingSourceDetails?: boolean
    receiptAllocationMethod?: string
    cdReceipts?: ReceiptOption[]
}

export const RefundSourceSection: React.FC<RefundSourceSectionProps> = ({
    refundSources,
    selectedSource,
    isFieldDisabled = () => false,
    onReferenceBlur,
    isLoadingSourceDetails = false,
    receiptAllocationMethod,
    cdReceipts = [],
}) => {
    const { t } = useTranslation()
    const { watch } = useFormContext<RefundFormData>()

    // Bridge InlineSelectionField to RHF via useController
    const {
        field: sourceField,
        fieldState: { error: sourceError },
    } = useController<RefundFormData, 'refundsource'>({ name: 'refundsource' })

    const refundsource = watch('refundsource')

    // Helper to get right icon based on loading/disabled state
    const getRightIcon = (
        field:
            | 'receiptid'
            | 'cashdepositaccountno'
            | 'bankguaranteeaccountno'
            | 'creditlineaccountno'
    ) => {
        const currentValue = watch(field)
        if (isLoadingSourceDetails) {
            return <Loader2 className="animate-spin text-primary-500" />
        }
        if (isFieldDisabled(field) && currentValue) {
            return <CheckCircle2 className="text-emerald-500" />
        }
        return undefined
    }

    return (
        <TrackedFormSection
            sectionId="refund-source"
            icon={<RefreshCcw />}
            title={t(
                'refunds.refundSourceAndReference',
                'Refund Source & Reference'
            )}
            subtitle={t(
                'refunds.refundSourceAndReferenceDesc',
                'Select source and enter reference details'
            )}
            theme="primary"
            className="animate-fade-in"
        >
            <InlineSelectionField
                name="refundsource"
                required
                value={sourceField.value}
                onChange={(value) => {
                    if (!isFieldDisabled('refundsource')) {
                        sourceField.onChange(value)
                    }
                }}
                options={refundSources}
                icons={REFUND_SOURCE_ICONS}
                colors={REFUND_SOURCE_COLORS}
                error={sourceError?.message}
                selectedDescription={selectedSource?.description}
                gridCols={3}
                disabled={isFieldDisabled('refundsource')}
            >
                {/* Inline Reference Fields */}
                <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t('refunds.enterReference', 'Enter Reference Details')}
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {refundsource === 'RCPT' && (
                        <div onBlur={onReferenceBlur}>
                            <RHFTextInput
                                name="receiptid"
                                label={t('refunds.receiptId', 'Receipt ID')}
                                required
                                placeholder={t(
                                    'refunds.receiptIdPlaceholder',
                                    'e.g., REC000000000873'
                                )}
                                startAdornment={<Receipt className="w-4 h-4" />}
                                endAdornment={getRightIcon('receiptid')}
                                disabled={isFieldDisabled('receiptid')}
                            />
                        </div>
                    )}

                    {refundsource === 'CD' && (
                        <>
                            <div onBlur={onReferenceBlur}>
                                <RHFTextInput
                                    name="cashdepositaccountno"
                                    label={t(
                                        'refunds.cdAccountNo',
                                        'CD Account No'
                                    )}
                                    required
                                    placeholder={t(
                                        'refunds.cdAccountNoPlaceholder',
                                        'e.g., ACD000000000026'
                                    )}
                                    startAdornment={
                                        <Wallet className="w-4 h-4" />
                                    }
                                    endAdornment={getRightIcon(
                                        'cashdepositaccountno'
                                    )}
                                    disabled={isFieldDisabled(
                                        'cashdepositaccountno'
                                    )}
                                />
                            </div>
                            {receiptAllocationMethod === 'RECEIPT' &&
                                cdReceipts.length > 0 && (
                                    <RHFDropdown
                                        name="cdreceiptid"
                                        label={t(
                                            'refunds.cdReceiptId',
                                            'Receipt ID'
                                        )}
                                        options={cdReceipts.map((r) => ({
                                            value: r.receiptid,
                                            label: `${r.receiptid} (Bal: ${r.totalBalance})`,
                                        }))}
                                        placeholder={t(
                                            'refunds.selectReceipt',
                                            'Select receipt...'
                                        )}
                                    />
                                )}
                        </>
                    )}

                    {refundsource === 'BG' && (
                        <div onBlur={onReferenceBlur}>
                            <RHFTextInput
                                name="bankguaranteeaccountno"
                                label={t(
                                    'refunds.bgAccountNo',
                                    'BG Account No'
                                )}
                                required
                                placeholder={t(
                                    'refunds.bgAccountNoPlaceholder',
                                    'e.g., BG000000000123'
                                )}
                                startAdornment={
                                    <Landmark className="w-4 h-4" />
                                }
                                endAdornment={getRightIcon(
                                    'bankguaranteeaccountno'
                                )}
                                disabled={isFieldDisabled(
                                    'bankguaranteeaccountno'
                                )}
                            />
                        </div>
                    )}

                    {refundsource === 'CL' && (
                        <div onBlur={onReferenceBlur}>
                            <RHFTextInput
                                name="creditlineaccountno"
                                label={t(
                                    'refunds.clAccountNo',
                                    'CL Account No'
                                )}
                                required
                                placeholder={t(
                                    'refunds.clAccountNoPlaceholder',
                                    'e.g., CL000000000045'
                                )}
                                startAdornment={
                                    <CreditCard className="w-4 h-4" />
                                }
                                endAdornment={getRightIcon(
                                    'creditlineaccountno'
                                )}
                                disabled={isFieldDisabled(
                                    'creditlineaccountno'
                                )}
                            />
                        </div>
                    )}
                </div>
            </InlineSelectionField>
        </TrackedFormSection>
    )
}

export default RefundSourceSection
