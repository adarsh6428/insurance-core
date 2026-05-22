import { SaveQuotPolTermCondition } from "@/services/termsAndConditionsService";
import type { TermsAndConditionsSubmitForm } from "@/types/TermsAndConditions.types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryClient";

export const useSaveTermsAndConditions = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TermsAndConditionsSubmitForm) => SaveQuotPolTermCondition(payload),
    onSuccess: () => {
      // Invalidate all terms and conditions queries to refetch fresh data
      queryClient.invalidateQueries({
        queryKey: queryKeys.termsAndConditions.all,
      });
    },
  });
};