import { useQuery } from "@tanstack/react-query";
import { ratingAuthorityService, ratingMasterService } from "@/services/reinsurance";
import type { RatingMasterItem } from "@/services/reinsurance/mockService";
import type { PaginatedResponse, RatingAuthority } from "@/types/reinsurance";
import { useCallback, useMemo, useState } from "react";
import { queryKeys, CACHE_TIMES } from "@/lib/queryClient";

const EMPTY_DATA: PaginatedResponse<RatingAuthority> = {
  data: [],
  total: 0,
  page: 1,
  pageSize: 25,
  totalPages: 0,
};

/**
 * Hook for managing Rating Agency list with pagination, search, and expanded row state
 */
export const useRatingAgencyList = () => {
  // List state
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Expanded row state
  const [expandedAgency, setExpandedAgency] = useState<string | null>(null);
  const [expandedAgencyName, setExpandedAgencyName] = useState<string>("");
  const [agencyRatings, setAgencyRatings] = useState<RatingMasterItem[]>([]);
  const [isLoadingRatings, setIsLoadingRatings] = useState(false);

  // Load agencies list via useQuery
  const { data = EMPTY_DATA, isLoading, refetch } = useQuery({
    queryKey: queryKeys.reinsurance.ratingAgencies.list({ page, pageSize, searchTerm }),
    queryFn: () => ratingAuthorityService.list({ page, pageSize, searchTerm }),
    ...CACHE_TIMES.STATIC,
  });

  const totalPages = useMemo(
    () => Math.ceil(data.total / pageSize),
    [data.total, pageSize]
  );

  // Load ratings when agency is expanded (kept as manual fetch — user-triggered, ephemeral UI state)
  const loadAgencyRatings = useCallback(async (agencyCode: string) => {
    setIsLoadingRatings(true);
    try {
      const ratings = await ratingMasterService.getByAgency(agencyCode);
      setAgencyRatings(ratings);
    } catch (error) {
      console.error("Failed to load ratings:", error);
      setAgencyRatings([]);
    } finally {
      setIsLoadingRatings(false);
    }
  }, []);

  // Toggle expanded row
  const toggleExpand = useCallback(
    (agencyCode: string, agencyName: string) => {
      if (expandedAgency === agencyCode) {
        setExpandedAgency(null);
        setExpandedAgencyName("");
        setAgencyRatings([]);
      } else {
        setExpandedAgency(agencyCode);
        setExpandedAgencyName(agencyName);
        loadAgencyRatings(agencyCode);
      }
    },
    [expandedAgency, loadAgencyRatings]
  );

  // Collapse expanded agency (useful when deleting)
  const collapseExpanded = useCallback(() => {
    setExpandedAgency(null);
    setExpandedAgencyName("");
    setAgencyRatings([]);
  }, []);

  return {
    // List state
    data,
    page,
    setPage,
    pageSize,
    setPageSize,
    isLoading,
    searchTerm,
    setSearchTerm,
    totalPages,
    loadData: refetch,

    // Expanded row state
    expandedAgency,
    expandedAgencyName,
    agencyRatings,
    isLoadingRatings,
    toggleExpand,
    collapseExpanded,
    loadAgencyRatings,
  };
};
