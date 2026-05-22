import { useQuery } from "@tanstack/react-query";
import { getAllProposal } from "@/services/stpRules";
import { queryKeys } from "@/lib/queryClient";
import type { StpRulesRequest } from "@/types/stpRules.types";

/**
 * Hook to fetch STP rules for a quotation with caching
 */
export const useStpRules = (params: StpRulesRequest) => {
    return useQuery({
        queryKey: queryKeys.stpRules.list(params),
        queryFn: () => getAllProposal(params),
        enabled: !!params.quotationid,
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 15 * 60 * 1000, // 15 minutes
    });
};
