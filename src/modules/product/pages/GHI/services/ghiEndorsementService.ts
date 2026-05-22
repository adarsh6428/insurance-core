/**
 * GHI Endorsement Service
 * GHI-specific endorsement operations wrapping the shared endorsement service
 */
import i18next from 'i18next'
import { GHI_PRODUCT } from '../constants/ghi'
import { logger } from '@/utils/logger'
import { getUser } from '@/store/authStore'
import { getSelectedConfig } from '@/utils/apiClient'
import {
    getAllEndorsements,
    submitEndorsement,
} from '@/services/endorsementService'
import { validateAndCalculate } from '../services/ghiQuotationService'
import type {
    IGHIEndorsementRequest,
    IGHIEndorsementMember,
    IGHIEndorsementPremiumImpact,
    GHIEndorsementType,
} from '../types/ghiEndorsement.types'
import type { EndorsementRequestItem } from '@/types/endorsement.types'
import type { IGHIOverwriteValue } from '../types/ghi.types'

// ============================================================================
// Mock Data (for development)
// ============================================================================

const MOCK_ENDORSEMENTS: IGHIEndorsementRequest[] = [
    {
        endorsementId: 'END-GHI-001',
        quotationgroupid: 'QG-001',
        quotationid: 'Q-001',
        policyid: 'POL-GHI-2026-001',
        endorsementType: 'ADDITION',
        effectiveDate: '2026-03-01',
        status: 'APPROVED',
        members: [
            {
                serialNo: '1',
                action: 'ADD',
                memberData: {
                    insuredName: 'Rajesh Kumar',
                    age: 32,
                    gender: 'MALE',
                    insuredRelationship: 'SELF',
                },
            },
            {
                serialNo: '2',
                action: 'ADD',
                memberData: {
                    insuredName: 'Priya Kumar',
                    age: 29,
                    gender: 'FEMALE',
                    insuredRelationship: 'SPOUSE',
                },
            },
        ],
        premiumImpact: {
            originalPremium: 450000,
            adjustedPremium: 478500,
            proRataDays: 275,
            totalDays: 365,
            debitAmount: 28500,
            creditAmount: 0,
            netImpact: 28500,
            gstImpact: 5130,
            memberWisePremium: [
                { serialNo: '1', action: 'ADD', proRataPremium: 16200 },
                { serialNo: '2', action: 'ADD', proRataPremium: 12300 },
            ],
        },
        submittedBy: 'agent01',
        submittedAt: '2026-02-10T10:30:00Z',
        reviewedBy: 'uw01',
        reviewedAt: '2026-02-12T14:15:00Z',
        remarks: 'New employee joining mid-term',
    },
    {
        endorsementId: 'END-GHI-002',
        quotationgroupid: 'QG-001',
        quotationid: 'Q-001',
        policyid: 'POL-GHI-2026-001',
        endorsementType: 'DELETION',
        effectiveDate: '2026-02-15',
        status: 'PROCESSED',
        members: [
            {
                serialNo: '1',
                action: 'DELETE',
                memberData: {
                    insuredName: 'Amit Sharma',
                    age: 45,
                    gender: 'MALE',
                    insuredRelationship: 'SELF',
                },
            },
        ],
        premiumImpact: {
            originalPremium: 450000,
            adjustedPremium: 435800,
            proRataDays: 310,
            totalDays: 365,
            debitAmount: 0,
            creditAmount: 14200,
            netImpact: -14200,
            gstImpact: -2556,
            memberWisePremium: [
                { serialNo: '1', action: 'DELETE', proRataPremium: -14200 },
            ],
        },
        submittedBy: 'agent01',
        submittedAt: '2026-02-05T09:00:00Z',
        processedAt: '2026-02-08T16:45:00Z',
    },
    {
        endorsementId: 'END-GHI-003',
        quotationgroupid: 'QG-001',
        quotationid: 'Q-001',
        policyid: 'POL-GHI-2026-001',
        endorsementType: 'CORRECTION',
        effectiveDate: '2026-02-20',
        status: 'PENDING_UW',
        members: [
            {
                serialNo: '1',
                action: 'MODIFY',
                memberData: {
                    insuredName: 'Sunita Devi',
                    age: 38,
                    gender: 'FEMALE',
                    insuredRelationship: 'SPOUSE',
                },
                previousData: {
                    insuredName: 'Sunita Devi',
                    age: 36,
                    gender: 'FEMALE',
                    insuredRelationship: 'SPOUSE',
                },
            },
        ],
        premiumImpact: {
            originalPremium: 450000,
            adjustedPremium: 451200,
            proRataDays: 305,
            totalDays: 365,
            debitAmount: 1200,
            creditAmount: 0,
            netImpact: 1200,
            gstImpact: 216,
            memberWisePremium: [],
        },
        submittedBy: 'agent01',
        submittedAt: '2026-02-18T11:20:00Z',
        remarks: 'Age correction from 36 to 38',
    },
    {
        endorsementId: 'END-GHI-004',
        quotationgroupid: 'QG-001',
        quotationid: 'Q-001',
        policyid: 'POL-GHI-2026-001',
        endorsementType: 'SI_CHANGE',
        effectiveDate: '2026-03-15',
        status: 'DRAFT',
        members: [],
        submittedBy: 'agent01',
        submittedAt: '2026-02-20T08:00:00Z',
    },
    {
        endorsementId: 'END-GHI-005',
        quotationgroupid: 'QG-001',
        quotationid: 'Q-001',
        policyid: 'POL-GHI-2026-001',
        endorsementType: 'ADDITION',
        effectiveDate: '2026-01-10',
        status: 'REJECTED',
        members: [
            {
                serialNo: '1',
                action: 'ADD',
                memberData: {
                    insuredName: 'Vikram Singh',
                    age: 72,
                    gender: 'MALE',
                    insuredRelationship: 'SELF',
                },
                validationErrors: ['Age exceeds maximum entry age of 65'],
            },
        ],
        submittedBy: 'agent01',
        submittedAt: '2026-01-08T14:00:00Z',
        reviewedBy: 'uw01',
        reviewedAt: '2026-01-09T10:30:00Z',
        remarks: 'Rejected: member age exceeds policy entry age limit',
    },
]

