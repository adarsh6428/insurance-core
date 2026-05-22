/**
 * Shared Workspace Components
 *
 * These components provide a unified structure for workspace pages
 * (Payout, NewBusiness, Claims, ServiceRequest workspaces).
 *
 * Usage:
 * ```tsx
 * import {
 *   WorkspaceLayout,
 *   WorkspaceListItem,
 *   WorkspaceAssignModal,
 *   WorkspaceTeamModal,
 * } from '@/components/workspace';
 * ```
 */

// Types
export * from './types';

// Main orchestrator
export { WorkspaceLayout } from './WorkspaceLayout';

// Individual components
export { WorkspaceHeader } from './WorkspaceHeader';
export { WorkspaceFilters } from './WorkspaceFilters';
export { WorkspaceFilterSidebar } from './WorkspaceFilterSidebar';
export { WorkspaceList } from './WorkspaceList';
export { WorkspaceListItem } from './WorkspaceListItem';
export { WorkspaceAssignModal } from './WorkspaceAssignModal';
export { WorkspaceTeamCard } from './WorkspaceTeamCard';
export { WorkspaceTeamTab } from './WorkspaceTeamTab';
export { WorkspaceTeamModal } from './WorkspaceTeamModal';
