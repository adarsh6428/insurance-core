/**
 * ClaimsWorkspace - Claims management workspace using shared workspace components
 */
import { useState, useCallback } from 'react';
import {
  Shield,
  Briefcase,
  Users,
  ChevronRight,
  Eye,
  UserPlus,
  RotateCcw,
  AlertTriangle,
  Calendar,
  MapPin,
  Activity,
  Heart,
  Building2,
  Scale,
  Ship,
  Wrench,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { useSecureNavigate } from '@/hooks/useSecureUrl';
import { formatCurrency } from '@/constants/currency';
import { useClaimsWorkspace } from '@/hooks/queries';
import {
  getMyQueueClaims,
  type ClaimItem as ApiClaimItem,
  type ClaimSource as ApiClaimSource,
} from '@/services/claimService';
import {
  WorkspaceLayout,
  WorkspaceListItem,
  WorkspaceAssignModal,
  WorkspaceTeamModal,
} from '@/components/workspace';
import type {
  WorkspaceTabId,
  WorkspaceTeamMember,
  WorkspaceFilterField,
  WorkspaceItem,
} from '@/components/workspace';

// Re-export types for local use
type ClaimSourceType = ApiClaimSource;

// Internal claim item interface
interface ClaimItem extends WorkspaceItem {
  claimNumber: string;
  policyNumber: string;
  policyHolder: string;
  sourceType: ClaimSourceType;
  lossDate: string;
  lossType: string;
  lossLocation: string;
  claimAmount: number;
  reserveAmount: number;
  intimationDate?: string;
  claimantName?: string;
}

// Generate team member ID based on role prefix and index
const generateTeamMemberId = (rolePrefix: string, index: number): string => {
  return `${rolePrefix}${String(index + 2).padStart(3, '0')}`;
};

// Team members data
const TEAM_MEMBER_NAMES = [
  'Arjun Mehta',
  'Priya Iyer',
  'Rahul Krishnan',
  'Sneha Reddy',
];

// Role translation keys
const ROLE_TRANSLATION_KEYS: Record<string, string> = {
  SALES: 'roles.sales',
  BRKR: 'roles.broker',
  UW: 'roles.underwriter',
  HOUW: 'roles.headUnderwriter',
  OPS: 'roles.operations',
  FIN: 'roles.finance',
  ADMIN: 'roles.admin',
  CLMH: 'roles.claimHandler',
};

// Map API claim to internal format
const mapApiClaimToItem = (claim: ApiClaimItem): ClaimItem => {
  const workflowDetails = Array.isArray(claim.workflowdetails)
    ? claim.workflowdetails[0]
    : claim.workflowdetails;

  return {
    id: claim.claimid,
    claimNumber: claim.claimnumber || claim.claimid,
    policyNumber: claim.policydetails?.policynumber || '-',
    policyHolder: claim.policydetails?.policyholder || '-',
    sourceType: claim.claimsource,
    lossDate: claim.lossdate || new Date().toISOString(),
    lossType: claim.losstype || '-',
    lossLocation: claim.losslocation || '-',
    claimAmount: claim.claimamount || 0,
    reserveAmount: claim.reserveamount || 0,
    status: claim.status,
    assignedTo: workflowDetails?.assignedto,
    assignedOn: workflowDetails?.assignedon,
    assignedBy: workflowDetails?.assignedby,
    wfRequestId: workflowDetails?.wfrequestid,
    intimationDate: claim.intimationdate,
    claimantName: claim.claimantdetails?.claimantname,
  };
};

// Source type badge component with LOB icons
interface SourceTypeBadgeProps {
  sourceType: ClaimSourceType;
  className?: string;
}

const SourceTypeBadge: React.FC<SourceTypeBadgeProps> = ({ sourceType, className }) => {
  const { t } = useTranslation();

  const sourceConfig: Record<ClaimSourceType, { variant: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'; label: string; icon: React.ReactNode }> = {
    MOTR: { variant: 'info', label: t('claimsWorkspace.source.motor', 'Motor'), icon: <Activity className="w-3 h-3" /> },
    HLTH: { variant: 'success', label: t('claimsWorkspace.source.health', 'Health'), icon: <Heart className="w-3 h-3" /> },
    PROP: { variant: 'warning', label: t('claimsWorkspace.source.property', 'Property'), icon: <Building2 className="w-3 h-3" /> },
    LIAB: { variant: 'danger', label: t('claimsWorkspace.source.liability', 'Liability'), icon: <Scale className="w-3 h-3" /> },
    MARN: { variant: 'primary', label: t('claimsWorkspace.source.marine', 'Marine'), icon: <Ship className="w-3 h-3" /> },
    ENGR: { variant: 'info', label: t('claimsWorkspace.source.engineering', 'Engineering'), icon: <Wrench className="w-3 h-3" /> },
    MISC: { variant: 'default', label: t('claimsWorkspace.source.misc', 'Misc'), icon: <HelpCircle className="w-3 h-3" /> },
  };

  const config = sourceConfig[sourceType] || { variant: 'default', label: sourceType, icon: <FileText className="w-3 h-3" /> };

  return (
    <Badge variant={config.variant} size="xs" className={`gap-1 ${className}`}>
      {config.icon}
      {config.label}
    </Badge>
  );
};

// Filter options
const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'INIT', label: 'Initiated' },
  { value: 'OPEN', label: 'Open' },
  { value: 'INPR', label: 'In Progress' },
  { value: 'SURV', label: 'Survey Pending' },
  { value: 'APPR', label: 'Approved' },
  { value: 'SETL', label: 'Settled' },
  { value: 'CLSD', label: 'Closed' },
];

