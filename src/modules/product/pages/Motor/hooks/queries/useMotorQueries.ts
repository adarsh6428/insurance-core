/**
 * Motor React Query Hooks
 * All server-state queries and mutations for the Motor module
 */
import { useMutation, useQuery } from '@tanstack/react-query'

import type {
    IMotorFormData,
    MotorAttributeType,
    MotorWorkflowAction,
    IMotorWorkspaceFilters,
    IMotorSuggestionRequest,
    IMotorSuggestionPlan,
    IMotorPlanCalcRequest,
} from '../../types/motor.types'
import { motorQuotationService } from '../../services/motorQuotationService'
import type { IMotorCalcAndSaveResult } from '../../services/motorQuotationService'
import { motorProductService } from '../../services/motorProductService'
import { motorVehicleService } from '../../services/motorVehicleService'
import { motorWorkflowService } from '../../services/motorWorkflowService'

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const motorQueryKeys = {
    all: ['motor'] as const,
    productData: (productId: string, lob: string, sublob: string) =>
        ['motor', 'productData', productId, lob, sublob] as const,
    allQuotations: (filters: Partial<IMotorWorkspaceFilters>) =>
        ['motor', 'quotations', filters] as const,
    quotationGroup: (groupId: string) =>
        ['motor', 'quotationGroup', groupId] as const,
    quotationAttribute: (
        quotationId: string,
        attributeType: MotorAttributeType
    ) => ['motor', 'attribute', quotationId, attributeType] as const,
    quotationInfo: (quotationId: string) =>
        ['motor', 'quotationInfo', quotationId] as const,
    makeModels: (key: string) => ['motor', 'makeModels', key] as const,
    productSuggestion: (request: IMotorSuggestionRequest | null) =>
        ['motor', 'productSuggestion', request] as const,
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export const useMotorProductData = (
    productId: number,
    lob: string,
    sublob: string
) =>
    useQuery({
        queryKey: motorQueryKeys.productData(String(productId), lob, sublob),
        queryFn: () =>
            motorProductService.getMotorProductData(productId, lob, sublob),
        enabled: !!productId && !!lob && !!sublob,
        staleTime: 30 * 60 * 1000,
    })

export const useAllMotorQuotations = (
    filters: Partial<IMotorWorkspaceFilters> = {}
) =>
    useQuery({
        queryKey: motorQueryKeys.allQuotations(filters),
        queryFn: () => motorQuotationService.getAllQuotations(filters),
        staleTime: 30 * 1000,
    })

export const useMotorQuotationGroup = (groupId: string, enabled = true) =>
    useQuery({
        queryKey: motorQueryKeys.quotationGroup(groupId),
        queryFn: () => motorQuotationService.getQuotationGroup(groupId),
        enabled: !!groupId && enabled,
        staleTime: 10 * 60 * 1000,
    })

export const useMotorQuotationInfo = (quotationId: string, enabled = true) =>
    useQuery({
        queryKey: motorQueryKeys.quotationInfo(quotationId),
        queryFn: () => motorQuotationService.getQuotationInfo(quotationId),
        enabled: !!quotationId && enabled,
        staleTime: 10 * 60 * 1000,
    })

export const useMotorAttribute = (
    quotationId: string,
    attributeType: MotorAttributeType,
    enabled = true
) =>
    useQuery({
        queryKey: motorQueryKeys.quotationAttribute(quotationId, attributeType),
        queryFn: () =>
            motorQuotationService.getQuotationAttribute({
                quotationid: quotationId,
                attributetype: attributeType,
            }),
        enabled: !!quotationId && !!attributeType && enabled,
        staleTime: 10 * 60 * 1000,
    })

export const useMotorMakeModels = (
    lob: string,
    sublob: string,
    enabled = true
) =>
    useQuery({
        queryKey: motorQueryKeys.makeModels(`${lob}_${sublob}`),
        queryFn: () => motorVehicleService.getMakeModels(lob, sublob),
        enabled: !!lob && !!sublob && enabled,
        staleTime: 30 * 60 * 1000,
    })

export const useMotorProductSuggestion = (
    request: IMotorSuggestionRequest | null,
    enabled = true
) =>
    useQuery<IMotorSuggestionPlan[]>({
        queryKey: motorQueryKeys.productSuggestion(request),
        queryFn: () => motorProductService.getMotorProductSuggestion(request!),
        enabled:
            enabled && !!request?.productid && !!request?.param?.REGISTRATIONNO,
        staleTime: 10 * 60 * 1000,
    })

// ─── Mutations ────────────────────────────────────────────────────────────────

export const useCreateMotorQuotationGroup = () =>
    useMutation({
        mutationFn: motorQuotationService.saveQuotationGroup,
    })

export const useSaveMotorQuotationAttribute = () =>
    useMutation({
        mutationFn: motorQuotationService.saveQuotationAttribute,
    })

export const useMotorValidateAndCalculate = () =>
    useMutation({
        mutationFn: (data: {
            quotationid: string
            formData: Partial<IMotorFormData>
        }) => motorQuotationService.validateAndCalculate(data),
    })

export const useMotorCalculateFromPlan = () =>
    useMutation({
        mutationFn: (req: IMotorPlanCalcRequest) =>
            motorQuotationService.calculateFromPlan(req),
    })

export const useMotorCalculateAndSave = () =>
    useMutation<IMotorCalcAndSaveResult, Error, IMotorPlanCalcRequest>({
        mutationFn: (req: IMotorPlanCalcRequest) =>
            motorQuotationService.calculateAndSave(req),
    })

export const useCloneMotorQuotation = () =>
    useMutation({
        mutationFn: motorQuotationService.cloneQuotation,
    })

export const useDeactivateMotorQuotation = () =>
    useMutation({
        mutationFn: motorQuotationService.deactivateQuotation,
    })

export const useCreateMotorProposal = () =>
    useMutation({
        mutationFn: motorWorkflowService.createProposal,
    })

export const useSaveMotorWorkflowAction = () =>
    useMutation({
        mutationFn: (data: {
            quotationId: string
            action: MotorWorkflowAction
            remarks?: string
            wfRequestId?: string
        }) =>
            motorWorkflowService.saveWorkflowAction({
                quotationid: data.quotationId,
                wfRequestId: data.wfRequestId,
                action: data.action,
                remarks: data.remarks,
            }),
    })