// ============================================================================
// Service Functions
// ============================================================================

/**
 * Submit a GHI-specific endorsement request
 * Wraps the shared endorsementService.submitEndorsement with GHI payload structure
 */
export async function submitGHIEndorsement(
    request: IGHIEndorsementRequest
): Promise<{ endorsementId: string | null; success: boolean }> {
    try {
        const user = getUser()
        const config = getSelectedConfig()

        const response = await submitEndorsement({
            lob: GHI_PRODUCT.LOB,
            sublob: GHI_PRODUCT.SUBLOB,
            endorsementid: request.endorsementId || null,
            policyid: request.policyid,
            transactioncode: mapEndorsementTypeToTransactionCode(
                request.endorsementType
            ),
            actioncode: 'SBMT',
            userid: user?.id || '',
            onlyeligibilitycheck: false,
            effectivedate: request.effectiveDate,
            request: {
                quotationgroupid: request.quotationgroupid,
                quotationid: request.quotationid,
                members: JSON.stringify(request.members),
                remarks: request.remarks || '',
                companycode: config.companycode,
            },
        })

        return {
            endorsementId: response.endorsementid || null,
            success: !!response.endorsementid,
        }
    } catch (error) {
        logger.error(
            'GHIEndorsement',
            'Failed to submit GHI endorsement',
            error
        )
        throw error
    }
}

/**
 * Get all endorsements for a GHI policy
 * Wraps getAllEndorsements with GHI-specific filters
 */
export async function getGHIEndorsements(
    policyId: string
): Promise<EndorsementRequestItem[]> {
    try {
        const endorsements = await getAllEndorsements({
            policyid: policyId,
            lob: GHI_PRODUCT.LOB,
            sublob: GHI_PRODUCT.SUBLOB,
        })

        return endorsements
    } catch (error) {
        logger.error(
            'GHIEndorsement',
            'Failed to fetch GHI endorsements',
            error
        )
        return []
    }
}

/**
 * Calculate premium impact for an endorsement
 * Uses validateAndCalculate with endorsement-specific overwrite values
 */
export async function calculateEndorsementPremium(params: {
    quotationgroupid: string
    quotationid: string
    endorsementType: GHIEndorsementType
    members: IGHIEndorsementMember[]
    effectiveDate: string
}): Promise<IGHIEndorsementPremiumImpact | null> {
    try {
        const overwriteValues: IGHIOverwriteValue[] = [
            {
                keyword: 'ENDORSEMENT_TYPE',
                refkey: params.endorsementType,
                value: 0,
            },
            {
                keyword: 'ENDORSEMENT_EFFECTIVE_DATE',
                refkey: params.effectiveDate,
                value: 0,
            },
            {
                keyword: 'ENDORSEMENT_MEMBER_COUNT',
                refkey: 'COUNT',
                value: params.members.length,
            },
        ]

        const response = await validateAndCalculate(
            params.quotationgroupid,
            params.quotationid,
            overwriteValues,
            {
                ENDORSEMENT_MEMBERS: params.members.map((m) => ({
                    serialNo: m.serialNo,
                    action: m.action,
                    ...m.memberData,
                })),
            }
        )

        const output = response.data?.response
        if (!output) return null

        // Parse premium impact from calculation output
        const parsed = typeof output === 'string' ? JSON.parse(output) : output
        const pr = parsed?.PR || parsed?.calcoutput?.PR
        if (!pr) return null

        const getVal = (key: string): number => {
            const v = parseFloat(String(pr[key]?.['0'] ?? '0'))
            return isNaN(v) ? 0 : v
        }

        return {
            originalPremium: getVal('ORIGINAL_PREMIUM'),
            adjustedPremium: getVal('ADJUSTED_PREMIUM'),
            proRataDays: getVal('PRO_RATA_DAYS'),
            totalDays: getVal('TOTAL_DAYS'),
            debitAmount: getVal('DEBIT_AMOUNT'),
            creditAmount: getVal('CREDIT_AMOUNT'),
            netImpact: getVal('NET_IMPACT'),
            gstImpact: getVal('GST_IMPACT'),
            memberWisePremium: params.members.map((m) => ({
                serialNo: m.serialNo,
                action: m.action as 'ADD' | 'DELETE',
                proRataPremium: getVal(`MEMBER_PREMIUM_${m.serialNo}`),
            })),
        }
    } catch (error) {
        logger.error(
            'GHIEndorsement',
            'Failed to calculate endorsement premium',
            error
        )
        return null
    }
}

