import { apiClient } from '@/utils/apiClient'
import { RI_API_ENDPOINTS } from '@/constants/reinsurance/api'
import type {
    GenericAPIResponse,
    SaveClaimRequest,
    SaveClaimResponse,
    GetClaimDetailsRequest,
    GetClaimDetailsResponse,
    ClaimDetail,
    ApproveClaimRequest,
    ApproveClaimResponse,
    UndoClaimRegistrationRequest,
    UndoClaimRegistrationResponse,
    UndoClaimApprovalRequest,
    UndoClaimApprovalResponse,
    UpdateClaimStatusRequest,
    UpdateClaimStatusResponse,
} from '@/types/reinsurance'

const ENDPOINTS = RI_API_ENDPOINTS.CLAIMS.CLAIMS

export const claimsService = {
    /**
     * SaveClaim — REGISTRATION / INVESTIGATION / ASSESSMENT
     * Creates or updates claim reserves with treaty-wise breakdown.
     */
    saveClaim: async (
        request: SaveClaimRequest
    ): Promise<GenericAPIResponse<SaveClaimResponse>> => {
        const response = await apiClient.post<
            GenericAPIResponse<SaveClaimResponse>
        >(ENDPOINTS.SAVE, request)
        return response.data
    },

    /**
     * GetClaimDetails — returns claim(s) for a policy with optional sections.
     * Pass claimid to get a single claim, omit for all claims on the policy.
     */
    getClaimDetails: async (
        request: GetClaimDetailsRequest
    ): Promise<ClaimDetail[]> => {
        const response = await apiClient.post<
            GenericAPIResponse<GetClaimDetailsResponse>
        >(ENDPOINTS.GET_DETAILS, request)
        if (response.data.statusCode === 200) {
            return response.data.response?.claimdetail ?? []
        }
        return []
    },

    /**
     * GetClaimDetails — raw response (includes messages for error handling).
     */
    getClaimDetailsRaw: async (
        request: GetClaimDetailsRequest
    ): Promise<GenericAPIResponse<GetClaimDetailsResponse>> => {
        const response = await apiClient.post<
            GenericAPIResponse<GetClaimDetailsResponse>
        >(ENDPOINTS.GET_DETAILS, request)
        return response.data
    },

    /**
     * ApproveClaim — approve claim covers, creates recovery records and updates reserves.
     */
    approveClaim: async (
        request: ApproveClaimRequest
    ): Promise<GenericAPIResponse<ApproveClaimResponse>> => {
        const response = await apiClient.post<
            GenericAPIResponse<ApproveClaimResponse>
        >(ENDPOINTS.APPROVE, request)
        return response.data
    },

    /**
     * UndoClaimRegistration — reverses a claim registration (deletes all related records).
     */
    undoClaimRegistration: async (
        request: UndoClaimRegistrationRequest
    ): Promise<GenericAPIResponse<UndoClaimRegistrationResponse>> => {
        const response = await apiClient.post<
            GenericAPIResponse<UndoClaimRegistrationResponse>
        >(ENDPOINTS.UNDO_REGISTRATION, request)
        return response.data
    },

    /**
     * UndoClaimApproval — reverses a specific claim approval.
     */
    undoClaimApproval: async (
        request: UndoClaimApprovalRequest
    ): Promise<GenericAPIResponse<UndoClaimApprovalResponse>> => {
        const response = await apiClient.post<
            GenericAPIResponse<UndoClaimApprovalResponse>
        >(ENDPOINTS.UNDO_APPROVAL, request)
        return response.data
    },

    /**
     * UpdateClaimStatus — close/reopen claim covers and release reserves.
     */
    updateClaimStatus: async (
        request: UpdateClaimStatusRequest
    ): Promise<GenericAPIResponse<UpdateClaimStatusResponse>> => {
        const response = await apiClient.post<
            GenericAPIResponse<UpdateClaimStatusResponse>
        >(ENDPOINTS.UPDATE_STATUS, request)
        return response.data
    },
}