const SOURCE_TYPE_OPTIONS = [
  { value: '', label: 'All LOB' },
  { value: 'MOTR', label: 'Motor' },
  { value: 'HLTH', label: 'Health' },
  { value: 'PROP', label: 'Property' },
  { value: 'LIAB', label: 'Liability' },
  { value: 'MARN', label: 'Marine' },
  { value: 'ENGR', label: 'Engineering' },
  { value: 'MISC', label: 'Misc' },
];

export function ClaimsWorkspace() {
  const { t } = useTranslation();
  const { navigateSecure } = useSecureNavigate();
  const { user } = useAuthStore();
  const { showToast } = useUIStore();

  // Tab and pagination state
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('pool');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Filter state
  const [filterValues, setFilterValues] = useState<Record<string, string>>({
    search: '',
    status: '',
    sourceType: '',
  });

  // Use cached hooks for data fetching
  const {
    pool: poolQuery,
    myQueue: myQueueQuery,
    refetchAll,
    invalidateAll,
    isLoading,
    isFetching,
  } = useClaimsWorkspace(user?.role, user?.id);

  // Map API claims to internal format
  const poolClaims = poolQuery.claims.map(mapApiClaimToItem);
  const myQueueClaims = myQueueQuery.claims.map(mapApiClaimToItem);

  // Assignment modal state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<string | null>(null);
  const [selectedWfRequestId, setSelectedWfRequestId] = useState<number | undefined>(undefined);
  const [selectedMember, setSelectedMember] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [releasingClaimId, setReleasingClaimId] = useState<string | null>(null);
  const [excludeFromAssign, setExcludeFromAssign] = useState<string | null>(null);

  // Team member modal state
  const [showTeamMemberModal, setShowTeamMemberModal] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState<WorkspaceTeamMember | null>(null);
  const [teamMemberClaims, setTeamMemberClaims] = useState<ClaimItem[]>([]);
  const [isLoadingTeamMemberClaims, setIsLoadingTeamMemberClaims] = useState(false);

  // Generate team members based on logged-in user's role
  const userRole = user?.role || 'CLMH';
  const roleDisplayName = t(ROLE_TRANSLATION_KEYS[userRole] || 'roles.claimHandler', 'Claim Handler');
  const teamMembers: WorkspaceTeamMember[] = TEAM_MEMBER_NAMES.map((name, index) => ({
    id: generateTeamMemberId(userRole, index),
    name,
    role: roleDisplayName,
  }));

  // Get current claims based on active tab
  const getCurrentClaims = useCallback(() => {
    if (activeTab === 'pool') return poolClaims;
    if (activeTab === 'my_queue') return myQueueClaims;
    return [];
  }, [activeTab, poolClaims, myQueueClaims]);

  // Client-side filtering
  const filteredClaims = getCurrentClaims().filter((claim) => {
    const { search, status, sourceType } = filterValues;
    if (search &&
        !claim.id.toLowerCase().includes(search.toLowerCase()) &&
        !claim.claimNumber.toLowerCase().includes(search.toLowerCase()) &&
        !claim.policyNumber.toLowerCase().includes(search.toLowerCase()) &&
        !claim.policyHolder.toLowerCase().includes(search.toLowerCase()) &&
        !(claim.claimantName?.toLowerCase().includes(search.toLowerCase()))) {
      return false;
    }
    if (status && claim.status !== status) return false;
    if (sourceType && claim.sourceType !== sourceType) return false;
    return true;
  });

  // Paginated claims
  const paginatedClaims = filteredClaims.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // Tab configuration
  const tabs = [
    { id: 'pool' as WorkspaceTabId, label: t('claimsWorkspace.pool', 'Claims Pool'), icon: <Shield className="w-4 h-4" /> },
    { id: 'my_queue' as WorkspaceTabId, label: t('claimsWorkspace.myQueue', 'My Claims'), icon: <Briefcase className="w-4 h-4" /> },
    { id: 'team' as WorkspaceTabId, label: t('claimsWorkspace.teamView', 'Team'), icon: <Users className="w-4 h-4" /> },
  ];

  // Filter configuration
  const filters: WorkspaceFilterField[] = [
    {
      key: 'search',
      type: 'search',
      placeholder: t('claimsWorkspace.searchPlaceholder', 'Search by claim, policy, claimant...'),
    },
    {
      key: 'status',
      type: 'select',
      options: STATUS_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.value ? t(`claimsWorkspace.status.${opt.value.toLowerCase()}`, opt.label) : t('claimsWorkspace.allStatuses', opt.label),
      })),
    },
    {
      key: 'sourceType',
      type: 'select',
      options: SOURCE_TYPE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.value ? t(`claimsWorkspace.source.${opt.value.toLowerCase()}`, opt.label) : t('claimsWorkspace.allLOB', opt.label),
      })),
    },
  ];

  // Handle filter change
  const handleFilterChange = (key: string, value: string) => {
    setFilterValues((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  // Tab change handler
  const handleTabChange = (tabId: WorkspaceTabId) => {
    setActiveTab(tabId);
    setCurrentPage(1);
  };

  // Handle assign
  const handleAssign = (claimId: string, wfRequestId?: number) => {
    setSelectedClaim(claimId);
    setSelectedWfRequestId(wfRequestId);
    setExcludeFromAssign(null);
    setShowAssignModal(true);
  };

  // Handle refresh
  const handleRefresh = async () => {
    await refetchAll();
    showToast(t('claimsWorkspace.refreshed', 'Data refreshed'), 'success');
  };

  // Release claim to pool (TODO: Implement actual API call)
  const releaseToPool = async (_claimId: string, _wfRequestId?: number): Promise<boolean> => {
    if (!user?.id || !user?.role) return false;

    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      await invalidateAll();
      showToast(t('claimsWorkspace.releasedToPool', 'Released to pool'), 'success');
      return true;
    } catch {
      showToast(t('claimsWorkspace.releaseError', 'Failed to release to pool'), 'error');
      return false;
    }
  };

  // Handle release to pool from row button
  const handleReleaseToPool = async (claimId: string, wfRequestId?: number) => {
    setReleasingClaimId(claimId);
    await releaseToPool(claimId, wfRequestId);
    setReleasingClaimId(null);
  };

  // Navigate to claim detail page with mode
  const handleNavigateToDetail = useCallback(
    async (claimId: string, options?: { wfRequestId?: number; from?: string; mode?: 'view' | 'review' }) => {
      const queryParams: Record<string, string | number> = {};
      if (options?.wfRequestId) queryParams.wf = options.wfRequestId;
      if (options?.from) queryParams.from = options.from;
      if (options?.mode) queryParams.mode = options.mode;

      await navigateSecure('/product/claims', claimId, {
        queryParams: Object.keys(queryParams).length > 0 ? queryParams : undefined,
      });
    },
    [navigateSecure]
  );

  // Fetch team member's claims
  const fetchTeamMemberClaims = useCallback(async (memberId: string) => {
    if (!user?.role) return;

    setIsLoadingTeamMemberClaims(true);
    setTeamMemberClaims([]);
    try {
      const memberClaims = await getMyQueueClaims(user.role, memberId);
      setTeamMemberClaims(memberClaims.map(mapApiClaimToItem));
    } catch {
      setTeamMemberClaims([]);
    } finally {
      setIsLoadingTeamMemberClaims(false);
    }
  }, [user?.role]);

  // Handle opening team member modal
  const handleOpenTeamMemberModal = (member: WorkspaceTeamMember) => {
    setSelectedTeamMember(member);
    setShowTeamMemberModal(true);
    fetchTeamMemberClaims(member.id);
  };

  // Handle assign submit
  const handleAssignSubmit = async () => {
    if (!selectedClaim || !user?.id || !selectedMember) return;

    setIsAssigning(true);

    try {
      // TODO: Implement actual API call
      await new Promise(resolve => setTimeout(resolve, 500));
      await invalidateAll();
      showToast(t('claimsWorkspace.assignedSuccess', 'Claim assigned'), 'success');
      setShowAssignModal(false);
      setSelectedMember('');
      setSelectedWfRequestId(undefined);
      setExcludeFromAssign(null);
      if (showTeamMemberModal && selectedTeamMember) {
        fetchTeamMemberClaims(selectedTeamMember.id);
      }
    } catch {
      showToast(t('claimsWorkspace.assignError', 'Failed to assign claim'), 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  // Handle assign to self
  const handleAssignToSelf = async () => {
    if (!selectedClaim || !user?.id || !user?.role) return;

    setIsAssigning(true);

    try {
      // TODO: Implement actual API call
      await new Promise(resolve => setTimeout(resolve, 500));
      await invalidateAll();
      showToast(t('claimsWorkspace.assignedSuccess', 'Claim assigned'), 'success');
      setShowAssignModal(false);
      setSelectedMember('');
      setSelectedWfRequestId(undefined);
      setExcludeFromAssign(null);
      if (showTeamMemberModal && selectedTeamMember) {
        fetchTeamMemberClaims(selectedTeamMember.id);
      }
    } catch {
      showToast(t('claimsWorkspace.assignError', 'Failed to assign claim'), 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  // Handle release from modal
  const handleReleaseToPoolFromModal = async () => {
    if (!selectedClaim) return;

    setIsAssigning(true);
    const success = await releaseToPool(selectedClaim, selectedWfRequestId);

    if (success) {
      setShowAssignModal(false);
      setSelectedMember('');
      setSelectedWfRequestId(undefined);
      setExcludeFromAssign(null);
      if (showTeamMemberModal && selectedTeamMember) {
        fetchTeamMemberClaims(selectedTeamMember.id);
      }
    }
    setIsAssigning(false);
  };

  // Format date helper
  const formatDate = (dateStr: string | undefined | null) => {
    if (!dateStr) return '-';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Render list item
  const renderItem = (claim: ClaimItem, index: number) => (
    <WorkspaceListItem
      key={claim.id}
      primaryId={claim.claimNumber}
      primaryName={claim.policyHolder}
      typeBadge={<SourceTypeBadge sourceType={claim.sourceType} />}
      statusBadge={<StatusBadge status={claim.status} />}
      secondaryInfo={[
        { icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />, value: claim.lossType },
        { icon: <Calendar className="w-3.5 h-3.5" />, value: formatDate(claim.lossDate) },
        { icon: <MapPin className="w-3.5 h-3.5" />, value: claim.lossLocation },
        { value: `${t('claimsWorkspace.reserve', 'Reserve')}: ${formatCurrency(claim.reserveAmount)}` },
      ]}
      assignmentInfo={{
        assignedOn: claim.assignedOn,
        assignedBy: claim.assignedBy,
      }}
      onIdClick={() => handleNavigateToDetail(claim.id, {
        wfRequestId: claim.wfRequestId,
        from: activeTab,
        mode: activeTab === 'pool' ? 'view' : 'review'
      })}
      animationDelay={index * 50}
      actions={
        activeTab === 'pool' ? (
          <>
            <Button
              size="sm"
              variant="outline"
              icon={<UserPlus className="w-4 h-4" />}
              onClick={() => handleAssign(claim.id, claim.wfRequestId)}
            >
              {t('claimsWorkspace.assign', 'Assign')}
            </Button>
            <Button
              size="sm"
              icon={<ChevronRight className="w-4 h-4" />}
              iconPosition="right"
              onClick={() => handleNavigateToDetail(claim.id, { wfRequestId: claim.wfRequestId, from: 'pool', mode: 'view' })}
            >
              {t('claimsWorkspace.process', 'Process')}
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw className="w-4 h-4" />}
              onClick={() => handleReleaseToPool(claim.id, claim.wfRequestId)}
              disabled={releasingClaimId === claim.id}
              loading={releasingClaimId === claim.id}
            >
              {t('claimsWorkspace.release', 'Release')}
            </Button>
            <Button
              size="sm"
              icon={<ChevronRight className="w-4 h-4" />}
              iconPosition="right"
              onClick={() => handleNavigateToDetail(claim.id, { wfRequestId: claim.wfRequestId, from: 'my_queue', mode: 'review' })}
            >
              {t('claimsWorkspace.continue', 'Continue')}
            </Button>
          </>
        )
      }
    />
  );

  // Render team modal item
  const renderTeamModalItem = (claim: ClaimItem) => (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-primary-600 dark:text-primary-400 text-sm">
            {claim.claimNumber}
          </span>
          <SourceTypeBadge sourceType={claim.sourceType} />
          <StatusBadge status={claim.status} />
        </div>
        <p className="text-sm text-gray-900 dark:text-gray-100 font-medium">{claim.policyHolder}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {formatCurrency(claim.reserveAmount)} | {formatDate(claim.lossDate)}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          icon={<Eye className="w-4 h-4" />}
          onClick={() => {
            handleNavigateToDetail(claim.id, { wfRequestId: claim.wfRequestId, from: 'team', mode: 'view' });
            setShowTeamMemberModal(false);
          }}
        >
          {t('claimsWorkspace.view', 'View')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          icon={<UserPlus className="w-4 h-4" />}
          onClick={() => {
            setSelectedClaim(claim.id);
            setSelectedWfRequestId(claim.wfRequestId);
            setExcludeFromAssign(selectedTeamMember?.id || null);
            setShowAssignModal(true);
            setShowTeamMemberModal(false);
          }}
        >
          {t('claimsWorkspace.reassign', 'Reassign')}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <WorkspaceLayout
        // Header
        title={t('claimsWorkspace.title', 'Claims Workspace')}
        subtitle={t('claimsWorkspace.subtitle', 'Manage, process and settle insurance claims')}
        icon={<Shield className="w-6 h-6 text-white" />}
        onRefresh={handleRefresh}
        isFetching={isFetching}
        // Tabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        // Filters
        filters={filters}
        filterValues={filterValues}
        onFilterChange={handleFilterChange}
        // List
        items={paginatedClaims}
        isLoading={isLoading}
        renderItem={renderItem}
        emptyStates={{
          pool: {
            icon: <Shield className="w-12 h-12" />,
            title: t('claimsWorkspace.noClaimsPool', 'No claims in the pool'),
            message: t('claimsWorkspace.noClaimsPoolHint', 'New claims will appear here for assignment'),
          },
          my_queue: {
            icon: <Briefcase className="w-12 h-12" />,
            title: t('claimsWorkspace.noClaimsQueue', 'No claims in your queue'),
            message: t('claimsWorkspace.noClaimsQueueHint', 'Pick up claims from the pool to get started'),
          },
          team: {
            icon: <Users className="w-12 h-12" />,
            title: t('claimsWorkspace.noTeamMembers', 'No team members found'),
          },
        }}
        // Pagination
        pagination={{
          currentPage,
          pageSize,
          totalCount: filteredClaims.length,
          onPageChange: setCurrentPage,
        }}
        // Team
        teamMembers={teamMembers}
        onTeamMemberClick={handleOpenTeamMemberModal}
      />

      {/* Assign Modal */}
      <WorkspaceAssignModal
        isOpen={showAssignModal}
        onClose={() => {
          setShowAssignModal(false);
          setExcludeFromAssign(null);
        }}
        title={t('claimsWorkspace.assignClaim', 'Assign Claim')}
        itemId={selectedClaim}
        itemLabel={t('claimsWorkspace.claim', 'claim')}
        teamMembers={teamMembers.filter((m) => m.id !== excludeFromAssign)}
        selectedMemberId={selectedMember}
        onMemberSelect={setSelectedMember}
        onAssignToSelf={handleAssignToSelf}
        onReleaseToPool={activeTab !== 'pool' ? handleReleaseToPoolFromModal : null}
        onAssign={handleAssignSubmit}
        isAssigning={isAssigning}
      />

      {/* Team Member Modal */}
      <WorkspaceTeamModal
        isOpen={showTeamMemberModal}
        onClose={() => {
          setShowTeamMemberModal(false);
          setSelectedTeamMember(null);
          setTeamMemberClaims([]);
        }}
        member={selectedTeamMember}
        items={teamMemberClaims}
        isLoading={isLoadingTeamMemberClaims}
        itemLabel={t('claimsWorkspace.claims', 'claims')}
        emptyIcon={<Shield className="w-12 h-12" />}
        renderItem={renderTeamModalItem}
      />
    </>
  );
}

export default ClaimsWorkspace;
