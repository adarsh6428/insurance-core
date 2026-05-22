/**
 * ClaimRow
 * Table row component for the claims listing.
 */

import { Eye } from 'lucide-react'
import React from 'react'

import { formatCurrencyByCode } from '@/constants/currency'

import type { EnrichedClaim } from '../hooks/useMotorClaims'
import { ClaimStatusBadge } from './ClaimStatusBadge'
import { ClaimTypeTag } from './ClaimTypeTag'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimRowProps {
    claim: EnrichedClaim
    onView: (id: string) => void
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimRow: React.FC<ClaimRowProps> = ({ claim, onView }) => {
    const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

    return (
        <tr className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
            <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                {claim.claimNumber}
            </td>
            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                <div>{claim.policyNumber}</div>
                <div className="text-xs text-gray-400 dark:text-gray-500">
                    {claim.registrationNumber}
                </div>
            </td>
            <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                {claim.vehicleMakeModel}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
                <ClaimTypeTag type={claim.claimType} />
            </td>
            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {claim.lossType.replace(/_/g, ' ')}
            </td>
            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {claim.dateOfLoss}
            </td>
            <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 whitespace-nowrap text-right">
                {fmt(claim.claimAmount)}
            </td>
            <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 whitespace-nowrap text-right">
                {claim.approvedAmount > 0 ? fmt(claim.approvedAmount) : '—'}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
                <ClaimStatusBadge status={claim.claimStatus} size="sm" />
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
                <button
                    type="button"
                    onClick={() => onView(claim.claimId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg
                               bg-blue-50 hover:bg-blue-100 text-blue-700
                               dark:bg-blue-900/20 dark:hover:bg-blue-900/40 dark:text-blue-400
                               transition-colors"
                >
                    <Eye className="w-3.5 h-3.5" />
                    View
                </button>
            </td>
        </tr>
    )
}
