/**
 * Claim Service - API integration for claims operations
 * Based on Claim Handler Workspace design
 */
import { apiClient } from '@/utils/apiClient';
import { API_ENDPOINTS } from '@/constants/api';
import { logger } from '@/utils/logger';

// ===== Types =====
export type ClaimStatus =
  | 'INIT'  // Initiated/Intimated
  | 'OPEN'  // Open
  | 'INPR'  // In Progress
  | 'UNDR'  // Under Review
  | 'SURV'  // Survey Pending
  | 'APPR'  // Approved
  | 'REJT'  // Rejected
  | 'SETL'  // Settled
  | 'PAID'  // Paid
  | 'CLSD'  // Closed
  | 'REOP'  // Re-opened
  | 'LITG'  // In Litigation
  | 'HOLD'  // On Hold
  | 'CNCL'; // Cancelled

export type ClaimSource =
  | 'MOTR'  // Motor
  | 'HLTH'  // Health
  | 'PROP'  // Property/Fire
  | 'LIAB'  // Liability
  | 'MARN'  // Marine
  | 'ENGR'  // Engineering
  | 'MISC'; // Miscellaneous

export type ClaimNoteType =
  | 'GENL'  // General
  | 'SURV'  // Survey Related
  | 'APPR'  // Approval Related
  | 'SETL'  // Settlement Related
  | 'LITG'  // Litigation
  | 'COMM'; // Communication

export type SurveyStatus =
  | 'PEND'  // Pending
  | 'INPR'  // In Progress
  | 'COMP'  // Completed
  | 'WAIV'; // Waived

export type ApprovalStatus =
  | 'PEND'  // Pending
  | 'APPR'  // Approved
  | 'REJT'  // Rejected
  | 'ESCL'; // Escalated

export type SettlementStatus =
  | 'DRFT'  // Draft
  | 'PEND'  // Pending Approval
  | 'APPR'  // Approved
  | 'REJT'  // Rejected
  | 'PAID'; // Paid

// ===== Interfaces =====
export interface ClaimantDetails {
  claimantid?: string;
  claimantname?: string;
  claimanttype?: string; // 'INSURED' | 'THIRD_PARTY' | 'BENEFICIARY'
  contactnumber?: string;
  email?: string;
  address?: string;
  bankdetails?: {
    accountnumber?: string;
    bankname?: string;
    branchname?: string;
    ifsccode?: string;
  };
}

export interface PolicyDetails {
  policyid?: string;
  policynumber?: string;
  policyholder?: string;
  lob?: string;
  sublob?: string;
  productname?: string;
  suminsured?: number;
  effectivedate?: string;
  expirydate?: string;
}

export interface ClaimWorkflowDetails {
  wfrequestid?: number;
  workflowstatus?: string;
  assignedto?: string;
  assignedby?: string;
  assignedon?: string;
  allowedactions?: Array<{
    actioncode: string;
    actionname: string;
  }>;
}

export interface ClaimReserve {
  reserveid?: string;
  reservetype?: string; // 'INIT' | 'REVISED' | 'FINAL'
  amount?: number;
  currencycode?: string;
  remarks?: string;
  createdby?: string;
  createdon?: string;
  approvalstatus?: ApprovalStatus;
}

export interface ClaimSurvey {
  surveyid?: string;
  surveytype?: string; // 'SPOT' | 'DETAILED' | 'REINSPECTION'
  surveyorname?: string;
  surveyorid?: string;
  surveyorcontact?: string;
  surveydate?: string;
  status?: SurveyStatus;
  reportpath?: string;
  findings?: string;
  recommendations?: string;
  assessedamount?: number;
}

export interface ClaimSettlement {
  settlementid?: string;
  settlementamount?: number;
  deductions?: number;
  netpayable?: number;
  currencycode?: string;
  payeename?: string;
  paymentmode?: string;
  status?: SettlementStatus;
  approvedby?: string;
  approvedon?: string;
  paidby?: string;
  paidon?: string;
}

export interface ClaimNote {
  noteid?: string;
  notetype?: ClaimNoteType;
  category?: string;
  subcategory?: string;
  subject?: string;
  description?: string;
  createdby?: string;
  createdon?: string;
  email?: string;
  mobilenumber?: string;
}

export interface ClaimLitigation {
  litigationid?: string;
  litigationtype?: string;
  dateoffiling?: string;
  casenumber?: string;
  exgratia?: boolean;
  remarks?: string;
  createdby?: string;
  createdon?: string;
}

