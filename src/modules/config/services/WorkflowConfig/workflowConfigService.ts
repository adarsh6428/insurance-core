import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import type {
    WFProcessTypeMaster,
    WFActionMaster,
    WFStateMaster,
    WFTransitionMaster,
    WFTransitionAllowedAction,
    WFStateRoleMapping,
    WFStateActionMap,
    WFActivityMaster,
    WFTransitionActionActivity,
    WFProcessTypeRequest,
    WFActionRequest,
    WFStateRequest,
    WFTransitionRequest,
    WFAllowedActionsRequest,
    WFRoleMappingRequest,
    WFStateActionMapRequest,
    WFActivityRequest,
    WFTransitionActivityRequest,
    WFCrudRequest,
    WFApiResponse,
} from '../../types/WorkflowConfig/workflowConfig.types'

const ENDPOINTS = API_ENDPOINTS.WORKFLOW_CONFIG

// --- GET endpoints ---

export async function getProcessTypes(params: WFProcessTypeRequest) {
    const response = await apiClient.post<WFApiResponse<WFProcessTypeMaster[]>>(
        ENDPOINTS.GET_PROCESS_TYPES,
        params
    )
    return response?.data
}

export async function getActions(params: WFActionRequest) {
    const response = await apiClient.post<WFApiResponse<WFActionMaster[]>>(
        ENDPOINTS.GET_ACTIONS,
        params
    )
    return response?.data
}

export async function getStates(params: WFStateRequest) {
    const response = await apiClient.post<WFApiResponse<WFStateMaster[]>>(
        ENDPOINTS.GET_STATES,
        params
    )
    return response?.data
}

export async function getTransitions(params: WFTransitionRequest) {
    const response = await apiClient.post<WFApiResponse<WFTransitionMaster[]>>(
        ENDPOINTS.GET_TRANSITIONS,
        params
    )
    return response?.data
}

export async function getAllowedActions(params: WFAllowedActionsRequest) {
    const response = await apiClient.post<
        WFApiResponse<WFTransitionAllowedAction[]>
    >(ENDPOINTS.GET_ALLOWED_ACTIONS, params)
    return response?.data
}

export async function getRoleMappings(params: WFRoleMappingRequest) {
    const response = await apiClient.post<WFApiResponse<WFStateRoleMapping[]>>(
        ENDPOINTS.GET_ROLE_MAPPINGS,
        params
    )
    return response?.data
}

export async function getStateActionMap(params: WFStateActionMapRequest) {
    const response = await apiClient.post<WFApiResponse<WFStateActionMap[]>>(
        ENDPOINTS.GET_STATE_ACTION_MAP,
        params
    )
    return response?.data
}

export async function getActivities(params: WFActivityRequest) {
    const response = await apiClient.post<WFApiResponse<WFActivityMaster[]>>(
        ENDPOINTS.GET_ACTIVITIES,
        params
    )
    return response?.data
}

export async function getTransitionActivities(
    params: WFTransitionActivityRequest
) {
    const response = await apiClient.post<
        WFApiResponse<WFTransitionActionActivity[]>
    >(ENDPOINTS.GET_TRANSITION_ACTIVITIES, params)
    return response?.data
}

// --- Methodname to endpoint mapping ---

const SAVE_ENDPOINT_MAP: Record<string, string> = {
    SaveWFProcessTypeMaster: ENDPOINTS.SAVE_PROCESS_TYPE,
    SaveWFActionMaster: ENDPOINTS.SAVE_ACTION,
    SaveWFActivityMaster: ENDPOINTS.SAVE_ACTIVITY,
    SaveWFStateMaster: ENDPOINTS.SAVE_STATE,
    SaveWFTransitionMaster: ENDPOINTS.SAVE_TRANSITION,
    SaveWFTransitionAllowedActions: ENDPOINTS.SAVE_ALLOWED_ACTIONS,
    SaveWFStateRoleMapping: ENDPOINTS.SAVE_ROLE_MAPPING,
    SaveWFStateActionMap: ENDPOINTS.SAVE_STATE_ACTION_MAP,
    SaveWFTransitionActionActivity: ENDPOINTS.SAVE_TRANSITION_ACTIVITY,
}

const DELETE_ENDPOINT_MAP: Record<string, string> = {
    DeleteWFProcessTypeMaster: ENDPOINTS.DELETE_PROCESS_TYPE,
    DeleteWFActionMaster: ENDPOINTS.DELETE_ACTION,
    DeleteWFActivityMaster: ENDPOINTS.DELETE_ACTIVITY,
    DeleteWFStateMaster: ENDPOINTS.DELETE_STATE,
    DeleteWFTransitionMaster: ENDPOINTS.DELETE_TRANSITION,
    DeleteWFTransitionAllowedActions: ENDPOINTS.DELETE_ALLOWED_ACTIONS,
    DeleteWFStateRoleMapping: ENDPOINTS.DELETE_ROLE_MAPPING,
    DeleteWFStateActionMap: ENDPOINTS.DELETE_STATE_ACTION_MAP,
    DeleteWFTransitionActionActivity: ENDPOINTS.DELETE_TRANSITION_ACTIVITY,
}

// Update methodnames also map to Save endpoints (same endpoint for create & update)
const UPDATE_ENDPOINT_MAP: Record<string, string> = {
    UpdateWFProcessTypeMaster: ENDPOINTS.SAVE_PROCESS_TYPE,
    UpdateWFActionMaster: ENDPOINTS.SAVE_ACTION,
    UpdateWFActivityMaster: ENDPOINTS.SAVE_ACTIVITY,
    UpdateWFStateMaster: ENDPOINTS.SAVE_STATE,
    UpdateWFTransitionMaster: ENDPOINTS.SAVE_TRANSITION,
    UpdateWFTransitionAllowedActions: ENDPOINTS.SAVE_ALLOWED_ACTIONS,
    UpdateWFStateRoleMapping: ENDPOINTS.SAVE_ROLE_MAPPING,
    UpdateWFStateActionMap: ENDPOINTS.SAVE_STATE_ACTION_MAP,
    UpdateWFTransitionActionActivity: ENDPOINTS.SAVE_TRANSITION_ACTIVITY,
}

const ENDPOINT_MAP: Record<string, string> = {
    ...SAVE_ENDPOINT_MAP,
    ...UPDATE_ENDPOINT_MAP,
    ...DELETE_ENDPOINT_MAP,
}

// --- Save/Delete Operations (direct endpoints) ---

export async function saveOrDeleteOperation(params: WFCrudRequest) {
    const endpoint = ENDPOINT_MAP[params.methodname]
    if (endpoint) {
        const response = await apiClient.post<WFApiResponse<unknown>>(
            endpoint,
            params.req
        )
        return response?.data
    }
    // Fallback to CommonCRUDOperation for unmapped methods
    const response = await apiClient.post<WFApiResponse<unknown>>(
        ENDPOINTS.CRUD,
        params
    )
    return response?.data
}

// --- CRUD Operation (legacy — kept for backward compatibility) ---

export async function crudOperation(params: WFCrudRequest) {
    return saveOrDeleteOperation(params)
}

// --- Service object ---

export const workflowConfigService = {
    getProcessTypes,
    getActions,
    getStates,
    getTransitions,
    getAllowedActions,
    getRoleMappings,
    getStateActionMap,
    getActivities,
    getTransitionActivities,
    crudOperation,
    saveOrDeleteOperation,
}

export default workflowConfigService