/**
 * Validate member eligibility for an endorsement
 * Checks age limits, relationship rules, duplicate entries, etc.
 */
export function validateEndorsementMembers(
    members: IGHIEndorsementMember[],
    planData?: { maxEntryAge?: number; allowedRelationships?: string[] }
): { isValid: boolean; errors: Record<string, string[]> } {
    const errors: Record<string, string[]> = {}
    const maxAge = planData?.maxEntryAge ?? 65
    const allowedRels = planData?.allowedRelationships

    for (const member of members) {
        const memberErrors: string[] = []
        const data = member.memberData

        // Required field checks
        if (!data.insuredName?.trim()) {
            memberErrors.push(
                i18next.t('ghi.endorsement.validation.memberNameRequired', {
                    defaultValue: 'Member name is required',
                })
            )
        }

        if (member.action === 'ADD') {
            // Age validation
            if (data.age !== undefined && data.age > maxAge) {
                memberErrors.push(
                    i18next.t('ghi.endorsement.validation.ageExceedsMax', {
                        defaultValue:
                            'Age {{age}} exceeds maximum entry age of {{maxAge}}',
                        age: data.age,
                        maxAge,
                    })
                )
            }
            if (data.age !== undefined && data.age < 0) {
                memberErrors.push(
                    i18next.t('ghi.endorsement.validation.ageNegative', {
                        defaultValue: 'Age cannot be negative',
                    })
                )
            }

            // Relationship validation
            if (
                allowedRels &&
                data.insuredRelationship &&
                !allowedRels.includes(data.insuredRelationship)
            ) {
                memberErrors.push(
                    i18next.t(
                        'ghi.endorsement.validation.relationshipNotAllowed',
                        {
                            defaultValue:
                                "Relationship '{{relationship}}' is not allowed for this plan",
                            relationship: data.insuredRelationship,
                        }
                    )
                )
            }

            // Gender validation
            if (!data.gender) {
                memberErrors.push(
                    i18next.t('ghi.endorsement.validation.genderRequired', {
                        defaultValue: 'Gender is required for new members',
                    })
                )
            }

            // DOB validation
            if (!data.insuredDOB && data.age === undefined) {
                memberErrors.push(
                    i18next.t('ghi.endorsement.validation.dobOrAgeRequired', {
                        defaultValue: 'Either date of birth or age is required',
                    })
                )
            }
        }

        if (memberErrors.length > 0) {
            errors[member.serialNo] = memberErrors
        }
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
    }
}

/**
 * Get mock endorsements for development
 */
export function getMockEndorsements(
    policyId?: string
): IGHIEndorsementRequest[] {
    if (policyId) {
        return MOCK_ENDORSEMENTS.filter((e) => e.policyid === policyId)
    }
    return [...MOCK_ENDORSEMENTS]
}

/**
 * Get a single mock endorsement by ID
 */
export function getMockEndorsementById(
    endorsementId: string
): IGHIEndorsementRequest | undefined {
    return MOCK_ENDORSEMENTS.find((e) => e.endorsementId === endorsementId)
}

// ============================================================================
// Helpers
// ============================================================================

/** Map GHI endorsement type to transaction code for the submit API */
function mapEndorsementTypeToTransactionCode(type: GHIEndorsementType): string {
    const mapping: Record<GHIEndorsementType, string> = {
        ADDITION: 'ENDO_ADD',
        DELETION: 'ENDO_DEL',
        SI_CHANGE: 'ENDO_SI',
        PLAN_CHANGE: 'ENDO_PLAN',
        COVERAGE_CHANGE: 'ENDO_COV',
        CORRECTION: 'ENDO_CORR',
    }
    return mapping[type] || 'ENDO'
}