export interface ClaimItem {
  claimid: string;
  claimnumber?: string;
  claimsource: ClaimSource;
  status: ClaimStatus;
  intimationdate?: string;
  lossdate?: string;
  lossdescription?: string;
  losstype?: string;
  losslocation?: string;
  claimamount?: number;
  reserveamount?: number;
  settledamount?: number;
  currencycode?: string;
  lob?: string;
  sublob?: string;
  branch?: string;
  region?: string;
  policydetails?: PolicyDetails;
  claimantdetails?: ClaimantDetails;
  workflowdetails?: ClaimWorkflowDetails | ClaimWorkflowDetails[];
  reserves?: ClaimReserve[];
  surveys?: ClaimSurvey[];
  settlements?: ClaimSettlement[];
  notes?: ClaimNote[];
  litigations?: ClaimLitigation[];
  coinsurance?: boolean;
  reinsurance?: boolean;
  auditdetails?: {
    addeddate?: string;
    addedby?: string;
    updateddate?: string;
    updatedby?: string;
  };
}

export interface ClaimFilterParams {
  status?: ClaimStatus | ClaimStatus[];
  claimsource?: ClaimSource | ClaimSource[];
  fromdate?: string;
  todate?: string;
  claimid?: string;
  claimnumber?: string;
  policynumber?: string;
  policyholder?: string;
  assignedto?: string;
  surveyor?: string;
  branch?: string;
  lob?: string;
  sublob?: string;
}

/**
 * Workflow filter parameters for claim workspace
 */
export interface ClaimWorkspaceFilters {
  usertype: 'wf';
  workspacefilter: 'mytasks' | 'pool' | 'team';
  wfrolecode: string;
  wfuserid: string;
  status?: ClaimStatus | ClaimStatus[];
}

export interface ClaimInfoRequired {
  CLAIMDETAILS?: Record<string, unknown>;
  POLICYDETAILS?: Record<string, unknown>;
  CLAIMANTDETAILS?: Record<string, unknown>;
  WORKFLOWDETAILS?: {
    WFREQUESTMASTER?: Record<string, unknown>;
    ALLOWEDACTIONS?: Record<string, unknown>;
  };
  RESERVES?: Record<string, unknown>;
  SURVEYS?: Record<string, unknown>;
  SETTLEMENTS?: Record<string, unknown>;
  NOTES?: Record<string, unknown>;
  AUDITDETAILS?: Record<string, unknown>;
}

// Default info required for workspace listing
const DEFAULT_WORKSPACE_INFO: ClaimInfoRequired = {
  CLAIMDETAILS: {},
  POLICYDETAILS: {},
  CLAIMANTDETAILS: {},
  WORKFLOWDETAILS: {
    WFREQUESTMASTER: {},
    ALLOWEDACTIONS: {},
  },
};

// Full detail info required
const FULL_CLAIM_INFO: ClaimInfoRequired = {
  CLAIMDETAILS: {},
  POLICYDETAILS: {},
  CLAIMANTDETAILS: {},
  WORKFLOWDETAILS: {
    WFREQUESTMASTER: {},
    ALLOWEDACTIONS: {},
  },
  RESERVES: {},
  SURVEYS: {},
  SETTLEMENTS: {},
  NOTES: {},
  AUDITDETAILS: {},
};

// ===== API Functions =====

/**
 * Get all claims with filters
 */
export async function getAllClaims(
  filters: ClaimFilterParams = {},
  infoRequired: ClaimInfoRequired = DEFAULT_WORKSPACE_INFO
): Promise<ClaimItem[]> {
  try {
    const filterparam: Record<string, unknown> = {};

    if (filters.status) {
      filterparam.status = Array.isArray(filters.status) ? filters.status.join(',') : filters.status;
    }
    if (filters.claimsource) {
      filterparam.claimsource = Array.isArray(filters.claimsource)
        ? filters.claimsource.join(',')
        : filters.claimsource;
    }
    if (filters.fromdate) filterparam.FROMDATE = filters.fromdate;
    if (filters.todate) filterparam.TODATE = filters.todate;
    if (filters.claimid) filterparam.claimid = filters.claimid;
    if (filters.claimnumber) filterparam.claimnumber = filters.claimnumber;
    if (filters.policynumber) filterparam.policynumber = filters.policynumber;
    if (filters.policyholder) filterparam.policyholder = filters.policyholder;
    if (filters.assignedto) filterparam.assignedto = filters.assignedto;
    if (filters.surveyor) filterparam.surveyor = filters.surveyor;
    if (filters.branch) filterparam.branch = filters.branch;
    if (filters.lob) filterparam.lob = filters.lob;
    if (filters.sublob) filterparam.sublob = filters.sublob;

    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.GET_ALL, {
      filterparam,
      inforequired: infoRequired,
    });

    if (response.data?.statusCode === 200 && response.data?.response) {
      const data = response.data.response;
      return Array.isArray(data) ? data : [data];
    }

    return [];
  } catch (error) {
    logger.error('ClaimService', 'Failed to fetch claims', error);
    return [];
  }
}

