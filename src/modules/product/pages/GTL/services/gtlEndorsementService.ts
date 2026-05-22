/**
 * GTL Endorsement Service
 * GTL-specific endorsement operations wrapping the shared endorsement service
 */
import i18next from 'i18next'

import {
    getAllEndorsements,
    submitEndorsement,
} from '@/services/endorsementService'
import { getUser } from '@/store/authStore'
import type { EndorsementRequestItem } from '@/types/endorsement.types'
import { getSelectedConfig } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

import { GTL_PRODUCT } from '../constants/gtl'
import { getGTLDemoMode } from '../store/gtlDemoStore'
import type {
    GTLEndorsementType,
    IGTLEndorsement,
    IGTLOverwriteValue,
} from '../types/gtl.types'

import { validateAndCalculate } from './gtlQuotationService'

// ============================================================================
// Types
// ============================================================================

export interface IGTLEndorsementRequest {
    endorsementId?: string
    quotationgroupid: string
    quotationid: string
    policyid: string
    endorsementType: GTLEndorsementType
    effectiveDate: string
    status?: string
    members: IGTLEndorsementMember[]
    premiumImpact?: IGTLEndorsementPremiumImpact
    submittedBy?: string
    submittedAt?: string
    reviewedBy?: string
    reviewedAt?: string
    processedAt?: string
    remarks?: string
}

export interface IGTLEndorsementMember {
    serialNo: string
    action: 'ADD' | 'DELETE' | 'MODIFY'
    memberData: {
        insuredName?: string
        age?: number
        gender?: string
        employeeId?: string
        designation?: string
        salary?: number
        sumAssured?: number
        occupationClass?: string
        nomineeName?: string
        nomineeRelationship?: string
        nomineeShare?: number
    }
    previousData?: Record<string, unknown>
    validationErrors?: string[]
}

export interface IGTLEndorsementPremiumImpact {
    originalPremium: number
    adjustedPremium: number
    proRataDays: number
    totalDays: number
    debitAmount: number
    creditAmount: number
    netImpact: number
    gstImpact: number
    memberWisePremium: Array<{
        serialNo: string
        action: string
        proRataPremium: number
    }>
}

// ============================================================================
// Mock Data (for development)
// ============================================================================

const MOCK_ENDORSEMENTS: IGTLEndorsementRequest[] = [
    {
        endorsementId: 'END-GTL-001',
        quotationgroupid: 'QG-GTL-001',
        quotationid: 'Q-GTL-001',
        policyid: 'POL-GTL-2026-001',
        endorsementType: 'MEMBER_ADDITION',
        effectiveDate: '2026-03-01',
        status: 'APPROVED',
        members: [
            {
                serialNo: '1',
                action: 'ADD',
                memberData: {
                    insuredName: 'Vikram Reddy',
                    age: 32,
                    gender: 'MALE',
                    employeeId: 'EMP488',
                    salary: 1500000,
                    sumAssured: 4500000,
                    occupationClass: 'CLASS1',
                    nomineeName: 'Lakshmi Reddy',
                    nomineeRelationship: 'SPOUSE',
                    nomineeShare: 100,
                },
            },
        ],
        premiumImpact: {
            originalPremium: 850000,
            adjustedPremium: 862400,
            proRataDays: 275,
            totalDays: 365,
            debitAmount: 9345,
            creditAmount: 0,
            netImpact: 9345,
            gstImpact: 1682,
            memberWisePremium: [
                { serialNo: '1', action: 'ADD', proRataPremium: 9345 },
            ],
        },
        submittedBy: 'agent01',
        submittedAt: '2026-02-10T10:30:00Z',
        reviewedBy: 'uw01',
        reviewedAt: '2026-02-12T14:15:00Z',
        remarks: 'New employee joining mid-term',
    },
    {
        endorsementId: 'END-GTL-002',
        quotationgroupid: 'QG-GTL-001',
        quotationid: 'Q-GTL-001',
        policyid: 'POL-GTL-2026-001',
        endorsementType: 'MEMBER_DELETION',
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
                    employeeId: 'EMP102',
                    sumAssured: 2500000,
                },
            },
        ],
        premiumImpact: {
            originalPremium: 850000,
            adjustedPremium: 842300,
            proRataDays: 310,
            totalDays: 365,
            debitAmount: 0,
            creditAmount: 6534,
            netImpact: -6534,
            gstImpact: -1176,
            memberWisePremium: [
                { serialNo: '1', action: 'DELETE', proRataPremium: -6534 },
            ],
        },
        submittedBy: 'agent01',
        submittedAt: '2026-02-05T09:00:00Z',
        processedAt: '2026-02-08T16:45:00Z',
    },
    {
        endorsementId: 'END-GTL-003',
        quotationgroupid: 'QG-GTL-001',
        quotationid: 'Q-GTL-001',
        policyid: 'POL-GTL-2026-001',
        endorsementType: 'SALARY_REVISION',
        effectiveDate: '2026-04-01',
        status: 'PENDING_UW',
        members: [
            {
                serialNo: '1',
                action: 'MODIFY',
                memberData: {
                    insuredName: 'Priya Patel',
                    age: 38,
                    gender: 'FEMALE',
                    employeeId: 'EMP205',
                    salary: 1800000,
                    sumAssured: 5400000,
                    occupationClass: 'CLASS1',
                },
                previousData: { salary: 1500000, sumAssured: 4500000 },
            },
        ],
        premiumImpact: {
            originalPremium: 850000,
            adjustedPremium: 853200,
            proRataDays: 305,
            totalDays: 365,
            debitAmount: 2673,
            creditAmount: 0,
            netImpact: 2673,
            gstImpact: 481,
            memberWisePremium: [],
        },
        submittedBy: 'agent01',
        submittedAt: '2026-02-18T11:20:00Z',
        remarks: 'Annual salary revision — SA recalculated at 3x CTC',
    },
    {
        endorsementId: 'END-GTL-004',
        quotationgroupid: 'QG-GTL-001',
        quotationid: 'Q-GTL-001',
        policyid: 'POL-GTL-2026-001',
        endorsementType: 'NOMINATION_CHANGE',
        effectiveDate: '2026-03-15',
        status: 'DRAFT',
        members: [],
        submittedBy: 'agent01',
        submittedAt: '2026-02-20T08:00:00Z',
    },
    {
        endorsementId: 'END-GTL-005',
        quotationgroupid: 'QG-GTL-001',
        quotationid: 'Q-GTL-001',
        policyid: 'POL-GTL-2026-001',
        endorsementType: 'MEMBER_ADDITION',
        effectiveDate: '2026-01-10',
        status: 'REJECTED',
        members: [
            {
                serialNo: '1',
                action: 'ADD',
                memberData: {
                    insuredName: 'Ram Prasad',
                    age: 68,
                    gender: 'MALE',
                    employeeId: 'EMP999',
                    sumAssured: 1000000,
                    occupationClass: 'CLASS4',
                },
                validationErrors: [
                    'Age exceeds maximum entry age of 65',
                    'Hazardous occupation class requires manual UW',
                ],
            },
        ],
        submittedBy: 'agent01',
        submittedAt: '2026-01-08T14:00:00Z',
        reviewedBy: 'uw01',
        reviewedAt: '2026-01-09T10:30:00Z',
        remarks:
            'Rejected: member age exceeds policy entry age limit + hazardous occupation',
    },
]

