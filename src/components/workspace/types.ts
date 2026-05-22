/**
 * Shared Workspace Component Types
 *
 * These types define the common interfaces used across all workspace components
 * (Payout, NewBusiness, Claims, ServiceRequest workspaces)
 */
import type React from 'react';

// ============================================================================
// Core Types
// ============================================================================

/** Base item interface - all workspace items must extend this */
export interface WorkspaceItem {
  id: string;
  status: string;
  wfRequestId?: number;
  assignedTo?: string;
  assignedOn?: string;
  assignedBy?: string;
}

/** Tab identifiers */
export type WorkspaceTabId = 'pool' | 'my_queue' | 'team';

/** Tab configuration */
export interface WorkspaceTab {
  id: WorkspaceTabId;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

/** Team member */
export interface WorkspaceTeamMember {
  id: string;
  name: string;
  role: string;
  stats?: Record<string, number>;
}

// ============================================================================
// Filter Types
// ============================================================================

/** Filter field types */
export type WorkspaceFilterType = 'search' | 'select' | 'text' | 'date-range' | 'amount-range';

/** Filter field configuration */
export interface WorkspaceFilterField {
  /** Unique key for the filter (used in filterValues) */
  key: string;
  /** Type of filter control */
  type: WorkspaceFilterType;
  /** Label for the filter */
  label?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Options for select type */
  options?: Array<{ value: string; label: string }>;
  /** Whether to show in sidebar SlidePanel (true) or inline (false) */
  inSidebar?: boolean;
  /** For range types, the key for the "to" value (default: `${key}To`) */
  toKey?: string;
  /** Group label for visually grouping filters in sidebar */
  group?: string;
}

/** Filter values map */
export type WorkspaceFilterValues = Record<string, string>;

// ============================================================================
// Empty State Types
// ============================================================================

/** Empty state configuration */
export interface WorkspaceEmptyState {
  icon: React.ReactNode;
  title: string;
  message?: string;
}

/** Empty states per tab */
export interface WorkspaceEmptyStates {
  pool?: WorkspaceEmptyState;
  my_queue?: WorkspaceEmptyState;
  team?: WorkspaceEmptyState;
}

// ============================================================================
// Pagination Types
// ============================================================================

/** Pagination configuration */
export interface WorkspacePagination {
  currentPage: number;
  pageSize: number;
  totalCount?: number;
  onPageChange: (page: number) => void;
}

// ============================================================================
// Component Props Types
// ============================================================================

/** WorkspaceHeader props */
export interface WorkspaceHeaderProps {
  /** Page title */
  title: string;
  /** Page subtitle */
  subtitle?: string;
  /** Header icon */
  icon: React.ReactNode;
  /** Additional action buttons in header */
  headerActions?: React.ReactNode;
  /** Refresh handler */
  onRefresh: () => void;
  /** Whether currently fetching/refreshing */
  isFetching?: boolean;
  /** Additional class name */
  className?: string;
}

/** WorkspaceTabs props */
export interface WorkspaceTabsProps {
  /** Tab configuration */
  tabs: WorkspaceTab[];
  /** Currently active tab */
  activeTab: WorkspaceTabId;
  /** Tab change handler */
  onTabChange: (tabId: WorkspaceTabId) => void;
  /** Additional class name */
  className?: string;
}

/** WorkspaceFilters props */
export interface WorkspaceFiltersProps {
  /** Filter field configuration (inline filters only, inSidebar=false) */
  filters: WorkspaceFilterField[];
  /** Current filter values */
  filterValues: WorkspaceFilterValues;
  /** Filter value change handler */
  onFilterChange: (key: string, value: string) => void;
  /** Number of active sidebar filters (for badge display) */
  sidebarFilterCount?: number;
  /** Handler to open filter sidebar */
  onOpenSidebar?: () => void;
  /** Additional class name */
  className?: string;
}

/** WorkspaceFilterSidebar props */
export interface WorkspaceFilterSidebarProps {
  /** Whether sidebar is open */
  isOpen: boolean;
  /** Close handler */
  onClose: () => void;
  /** Filter field configuration (sidebar filters only, inSidebar=true) */
  filters: WorkspaceFilterField[];
  /** Current filter values */
  filterValues: WorkspaceFilterValues;
  /** Filter value change handler */
  onFilterChange: (key: string, value: string) => void;
  /** Clear all filters handler */
  onClearFilters: () => void;
  /** Number of active filters */
  activeFilterCount: number;
}

/** WorkspaceList props */
export interface WorkspaceListProps<T extends WorkspaceItem> {
  /** List items */
  items: T[];
  /** Whether loading */
  isLoading: boolean;
  /** Render function for each item */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Empty state configuration */
  emptyState?: WorkspaceEmptyState;
  /** Additional class name */
  className?: string;
}

/** WorkspaceListItem secondary info item */
export interface WorkspaceListItemInfo {
  /** Optional label */
  label?: string;
  /** Value to display */
  value: string;
  /** Optional icon */
  icon?: React.ReactNode;
}

/** WorkspaceListItem props */
export interface WorkspaceListItemProps {
  /** Primary identifier to display (clickable) */
  primaryId: string;
  /** Customer/payee name */
  primaryName: string;
  /** Status badge (StatusBadge component) */
  statusBadge: React.ReactNode;
  /** Optional type/source badge */
  typeBadge?: React.ReactNode;
  /** Secondary info items (amounts, dates, etc.) */
  secondaryInfo?: WorkspaceListItemInfo[];
  /** Assignment info */
  assignmentInfo?: {
    assignedOn?: string;
    assignedBy?: string;
  };
  /** Action buttons */
  actions: React.ReactNode;
  /** Click handler for primary ID */
  onIdClick?: () => void;
  /** Animation delay for staggered entrance (ms) */
  animationDelay?: number;
  /** Additional class name */
  className?: string;
}

/** WorkspaceAssignModal props */
export interface WorkspaceAssignModalProps {
  /** Whether modal is open */
  isOpen: boolean;
  /** Close handler */
  onClose: () => void;
  /** Modal title */
  title: string;
  /** Item ID being assigned */
  itemId: string | null;
  /** Item type label (e.g., "application", "payout") */
  itemLabel: string;
  /** Team members for dropdown */
  teamMembers: WorkspaceTeamMember[];
  /** Selected team member ID */
  selectedMemberId: string;
  /** Member selection handler */
  onMemberSelect: (memberId: string) => void;
  /** Assign to self handler */
  onAssignToSelf: () => void;
  /** Release to pool handler (null = hide button) */
  onReleaseToPool: (() => void) | null;
  /** Assign to selected member handler */
  onAssign: () => void;
  /** Whether assignment is in progress */
  isAssigning: boolean;
  /** Member ID to exclude from dropdown */
  excludeMemberId?: string | null;
}

/** WorkspaceTeamCard props */
export interface WorkspaceTeamCardProps {
  /** Team member */
  member: WorkspaceTeamMember;
  /** Click handler */
  onClick: () => void;
  /** Render function for stats (optional custom rendering) */
  renderStats?: (member: WorkspaceTeamMember) => React.ReactNode;
  /** Animation delay for staggered entrance (ms) */
  animationDelay?: number;
  /** Additional class name */
  className?: string;
}

/** WorkspaceTeamTab props */
export interface WorkspaceTeamTabProps {
  /** Team members */
  teamMembers: WorkspaceTeamMember[];
  /** Team member click handler */
  onMemberClick: (member: WorkspaceTeamMember) => void;
  /** Render function for stats */
  renderStats?: (member: WorkspaceTeamMember) => React.ReactNode;
  /** Empty state */
  emptyState?: WorkspaceEmptyState;
  /** Additional class name */
  className?: string;
}

/** WorkspaceTeamModal props */
export interface WorkspaceTeamModalProps<T extends WorkspaceItem> {
  /** Whether modal is open */
  isOpen: boolean;
  /** Close handler */
  onClose: () => void;
  /** Selected team member */
  member: WorkspaceTeamMember | null;
  /** Member's items */
  items: T[];
  /** Whether loading */
  isLoading: boolean;
  /** Item type label (e.g., "applications", "payouts") */
  itemLabel: string;
  /** Empty state icon */
  emptyIcon?: React.ReactNode;
  /** Render function for item rows */
  renderItem: (item: T, index: number) => React.ReactNode;
}

/** WorkspaceLayout props - main orchestrator component */
export interface WorkspaceLayoutProps<T extends WorkspaceItem> {
  // Header
  /** Page title */
  title: string;
  /** Page subtitle */
  subtitle?: string;
  /** Header icon */
  icon: React.ReactNode;
  /** Additional action buttons in header */
  headerActions?: React.ReactNode;
  /** Refresh handler */
  onRefresh: () => void;
  /** Whether currently fetching/refreshing */
  isFetching?: boolean;

  // Tabs
  /** Tab configuration */
  tabs: WorkspaceTab[];
  /** Currently active tab */
  activeTab: WorkspaceTabId;
  /** Tab change handler */
  onTabChange: (tabId: WorkspaceTabId) => void;

  // Filters
  /** Filter field configuration */
  filters: WorkspaceFilterField[];
  /** Current filter values */
  filterValues: WorkspaceFilterValues;
  /** Filter value change handler */
  onFilterChange: (key: string, value: string) => void;
  /** Clear all sidebar filters handler */
  onClearSidebarFilters?: () => void;

  // List (for Pool and My Queue tabs)
  /** List items */
  items: T[];
  /** Whether loading */
  isLoading: boolean;
  /** Render function for list items */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Empty states per tab */
  emptyStates?: WorkspaceEmptyStates;

  // Pagination
  /** Pagination configuration */
  pagination: WorkspacePagination;

  // Team tab
  /** Team members */
  teamMembers?: WorkspaceTeamMember[];
  /** Team member click handler */
  onTeamMemberClick?: (member: WorkspaceTeamMember) => void;
  /** Render function for team member stats */
  renderTeamMemberStats?: (member: WorkspaceTeamMember) => React.ReactNode;

  /** Additional class name */
  className?: string;
}
