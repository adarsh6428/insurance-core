import { useQuery } from '@tanstack/react-query'
import {
    getProposalInfoFull,
    parseProposalInfoFull,
} from '@/services/applicationService'
import type { ParsedQuotationInfo } from '@/services/applicationService'
import { queryKeys } from '@/lib/queryClient'

interface UseProposalDetailParams {
    /** Proposal ID to fetch (MOTO/proposal-level items) */
    proposalId: string | null
    /** Workflow request ID (for UW workspace filtering) */
    wfrequestid?: number
}

/**
 * Hook to fetch and parse proposal details with caching.
 * Used by ApplicationDetail for MOTO LOB items that operate at proposal level.
 * Returns ParsedQuotationInfo — same shape as useQuotationDetail — for transparent use.
 */
export const useProposalDetail = (params: UseProposalDetailParams) => {
    const { proposalId, wfrequestid } = params

    return useQuery({
        queryKey: wfrequestid
            ? [...queryKeys.proposals.detail(proposalId || ''), wfrequestid]
            : queryKeys.proposals.detail(proposalId || ''),
        queryFn: async (): Promise<ParsedQuotationInfo> => {
            if (!proposalId) throw new Error('Proposal ID required')

            const response = await getProposalInfoFull({
                proposalId,
                ...(wfrequestid && { filterparam: { wfrequestid } }),
            })
            return parseProposalInfoFull(response)
        },
        enabled: !!proposalId,
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 15 * 60 * 1000, // 15 minutes
    })
}
