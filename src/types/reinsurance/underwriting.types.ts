/**
 * Reinsurance Underwriting Types - Policy cession and override type definitions
 */
import type { RiBaseEntity, WorkflowInfo } from './common.types';

// ============================================================================
// CESSION STATUS
// ============================================================================

export type CessionStatus = 'pending' | 'approved' | 'rejected' | 'auto_applied';
export type OverrideReason = 'high_risk' | 'large_si' | 'special_cover' | 'manual' | 'accumulation';

// ============================================================================
// PROPOSAL CESSION DETAIL
// ============================================================================

export interface ProposalCessionDetail {
  id: string;
  arrangementType: 'quota_share' | 'surplus' | 'xl' | 'facultative';
  treatyId: string;
  treatyCode: string;
  treatyName: string;
  originalCessionPercent: number;
  overrideCessionPercent: number;
  originalCessionAmount: number;
  overrideCessionAmount: number;
  currency: string;
}

// ============================================================================
// PROPOSAL OVERRIDE
// ============================================================================

export interface ProposalOverride extends RiBaseEntity, WorkflowInfo {
  overrideCode: string;
  proposalNumber: string;
  policyNumber?: string;
  insuredName: string;
  productId: string;
  productName: string;
  departmentId: string;
  departmentName: string;
  sumInsured: number;
  premium: number;
  originalRetention: number;
  overrideRetention: number;
  retentionBasis: 'amount' | 'percentage';
  overrideReason: OverrideReason;
  reasonDescription?: string;
  requestedBy: string;
  requestedDate: string;
  status: CessionStatus;
  approvedBy?: string;
  approvedDate?: string;
  currency: string;
  cessionDetails: ProposalCessionDetail[];
}

// ============================================================================
// ALTER CESSION (Post-Policy Issuance)
// ============================================================================

export interface AlterCessionDetail {
  id: string;
  arrangementType: 'quota_share' | 'surplus' | 'xl' | 'facultative';
  treatyId: string;
  treatyCode: string;
  treatyName: string;
  previousCessionPercent: number;
  newCessionPercent: number;
  previousCessionAmount: number;
  newCessionAmount: number;
  currency: string;
}

export interface AlterCession extends RiBaseEntity, WorkflowInfo {
  alterCode: string;
  policyNumber: string;
  policyId: string;
  endorsementNumber?: string;
  insuredName: string;
  productId: string;
  productName: string;
  departmentId: string;
  departmentName: string;
  sumInsured: number;
  previousSumInsured: number;
  previousRetention: number;
  newRetention: number;
  alterReason: OverrideReason;
  reasonDescription?: string;
  effectiveFrom: string;
  requestedBy: string;
  requestedDate: string;
  status: CessionStatus;
  approvedBy?: string;
  approvedDate?: string;
  currency: string;
  cessionDetails: AlterCessionDetail[];
}

// ============================================================================
// ACCUMULATED OVERRIDE VIEW
// ============================================================================

export interface AccumulatedProposalView {
  productId: string;
  productName: string;
  departmentId: string;
  departmentName: string;
  financialYear: string;
  totalProposals: number;
  pendingOverrides: number;
  approvedOverrides: number;
  rejectedOverrides: number;
  totalSumInsured: number;
  totalOverrideSumInsured: number;
  currency: string;
}

export interface AccumulatedAlterCessionView {
  productId: string;
  productName: string;
  departmentId: string;
  departmentName: string;
  financialYear: string;
  totalPolicies: number;
  pendingAlterCessions: number;
  approvedAlterCessions: number;
  rejectedAlterCessions: number;
  totalOriginalSI: number;
  totalAlteredSI: number;
  currency: string;
}