/**
 * Get claim by ID with full details
 */
export async function getClaimById(
  claimId: string,
  infoRequired: ClaimInfoRequired = FULL_CLAIM_INFO
): Promise<ClaimItem | null> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.GET_BY_ID, {
      claimid: claimId,
      inforequired: infoRequired,
    });

    if (response.data?.statusCode === 200 && response.data?.response) {
      const data = response.data.response;
      return Array.isArray(data) ? data[0] : data;
    }

    return null;
  } catch (error) {
    logger.error('ClaimService', 'Failed to fetch claim', error);
    return null;
  }
}

/**
 * Get claims for pool (unassigned items)
 */
export async function getPoolClaims(
  wfrolecode: string,
  wfuserid: string
): Promise<ClaimItem[]> {
  try {
    const claims = await getWorkspaceClaims({
      usertype: 'wf',
      workspacefilter: 'pool',
      wfrolecode,
      wfuserid,
      status: ['INIT', 'OPEN', 'INPR'],
    });
    // Return dummy data if API returns empty (for development/demo)
    if (claims.length === 0) {
      return DUMMY_CLAIMS.filter(c => !c.workflowdetails || !(c.workflowdetails as ClaimWorkflowDetails).assignedto);
    }
    return claims;
  } catch {
    // Return dummy data on API error (for development/demo)
    return DUMMY_CLAIMS.filter(c => !c.workflowdetails || !(c.workflowdetails as ClaimWorkflowDetails).assignedto);
  }
}

/**
 * Get claims assigned to current user
 */
export async function getMyQueueClaims(
  wfrolecode: string,
  wfuserid: string
): Promise<ClaimItem[]> {
  try {
    const claims = await getWorkspaceClaims({
      usertype: 'wf',
      workspacefilter: 'mytasks',
      wfrolecode,
      wfuserid,
      status: ['INIT', 'OPEN', 'INPR', 'SURV', 'UNDR'],
    });
    // Return dummy data if API returns empty (for development/demo)
    if (claims.length === 0) {
      return DUMMY_CLAIMS.filter(c => {
        const wf = c.workflowdetails as ClaimWorkflowDetails;
        return wf?.assignedto === wfuserid;
      });
    }
    return claims;
  } catch {
    // Return dummy data on API error (for development/demo)
    return DUMMY_CLAIMS.filter(c => {
      const wf = c.workflowdetails as ClaimWorkflowDetails;
      return wf?.assignedto === wfuserid;
    });
  }
}

/**
 * Get workspace claims with workflow filters
 */
export async function getWorkspaceClaims(
  filters: ClaimWorkspaceFilters,
  infoRequired: ClaimInfoRequired = DEFAULT_WORKSPACE_INFO
): Promise<ClaimItem[]> {
  try {
    const filterparam: Record<string, unknown> = {
      usertype: filters.usertype,
      workspacefilter: filters.workspacefilter,
      wfrolecode: filters.wfrolecode,
      wfuserid: filters.wfuserid,
    };

    if (filters.status) {
      filterparam.status = Array.isArray(filters.status) ? filters.status.join(',') : filters.status;
    }

    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.GET_ALL, {
      filterparam,
      inforequired: infoRequired,
    });

    if (response.data?.statusCode === 200 && response.data?.response) {
      const data = response.data.response;
      return Array.isArray(data) ? data : [data];
    }

    return [];
  } catch (error) {
    logger.error('ClaimService', 'Failed to fetch workspace claims', error);
    return [];
  }
}

/**
 * Intimate a new claim
 */
export async function intimateClaim(data: {
  policynumber: string;
  lossdate: string;
  lossdescription: string;
  losstype?: string;
  losslocation?: string;
  claimamount?: number;
  claimantdetails?: ClaimantDetails;
  userid: string;
}): Promise<{ claimid: string; claimnumber: string } | null> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.INTIMATE, data);

    if (response.data?.statusCode === 200 && response.data?.response) {
      return response.data.response;
    }

    return null;
  } catch (error) {
    logger.error('ClaimService', 'Failed to intimate claim', error);
    throw error;
  }
}

