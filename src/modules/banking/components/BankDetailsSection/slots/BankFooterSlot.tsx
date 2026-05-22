/**
 * BankFooterSlot - Default footer with penny drop verification
 * Can be overridden by clients via registry
 */
import React from 'react'

import { type BankFooterSlotProps } from '@/lib/registry'

export const BankFooterSlot: React.FC<BankFooterSlotProps> = ({
    bank,
    onVerify,
    isVerifying,
}) => {
    const isVerified = bank.pennydropstatus === 'VRFD'

    return (
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between">
                <h5 className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Penny Drop Verification
                </h5>
                {isVerified ? (
                    <span className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 rounded-full">
                        ✓ Verified
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={onVerify}
                        disabled={
                            isVerifying || !bank.accountnumber || !bank.ifsccode
                        }
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed rounded-lg transition-colors"
                    >
                        {isVerifying ? 'Verifying...' : 'Verify Account'}
                    </button>
                )}
            </div>
        </div>
    )
}

export default BankFooterSlot
