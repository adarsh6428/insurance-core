/**
 * useGTLSaveFlow - Step-wise save orchestration for GTL quotations
 *
 * Mirrors useGHISaveFlow.ts pattern adapted for GTL:
 * 1. Create Quotation Group -> get quotationgroupid
 * 2. Create DRAFT Quotation immediately after group -> get quotationid
 * 3. Save step data via SaveQuotationAttribute with attributetype = original keywordsection
 * 4. Attribute-level ID routing: RISKPAGE/COVERSECTION saved with quotationid;
 *    all other types saved with quotationgroupid only
 * 5. Save full quotation via SaveQuotation at Review step
 */
import React, { useCallback, useRef } from 'react'

import { getTodayApiFormat } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { storage } from '@/hooks/useStorage'
import { checkFieldVisibility } from '@/services/productConfig/dependencies'
import { parseKeywordMetadata } from '@/services/productConfig/fieldUtils'
import type { ProductConfig } from '@/services/productConfig/types'
import { useUIStore } from '@/store'
import { logger } from '@/utils'
import type { StepDefinition } from '@nvest-solutions/common-react-components'
import { createWizardMeta } from '@modules/product/pages/NewBusiness/Shared/utils'

import {
    GTL_ATTRIBUTE_TYPES,
    GTL_WIZARD_STEPS,
    GTL_RECORD_STATUS,
    GTL_PLAN_STATUS,
} from '../../constants/gtl'
import {
    saveQuotationGroup,
    saveCustomerData,
    saveQuotationAttribute,
    saveGTLQuotation,
} from '../../services/index'
import type { QuotationAttributeItem } from '../../services/index'
import { useGTLStore } from '../../store/gtlStore'
import type { IGTLFormData } from '../../types/gtl.types'

// ============================================================================
// uisection -> original keywordsection mapping (GTL mirrors GHI)
// ============================================================================

export const UI_TO_API_SECTION: Record<string, string> = {
    COVERAGE_DATA: 'COVERSECTION',
    POLICYCONFIG: 'RISKPAGE',
    FAMILYCONFIG: 'RISKPAGE',
    DEMOGRAPHY_DETAIL: 'RISKPAGE',
    INSTALLMENTDETAIL: 'RISKPAGE',
    CLAIMSHISTORY: 'PREVIOUSPOLICYSECTION',
    LIVESCONFIG: 'PREVIOUSPOLICYSECTION',
    SICONFIG: 'PREVIOUSPOLICYSECTION',
    GSTDETAIL: 'CLIENTDETAIL',
    ADDRESSDETAIL: 'CLIENTDETAIL',
    CONTACTDETAIL: 'CLIENTDETAIL',
    BANKINGDETAIL: 'CLIENTDETAIL',
    MULTIBROKER: 'MULTIPLEBROKERSECTION',
}

/** API sections deferred to a specific wizard step */
const DEFERRED_API_SECTIONS: Record<string, string> = {
    PREVIOUSPOLICYSECTION: GTL_WIZARD_STEPS.HISTORY,
}

/** Attribute types that are quotation-level (saved with quotationid) */
const QUOTATION_LEVEL_ATTR_TYPES: Set<string> = new Set([
    GTL_ATTRIBUTE_TYPES.RISK_PAGE,
    GTL_ATTRIBUTE_TYPES.COVERAGE,
])

// ============================================================================
// Multiselect helpers (reused from GHI pattern)
// ============================================================================

export interface MultiselectInfo {
    multiselectFields: Set<string>
    numericFields: Set<string>
}

export function getMultiselectKeywords(
    productConfig: ProductConfig
): MultiselectInfo {
    const multiselectFields = new Set<string>()
    const numericFields = new Set<string>()

    for (const kw of productConfig.keywords) {
        const meta = parseKeywordMetadata(kw)
        if (meta.ISMULTISELECT === 'Y' || meta.ismultiselect === 'Y') {
            multiselectFields.add(kw.keyword)
            const dt = (kw.keyworddatatype ?? '').toLowerCase()
            if (dt === 'integer' || dt === 'decimal' || dt === 'number') {
                numericFields.add(kw.keyword)
            }
        }
    }

    return { multiselectFields, numericFields }
}

