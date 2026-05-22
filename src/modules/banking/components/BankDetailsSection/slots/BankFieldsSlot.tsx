/**
 * BankFieldsSlot - Default bank fields (IFSC, Bank Name, Branch, Account, MICR)
 *
 * This is the PRIMARY slot that clients will override.
 * KIWI example: Only show bankname + accountnumber
 * HDFC example: Show all fields + extra validation
 */
import React from 'react'

import { Input } from '@/components/ui/form-inputs'
import { type BankFieldsSlotProps } from '@/lib/registry'

export const BankFieldsSlot: React.FC<BankFieldsSlotProps> = ({
    bank,
    onUpdate,
    errors,
}) => {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Input
                label="IFSC Code"
                required
                value={bank.ifsccode}
                onChange={(e) =>
                    onUpdate(bank.id, 'ifsccode', e.target.value.toUpperCase())
                }
                placeholder="e.g., SBIN0001234"
                inputClassName="font-mono uppercase"
                maxLength={11}
                error={errors?.ifsccode}
                size="sm"
            />

            <Input
                label="Bank Name"
                value={bank.bankname}
                onChange={(e) => onUpdate(bank.id, 'bankname', e.target.value)}
                placeholder="Enter bank name"
                size="sm"
            />

            <Input
                label="Branch Name"
                value={bank.branchname}
                onChange={(e) =>
                    onUpdate(bank.id, 'branchname', e.target.value)
                }
                placeholder="Enter branch name"
                size="sm"
            />

            <Input
                label="Account Number"
                required
                value={bank.accountnumber}
                onChange={(e) =>
                    onUpdate(bank.id, 'accountnumber', e.target.value)
                }
                placeholder="Bank account number"
                inputClassName="font-mono"
                error={errors?.accountnumber}
                size="sm"
            />

            <Input
                label="MICR Number"
                value={bank.micrno}
                onChange={(e) => onUpdate(bank.id, 'micrno', e.target.value)}
                placeholder="Enter MICR number"
                inputClassName="font-mono"
                maxLength={9}
                size="sm"
            />
        </div>
    )
}

export default BankFieldsSlot
