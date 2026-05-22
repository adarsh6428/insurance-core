/**
 * WorkspaceLayout - Main orchestrator component for workspace pages
 *
 * Composes all workspace components (header, tabs, filters, list, team tab)
 * into a unified layout that can be configured for different workspace types.
 */
import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { Tabs, TabPanel } from '@/components/ui/Tabs';
import { Pagination } from '@/components/ui/Pagination';
import { WorkspaceHeader } from './WorkspaceHeader';
import { WorkspaceFilters } from './WorkspaceFilters';
import { SidebarFilterPanel } from '@/components/ui/ListingHeader';
import type { FilterField } from '@/components/ui/ListingHeader';
import { WorkspaceList } from './WorkspaceList';
import { WorkspaceTeamTab } from './WorkspaceTeamTab';
import type {
  WorkspaceLayoutProps,
  WorkspaceItem,
  WorkspaceTabId,
} from './types';

export function WorkspaceLayout<T extends WorkspaceItem>({
  // Header
  title,
  subtitle,
  icon,
  headerActions,
  onRefresh,
  isFetching,
  // Tabs
  tabs,
  activeTab,
  onTabChange,
  // Filters
  filters,
  filterValues,
  onFilterChange,
  onClearSidebarFilters,
  // List
  items,
  isLoading,
  renderItem,
  emptyStates,
  // Pagination
  pagination,
  // Team
  teamMembers = [],
  onTeamMemberClick,
  renderTeamMemberStats,
  // Misc
  className,
}: WorkspaceLayoutProps<T>) {
  // Filter sidebar state
  const [showFilterSidebar, setShowFilterSidebar] = useState(false);

  // Separate inline and sidebar filters
  const inlineFilters = useMemo(
    () => filters.filter((f) => !f.inSidebar),
    [filters]
  );
  const sidebarFilters = useMemo(
    () => filters.filter((f) => f.inSidebar),
    [filters]
  );

  // Convert workspace sidebar filters to FilterField[] for SidebarFilterPanel
  const sidebarFilterFields = useMemo<FilterField[]>(
    () => sidebarFilters.flatMap((f): FilterField[] => {
      const toKey = f.toKey || `${f.key}To`;
      switch (f.type) {
        case 'date-range':
          return [{ id: f.key, label: f.label || '', type: 'dateRange' as const, fromLabel: 'From', toLabel: 'To', group: f.group }];
        case 'amount-range':
          return [
            { id: f.key, label: `${f.label || 'Amount'} (Min)`, type: 'number' as const, placeholder: 'Min', group: f.group || f.label },
            { id: toKey, label: `${f.label || 'Amount'} (Max)`, type: 'number' as const, placeholder: 'Max', group: f.group || f.label },
          ];
        case 'select':
          return [{ id: f.key, label: f.label || '', type: 'select' as const, placeholder: f.placeholder, options: f.options, group: f.group }];
        case 'text':
        default:
          return [{ id: f.key, label: f.label || '', type: 'text' as const, placeholder: f.placeholder, group: f.group }];
      }
    }),
    [sidebarFilters]
  );

  // Count active sidebar filters
  const activeSidebarFilterCount = useMemo(() => {
    return sidebarFilters.reduce((count, filter) => {
      const toKey = filter.toKey || `${filter.key}To`;
      const hasFromValue = !!filterValues[filter.key];
      const hasToValue = !!filterValues[toKey];
      return count + (hasFromValue ? 1 : 0) + (hasToValue ? 1 : 0);
    }, 0);
  }, [sidebarFilters, filterValues]);

  // Handle clear sidebar filters
  const handleClearSidebarFilters = () => {
    if (onClearSidebarFilters) {
      onClearSidebarFilters();
    } else {
      // Default: clear all sidebar filter values
      sidebarFilters.forEach((filter) => {
        const toKey = filter.toKey || `${filter.key}To`;
        onFilterChange(filter.key, '');
        onFilterChange(toKey, '');
      });
    }
  };

  // Get empty state for current tab
  const currentEmptyState = emptyStates?.[activeTab];

  // Tab change with type safety
  const handleTabChange = (tabId: string) => {
    onTabChange(tabId as WorkspaceTabId);
  };

  return (
    <div className={clsx('space-y-6', className)}>
      {/* Header */}
      <WorkspaceHeader
        title={title}
        subtitle={subtitle}
        icon={icon}
        headerActions={headerActions}
        onRefresh={onRefresh}
        isFetching={isFetching}
      />

      {/* Main card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
        {/* Tabs */}
        <div className="p-4 bg-gray-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-700">
          <Tabs
            tabs={tabs.map((tab) => ({
              id: tab.id,
              label: tab.label,
              icon: tab.icon,
              badge: tab.badge,
            }))}
            activeTab={activeTab}
            onChange={handleTabChange}
            variant="pills"
          />
        </div>

        {/* Filters (only for Pool and My Queue tabs) */}
        {activeTab !== 'team' && (
          <WorkspaceFilters
            filters={inlineFilters}
            filterValues={filterValues}
            onFilterChange={onFilterChange}
            sidebarFilterCount={activeSidebarFilterCount}
            onOpenSidebar={
              sidebarFilters.length > 0
                ? () => setShowFilterSidebar(true)
                : undefined
            }
          />
        )}

        {/* Tab Panels */}
        <TabPanel tabId="pool" activeTab={activeTab}>
          <WorkspaceList
            items={items}
            isLoading={isLoading}
            renderItem={renderItem}
            emptyState={currentEmptyState}
          />
          <Pagination
            currentPage={pagination.currentPage}
            pageSize={pagination.pageSize}
            totalCount={pagination.totalCount}
            onPageChange={pagination.onPageChange}
            currentPageItemCount={items.length}
            className="px-4 py-3 border-t border-gray-100 dark:border-slate-700"
          />
        </TabPanel>

        <TabPanel tabId="my_queue" activeTab={activeTab}>
          <WorkspaceList
            items={items}
            isLoading={isLoading}
            renderItem={renderItem}
            emptyState={emptyStates?.my_queue}
          />
          <Pagination
            currentPage={pagination.currentPage}
            pageSize={pagination.pageSize}
            totalCount={pagination.totalCount}
            onPageChange={pagination.onPageChange}
            currentPageItemCount={items.length}
            className="px-4 py-3 border-t border-gray-100 dark:border-slate-700"
          />
        </TabPanel>

        <TabPanel tabId="team" activeTab={activeTab}>
          <WorkspaceTeamTab
            teamMembers={teamMembers}
            onMemberClick={onTeamMemberClick || (() => {})}
            renderStats={renderTeamMemberStats}
            emptyState={emptyStates?.team}
          />
        </TabPanel>
      </div>

      {/* Filter Sidebar - reuses ListingHeader's SidebarFilterPanel for consistent UI */}
      {sidebarFilterFields.length > 0 && (
        <SidebarFilterPanel
          isOpen={showFilterSidebar}
          onClose={() => setShowFilterSidebar(false)}
          filters={sidebarFilterFields}
          values={filterValues}
          onChange={onFilterChange}
          onClear={handleClearSidebarFilters}
        />
      )}
    </div>
  );
}
