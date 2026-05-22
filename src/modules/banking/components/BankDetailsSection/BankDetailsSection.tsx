/**
 * BankDetailsSection - Core component with slot-based architecture
 *
 * This component uses the registry to resolve its internal slots:
 * - BankHeaderSlot: Header with primary badge and actions
 * - BankFieldsSlot: Form fields (IFSC, bank name, account, etc.)
 * - BankFooterSlot: Penny drop verification
 *
 * Clients can override:
 * 1. The entire BankDetailsSection (full replacement)
 * 2. Individual slots (partial customization)
 *
 * Example - KIWI only wants bankname + accountnumber:
 *   registry.register('BankFieldsSlot', KiwiBankFieldsSlot);
 *
 * Example - HDFC wants completely different layout:
 *   registry.register('BankDetailsSection', HDFCBankDetailsSection);
 */
import React, { useState, useCallback } from 'react'

import {
    useComponent,
    registry,
    type BankDetailsSectionProps,
    type BankDetailFormItem,
} from '@/lib/registry'

import { BankFieldsSlot } from './slots/BankFieldsSlot'
import { BankFooterSlot } from './slots/BankFooterSlot'
import { BankHeaderSlot } from './slots/BankHeaderSlot'

// Register default slots
registry.registerDefault('BankHeaderSlot', BankHeaderSlot)
registry.registerDefault('BankFieldsSlot', BankFieldsSlot)
registry.registerDefault('BankFooterSlot', BankFooterSlot)

/**
 * Helper to create empty bank detail
 */
export const createEmptyBankDetail = (
    isPrimary = false
): BankDetailFormItem => ({
    id: `bank_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    accountnumber: '',
    ifsccode: '',
    micrno: '',
    branchname: '',
    bankname: '',
    isprimary: isPrimary,
    pennydropstatus: '',
    pennydropdate: '',
})

/**
 * Main BankDetailsSection component
 */
export const BankDetailsSection: React.FC<BankDetailsSectionProps> = ({
    bankDetails,
    onAddBank,
    onRemoveBank,
    onUpdateBank,
    onSetPrimaryBank,
    errors,
}) => {
    // Get slot components from registry (may be overridden by client)
    const HeaderSlot = useComponent('BankHeaderSlot', BankHeaderSlot)
    const FieldsSlot = useComponent('BankFieldsSlot', BankFieldsSlot)
    const FooterSlot = useComponent('BankFooterSlot', BankFooterSlot)

    // Local state for verification
    const [verifyingId, setVerifyingId] = useState<string | null>(null)

    // Handle penny drop verification
    const handleVerify = useCallback(
        async (bankId: string) => {
            setVerifyingId(bankId)
            // Simulate API call - in real app, this would call penny drop API
            await new Promise((resolve) => setTimeout(resolve, 1500))
            onUpdateBank(bankId, 'pennydropstatus', 'VRFD')
            onUpdateBank(
                bankId,
                'pennydropdate',
                new Date().toISOString().split('T')[0]
            )
            setVerifyingId(null)
        },
        [onUpdateBank]
    )

    return (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
            {/* Section Header */}
            <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    🏦 Bank Accounts
                </h4>
                <button
                    type="button"
                    onClick={onAddBank}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/30 rounded-lg transition-colors"
                >
                    + Add Bank
                </button>
            </div>

            {/* General error */}
            {errors?.bankdetails && (
                <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">
                    {errors.bankdetails}
                </p>
            )}

            {/* Bank Cards */}
            <div className="space-y-4">
                {bankDetails.map((bank, index) => (
                    <div
                        key={bank.id}
                        className={`relative p-4 rounded-lg border transition-all ${
                            bank.isprimary
                                ? 'border-primary-300 dark:border-primary-600 bg-primary-50/30 dark:bg-primary-900/10'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-800/30'
                        }`}
                    >
                        {/* Header Slot */}
                        <HeaderSlot
                            bank={bank}
                            index={index}
                            isOnlyBank={bankDetails.length === 1}
                            onRemove={onRemoveBank}
                            onSetPrimary={onSetPrimaryBank}
                        />

                        {/* Fields Slot - This is what KIWI will override */}
                        <FieldsSlot
                            bank={bank}
                            onUpdate={onUpdateBank}
                            errors={bank.isprimary ? errors : undefined}
                        />

                        {/* Footer Slot */}
                        <FooterSlot
                            bank={bank}
                            onVerify={() => handleVerify(bank.id)}
                            isVerifying={verifyingId === bank.id}
                        />
                    </div>
                ))}
            </div>
        </div>
    )
}

// Register this component as default
registry.registerDefault('BankDetailsSection', BankDetailsSection)

export default BankDetailsSection