// ============================================================================
// Service Functions
// ============================================================================

/**
 * Submit a GTL-specific endorsement request
 */
export async function submitGTLEndorsement(
    request: IGTLEndorsementRequest
): Promise<{ endorsementId: string | null; success: boolean }> {
    if (getGTLDemoMode()) {
        return { endorsementId: `END-DEMO-${Date.now()}`, success: true }
    }
    try {
        const user = getUser()
        const config = getSelectedConfig()

        const response = await submitEndorsement({
            lob: GTL_PRODUCT.LOB,
            sublob: GTL_PRODUCT.SUBLOB,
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
            'GTLEndorsement',
            'Failed to submit GTL endorsement',
            error
        )
        throw error
    }
}

/**
 * Get all endorsements for a GTL policy
 */
export async function getGTLEndorsements(
    policyId: string
): Promise<EndorsementRequestItem[]> {
    try {
        const endorsements = await getAllEndorsements({
            policyid: policyId,
            lob: GTL_PRODUCT.LOB,
            sublob: GTL_PRODUCT.SUBLOB,
        })

        return endorsements
    } catch (error) {
        logger.error(
            'GTLEndorsement',
            'Failed to fetch GTL endorsements',
            error
        )
        return []
    }
}

/**
 * Calculate premium impact for a GTL endorsement (pro-rata)
 */
export async function calculateEndorsementPremium(params: {
    quotationgroupid: string
    quotationid: string
    endorsementType: GTLEndorsementType
    members: IGTLEndorsementMember[]
    effectiveDate: string
}): Promise<IGTLEndorsementPremiumImpact | null> {
    if (getGTLDemoMode()) {
        return buildDemoEndorsementPremium(
            params.members,
            params.endorsementType
        )
    }
    try {
        const overwriteValues: IGTLOverwriteValue[] = [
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
                action: m.action,
                proRataPremium: getVal(`MEMBER_PREMIUM_${m.serialNo}`),
            })),
        }
    } catch (error) {
        logger.error(
            'GTLEndorsement',
            'Failed to calculate endorsement premium',
            error
        )
        return null
    }
}

/**
 * Validate member eligibility for a GTL endorsement
 */