/**
 * Save claim assignment
 */
export async function saveClaimAssignment(data: {
  claimid: string;
  wfrequestid?: number;
  assignedto: string;
  assignedby: string;
  remarks?: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.SAVE_ASSIGNMENT, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to save claim assignment', error);
    throw error;
  }
}

/**
 * Save claim workflow action
 */
export async function saveClaimAction(data: {
  claimid: string;
  wfrequestid?: number;
  actioncode: string;
  userid: string;
  rolecode: string;
  remarks?: string;
}): Promise<unknown> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.SAVE_ACTION, data);

    if (response.data?.statusCode === 200) {
      return response.data.response;
    }

    throw new Error(response.data?.statusMsg || 'Action failed');
  } catch (error) {
    logger.error('ClaimService', 'Failed to save claim action', error);
    throw error;
  }
}

/**
 * Close claim
 */
export async function closeClaim(data: {
  claimid: string;
  substatus?: string;
  closurereason: string;
  subcategory?: string;
  amount?: number;
  remarks?: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.CLOSE, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to close claim', error);
    throw error;
  }
}

/**
 * Re-open claim
 */
export async function reopenClaim(data: {
  claimid: string;
  reason: string;
  reservetype?: string;
  amount?: number;
  remarks?: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.REOPEN, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to reopen claim', error);
    throw error;
  }
}

/**
 * Save claim reserve
 */
export async function saveClaimReserve(data: {
  claimid: string;
  reservetype: string;
  amount: number;
  remarks?: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.SAVE_RESERVE, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to save reserve', error);
    throw error;
  }
}

/**
 * Save claim survey
 */
export async function saveClaimSurvey(data: {
  claimid: string;
  surveytype: string;
  surveyorid: string;
  surveydate?: string;
  remarks?: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.SAVE_SURVEY, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to save survey', error);
    throw error;
  }
}

/**
 * Waive survey
 */
export async function waiveClaimSurvey(data: {
  claimid: string;
  reason: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.WAIVE_SURVEY, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to waive survey', error);
    throw error;
  }
}

/**
 * Save claim settlement
 */
export async function saveClaimSettlement(data: {
  claimid: string;
  settlementamount: number;
  deductions?: number;
  payeename: string;
  paymentmode: string;
  remarks?: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.SAVE_SETTLEMENT, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to save settlement', error);
    throw error;
  }
}

/**
 * Save claim note
 */
export async function saveClaimNote(data: {
  claimid: string;
  notetype: ClaimNoteType;
  category?: string;
  subcategory?: string;
  subject: string;
  description: string;
  email?: string;
  mobilenumber?: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.SAVE_NOTE, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to save note', error);
    throw error;
  }
}

/**
 * Save claim litigation
 */
export async function saveClaimLitigation(data: {
  claimid: string;
  litigationtype: string;
  dateoffiling: string;
  casenumber?: string;
  exgratia?: boolean;
  remarks?: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.SAVE_LITIGATION, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to save litigation', error);
    throw error;
  }
}

/**
 * Save claim communication
 */
export async function saveClaimCommunication(data: {
  claimid: string;
  communicationtype: 'EMAIL' | 'SMS' | 'CALL';
  recipient: string;
  subject?: string;
  message: string;
  userid: string;
}): Promise<boolean> {
  try {
    const response = await apiClient.post(API_ENDPOINTS.CLAIMS.SAVE_COMMUNICATION, data);
    return response.data?.statusCode === 200;
  } catch (error) {
    logger.error('ClaimService', 'Failed to save communication', error);
    throw error;
  }
}

// ===== Helper Functions =====

/**
 * Get claim status label
 */
export function getClaimStatusLabel(status: ClaimStatus): string {
  const labels: Record<ClaimStatus, string> = {
    INIT: 'Initiated',
    OPEN: 'Open',
    INPR: 'In Progress',
    UNDR: 'Under Review',
    SURV: 'Survey Pending',
    APPR: 'Approved',
    REJT: 'Rejected',
    SETL: 'Settled',
    PAID: 'Paid',
    CLSD: 'Closed',
    REOP: 'Re-opened',
    LITG: 'In Litigation',
    HOLD: 'On Hold',
    CNCL: 'Cancelled',
  };
  return labels[status] || status;
}

