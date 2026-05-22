import { useState, useCallback, useEffect } from 'react';
import { gitService } from '../services/knowledgeBotService';
import type { KnowledgeUnit, GitAnalytics, GitProcessingResult } from '../types';

export function useGitKnowledge() {
  const [pendingUnits, setPendingUnits] = useState<KnowledgeUnit[]>([]);
  const [staleUnits, setStaleUnits] = useState<KnowledgeUnit[]>([]);
  const [analytics, setAnalytics] = useState<GitAnalytics | null>(null);
  const [processingStatus, setProcessingStatus] = useState<GitProcessingResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>();
  const [activeTab, setActiveTab] = useState<'pending' | 'breaking' | 'stale' | 'approved'>('pending');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const fetchPendingReview = useCallback(async (categorycode?: string, page = 1, pagesize = 20) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await gitService.getPendingReview(categorycode, page, pagesize);
      setPendingUnits(result);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch pending reviews');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchStaleUnits = useCallback(async () => {
    try {
      const result = await gitService.getStaleUnits();
      setStaleUnits(result);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch stale units');
    }
  }, []);

  const fetchAnalytics = useCallback(async () => {
    try {
      const result = await gitService.getAnalytics();
      setAnalytics(result);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch analytics');
    }
  }, []);

  const fetchProcessingStatus = useCallback(async () => {
    try {
      const result = await gitService.getProcessingStatus();
      setProcessingStatus(result);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch processing status');
    }
  }, []);

  const approveUnit = useCallback(async (unitId: number) => {
    try {
      await gitService.approve(unitId);
      setPendingUnits(prev => prev.filter(u => u.id !== unitId));
      return true;
    } catch (err: any) {
      setError(err?.message || 'Failed to approve unit');
      return false;
    }
  }, []);

  const rejectUnit = useCallback(async (unitId: number, reason: string) => {
    try {
      await gitService.reject(unitId, reason);
      setPendingUnits(prev => prev.filter(u => u.id !== unitId));
      return true;
    } catch (err: any) {
      setError(err?.message || 'Failed to reject unit');
      return false;
    }
  }, []);

  const bulkApprove = useCallback(async (unitIds: number[]) => {
    try {
      await gitService.bulkApprove(unitIds);
      setPendingUnits(prev => prev.filter(u => !unitIds.includes(u.id)));
      setSelectedIds(new Set());
      return true;
    } catch (err: any) {
      setError(err?.message || 'Failed to bulk approve');
      return false;
    }
  }, []);

  const editAndApprove = useCallback(async (unitId: number, content: string, summary: string) => {
    try {
      await gitService.editAndApprove(unitId, content, summary);
      setPendingUnits(prev => prev.filter(u => u.id !== unitId));
      return true;
    } catch (err: any) {
      setError(err?.message || 'Failed to edit and approve');
      return false;
    }
  }, []);

  const toggleSelection = useCallback((id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback((filteredIds?: number[]) => {
    const ids = filteredIds ?? pendingUnits.map(u => u.id);
    setSelectedIds(new Set(ids));
  }, [pendingUnits]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchPendingReview(selectedCategory);
    fetchStaleUnits();
    fetchAnalytics();
  }, [selectedCategory, fetchPendingReview, fetchStaleUnits, fetchAnalytics]);

  // Derived data
  const breakingUnits = pendingUnits.filter(u =>
    u.tags?.some(t => t.includes('breaking')) || false
  );
  const breakingCount = breakingUnits.length;

  return {
    pendingUnits,
    breakingUnits,
    breakingCount,
    staleUnits,
    analytics,
    processingStatus,
    isLoading,
    error,
    selectedCategory,
    setSelectedCategory,
    activeTab,
    setActiveTab,
    selectedIds,
    toggleSelection,
    selectAll,
    clearSelection,
    fetchPendingReview,
    fetchStaleUnits,
    fetchAnalytics,
    fetchProcessingStatus,
    approveUnit,
    rejectUnit,
    bulkApprove,
    editAndApprove,
  };
}