export function validateEndorsementMembers(
    members: IGTLEndorsementMember[],
    planData?: { maxEntryAge?: number; maxSA?: number; freeCoverLimit?: number }
): { isValid: boolean; errors: Record<string, string[]> } {
    const errors: Record<string, string[]> = {}
    const maxAge = planData?.maxEntryAge ?? 65
    const freeCoverLimit = planData?.freeCoverLimit ?? 0

    for (const member of members) {
        const memberErrors: string[] = []
        const data = member.memberData

        // Required field checks
        if (!data.insuredName?.trim()) {
            memberErrors.push(
                i18next.t('gtl.endorsement.validation.memberNameRequired', {
                    defaultValue: 'Member name is required',
                })
            )
        }

        if (member.action === 'ADD') {
            // Age validation
            if (data.age !== undefined && data.age > maxAge) {
                memberErrors.push(
                    i18next.t('gtl.endorsement.validation.ageExceedsMax', {
                        defaultValue:
                            'Age {{age}} exceeds maximum entry age of {{maxAge}}',
                        age: data.age,
                        maxAge,
                    })
                )
            }
            if (data.age !== undefined && data.age < 18) {
                memberErrors.push(
                    i18next.t('gtl.endorsement.validation.ageBelowMin', {
                        defaultValue:
                            'Age {{age}} is below minimum entry age of 18',
                        age: data.age,
                    })
                )
            }

            // Employee ID required
            if (!data.employeeId?.trim()) {
                memberErrors.push(
                    i18next.t('gtl.endorsement.validation.employeeIdRequired', {
                        defaultValue: 'Employee ID is required',
                    })
                )
            }

            // Gender validation
            if (!data.gender) {
                memberErrors.push(
                    i18next.t('gtl.endorsement.validation.genderRequired', {
                        defaultValue: 'Gender is required for new members',
                    })
                )
            }

            // SA validation
            if (!data.sumAssured || data.sumAssured <= 0) {
                memberErrors.push(
                    i18next.t('gtl.endorsement.validation.saRequired', {
                        defaultValue: 'Sum Assured is required',
                    })
                )
            }

            // FCL check warning
            if (
                freeCoverLimit > 0 &&
                data.sumAssured &&
                data.sumAssured > freeCoverLimit
            ) {
                memberErrors.push(
                    i18next.t('gtl.endorsement.validation.aboveFCL', {
                        defaultValue:
                            'Sum Assured ({{sa}}) exceeds Free Cover Limit ({{fcl}}) — medical evidence required',
                        sa: data.sumAssured,
                        fcl: freeCoverLimit,
                    })
                )
            }

            // Occupation class validation
            if (
                data.occupationClass &&
                !['CLASS1', 'CLASS2', 'CLASS3', 'CLASS4'].includes(
                    data.occupationClass
                )
            ) {
                memberErrors.push(
                    i18next.t('gtl.endorsement.validation.invalidOccClass', {
                        defaultValue: 'Invalid occupation class',
                    })
                )
            }

            // Nominee validation
            if (!data.nomineeName?.trim()) {
                memberErrors.push(
                    i18next.t('gtl.endorsement.validation.nomineeRequired', {
                        defaultValue: 'Nominee name is required',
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
): IGTLEndorsementRequest[] {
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
): IGTLEndorsementRequest | undefined {
    return MOCK_ENDORSEMENTS.find((e) => e.endorsementId === endorsementId)
}

// ============================================================================
// Helpers
// ============================================================================

/** Build demo endorsement premium impact based on member count and action type */
function buildDemoEndorsementPremium(
    members: IGTLEndorsementMember[],
    endorsementType: GTLEndorsementType
): IGTLEndorsementPremiumImpact {
    const basePremium = 850000
    const memberCount = members.length || 1
    const perMemberImpact = 9500

    const isCredit = endorsementType === 'MEMBER_DELETION'
    const isModify =
        endorsementType === 'SALARY_REVISION' ||
        endorsementType === 'SCHEME_CHANGE' ||
        endorsementType === 'OCCUPATION_RECLASS'

    const impactAmount = isModify
        ? perMemberImpact * memberCount * 0.3
        : perMemberImpact * memberCount

    const debit = isCredit ? 0 : Math.round(impactAmount)
    const credit = isCredit ? Math.round(impactAmount) : 0
    const net = debit - credit
    const gst = Math.round(net * 0.18)

    return {
        originalPremium: basePremium,
        adjustedPremium: basePremium + net,
        proRataDays: 275,
        totalDays: 365,
        debitAmount: debit,
        creditAmount: credit,
        netImpact: net,
        gstImpact: gst,
        memberWisePremium: members.map((m) => ({
            serialNo: m.serialNo,
            action: m.action,
            proRataPremium: isCredit
                ? -Math.round(perMemberImpact)
                : Math.round(
                      isModify ? perMemberImpact * 0.3 : perMemberImpact
                  ),
        })),
    }
}

/** Map GTL endorsement type to transaction code for the submit API */
function mapEndorsementTypeToTransactionCode(type: GTLEndorsementType): string {
    const mapping: Record<GTLEndorsementType, string> = {
        MEMBER_ADDITION: 'MEM_ENDR',
        MEMBER_DELETION: 'DEL_MEM',
        SALARY_REVISION: 'ENDO_SAL',
        NOMINATION_CHANGE: 'ENDO_NOM',
        SCHEME_CHANGE: 'ENDO_SCH',
        OCCUPATION_RECLASS: 'ENDO_OCC',
    }
    return mapping[type] || 'ENDO'
}