/**
 * Get claim source label
 */
export function getClaimSourceLabel(source: ClaimSource): string {
  const labels: Record<ClaimSource, string> = {
    MOTR: 'Motor',
    HLTH: 'Health',
    PROP: 'Property',
    LIAB: 'Liability',
    MARN: 'Marine',
    ENGR: 'Engineering',
    MISC: 'Miscellaneous',
  };
  return labels[source] || source;
}

/**
 * Get claim status color classes
 */
export function getClaimStatusColor(status: ClaimStatus): {
  bg: string;
  text: string;
  darkBg: string;
  darkText: string;
} {
  const colors: Record<ClaimStatus, { bg: string; text: string; darkBg: string; darkText: string }> = {
    INIT: { bg: 'bg-blue-100', text: 'text-blue-700', darkBg: 'dark:bg-blue-900/30', darkText: 'dark:text-blue-400' },
    OPEN: { bg: 'bg-cyan-100', text: 'text-cyan-700', darkBg: 'dark:bg-cyan-900/30', darkText: 'dark:text-cyan-400' },
    INPR: { bg: 'bg-amber-100', text: 'text-amber-700', darkBg: 'dark:bg-amber-900/30', darkText: 'dark:text-amber-400' },
    UNDR: { bg: 'bg-purple-100', text: 'text-purple-700', darkBg: 'dark:bg-purple-900/30', darkText: 'dark:text-purple-400' },
    SURV: { bg: 'bg-indigo-100', text: 'text-indigo-700', darkBg: 'dark:bg-indigo-900/30', darkText: 'dark:text-indigo-400' },
    APPR: { bg: 'bg-emerald-100', text: 'text-emerald-700', darkBg: 'dark:bg-emerald-900/30', darkText: 'dark:text-emerald-400' },
    REJT: { bg: 'bg-rose-100', text: 'text-rose-700', darkBg: 'dark:bg-rose-900/30', darkText: 'dark:text-rose-400' },
    SETL: { bg: 'bg-teal-100', text: 'text-teal-700', darkBg: 'dark:bg-teal-900/30', darkText: 'dark:text-teal-400' },
    PAID: { bg: 'bg-green-100', text: 'text-green-700', darkBg: 'dark:bg-green-900/30', darkText: 'dark:text-green-400' },
    CLSD: { bg: 'bg-slate-100', text: 'text-slate-700', darkBg: 'dark:bg-slate-900/30', darkText: 'dark:text-slate-400' },
    REOP: { bg: 'bg-orange-100', text: 'text-orange-700', darkBg: 'dark:bg-orange-900/30', darkText: 'dark:text-orange-400' },
    LITG: { bg: 'bg-red-100', text: 'text-red-700', darkBg: 'dark:bg-red-900/30', darkText: 'dark:text-red-400' },
    HOLD: { bg: 'bg-yellow-100', text: 'text-yellow-700', darkBg: 'dark:bg-yellow-900/30', darkText: 'dark:text-yellow-400' },
    CNCL: { bg: 'bg-gray-100', text: 'text-gray-700', darkBg: 'dark:bg-gray-900/30', darkText: 'dark:text-gray-400' },
  };
  return colors[status] || colors.INIT;
}

/**
 * Get note type label
 */
export function getNoteTypeLabel(type: ClaimNoteType): string {
  const labels: Record<ClaimNoteType, string> = {
    GENL: 'General',
    SURV: 'Survey Related',
    APPR: 'Approval Related',
    SETL: 'Settlement Related',
    LITG: 'Litigation',
    COMM: 'Communication',
  };
  return labels[type] || type;
}

/**
 * Get survey status label
 */
export function getSurveyStatusLabel(status: SurveyStatus): string {
  const labels: Record<SurveyStatus, string> = {
    PEND: 'Pending',
    INPR: 'In Progress',
    COMP: 'Completed',
    WAIV: 'Waived',
  };
  return labels[status] || status;
}

/**
 * Get approval status label
 */
export function getApprovalStatusLabel(status: ApprovalStatus): string {
  const labels: Record<ApprovalStatus, string> = {
    PEND: 'Pending',
    APPR: 'Approved',
    REJT: 'Rejected',
    ESCL: 'Escalated',
  };
  return labels[status] || status;
}

/**
 * Get settlement status label
 */
export function getSettlementStatusLabel(status: SettlementStatus): string {
  const labels: Record<SettlementStatus, string> = {
    DRFT: 'Draft',
    PEND: 'Pending Approval',
    APPR: 'Approved',
    REJT: 'Rejected',
    PAID: 'Paid',
  };
  return labels[status] || status;
}

