import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { workflowConfigService } from '../../services/WorkflowConfig/workflowConfigService'
import { useAuthStore } from '@/store/authStore'
import type {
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
} from '../../types/WorkflowConfig/workflowConfig.types'

// --- Query Keys ---

export const workflowConfigKeys = {
    all: ['workflowConfig'] as const,
    processTypes: (params: WFProcessTypeRequest) =>
        [...workflowConfigKeys.all, 'processTypes', params] as const,
    actions: (params: WFActionRequest) =>
        [...workflowConfigKeys.all, 'actions', params] as const,
    states: (params: WFStateRequest) =>
        [...workflowConfigKeys.all, 'states', params] as const,
    transitions: (params: WFTransitionRequest) =>
        [...workflowConfigKeys.all, 'transitions', params] as const,
    allowedActions: (params: WFAllowedActionsRequest) =>
        [...workflowConfigKeys.all, 'allowedActions', params] as const,
    roleMappings: (params: WFRoleMappingRequest) =>
        [...workflowConfigKeys.all, 'roleMappings', params] as const,
    stateActionMap: (params: WFStateActionMapRequest) =>
        [...workflowConfigKeys.all, 'stateActionMap', params] as const,
    activities: (params: WFActivityRequest) =>
        [...workflowConfigKeys.all, 'activities', params] as const,
    transitionActivities: (params: WFTransitionActivityRequest) =>
        [...workflowConfigKeys.all, 'transitionActivities', params] as const,
}

// --- Query Hooks ---

