import { useQuery, useQueryClient } from "@tanstack/react-query";
import { currencyService } from "@/services/reinsurance";
import type { PaginatedResponse, RiCurrency } from "@/types/reinsurance";
import { useCallback, useMemo, useState } from "react";
import { queryKeys, CACHE_TIMES } from "@/lib/queryClient";

const EMPTY_DATA: PaginatedResponse<RiCurrency> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 0,
};

export const useCurrencies = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [editingCurrency, setEditingCurrency] = useState<RiCurrency | null>(
    null,
  );
  const [isAddingCurrency, setIsAddingCurrency] = useState(false);
  const [deletingCurrency, setDeletingCurrency] = useState<RiCurrency | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const { data = EMPTY_DATA, isLoading, refetch } = useQuery({
    queryKey: queryKeys.reinsurance.currencies.list({ page, pageSize, searchTerm }),
    queryFn: () => currencyService.list({ page, pageSize, searchTerm }),
    ...CACHE_TIMES.STATIC,
  });

  const totalPages = useMemo(
    () => Math.ceil(data.total / pageSize),
    [data.total, pageSize],
  );

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.reinsurance.currencies.all }),
    [queryClient],
  );

  const handleSaveCurrency = useCallback(
    async (currency: RiCurrency) => {
      await currencyService.update(currency.id, currency);
      invalidate();
    },
    [invalidate],
  );

  const handleCreateCurrency = useCallback(
    async (currency: Omit<RiCurrency, "id">) => {
      await currencyService.create(currency);
      setIsAddingCurrency(false);
      invalidate();
    },
    [invalidate],
  );

  const handleDeleteCurrency = useCallback(async () => {
    if (!deletingCurrency) return;
    setIsDeleting(true);
    try {
      await currencyService.delete(deletingCurrency.id);
      setDeletingCurrency(null);
      invalidate();
    } catch (error) {
      console.error("Failed to delete currency:", error);
    } finally {
      setIsDeleting(false);
    }
  }, [deletingCurrency, invalidate]);

  return {
    data,
    page,
    setPage,
    loadData: refetch,
    pageSize,
    isLoading,
    searchTerm,
    totalPages,
    isDeleting,
    setPageSize,
    setSearchTerm,
    editingCurrency,
    isAddingCurrency,
    deletingCurrency,
    setEditingCurrency,
    handleSaveCurrency,
    setDeletingCurrency,
    setIsAddingCurrency,
    handleCreateCurrency,
    handleDeleteCurrency,
  };
};