export function toMultiselectArray(
    value: unknown,
    isNumeric: boolean
): unknown[] {
    if (Array.isArray(value)) {
        return isNumeric ? value.map(Number).filter((n) => !isNaN(n)) : value
    }
    if (typeof value === 'string') {
        const parts = value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        return isNumeric ? parts.map(Number).filter((n) => !isNaN(n)) : parts
    }
    if (typeof value === 'number' && !isNaN(value)) {
        return [value]
    }
    return value != null ? [value] : []
}

export function getHiddenKeywords(
    productConfig: ProductConfig,
    formData: Record<string, string>
): Set<string> {
    const hidden = new Set<string>()
    for (const kw of productConfig.keywords) {
        if (kw.defaultuibehavior?.toUpperCase() === 'HIDE') {
            hidden.add(kw.keyword)
        } else if (!checkFieldVisibility(productConfig, kw.keyword, formData)) {
            hidden.add(kw.keyword)
        }
    }
    return hidden
}

// ============================================================================
// Resume step helper
// ============================================================================

function getResumeStep(
    stepDef: StepDefinition,
    activeSubStep: number | undefined,
    stepsRef: React.RefObject<StepDefinition[]>
): { id: number; key: string | undefined } {
    const subStepsCount = stepDef.subSteps?.length ?? 0
    const isLastSubStep =
        subStepsCount === 0 ||
        (activeSubStep !== undefined && activeSubStep >= subStepsCount - 1)

    if (!isLastSubStep) {
        return { id: stepDef.id, key: stepDef.key }
    }

    const steps = stepsRef.current ?? []
    const currentIndex = steps.findIndex((s) => s.id === stepDef.id)
    const nextStep =
        currentIndex >= 0 && currentIndex < steps.length - 1
            ? steps[currentIndex + 1]
            : undefined

    if (nextStep) {
        return { id: nextStep.id, key: nextStep.key }
    }

    return { id: stepDef.id, key: stepDef.key }
}

// ============================================================================
// Hook
// ============================================================================

interface IUseGTLSaveFlowReturn {
    handleStepSave: (params: {
        stepDef: StepDefinition | undefined
        formData: IGTLFormData
        ids: { quotationid?: string; proposalid?: string; prospectid?: string }
        isFullSave: boolean
        productConfig: ProductConfig | null
        activeSubStep?: number
    }) => Promise<{ quotationid?: string; proposalid?: string } | null>
}