export function useProcessTypes(params: WFProcessTypeRequest, enabled = true) {
    return useQuery({
        queryKey: workflowConfigKeys.processTypes(params),
        queryFn: () => workflowConfigService.getProcessTypes(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

export function useWFActions(params: WFActionRequest, enabled = true) {
    return useQuery({
        queryKey: workflowConfigKeys.actions(params),
        queryFn: () => workflowConfigService.getActions(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

export function useWFStates(params: WFStateRequest, enabled = true) {
    return useQuery({
        queryKey: workflowConfigKeys.states(params),
        queryFn: () => workflowConfigService.getStates(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

export function useWFTransitions(params: WFTransitionRequest, enabled = true) {
    return useQuery({
        queryKey: workflowConfigKeys.transitions(params),
        queryFn: () => workflowConfigService.getTransitions(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

export function useWFAllowedActions(
    params: WFAllowedActionsRequest,
    enabled = true
) {
    return useQuery({
        queryKey: workflowConfigKeys.allowedActions(params),
        queryFn: () => workflowConfigService.getAllowedActions(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

export function useWFRoleMappings(
    params: WFRoleMappingRequest,
    enabled = true
) {
    return useQuery({
        queryKey: workflowConfigKeys.roleMappings(params),
        queryFn: () => workflowConfigService.getRoleMappings(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

export function useWFStateActionMap(
    params: WFStateActionMapRequest,
    enabled = true
) {
    return useQuery({
        queryKey: workflowConfigKeys.stateActionMap(params),
        queryFn: () => workflowConfigService.getStateActionMap(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

export function useWFActivities(params: WFActivityRequest, enabled = true) {
    return useQuery({
        queryKey: workflowConfigKeys.activities(params),
        queryFn: () => workflowConfigService.getActivities(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

export function useWFTransitionActivities(
    params: WFTransitionActivityRequest,
    enabled = true
) {
    return useQuery({
        queryKey: workflowConfigKeys.transitionActivities(params),
        queryFn: () => workflowConfigService.getTransitionActivities(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

// --- Mutation Hook ---

// Delete methods that use guidid instead of the entity's own ID field
const GUID_DELETE_METHODS = new Set([
    'DeleteWFStateMaster',
    'DeleteWFTransitionMaster',
])

// Map entity ID field to guidid for delete calls
const GUID_ID_FIELDS: Record<string, string> = {
    DeleteWFStateMaster: 'wfstateid',
    DeleteWFTransitionMaster: 'transitionid',
}

// Map entity PK field to `id` for delete calls where the entity's PK isn't named `id`
const ID_REMAP_FIELDS: Record<string, string> = {
    DeleteWFStateRoleMapping: 'wfstateroleid',
    DeleteWFStateActionMap: 'stateactionid',
}

// Map methodname prefix to the query key segment to invalidate
const METHOD_TO_QUERY_KEY: Record<string, string> = {
    WFStateMaster: 'states',
    WFStateRoleMapping: 'roleMappings',
    WFActionMaster: 'actions',
    WFStateActionMap: 'stateActionMap',
    WFTransitionMaster: 'transitions',
    WFTransitionAllowedActions: 'allowedActions',
    WFActivityMaster: 'activities',
    WFProcessTypeMaster: 'processTypes',
}

function getQueryKeyForMethod(methodname: string): string | null {
    // Extract entity name: "SaveWFStateMaster" → "WFStateMaster"
    const entity = methodname.replace(/^(Save|Update|Delete)/, '')
    return METHOD_TO_QUERY_KEY[entity] || null
}

export function useWorkflowBatchCrud() {
    const queryClient = useQueryClient()
    const { selectedConfig } = useAuthStore()

    return useMutation({
        mutationFn: async (paramsList: WFCrudRequest[]) => {
            const companycode = selectedConfig?.companycode || undefined
            const regcode = selectedConfig?.regcode || undefined

            const results = []
            for (const params of paramsList) {
                const reqObj = params.req as Record<string, unknown>
                const enrichedReq = { ...reqObj, companycode, regcode }
                const result =
                    await workflowConfigService.saveOrDeleteOperation({
                        ...params,
                        req: enrichedReq,
                    })
                results.push(result)
            }
            return results
        },
        onSuccess: (_data, variables) => {
            // Invalidate only the relevant query key once
            const methodname = variables[0]?.methodname
            if (methodname) {
                const querySegment = getQueryKeyForMethod(methodname)
                if (querySegment) {
                    queryClient.invalidateQueries({
                        queryKey: [...workflowConfigKeys.all, querySegment],
                    })
                    return
                }
            }
            queryClient.invalidateQueries({ queryKey: workflowConfigKeys.all })
        },
    })
}

export function useWorkflowCrud() {
    const queryClient = useQueryClient()
    const { selectedConfig } = useAuthStore()

    return useMutation({
        mutationFn: (params: WFCrudRequest) => {
            const companycode = selectedConfig?.companycode || undefined
            const regcode = selectedConfig?.regcode || undefined
            const isDelete = params.methodname.startsWith('Delete')
            const reqObj = params.req as Record<string, unknown>
            let enrichedReq: Record<string, unknown> = {
                ...reqObj,
                companycode,
                regcode,
            }

            if (isDelete) {
                // For State/Transition deletes, map entity ID to guidid
                if (GUID_DELETE_METHODS.has(params.methodname)) {
                    const idField = GUID_ID_FIELDS[params.methodname]
                    if (idField && reqObj[idField]) {
                        enrichedReq = { guidid: reqObj[idField], companycode }
                    }
                }
                // For RoleMapping/StateActionMap deletes, remap named PK to `id`
                else if (ID_REMAP_FIELDS[params.methodname]) {
                    const pkField = ID_REMAP_FIELDS[params.methodname]
                    enrichedReq = { id: reqObj[pkField], companycode }
                }
            }

            return workflowConfigService.saveOrDeleteOperation({
                ...params,
                req: enrichedReq,
            })
        },
        onSuccess: (_data, variables) => {
            const querySegment = getQueryKeyForMethod(variables.methodname)
            if (querySegment) {
                queryClient.invalidateQueries({
                    queryKey: [...workflowConfigKeys.all, querySegment],
                })
            } else {
                queryClient.invalidateQueries({
                    queryKey: workflowConfigKeys.all,
                })
            }
        },
    })
}
