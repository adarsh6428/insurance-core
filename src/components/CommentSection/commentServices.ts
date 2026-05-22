import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/utils/apiClient";
import type { IGetCommentsResponse, ISaveCommentPayload, ISaveCommentResponse, CommentFilterParam } from "@/types";
import { toast } from "@/utils/toast";
import { queryKeys } from "@/lib/queryClient";
import { API_ENDPOINTS } from "@/constants/api";

/**
 * Save activity comment via PushActivityComment API
 * Can be used directly (without React hooks) for imperative calls
 */
export const saveActivityComment = async (payload: ISaveCommentPayload): Promise<ISaveCommentResponse> => {
  const response = await apiClient.post(API_ENDPOINTS.COMMENTS.PUSH_ACTIVITY, payload);
  return response.data;
};

export const useSaveComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveActivityComment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments.all });
      toast.success("Comment saved successfully.");
    },
    onError: () => {
      toast.error("Failed to save comment. Please try again.");
    },
  });
};

/**
 * Hook to fetch comments by dynamic filter parameters
 * @param filterParam - Dynamic filter params (e.g., { quotationid: "QT001", proposalid: "PP001" })
 */
export const useGetComments = (filterParam: CommentFilterParam) => {
  // Check if at least one filter value is provided
  const hasValidFilter = Object.values(filterParam).some(val => !!val);

  return useQuery({
    queryKey: [...queryKeys.comments.all, filterParam],
    queryFn: async () => {
      const payload = { filterparam: filterParam };
      return (await apiClient.post<IGetCommentsResponse>(
        API_ENDPOINTS.COMMENTS.PULL_BY_FILTER,
        payload
      )).data?.response;
    },
    enabled: hasValidFilter,
  });
};