export function useGTLSaveFlow(
    stepsRef: React.RefObject<StepDefinition[]>
): IUseGTLSaveFlowReturn {
    const { showToast } = useUIStore()
    const { t } = useTranslation()
    const groupIdRef = useRef<string | null>(null)
    const customerIdRef = useRef<string | null>(null)
    const quotationIdRef = useRef<string | null>(null)

    const ensureCustomerId = useCallback(
        async (formData: IGTLFormData): Promise<string | null> => {
            if (customerIdRef.current) return customerIdRef.current

            const proposerName = (
                formData as unknown as Record<string, unknown>
            ).PROPOSERNAME
            if (
                !proposerName ||
                typeof proposerName !== 'string' ||
                !proposerName.trim()
            ) {
                return null
            }

            const response = await saveCustomerData(
                formData as unknown as Record<string, unknown>
            )
            const customerId = (response as Record<string, unknown>)
                .customerid as string
            if (!customerId) {
                throw new Error('No customer ID returned from SaveCustomerData')
            }
            customerIdRef.current = customerId
            storage.updateObject('selectedConfig', { customerid: customerId })
            return customerId
        },
        []
    )

    const ensureQuotationGroup = useCallback(
        async (
            existingGroupId?: string,
            customerid?: string
        ): Promise<string> => {
            if (existingGroupId) {
                groupIdRef.current = existingGroupId
                return existingGroupId
            }
            if (groupIdRef.current) return groupIdRef.current

            const response = await saveQuotationGroup(
                customerid ? { customerid } : {}
            )
            const groupId = response.quotationgroupid
            if (!groupId) {
                throw new Error('No quotation group ID returned')
            }
            groupIdRef.current = groupId
            return groupId
        },
        []
    )

    const groupFieldsByApiSection = useCallback(
        (
            formData: IGTLFormData,
            stepSections: string[],
            productConfig: ProductConfig,
            skipApiSections?: Set<string>,
            expandApiSections?: Set<string>
        ): Map<string, Record<string, unknown>> => {
            const grouped = new Map<string, Record<string, unknown>>()
            const msInfo = getMultiselectKeywords(productConfig)
            const formRecord = formData as unknown as Record<string, string>

            const stepKeywords = productConfig.keywords.filter((kw) => {
                if (stepSections.includes(kw.keywordsection)) return true
                if (expandApiSections) {
                    const api =
                        kw.apiKeywordsection ||
                        UI_TO_API_SECTION[kw.keywordsection] ||
                        kw.keywordsection
                    return expandApiSections.has(api)
                }
                return false
            })

            stepKeywords.forEach((kw) => {
                if (kw.defaultuibehavior?.toUpperCase() === 'HIDE') return
                if (
                    !checkFieldVisibility(productConfig, kw.keyword, formRecord)
                )
                    return
                const io = kw.inputoroutput?.toUpperCase()
                if (io && io !== 'I' && io !== 'INPUT') return

                let value = (formData as Record<string, unknown>)[kw.keyword]
                if (value === undefined || value === null || value === '')
                    return

                if (msInfo.multiselectFields.has(kw.keyword)) {
                    value = toMultiselectArray(
                        value,
                        msInfo.numericFields.has(kw.keyword)
                    )
                }

                const apiSection =
                    kw.apiKeywordsection ||
                    UI_TO_API_SECTION[kw.keywordsection] ||
                    kw.keywordsection
                if (skipApiSections?.has(apiSection)) return

                if (!grouped.has(apiSection)) grouped.set(apiSection, {})
                grouped.get(apiSection)![kw.keyword] = value
            })

            return grouped
        },
        []
    )

    const saveStepAttributes = useCallback(
        async (
            stepDef: StepDefinition,
            formData: IGTLFormData,
            groupId: string,
            productConfig: ProductConfig,
            sectionsOverride?: string[],
            isreplace: boolean = false,
            quotationid?: string,
            skipApiSections?: Set<string>,
            expandApiSections?: Set<string>
        ): Promise<void> => {
            const attributeItems: QuotationAttributeItem[] = []
            const sectionsToSave = sectionsOverride || stepDef.sections || []

            const grouped = groupFieldsByApiSection(
                formData,
                sectionsToSave,
                productConfig,
                skipApiSections,
                expandApiSections
            )

            grouped.forEach((data, apiSection) => {
                if (Object.keys(data).length > 0) {
                    attributeItems.push({
                        attributetype:
                            apiSection as QuotationAttributeItem['attributetype'],
                        quotationdata: JSON.stringify(data),
                    })
                }
            })

            // Add demography data to RISKPAGE if present
            if (
                formData.demography &&
                formData.demography.length > 0 &&
                sectionsToSave.includes('DEMOGRAPHY_DETAIL')
            ) {
                const existingRiskPage = attributeItems.find(
                    (item) =>
                        item.attributetype === GTL_ATTRIBUTE_TYPES.RISK_PAGE
                )
                const demographyPayload = {
                    DEMOGRAPHYDETAILS: formData.demography.map((row) => ({
                        FROMAGEDEMOGRAPHY: row.fromAge,
                        TOAGEDEMOGRAPHY: row.toAge,
                        SADEMOGRAPHY: row.sumAssured,
                        COUNTOFMEMBERS: row.countOfMembers,
                        OCCUPATIONCLASS: row.occupationClass || '',
                    })),
                }
                if (existingRiskPage) {
                    const existingData = JSON.parse(
                        existingRiskPage.quotationdata
                    )
                    existingRiskPage.quotationdata = JSON.stringify({
                        ...existingData,
                        ...demographyPayload,
                    })
                } else {
                    attributeItems.push({
                        attributetype: GTL_ATTRIBUTE_TYPES.RISK_PAGE,
                        quotationdata: JSON.stringify(demographyPayload),
                    })
                }
            }

            if (attributeItems.length > 0) {
                const isreplaceFlag = isreplace
                    ? ('Y' as const)
                    : ('N' as const)
                const quotationLevelItems = attributeItems.filter((i) =>
                    QUOTATION_LEVEL_ATTR_TYPES.has(i.attributetype)
                )
                const groupLevelItems = attributeItems.filter(
                    (i) => !QUOTATION_LEVEL_ATTR_TYPES.has(i.attributetype)
                )

                const calls: Promise<unknown>[] = []
                if (groupLevelItems.length > 0) {
                    calls.push(
                        saveQuotationAttribute(
                            groupId,
                            groupLevelItems,
                            isreplaceFlag
                        )
                    )
                }
                if (quotationLevelItems.length > 0) {
                    calls.push(
                        saveQuotationAttribute(
                            groupId,
                            quotationLevelItems,
                            isreplaceFlag,
                            quotationid
                        )
                    )
                }
                await Promise.all(calls)

                // Multi-plan RISKPAGE duplication
                const riskPageItems = quotationLevelItems.filter(
                    (i) => i.attributetype === GTL_ATTRIBUTE_TYPES.RISK_PAGE
                )
                if (riskPageItems.length > 0) {
                    const planVariants = useGTLStore.getState().planVariants
                    if (planVariants.length > 1) {
                        const otherPlanIds = planVariants
                            .map((p) => p.quotationid)
                            .filter((id) => id !== quotationid)
                        const riskPageCopyCalls = otherPlanIds.map((pid) =>
                            saveQuotationAttribute(
                                groupId,
                                riskPageItems,
                                isreplaceFlag,
                                pid
                            )
                        )
                        await Promise.all(riskPageCopyCalls)
                        logger.info(
                            'GTL',
                            `RISKPAGE duplicated to ${otherPlanIds.length} other plan(s)`
                        )
                    }
                }
            }
        },
        [groupFieldsByApiSection]
    )

    const saveFullQuotation = useCallback(
        async (
            _formData: IGTLFormData,
            groupId: string,
            ids: { quotationid?: string; proposalid?: string }
        ): Promise<{ quotationid?: string; proposalid?: string } | null> => {
            const response = await saveGTLQuotation(
                groupId,
                {
                    status: GTL_RECORD_STATUS.ACTIVE,
                },
                ids.quotationid
            )

            if (response?.quotationid) {
                return {
                    quotationid: response.quotationid,
                    proposalid: ids.proposalid,
                }
            }
            return null
        },
        []
    )

    const createDraftQuotation = useCallback(
        async (groupId: string): Promise<string> => {
            logger.info('GTL', 'Creating DRAFT quotation (empty inputjson)')
            const response = await saveGTLQuotation(groupId, {
                effectivedate: getTodayApiFormat(),
                status: GTL_PLAN_STATUS.DRAFT,
            })

            const quotationid = response?.quotationid
            if (!quotationid) {
                throw new Error(
                    `DRAFT quotation creation failed - no quotationid returned`
                )
            }
            logger.info('GTL', `DRAFT quotation created: ${quotationid}`)
            useGTLStore.getState().addFreshDraftId(quotationid)
            return quotationid
        },
        []
    )

    const ensureQuotationId = useCallback(
        async (groupId: string, existingId?: string): Promise<string> => {
            if (existingId) {
                quotationIdRef.current = existingId
                return existingId
            }
            if (quotationIdRef.current) return quotationIdRef.current
            const id = await createDraftQuotation(groupId)
            quotationIdRef.current = id
            return id
        },
        [createDraftQuotation]
    )

    const saveWizardMeta = useCallback(
        async (
            groupId: string,
            stepId: number,
            stepKey?: string,
            typeOfBusiness?: string
        ): Promise<void> => {
            const wizardMeta = {
                ...createWizardMeta(stepId, stepKey),
                ...(typeOfBusiness ? { typeOfBusiness } : {}),
            }
            await saveQuotationGroup({
                quotationgroupid: groupId,
                metadata: JSON.stringify(wizardMeta),
            })
        },
        []
    )

    const resolveCurrentSubStepSections = (
        stepDef: StepDefinition,
        activeSubStep?: number
    ): string[] | undefined => {
        if (
            activeSubStep === undefined ||
            !stepDef.subSteps ||
            !stepDef.subStepSections
        )
            return undefined
        const subStepName = stepDef.subSteps[activeSubStep]
        return subStepName ? stepDef.subStepSections[subStepName] : undefined
    }

    const resolveAccumulatedSections = (
        stepDef: StepDefinition,
        activeSubStep?: number
    ): string[] | undefined => {
        if (
            activeSubStep === undefined ||
            !stepDef.subSteps ||
            !stepDef.subStepSections
        )
            return undefined
        const accumulated: string[] = []
        for (let i = 0; i <= activeSubStep; i++) {
            const name = stepDef.subSteps[i]
            const subSections = name ? stepDef.subStepSections[name] : undefined
            if (subSections) accumulated.push(...subSections)
        }
        return accumulated.length > 0 ? accumulated : undefined
    }

    const handleStepSave = useCallback(
        async (params: {
            stepDef: StepDefinition | undefined
            formData: IGTLFormData
            ids: {
                quotationid?: string
                proposalid?: string
                prospectid?: string
            }
            isFullSave: boolean
            productConfig: ProductConfig | null
            activeSubStep?: number
        }): Promise<{ quotationid?: string; proposalid?: string } | null> => {
            const {
                stepDef,
                formData,
                ids,
                isFullSave,
                productConfig,
                activeSubStep,
            } = params

            const computeDeferral = (stepKey?: string) => {
                const skip = new Set<string>()
                const expand = new Set<string>()
                for (const [apiSection, ownerKey] of Object.entries(
                    DEFERRED_API_SECTIONS
                )) {
                    if (stepKey === ownerKey) expand.add(apiSection)
                    else skip.add(apiSection)
                }
                return {
                    skip: skip.size > 0 ? skip : undefined,
                    expand: expand.size > 0 ? expand : undefined,
                }
            }

            try {
                logger.info(
                    'GTL',
                    `handleStepSave: step="${stepDef?.key}", subStep=${activeSubStep}, isFullSave=${isFullSave}`
                )

                const existingGroupId =
                    typeof formData.quotationgroupid === 'string'
                        ? formData.quotationgroupid
                        : groupIdRef.current || undefined
                const isReviewStep = stepDef?.key === 'review'
                const shouldDoFullSave = isReviewStep || isFullSave

                // BRANCH A: Group already exists -> incremental save
                if (existingGroupId) {
                    groupIdRef.current = existingGroupId
                    const effectiveQuotationId = await ensureQuotationId(
                        existingGroupId,
                        ids.quotationid
                    )

                    if (shouldDoFullSave) {
                        return await saveFullQuotation(
                            formData,
                            existingGroupId,
                            { ...ids, quotationid: effectiveQuotationId }
                        )
                    }

                    if (stepDef && productConfig && stepDef.sections?.length) {
                        const sectionsToSave = resolveCurrentSubStepSections(
                            stepDef,
                            activeSubStep
                        )
                        const { skip, expand } = computeDeferral(stepDef.key)
                        await saveStepAttributes(
                            stepDef,
                            formData,
                            existingGroupId,
                            productConfig,
                            sectionsToSave,
                            false,
                            effectiveQuotationId,
                            skip,
                            expand
                        )
                        const resume = getResumeStep(
                            stepDef,
                            activeSubStep,
                            stepsRef
                        )
                        const bizType = (formData as Record<string, unknown>)
                            .TYPEOFBUSINESS as string | undefined
                        await saveWizardMeta(
                            existingGroupId,
                            resume.id,
                            resume.key,
                            bizType
                        )

                        if (
                            effectiveQuotationId &&
                            effectiveQuotationId !== ids.quotationid
                        ) {
                            return {
                                quotationid: effectiveQuotationId,
                                proposalid: ids.proposalid,
                            }
                        }
                    } else if (
                        stepDef?.key === GTL_WIZARD_STEPS.PLANS_MANAGER
                    ) {
                        const resume = getResumeStep(
                            stepDef,
                            activeSubStep,
                            stepsRef
                        )
                        const bizType = (formData as Record<string, unknown>)
                            .TYPEOFBUSINESS as string | undefined
                        await saveWizardMeta(
                            existingGroupId,
                            resume.id,
                            resume.key,
                            bizType
                        )
                    }
                    return {
                        quotationid: effectiveQuotationId || ids.quotationid,
                        proposalid: ids.proposalid,
                    }
                }

                // BRANCH B/C: No group yet
                if (activeSubStep !== undefined && activeSubStep < 1) {
                    logger.info('GTL', 'Skipping save on RM/IMD sub-step')
                    return {
                        quotationid: ids.quotationid,
                        proposalid: ids.proposalid,
                    }
                }

                const customerId = await ensureCustomerId(formData)

                if (!customerId) {
                    logger.info(
                        'GTL',
                        'Skipping save - customer not yet available'
                    )
                    return {
                        quotationid: ids.quotationid,
                        proposalid: ids.proposalid,
                    }
                }

                // BRANCH C: First save
                const groupId = await ensureQuotationGroup(
                    undefined,
                    customerId
                )
                storage.updateObject('selectedConfig', {
                    quotationgroupid: groupId,
                })

                const effectiveQuotationId = await ensureQuotationId(
                    groupId,
                    ids.quotationid
                )

                if (shouldDoFullSave) {
                    return await saveFullQuotation(formData, groupId, {
                        ...ids,
                        quotationid: effectiveQuotationId,
                    })
                }

                if (stepDef && productConfig && stepDef.sections?.length) {
                    const sectionsToSave = resolveAccumulatedSections(
                        stepDef,
                        activeSubStep
                    )
                    const { skip, expand } = computeDeferral(stepDef.key)
                    await saveStepAttributes(
                        stepDef,
                        formData,
                        groupId,
                        productConfig,
                        sectionsToSave,
                        true,
                        effectiveQuotationId,
                        skip,
                        expand
                    )
                    const resume = getResumeStep(
                        stepDef,
                        activeSubStep,
                        stepsRef
                    )
                    const bizType = (formData as Record<string, unknown>)
                        .TYPEOFBUSINESS as string | undefined
                    await saveWizardMeta(
                        groupId,
                        resume.id,
                        resume.key,
                        bizType
                    )
                }
                return {
                    quotationid: effectiveQuotationId,
                    proposalid: ids.proposalid,
                }
            } catch (error) {
                logger.error('GTL', 'handleStepSave failed', error)
                showToast(
                    t('quoteWizard.failedToSave', 'Failed to save'),
                    'error'
                )
                return null
            }
        },
        [
            ensureCustomerId,
            ensureQuotationGroup,
            ensureQuotationId,
            saveStepAttributes,
            saveFullQuotation,
            saveWizardMeta,
            showToast,
            t,
            stepsRef,
        ]
    )

    return { handleStepSave }
}