// ===== Dummy Data for Development =====

/**
 * Dummy claims for development/demo when API returns empty
 */
export const DUMMY_CLAIMS: ClaimItem[] = [
  {
    claimid: 'CLM-2025-000001',
    claimnumber: 'CLM-2025-000001',
    claimsource: 'MOTR',
    status: 'OPEN',
    intimationdate: '2025-01-02T10:30:00Z',
    lossdate: '2025-01-01T14:00:00Z',
    lossdescription: 'Vehicle collision at highway junction. Front bumper and headlights damaged.',
    losstype: 'Accident',
    losslocation: 'NH-48, Near Gurugram Toll Plaza',
    claimamount: 85000,
    reserveamount: 75000,
    lob: 'MOTR',
    sublob: 'PVT',
    policydetails: {
      policyid: 'POL-2024-100234',
      policynumber: 'MOTR/PVT/2024/100234',
      policyholder: 'Rajesh Kumar Sharma',
      lob: 'MOTR',
      sublob: 'PVT',
      productname: 'Comprehensive Motor Insurance',
      suminsured: 800000,
      effectivedate: '2024-06-15',
      expirydate: '2025-06-14',
    },
    claimantdetails: {
      claimantid: 'CLMT-001',
      claimantname: 'Rajesh Kumar Sharma',
      claimanttype: 'INSURED',
      contactnumber: '+91-9876543210',
      email: 'rajesh.sharma@email.com',
      address: '45, Sector 22, Gurugram, Haryana - 122015',
    },
    workflowdetails: {
      wfrequestid: 1001,
      workflowstatus: 'OPEN',
      allowedactions: [
        { actioncode: 'ASSIGN', actionname: 'Assign' },
        { actioncode: 'SURVEY', actionname: 'Initiate Survey' },
      ],
    },
    auditdetails: {
      addeddate: '2025-01-02T10:30:00Z',
      addedby: 'SYSTEM',
    },
  },
  {
    claimid: 'CLM-2025-000002',
    claimnumber: 'CLM-2025-000002',
    claimsource: 'PROP',
    status: 'INPR',
    intimationdate: '2024-12-28T09:15:00Z',
    lossdate: '2024-12-27T03:00:00Z',
    lossdescription: 'Fire damage to warehouse section B. Electrical short circuit suspected.',
    losstype: 'Fire',
    losslocation: 'Industrial Area, Phase 2, Noida',
    claimamount: 2500000,
    reserveamount: 2000000,
    lob: 'PROP',
    sublob: 'FIRE',
    policydetails: {
      policyid: 'POL-2024-200567',
      policynumber: 'FIRE/IND/2024/200567',
      policyholder: 'Apex Manufacturing Pvt Ltd',
      lob: 'PROP',
      sublob: 'FIRE',
      productname: 'Standard Fire & Special Perils',
      suminsured: 50000000,
      effectivedate: '2024-04-01',
      expirydate: '2025-03-31',
    },
    claimantdetails: {
      claimantid: 'CLMT-002',
      claimantname: 'Vikram Malhotra',
      claimanttype: 'INSURED',
      contactnumber: '+91-9988776655',
      email: 'vikram@apexmfg.com',
      address: 'Plot 45, Industrial Area Phase 2, Noida - 201301',
    },
    workflowdetails: {
      wfrequestid: 1002,
      workflowstatus: 'INPR',
      assignedto: 'CLMH001',
      assignedby: 'ADMIN001',
      assignedon: '2024-12-28T11:00:00Z',
      allowedactions: [
        { actioncode: 'SURVEY', actionname: 'Initiate Survey' },
        { actioncode: 'RESERVE', actionname: 'Update Reserve' },
        { actioncode: 'APPROVE', actionname: 'Submit for Approval' },
      ],
    },
    surveys: [
      {
        surveyid: 'SURV-001',
        surveytype: 'SPOT',
        surveyorname: 'M.K. Singh & Associates',
        surveyorid: 'SURV001',
        surveydate: '2024-12-29',
        status: 'COMP',
        findings: 'Fire originated from electrical panel in section B',
        assessedamount: 1850000,
      },
    ],
    auditdetails: {
      addeddate: '2024-12-28T09:15:00Z',
      addedby: 'SYSTEM',
      updateddate: '2024-12-30T14:20:00Z',
      updatedby: 'CLMH001',
    },
  },
];
