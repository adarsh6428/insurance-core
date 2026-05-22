/**
 * useOptimisticMutation - Hook for optimistic UI updates
 *
 * Provides instant UI feedback by updating the cache before the server responds,
 * with automatic rollback on error.
 *
 * Features:
 * - Instant UI updates
 * - Automatic rollback on failure
 * - Type-safe mutations
 * - Integration with React Query
 */
import { useMutation, useQueryClient, QueryKey } from '@tanstack/react-query';
import { toastStack } from '@/components/ui/feedback';

export interface OptimisticMutationOptions<TData, TVariables, TContext> {
  /** Query key to update optimistically */
  queryKey: QueryKey;
  /** Mutation function */
  mutationFn: (variables: TVariables) => Promise<TData>;
  /** Function to optimistically update the cache */
  optimisticUpdate: (oldData: TData | undefined, variables: TVariables) => TData;
  /** Success message */
  successMessage?: string;
  /** Error message */
  errorMessage?: string;
  /** Callback on success */
  onSuccess?: (data: TData, variables: TVariables, context: TContext | undefined) => void;
  /** Callback on error */
  onError?: (error: Error, variables: TVariables, context: TContext | undefined) => void;
  /** Whether to invalidate query on success (default: true) */
  invalidateOnSuccess?: boolean;
}

export function useOptimisticMutation<
  TData = unknown,
  TVariables = unknown,
  TContext = { previousData: TData | undefined }
>({
  queryKey,
  mutationFn,
  optimisticUpdate,
  successMessage,
  errorMessage = 'Operation failed. Please try again.',
  onSuccess,
  onError,
  invalidateOnSuccess = true,
}: OptimisticMutationOptions<TData, TVariables, TContext>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,

    // Before mutation: optimistically update cache
    onMutate: async (variables: TVariables) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey });

      // Snapshot the previous value
      const previousData = queryClient.getQueryData<TData>(queryKey);

      // Optimistically update to the new value
      queryClient.setQueryData<TData>(queryKey, (oldData) =>
        optimisticUpdate(oldData, variables)
      );

      // Return context with snapshot for rollback
      return { previousData } as TContext;
    },

    // On error: rollback to previous value
    onError: (error: Error, variables: TVariables, context) => {
      const ctx = context as { previousData: TData | undefined } | undefined;
      if (ctx?.previousData !== undefined) {
        queryClient.setQueryData(queryKey, ctx.previousData);
      }

      toastStack.error(errorMessage);
      onError?.(error, variables, context);
    },

    // On success: show message and optionally invalidate
    onSuccess: (data: TData, variables: TVariables, context) => {
      if (successMessage) {
        toastStack.success(successMessage);
      }

      onSuccess?.(data, variables, context);
    },

    // Always refetch after error or success to ensure consistency
    onSettled: () => {
      if (invalidateOnSuccess) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

/**
 * Helper for optimistic list mutations
 */
export function createOptimisticListUpdate<T extends { id: string | number }>() {
  return {
    /** Add item to list */
    add: (oldData: T[] | undefined, newItem: T): T[] => {
      return oldData ? [...oldData, newItem] : [newItem];
    },

    /** Update item in list */
    update: (oldData: T[] | undefined, updatedItem: Partial<T> & { id: T['id'] }): T[] => {
      if (!oldData) return [];
      return oldData.map((item) =>
        item.id === updatedItem.id ? { ...item, ...updatedItem } : item
      );
    },

    /** Remove item from list */
    remove: (oldData: T[] | undefined, id: T['id']): T[] => {
      if (!oldData) return [];
      return oldData.filter((item) => item.id !== id);
    },

    /** Toggle selection in list */
    toggleSelect: (
      oldData: T[] | undefined,
      id: T['id'],
      selectKey: keyof T = 'selected' as keyof T
    ): T[] => {
      if (!oldData) return [];
      return oldData.map((item) =>
        item.id === id
          ? { ...item, [selectKey]: !item[selectKey] }
          : item
      );
    },
  };
}

/**
 * Helper for optimistic detail mutations
 */
export function createOptimisticDetailUpdate<T>() {
  return {
    /** Merge updates into detail */
    merge: (oldData: T | undefined, updates: Partial<T>): T => {
      if (!oldData) return updates as T;
      return { ...oldData, ...updates };
    },

    /** Set specific field */
    setField: <K extends keyof T>(
      oldData: T | undefined,
      field: K,
      value: T[K]
    ): T => {
      if (!oldData) return { [field]: value } as T;
      return { ...oldData, [field]: value };
    },
  };
}

export default useOptimisticMutation;
