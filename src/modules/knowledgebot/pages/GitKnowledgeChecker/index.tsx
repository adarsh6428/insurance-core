/**
 * Git Knowledge Checker Page
 *
 * Review, approve, or reject AI-generated knowledge units from git commits.
 * Category owners see DRAFT units for their subscribed categories.
 *
 * Tabs: Pending | Breaking | Stale | Analytics
 */
import React, { useState, useMemo, useCallback } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import {
  GitCommit,
  CheckCircle2,
  AlertTriangle,
  Clock,
  BarChart3,
  Filter,
  Search,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorBoundary, PageHeader, type SystemStatus } from '@/modules/knowledgebot/components';
import { useGitKnowledge } from '../../hooks/useGitKnowledge';
import { GitKnowledgeCard } from './GitKnowledgeCard';
import { BreakingChangeBanner } from './BreakingChangeBanner';
import { StaleKnowledgePanel } from './StaleKnowledgePanel';
import { GitAnalyticsDashboard } from './GitAnalyticsDashboard';
import { toast } from '@/utils/toast';

type Tab = 'pending' | 'breaking' | 'stale' | 'analytics';

const GitKnowledgeCheckerContent: React.FC = () => {
  const { t } = useTranslation();
  const {
    pendingUnits,
    breakingUnits,
    breakingCount,
    staleUnits,
    analytics,
    isLoading,
    error,
    selectedCategory,
    setSelectedCategory,
    selectedIds,
    toggleSelection,
    selectAll,
    clearSelection,
    fetchStaleUnits,
    fetchAnalytics,
    approveUnit,
    rejectUnit,
    bulkApprove,
    editAndApprove,
  } = useGitKnowledge();

  const [searchTerm, setSearchTerm] = useState('');
  const [currentTab, setCurrentTab] = useState<Tab>('pending');

  const tabConfig: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'pending', label: t('knowledgehub.gitChecker.tabs.pending', 'Pending'), icon: <GitCommit size={14} /> },
    { key: 'breaking', label: t('knowledgehub.gitChecker.tabs.breaking', 'Breaking'), icon: <AlertTriangle size={14} /> },
    { key: 'stale', label: t('knowledgehub.gitChecker.tabs.stale', 'Stale'), icon: <Clock size={14} /> },
    { key: 'analytics', label: t('knowledgehub.gitChecker.tabs.analytics', 'Analytics'), icon: <BarChart3 size={14} /> },
  ];

  const handleTabChange = useCallback((tab: Tab) => {
    setCurrentTab(tab);
    if (tab === 'stale') fetchStaleUnits();
    if (tab === 'analytics') fetchAnalytics();
  }, [fetchStaleUnits, fetchAnalytics]);

  const handleApprove = useCallback(async (id: number) => {
    const ok = await approveUnit(id);
    if (ok) toast.success(t('knowledgehub.gitChecker.card.approve', 'Knowledge unit approved'));
  }, [approveUnit, t]);

  const handleReject = useCallback(async (id: number, reason: string) => {
    const ok = await rejectUnit(id, reason);
    if (ok) toast.success(t('knowledgehub.gitChecker.card.reject', 'Knowledge unit rejected'));
  }, [rejectUnit, t]);

  const handleEditApprove = useCallback(async (id: number, content: string, summary: string) => {
    const ok = await editAndApprove(id, content, summary);
    if (ok) toast.success(t('knowledgehub.gitChecker.card.editApprove', 'Knowledge unit edited and approved'));
  }, [editAndApprove, t]);

  const handleBulkApprove = useCallback(async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    const ok = await bulkApprove(ids);
    if (ok) toast.success(`${ids.length} units approved`);
  }, [selectedIds, bulkApprove]);

  // Filter units by search term
  const filteredPending = useMemo(() => {
    if (!searchTerm) return pendingUnits;
    const term = searchTerm.toLowerCase();
    return pendingUnits.filter(u =>
      u.title.toLowerCase().includes(term) ||
      u.summary.toLowerCase().includes(term) ||
      u.categorycode?.toLowerCase().includes(term)
    );
  }, [pendingUnits, searchTerm]);

  // Get unique categories from pending units
  const categories = useMemo(() => {
    const cats = new Set<string>();
    pendingUnits.forEach(u => { if (u.categorycode) cats.add(u.categorycode); });
    return Array.from(cats).sort();
  }, [pendingUnits]);

  // Tab counts
  const tabCounts: Record<Tab, number> = {
    pending: filteredPending.length,
    breaking: breakingCount,
    stale: staleUnits.length,
    analytics: 0,
  };

  const systemStatus: SystemStatus = error ? 'unhealthy' : isLoading ? 'loading' : 'healthy';
  const statusLabel = error ? 'Error' : isLoading ? 'Loading...' : 'Healthy';

  return (
    <div className="space-y-4">
      {/* Header */}
      <PageHeader
        title={t('knowledgehub.gitChecker.title', 'Git Knowledge Checker')}
        subtitle={t('knowledgehub.gitChecker.subtitle', 'Review AI-generated knowledge from git commits')}
        status={{ type: systemStatus, label: statusLabel }}
        icon={<GitCommit size={20} />}
      />

      {/* Breaking Change Banner */}
      <BreakingChangeBanner
        count={breakingCount}
        onNavigate={() => handleTabChange('breaking')}
      />

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3" role="search" aria-label={t('knowledgehub.gitChecker.filters.searchPlaceholder', 'Search knowledge units')}>
        {/* Category filter */}
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-gray-400 dark:text-slate-500" aria-hidden="true" />
          <label htmlFor="git-category-filter" className="sr-only">{t('knowledgehub.gitChecker.filters.allCategories', 'Category filter')}</label>
          <select
            id="git-category-filter"
            value={selectedCategory || ''}
            onChange={e => setSelectedCategory(e.target.value || undefined)}
            className="text-sm border border-gray-300 dark:border-slate-600 rounded-md px-2 py-1.5 focus:ring-1 focus:ring-blue-500 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="">{t('knowledgehub.gitChecker.filters.allCategories', 'All Categories')}</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" aria-hidden="true" />
          <label htmlFor="git-search-input" className="sr-only">{t('knowledgehub.gitChecker.filters.searchPlaceholder', 'Search knowledge units')}</label>
          <input
            id="git-search-input"
            type="text"
            placeholder={t('knowledgehub.gitChecker.filters.searchPlaceholder', 'Search knowledge units...')}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full text-sm border border-gray-300 dark:border-slate-600 rounded-md pl-7 pr-2 py-1.5 focus:ring-1 focus:ring-blue-500 dark:bg-slate-800 dark:text-slate-200 dark:placeholder-slate-500"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-slate-700" role="tablist" aria-label={t('knowledgehub.gitChecker.title', 'Git Knowledge Checker tabs')}>
        {tabConfig.map(tab => (
          <button
            key={tab.key}
            role="tab"
            aria-selected={currentTab === tab.key}
            aria-controls={`tabpanel-${tab.key}`}
            id={`tab-${tab.key}`}
            onClick={() => handleTabChange(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              currentTab === tab.key
                ? 'border-blue-500 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-slate-400 dark:hover:text-slate-300 dark:hover:border-slate-600'
            }`}
          >
            <span aria-hidden="true">{tab.icon}</span>
            {tab.label}
            {tabCounts[tab.key] > 0 && (
              <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${
                tab.key === 'breaking'
                  ? 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                  : currentTab === tab.key
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-400'
              }`} aria-label={`${tabCounts[tab.key]} items`}>
                {tabCounts[tab.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {currentTab === 'pending' && (
        <div role="tabpanel" id="tabpanel-pending" aria-labelledby="tab-pending">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="animate-spin text-blue-500" />
              <span className="ml-2 text-sm text-gray-500 dark:text-slate-400">
                {t('knowledgehub.gitChecker.pending.loading', 'Loading pending reviews...')}
              </span>
            </div>
          ) : filteredPending.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400 dark:text-slate-500">
              <CheckCircle2 size={32} className="mb-2 text-green-400 dark:text-green-500" />
              <p className="text-sm font-medium text-gray-500 dark:text-slate-400">
                {t('knowledgehub.gitChecker.pending.allCaughtUp', 'All caught up!')}
              </p>
              <p className="text-xs text-gray-400 dark:text-slate-500">
                {t('knowledgehub.gitChecker.pending.noPending', 'No pending knowledge units to review')}
              </p>
            </div>
          ) : (
            <>
              {/* Bulk actions */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={selectedIds.size === filteredPending.length ? clearSelection : () => selectAll(filteredPending.map(u => u.id))}
                    className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    {selectedIds.size === filteredPending.length
                      ? t('knowledgehub.gitChecker.pending.deselectAll', 'Deselect All')
                      : t('knowledgehub.gitChecker.pending.selectAll', 'Select All')}
                  </button>
                  {selectedIds.size > 0 && (
                    <Button size="sm" onClick={handleBulkApprove} className="gap-1">
                      <CheckCircle2 size={14} />
                      {t('knowledgehub.gitChecker.pending.approveSelected', `Approve Selected (${selectedIds.size})`, { count: selectedIds.size })}
                    </Button>
                  )}
                </div>
                <span className="text-xs text-gray-400 dark:text-slate-500">
                  {t('knowledgehub.gitChecker.pending.unitCount', `${filteredPending.length} unit${filteredPending.length !== 1 ? 's' : ''}`, { count: filteredPending.length, plural: filteredPending.length !== 1 ? 's' : '' })}
                </span>
              </div>

              {/* Cards */}
              {filteredPending.map(unit => (
                <GitKnowledgeCard
                  key={unit.id}
                  unit={unit}
                  isSelected={selectedIds.has(unit.id)}
                  onToggleSelect={toggleSelection}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  onEditApprove={handleEditApprove}
                />
              ))}
            </>
          )}
        </div>
      )}

      {currentTab === 'breaking' && (
        <div role="tabpanel" id="tabpanel-breaking" aria-labelledby="tab-breaking">
          {breakingUnits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400 dark:text-slate-500">
              <CheckCircle2 size={32} className="mb-2 text-green-400 dark:text-green-500" />
              <p className="text-sm">{t('knowledgehub.gitChecker.breaking.noBreaking', 'No breaking changes detected')}</p>
            </div>
          ) : (
            breakingUnits.map(unit => (
              <GitKnowledgeCard
                key={unit.id}
                unit={unit}
                isSelected={selectedIds.has(unit.id)}
                onToggleSelect={toggleSelection}
                onApprove={handleApprove}
                onReject={handleReject}
                isBreaking
              />
            ))
          )}
        </div>
      )}

      {currentTab === 'stale' && (
        <StaleKnowledgePanel
          units={staleUnits}
          isLoading={isLoading}
          onRefresh={fetchStaleUnits}
        />
      )}

      {currentTab === 'analytics' && (
        <GitAnalyticsDashboard
          analytics={analytics}
          isLoading={isLoading}
        />
      )}

      {/* Footer Stats */}
      {currentTab !== 'analytics' && (
        <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-slate-700 text-xs text-gray-400 dark:text-slate-500">
          <span>
            {t('knowledgehub.gitChecker.footer.thisWeek', `This Week: ${analytics?.pipelinehealth.unitscreatedweekly || 0} created, ${analytics?.pipelinehealth.unitsrejectedweekly || 0} rejected`, {
              created: analytics?.pipelinehealth.unitscreatedweekly || 0,
              rejected: analytics?.pipelinehealth.unitsrejectedweekly || 0,
            })}
          </span>
          <span>
            {t('knowledgehub.gitChecker.footer.pendingReview', `${pendingUnits.length} pending review`, { count: pendingUnits.length })}
          </span>
        </div>
      )}
    </div>
  );
};

const GitKnowledgeChecker: React.FC = () => (
  <ErrorBoundary>
    <GitKnowledgeCheckerContent />
  </ErrorBoundary>
);

export default GitKnowledgeChecker;
