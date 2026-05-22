/**
 * useMotorEndorsement
 * Business logic, state and navigation for Motor Endorsements
 */
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { PATHS } from '@/routes/paths'

import type {
    IMotorEndorsement,
    IMotorEndorsementDocument,
    IMotorTimelineEvent,
    MotorEndorsementType,
    MotorEndorsementStatus,
} from '../../types/motor.types'
import {
    DEMO_ENDORSEMENT_POLICY,
    ADD_ON_CATALOG,
} from '../constants/endorsement.constants'

// ─── Re-export convenience types ─────────────────────────────────────────────

export type { MotorEndorsementType, MotorEndorsementStatus }
export type EndorsementDetailTab = 'info' | 'timeline'

// ─── Premium calculation types ────────────────────────────────────────────────

export interface IPremiumBreakdownLine {
    label: string
    amount: number
    isDiscount?: boolean
}

export interface IEndorsementPremiumResult {
    additionalPremium: number
    refundPremium: number
    breakdown: IPremiumBreakdownLine[]
    currentTotalPremium: number
    newTotalPremium: number
}

// ─── Premium calculation engine (pure, simulates 1500ms API) ─────────────────

export async function calculateEndorsementPremium(
    type: MotorEndorsementType,
    formValues: Record<string, unknown>
): Promise<IEndorsementPremiumResult> {
    await new Promise((resolve) => setTimeout(resolve, 1500))

    const {
        idv,
        odBase,
        ncbRate,
        ncbDiscount,
        totalPremium,
        activeAddOns,
        remainingMonthsFactor,
    } = DEMO_ENDORSEMENT_POLICY

    const GST = 1.18
    const noImpact: IEndorsementPremiumResult = {
        additionalPremium: 0,
        refundPremium: 0,
        breakdown: [],
        currentTotalPremium: totalPremium,
        newTotalPremium: totalPremium,
    }

    switch (type) {
        case 'IDV_REVISION': {
            const newIDV = Number(formValues.newIDV ?? 0)
            const delta = (newIDV - idv) * 0.0085 * remainingMonthsFactor
            const gstApplied = Math.round(Math.abs(delta) * GST)
            if (delta > 0) {
                return {
                    additionalPremium: gstApplied,
                    refundPremium: 0,
                    breakdown: [
                        {
                            label: 'OD Premium Delta',
                            amount: Math.round(Math.abs(delta)),
                        },
                        {
                            label: 'GST @18%',
                            amount: gstApplied - Math.round(Math.abs(delta)),
                        },
                    ],
                    currentTotalPremium: totalPremium,
                    newTotalPremium: totalPremium + gstApplied,
                }
            } else if (delta < 0) {
                return {
                    additionalPremium: 0,
                    refundPremium: gstApplied,
                    breakdown: [
                        {
                            label: 'OD Premium Delta',
                            amount: Math.round(Math.abs(delta)),
                            isDiscount: true,
                        },
                        {
                            label: 'GST @18%',
                            amount: gstApplied - Math.round(Math.abs(delta)),
                            isDiscount: true,
                        },
                    ],
                    currentTotalPremium: totalPremium,
                    newTotalPremium: totalPremium - gstApplied,
                }
            }
            return noImpact
        }

        case 'NCB_CORRECTION': {
            const correctedNCBRate = Number(formValues.correctedNCB ?? 0) / 100
            const currentNCBRate = ncbRate / 100
            const delta =
                (correctedNCBRate - currentNCBRate) *
                odBase *
                remainingMonthsFactor
            const gstApplied = Math.round(Math.abs(delta) * GST)
            if (delta > 0) {
                return {
                    additionalPremium: gstApplied,
                    refundPremium: 0,
                    breakdown: [
                        {
                            label: 'NCB Rate Delta',
                            amount: Math.round(Math.abs(delta)),
                        },
                        {
                            label: 'GST @18%',
                            amount: gstApplied - Math.round(Math.abs(delta)),
                        },
                    ],
                    currentTotalPremium: totalPremium,
                    newTotalPremium: totalPremium + gstApplied,
                }
            } else if (delta < 0) {
                const refund = gstApplied
                const currentNCBDiscount = ncbDiscount
                return {
                    additionalPremium: 0,
                    refundPremium: refund,
                    breakdown: [
                        {
                            label: 'Current NCB Discount',
                            amount: currentNCBDiscount,
                            isDiscount: true,
                        },
                        {
                            label: 'Revised NCB Discount',
                            amount: Math.round(
                                Math.abs(correctedNCBRate * odBase)
                            ),
                        },
                        {
                            label: 'Net Refund (incl. GST)',
                            amount: refund,
                            isDiscount: true,
                        },
                    ],
                    currentTotalPremium: totalPremium,
                    newTotalPremium: totalPremium - refund,
                }
            }
            return noImpact
        }

        case 'ADD_ON_CHANGE': {
            const newAddOns = (formValues.activeAddOns as string[]) ?? []
            const added = newAddOns.filter((a) => !activeAddOns.includes(a))
            const removed = activeAddOns.filter((a) => !newAddOns.includes(a))

            const addedPremium = added.reduce((sum, code) => {
                const catalog = ADD_ON_CATALOG[code]
                return (
                    sum +
                    (catalog
                        ? Math.round(
                              catalog.annualPremium *
                                  remainingMonthsFactor *
                                  GST
                          )
                        : 0)
                )
            }, 0)
            const removedPremium = removed.reduce((sum, code) => {
                const catalog = ADD_ON_CATALOG[code]
                return (
                    sum +
                    (catalog
                        ? Math.round(
                              catalog.annualPremium *
                                  remainingMonthsFactor *
                                  GST
                          )
                        : 0)
                )
            }, 0)

            const breakdown: IPremiumBreakdownLine[] = [
                ...added.map((code) => ({
                    label: `+ ${ADD_ON_CATALOG[code]?.name ?? code}`,
                    amount: Math.round(
                        (ADD_ON_CATALOG[code]?.annualPremium ?? 0) *
                            remainingMonthsFactor *
                            GST
                    ),
                })),
                ...removed.map((code) => ({
                    label: `- ${ADD_ON_CATALOG[code]?.name ?? code}`,
                    amount: Math.round(
                        (ADD_ON_CATALOG[code]?.annualPremium ?? 0) *
                            remainingMonthsFactor *
                            GST
                    ),
                    isDiscount: true,
                })),
            ]

            if (addedPremium > removedPremium) {
                return {
                    additionalPremium: addedPremium - removedPremium,
                    refundPremium: 0,
                    breakdown,
                    currentTotalPremium: totalPremium,
                    newTotalPremium:
                        totalPremium + addedPremium - removedPremium,
                }
            } else if (removedPremium > addedPremium) {
                return {
                    additionalPremium: 0,
                    refundPremium: removedPremium - addedPremium,
                    breakdown,
                    currentTotalPremium: totalPremium,
                    newTotalPremium:
                        totalPremium - (removedPremium - addedPremium),
                }
            }
            return { ...noImpact, breakdown }
        }

        case 'COVER_TYPE_CHANGE': {
            const newCoverType = formValues.newCoverType as string
            if (newCoverType === 'LIABILITY') {
                const refund = Math.round(
                    (5801 + 5350) * remainingMonthsFactor * GST
                )
                return {
                    additionalPremium: 0,
                    refundPremium: refund,
                    breakdown: [
                        {
                            label: 'OD Premium Refund',
                            amount: Math.round(5801 * remainingMonthsFactor),
                            isDiscount: true,
                        },
                        {
                            label: 'Add-On Premium Refund',
                            amount: Math.round(5350 * remainingMonthsFactor),
                            isDiscount: true,
                        },
                        {
                            label: 'GST @18%',
                            amount: Math.round(
                                (5801 + 5350) * remainingMonthsFactor * 0.18
                            ),
                            isDiscount: true,
                        },
                    ],
                    currentTotalPremium: totalPremium,
                    newTotalPremium: totalPremium - refund,
                }
            } else if (newCoverType === 'PACKAGE') {
                return noImpact
            }
            return noImpact
        }

        case 'HYPOTHECATION_ADD':
        case 'HYPOTHECATION_CHANGE': {
            const additional = 590
            return {
                additionalPremium: additional,
                refundPremium: 0,
                breakdown: [
                    { label: 'Hypothecation Endorsement Fee', amount: 500 },
                    { label: 'GST @18%', amount: 90 },
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium + additional,
            }
        }

        case 'HYPOTHECATION_REMOVE': {
            const refund = 295
            return {
                additionalPremium: 0,
                refundPremium: refund,
                breakdown: [
                    {
                        label: 'Endorsement Fee Refund',
                        amount: 250,
                        isDiscount: true,
                    },
                    { label: 'GST @18%', amount: 45, isDiscount: true },
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium - refund,
            }
        }

        case 'CNG_KIT_ADDITION': {
            const additional = Math.round(750 * remainingMonthsFactor * GST)
            return {
                additionalPremium: additional,
                refundPremium: 0,
                breakdown: [
                    {
                        label: 'CNG TP Liability Premium',
                        amount: Math.round(750 * remainingMonthsFactor),
                    },
                    {
                        label: 'GST @18%',
                        amount:
                            additional -
                            Math.round(750 * remainingMonthsFactor),
                    },
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium + additional,
            }
        }

        case 'GVW_REVISION': {
            const gvw = Number(formValues.newGVW ?? 0)
            let basePremium = 800
            if (gvw >= 5000 && gvw <= 12000) basePremium = 1500
            else if (gvw > 12000) basePremium = 2500
            const additional = Math.round(
                basePremium * remainingMonthsFactor * GST
            )
            return {
                additionalPremium: additional,
                refundPremium: 0,
                breakdown: [
                    {
                        label: 'GVW Revised TP Premium',
                        amount: Math.round(basePremium * remainingMonthsFactor),
                    },
                    {
                        label: 'GST @18%',
                        amount:
                            additional -
                            Math.round(basePremium * remainingMonthsFactor),
                    },
                ],
                currentTotalPremium: totalPremium,
                newTotalPremium: totalPremium + additional,
            }
        }

        // Personal-data changes — no premium impact
        case 'ADDRESS_CHANGE':
        case 'NAME_CHANGE':
        case 'NOMINEE_CHANGE':
        case 'VEHICLE_DETAILS':
        default:
            return noImpact
    }
}

// ─── Demo Data ────────────────────────────────────────────────────────────────

type IMotorEndorsementRow = IMotorEndorsement & {
    policyNumber: string
    registrationNumber: string
}

const makeDoc = (
    docId: string,
    docName: string,
    uploadDate: string,
    fileSize: string
): IMotorEndorsementDocument => ({ docId, docName, uploadDate, fileSize })

const makeEvent = (
    id: string,
    type: IMotorTimelineEvent['type'],
    title: string,
    description: string,
    date: string,
    actor: string,
    status: IMotorTimelineEvent['status']
): IMotorTimelineEvent => ({
    id,
    type,
    title,
    description,
    date,
    actor,
    status,
})

export const DEMO_ENDORSEMENTS: IMotorEndorsementRow[] = [
    {
        endorsementId: 'end-001',
        endorsementNumber: 'END000000000051',
        endorsementType: 'ADDRESS_CHANGE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2026-01-10',
        effectiveDate: '2026-01-12',
        approvedDate: '2026-01-12',
        description: 'Change of registered address for policyholder',
        changesSummary: {
            'Address Line 1': {
                from: '14 Old Street, Andheri West',
                to: '22 New Link Road, Andheri East',
            },
            City: { from: 'Mumbai', to: 'Mumbai' },
            Pincode: { from: '400058', to: '400069' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Rajesh Sharma',
        approvedBy: 'Agent UW01',
        documents: [
            makeDoc('doc-001', 'Address Proof.pdf', '2026-01-10', '1.2 MB'),
        ],
        timeline: [
            makeEvent(
                'ev-001',
                'ENDORSEMENT',
                'Request Submitted',
                'Endorsement request raised by agent',
                '2026-01-10T09:30:00',
                'Rajesh Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-002',
                'SERVICE',
                'Under Review',
                'Document verification in progress',
                '2026-01-11T11:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
            makeEvent(
                'ev-003',
                'ENDORSEMENT',
                'Approved',
                'Endorsement approved and policy updated',
                '2026-01-12T14:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-002',
        endorsementNumber: 'END000000000058',
        endorsementType: 'HYPOTHECATION_ADD',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2026-01-28',
        effectiveDate: '2026-01-30',
        approvedDate: '2026-01-30',
        description: 'Addition of HDFC Bank as hypothecation party',
        changesSummary: {
            'Hypothecation Party': { from: 'None', to: 'HDFC Bank Ltd' },
            Branch: { from: '-', to: 'Andheri East' },
            'Loan Account No': { from: '-', to: 'HDFC/MH/2026/00123' },
        },
        additionalPremium: 150,
        refundPremium: 0,
        requestedBy: 'Rajesh Sharma',
        approvedBy: 'Agent UW01',
        documents: [
            makeDoc('doc-002', 'Loan Agreement.pdf', '2026-01-28', '870 KB'),
            makeDoc('doc-003', 'Bank NOC.pdf', '2026-01-28', '540 KB'),
        ],
        timeline: [
            makeEvent(
                'ev-004',
                'ENDORSEMENT',
                'Request Submitted',
                'Hypothecation addition request raised',
                '2026-01-28T10:00:00',
                'Rajesh Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-005',
                'ENDORSEMENT',
                'Approved',
                'Hypothecation added to policy',
                '2026-01-30T16:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-003',
        endorsementNumber: 'END000000000060',
        endorsementType: 'ADD_ON_CHANGE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2026-02-03',
        effectiveDate: '2026-02-05',
        approvedDate: '2026-02-05',
        description:
            'Addition of Zero Depreciation and Engine Protection covers',
        changesSummary: {
            'Zero Depreciation': { from: 'Not Covered', to: 'Covered' },
            'Engine Protection': { from: 'Not Covered', to: 'Covered' },
        },
        additionalPremium: 3200,
        refundPremium: 0,
        requestedBy: 'Rajesh Sharma',
        approvedBy: 'Agent UW01',
        documents: [],
        timeline: [
            makeEvent(
                'ev-006',
                'ENDORSEMENT',
                'Request Submitted',
                'Add-on change request raised',
                '2026-02-03T09:00:00',
                'Rajesh Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-007',
                'ENDORSEMENT',
                'Approved',
                'Add-on covers updated in policy',
                '2026-02-05T11:30:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-004',
        endorsementNumber: 'END000000000061',
        endorsementType: 'NCB_CORRECTION',
        endorsementStatus: 'PENDING',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2026-03-10',
        description: 'Correction of NCB percentage from 20% to 35%',
        changesSummary: {
            'NCB Rate': { from: '20%', to: '35%' },
            'NCB Discount Amount': { from: '₹4,200', to: '₹7,350' },
        },
        additionalPremium: 0,
        refundPremium: 3150,
        requestedBy: 'Rajesh Sharma',
        documents: [
            makeDoc('doc-004', 'Previous Policy.pdf', '2026-03-10', '2.1 MB'),
        ],
        timeline: [
            makeEvent(
                'ev-008',
                'ENDORSEMENT',
                'Request Submitted',
                'NCB correction request raised',
                '2026-03-10T14:00:00',
                'Rajesh Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-009',
                'SERVICE',
                'Pending Review',
                'Awaiting UW verification',
                '2026-03-10T14:05:00',
                'System',
                'IN_PROGRESS'
            ),
            makeEvent(
                'ev-010',
                'ENDORSEMENT',
                'Approval Pending',
                'Awaiting approver action',
                '',
                'Agent UW01',
                'PENDING'
            ),
        ],
    },
    {
        endorsementId: 'end-005',
        endorsementNumber: 'END000000000065',
        endorsementType: 'NAME_CHANGE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2025-11-20',
        effectiveDate: '2025-11-22',
        approvedDate: '2025-11-22',
        description: 'Correction of policyholder name spelling',
        changesSummary: {
            'Policyholder Name': { from: 'Rajesh Sharme', to: 'Rajesh Sharma' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Rajesh Sharma',
        approvedBy: 'Agent UW01',
        documents: [
            makeDoc('doc-005', 'Aadhaar Card.pdf', '2025-11-20', '1.4 MB'),
        ],
        timeline: [
            makeEvent(
                'ev-011',
                'ENDORSEMENT',
                'Request Submitted',
                'Name correction request raised',
                '2025-11-20T10:00:00',
                'Rajesh Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-012',
                'ENDORSEMENT',
                'Approved',
                'Name corrected in policy',
                '2025-11-22T12:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-006',
        endorsementNumber: 'END000000000073',
        endorsementType: 'IDV_REVISION',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        requestDate: '2026-01-15',
        effectiveDate: '2026-01-17',
        approvedDate: '2026-01-17',
        description: 'Revision of Insured Declared Value',
        changesSummary: {
            IDV: { from: '₹8,50,000', to: '₹9,20,000' },
        },
        additionalPremium: 1100,
        refundPremium: 0,
        requestedBy: 'Priya Mehta',
        approvedBy: 'Agent UW02',
        documents: [],
        timeline: [
            makeEvent(
                'ev-013',
                'ENDORSEMENT',
                'Request Submitted',
                'IDV revision request raised',
                '2026-01-15T11:00:00',
                'Priya Mehta',
                'COMPLETED'
            ),
            makeEvent(
                'ev-014',
                'ENDORSEMENT',
                'Approved',
                'IDV revised in policy',
                '2026-01-17T10:00:00',
                'Agent UW02',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-007',
        endorsementNumber: 'END000000000074',
        endorsementType: 'NOMINEE_CHANGE',
        endorsementStatus: 'IN_REVIEW',
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        requestDate: '2026-02-20',
        description: 'Change of nominee details',
        changesSummary: {
            'Nominee Name': { from: 'Suresh Mehta', to: 'Anita Mehta' },
            Relationship: { from: 'Father', to: 'Spouse' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Priya Mehta',
        documents: [
            makeDoc(
                'doc-006',
                'Marriage Certificate.pdf',
                '2026-02-20',
                '980 KB'
            ),
        ],
        timeline: [
            makeEvent(
                'ev-015',
                'ENDORSEMENT',
                'Request Submitted',
                'Nominee change request raised',
                '2026-02-20T09:00:00',
                'Priya Mehta',
                'COMPLETED'
            ),
            makeEvent(
                'ev-016',
                'SERVICE',
                'Under Review',
                'Document verification in progress',
                '2026-02-21T10:00:00',
                'Agent UW02',
                'IN_PROGRESS'
            ),
            makeEvent(
                'ev-017',
                'ENDORSEMENT',
                'Approval Pending',
                'Awaiting final approval',
                '',
                'Agent UW02',
                'PENDING'
            ),
        ],
    },
    {
        endorsementId: 'end-008',
        endorsementNumber: 'END000000000076',
        endorsementType: 'CNG_KIT_ADDITION',
        endorsementStatus: 'PENDING',
        policyNumber: 'POL000000001031',
        registrationNumber: 'KA01MK5678',
        requestDate: '2026-03-05',
        description: 'CNG kit addition endorsement for converted vehicle',
        changesSummary: {
            'CNG Kit': { from: 'Not Fitted', to: 'Fitted' },
            'CNG Kit IDV': { from: '-', to: '₹45,000' },
        },
        additionalPremium: 890,
        refundPremium: 0,
        requestedBy: 'Venkat Rao',
        documents: [
            makeDoc('doc-007', 'RTO Approval.pdf', '2026-03-05', '1.1 MB'),
        ],
        timeline: [
            makeEvent(
                'ev-018',
                'ENDORSEMENT',
                'Request Submitted',
                'CNG kit addition request raised',
                '2026-03-05T15:00:00',
                'Venkat Rao',
                'COMPLETED'
            ),
            makeEvent(
                'ev-019',
                'SERVICE',
                'Pending Review',
                'Awaiting document verification',
                '2026-03-05T15:10:00',
                'System',
                'IN_PROGRESS'
            ),
        ],
    },
    {
        endorsementId: 'end-009',
        endorsementNumber: 'END000000000087',
        endorsementType: 'HYPOTHECATION_REMOVE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001033',
        registrationNumber: 'MH02BC3456',
        requestDate: '2025-12-01',
        effectiveDate: '2025-12-03',
        approvedDate: '2025-12-03',
        description: 'Removal of ICICI Bank hypothecation on loan closure',
        changesSummary: {
            'Hypothecation Party': { from: 'ICICI Bank Ltd', to: 'None' },
            'Loan Account No': { from: 'ICICI/MH/2021/04521', to: '-' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Amit Thakur',
        approvedBy: 'Agent UW01',
        documents: [
            makeDoc(
                'doc-008',
                'NOC from ICICI Bank.pdf',
                '2025-12-01',
                '760 KB'
            ),
        ],
        timeline: [
            makeEvent(
                'ev-020',
                'ENDORSEMENT',
                'Request Submitted',
                'Hypothecation removal request raised',
                '2025-12-01T10:00:00',
                'Amit Thakur',
                'COMPLETED'
            ),
            makeEvent(
                'ev-021',
                'ENDORSEMENT',
                'Approved',
                'Hypothecation removed from policy',
                '2025-12-03T14:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-010',
        endorsementNumber: 'END000000000089',
        endorsementType: 'ADD_ON_CHANGE',
        endorsementStatus: 'REJECTED',
        policyNumber: 'POL000000001090',
        registrationNumber: 'GJ05CD7890',
        requestDate: '2026-03-08',
        description:
            'Request to add Roadside Assistance and Key Protection covers',
        changesSummary: {
            'Roadside Assistance': { from: 'Not Covered', to: 'Covered' },
            'Key Protection': { from: 'Not Covered', to: 'Covered' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Nisha Patel',
        documents: [],
        timeline: [
            makeEvent(
                'ev-022',
                'ENDORSEMENT',
                'Request Submitted',
                'Add-on change request raised',
                '2026-03-08T09:00:00',
                'Nisha Patel',
                'COMPLETED'
            ),
            makeEvent(
                'ev-023',
                'SERVICE',
                'Under Review',
                'Policy in terminal state — changes not permitted',
                '2026-03-08T10:00:00',
                'System',
                'COMPLETED'
            ),
            makeEvent(
                'ev-024',
                'ENDORSEMENT',
                'Rejected',
                'Add-on changes not allowed mid-term for this policy type',
                '2026-03-08T10:05:00',
                'System',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-011',
        endorsementNumber: 'END000000000090',
        endorsementType: 'ADDRESS_CHANGE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2026-02-15',
        effectiveDate: '2026-02-17',
        approvedDate: '2026-02-17',
        description: 'Change of communication address to new residence',
        changesSummary: {
            Address: {
                from: '22 New Link Road, Andheri East',
                to: '501, Serenity Heights, Powai',
            },
            Pincode: { from: '400069', to: '400076' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Rahul Sharma',
        approvedBy: 'Agent UW01',
        documents: [
            makeDoc('doc-011', 'Electricity Bill.pdf', '2026-02-15', '2.3 MB'),
        ],
        timeline: [
            makeEvent(
                'ev-025',
                'ENDORSEMENT',
                'Request Submitted',
                'Address change request raised by policyholder',
                '2026-02-15T09:00:00',
                'Rahul Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-026',
                'SERVICE',
                'Under Review',
                'Document verification in progress',
                '2026-02-16T10:30:00',
                'Agent UW01',
                'COMPLETED'
            ),
            makeEvent(
                'ev-027',
                'ENDORSEMENT',
                'Approved',
                'Address updated in policy records',
                '2026-02-17T13:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-012',
        endorsementNumber: 'END000000000096',
        endorsementType: 'HYPOTHECATION_ADD',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        requestDate: '2026-01-20',
        effectiveDate: '2026-01-22',
        approvedDate: '2026-01-22',
        description:
            'Addition of Axis Bank as hypothecation party for vehicle loan',
        changesSummary: {
            'Hypothecation Party': { from: 'None', to: 'Axis Bank Ltd' },
            Branch: { from: '-', to: 'Connaught Place' },
            'Loan Account No': { from: '-', to: 'AXIS/DL/2026/00345' },
        },
        additionalPremium: 150,
        refundPremium: 0,
        requestedBy: 'Priya Patel',
        approvedBy: 'Agent UW02',
        documents: [
            makeDoc(
                'doc-012',
                'Loan Sanction Letter.pdf',
                '2026-01-20',
                '1.1 MB'
            ),
            makeDoc('doc-013', 'Bank NOC.pdf', '2026-01-20', '620 KB'),
        ],
        timeline: [
            makeEvent(
                'ev-028',
                'ENDORSEMENT',
                'Request Submitted',
                'Hypothecation addition request raised',
                '2026-01-20T11:00:00',
                'Priya Patel',
                'COMPLETED'
            ),
            makeEvent(
                'ev-029',
                'ENDORSEMENT',
                'Approved',
                'Axis Bank hypothecation added to policy',
                '2026-01-22T15:00:00',
                'Agent UW02',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-013',
        endorsementNumber: 'END000000000098',
        endorsementType: 'NOMINEE_CHANGE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2025-12-10',
        effectiveDate: '2025-12-12',
        approvedDate: '2025-12-12',
        description: 'Nominee updated to include daughter as secondary nominee',
        changesSummary: {
            'Nominee 2 Name': { from: 'Not Added', to: 'Riya Sharma' },
            'Nominee 2 Relationship': { from: '-', to: 'Daughter' },
            'Nominee 2 Share': { from: '-', to: '25%' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Rahul Sharma',
        approvedBy: 'Agent UW01',
        documents: [
            makeDoc('doc-014', 'Birth Certificate.pdf', '2025-12-10', '890 KB'),
        ],
        timeline: [
            makeEvent(
                'ev-030',
                'ENDORSEMENT',
                'Request Submitted',
                'Secondary nominee addition request raised',
                '2025-12-10T10:00:00',
                'Rahul Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-031',
                'SERVICE',
                'Under Review',
                'Document verification in progress',
                '2025-12-11T09:30:00',
                'Agent UW01',
                'COMPLETED'
            ),
            makeEvent(
                'ev-032',
                'ENDORSEMENT',
                'Approved',
                'Secondary nominee added to policy',
                '2025-12-12T11:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-014',
        endorsementNumber: 'END000000000105',
        endorsementType: 'ADD_ON_CHANGE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001033',
        registrationNumber: 'MH02BC3456',
        requestDate: '2025-07-15',
        effectiveDate: '2025-07-17',
        approvedDate: '2025-07-17',
        description:
            'Addition of Invoice Price Protection and Key Protection covers',
        changesSummary: {
            'Invoice Protection': { from: 'Not Covered', to: 'Covered' },
            'Key Protection': { from: 'Not Covered', to: 'Covered' },
        },
        additionalPremium: 2800,
        refundPremium: 0,
        requestedBy: 'Meena Iyer',
        approvedBy: 'Agent UW01',
        documents: [],
        timeline: [
            makeEvent(
                'ev-033',
                'ENDORSEMENT',
                'Request Submitted',
                'Add-on change request raised',
                '2025-07-15T10:00:00',
                'Meena Iyer',
                'COMPLETED'
            ),
            makeEvent(
                'ev-034',
                'ENDORSEMENT',
                'Approved',
                'Invoice Protection and Key Protection covers added',
                '2025-07-17T12:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-015',
        endorsementNumber: 'END000000000106',
        endorsementType: 'IDV_REVISION',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        requestDate: '2026-02-10',
        effectiveDate: '2026-02-12',
        approvedDate: '2026-02-12',
        description:
            'IDV revised upward as vehicle value reassessed post accessories fitment',
        changesSummary: {
            IDV: { from: '₹12,80,000', to: '₹13,50,000' },
        },
        additionalPremium: 1750,
        refundPremium: 0,
        requestedBy: 'Priya Patel',
        approvedBy: 'Agent UW02',
        documents: [
            makeDoc(
                'doc-015',
                'Accessories Invoice.pdf',
                '2026-02-10',
                '1.8 MB'
            ),
        ],
        timeline: [
            makeEvent(
                'ev-035',
                'ENDORSEMENT',
                'Request Submitted',
                'IDV upward revision request raised',
                '2026-02-10T09:00:00',
                'Priya Patel',
                'COMPLETED'
            ),
            makeEvent(
                'ev-036',
                'SERVICE',
                'Under Review',
                'Accessories invoice verification in progress',
                '2026-02-11T11:00:00',
                'Agent UW02',
                'COMPLETED'
            ),
            makeEvent(
                'ev-037',
                'ENDORSEMENT',
                'Approved',
                'IDV revised to ₹13,50,000 in policy',
                '2026-02-12T14:00:00',
                'Agent UW02',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-016',
        endorsementNumber: 'END000000000117',
        endorsementType: 'NCB_CORRECTION',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001090',
        registrationNumber: 'GJ05CD7890',
        requestDate: '2026-03-08',
        effectiveDate: '2026-03-10',
        approvedDate: '2026-03-10',
        description:
            'NCB corrected from 0% to 20% based on previous insurer certificate',
        changesSummary: {
            'NCB Rate': { from: '0%', to: '20%' },
            'NCB Discount Amount': { from: '₹0', to: '₹1,950' },
        },
        additionalPremium: 0,
        refundPremium: 1950,
        requestedBy: 'Sunita Roy',
        approvedBy: 'Agent UW03',
        documents: [
            makeDoc(
                'doc-016',
                'Previous Policy NCB Certificate.pdf',
                '2026-03-08',
                '1.4 MB'
            ),
        ],
        timeline: [
            makeEvent(
                'ev-038',
                'ENDORSEMENT',
                'Request Submitted',
                'NCB correction request raised',
                '2026-03-08T09:30:00',
                'Sunita Roy',
                'COMPLETED'
            ),
            makeEvent(
                'ev-039',
                'SERVICE',
                'Under Review',
                'Previous insurer certificate verification in progress',
                '2026-03-09T10:00:00',
                'Agent UW03',
                'COMPLETED'
            ),
            makeEvent(
                'ev-040',
                'ENDORSEMENT',
                'Approved',
                'NCB corrected to 20% and refund processed',
                '2026-03-10T12:00:00',
                'Agent UW03',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-017',
        endorsementNumber: 'END000000000118',
        endorsementType: 'CNG_KIT_ADDITION',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2025-10-05',
        effectiveDate: '2025-10-07',
        approvedDate: '2025-10-07',
        description:
            'Sequential CNG kit addition — kit fitted at authorized dealer',
        changesSummary: {
            'CNG Kit': { from: 'Not Fitted', to: 'Fitted (Sequential)' },
            'CNG Kit IDV': { from: '-', to: '₹38,000' },
        },
        additionalPremium: 950,
        refundPremium: 0,
        requestedBy: 'Rahul Sharma',
        approvedBy: 'Agent UW01',
        documents: [
            makeDoc('doc-017', 'RTO Form 29A.pdf', '2025-10-05', '980 KB'),
            makeDoc(
                'doc-018',
                'Dealer Installation Certificate.pdf',
                '2025-10-05',
                '1.2 MB'
            ),
        ],
        timeline: [
            makeEvent(
                'ev-041',
                'ENDORSEMENT',
                'Request Submitted',
                'CNG kit addition request raised',
                '2025-10-05T10:00:00',
                'Rahul Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-042',
                'SERVICE',
                'Under Review',
                'RTO approval and installation certificate verification',
                '2025-10-06T11:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
            makeEvent(
                'ev-043',
                'ENDORSEMENT',
                'Approved',
                'CNG kit endorsed and IDV updated',
                '2025-10-07T13:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-018',
        endorsementNumber: 'END000000000120',
        endorsementType: 'HYPOTHECATION_REMOVE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        requestDate: '2025-09-10',
        effectiveDate: '2025-09-12',
        approvedDate: '2025-09-12',
        description: 'Removal of HDFC Bank hypothecation on loan closure',
        changesSummary: {
            'Hypothecation Party': { from: 'HDFC Bank Ltd', to: 'None' },
            'Loan Account No': { from: 'HDFC/DL/2022/09876', to: '-' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Priya Patel',
        approvedBy: 'Agent UW02',
        documents: [
            makeDoc(
                'doc-019',
                'No Dues Certificate — HDFC.pdf',
                '2025-09-10',
                '540 KB'
            ),
        ],
        timeline: [
            makeEvent(
                'ev-044',
                'ENDORSEMENT',
                'Request Submitted',
                'Hypothecation removal request raised on loan closure',
                '2025-09-10T09:00:00',
                'Priya Patel',
                'COMPLETED'
            ),
            makeEvent(
                'ev-045',
                'ENDORSEMENT',
                'Approved',
                'HDFC Bank hypothecation removed from policy',
                '2025-09-12T11:00:00',
                'Agent UW02',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-019',
        endorsementNumber: 'END000000000121',
        endorsementType: 'NAME_CHANGE',
        endorsementStatus: 'PENDING',
        policyNumber: 'POL000000001026',
        registrationNumber: 'MH12AB1234',
        requestDate: '2026-03-12',
        description: 'Correction of middle name in policyholder records',
        changesSummary: {
            'Policyholder Name': {
                from: 'Rahul K Sharma',
                to: 'Rahul Kumar Sharma',
            },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Rahul Sharma',
        documents: [makeDoc('doc-020', 'PAN Card.pdf', '2026-03-12', '1.1 MB')],
        timeline: [
            makeEvent(
                'ev-046',
                'ENDORSEMENT',
                'Request Submitted',
                'Name correction request raised',
                '2026-03-12T10:00:00',
                'Rahul Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-047',
                'SERVICE',
                'Pending Review',
                'Awaiting UW verification of identity document',
                '2026-03-12T10:10:00',
                'System',
                'IN_PROGRESS'
            ),
        ],
    },
    {
        endorsementId: 'end-020',
        endorsementNumber: 'END000000000123',
        endorsementType: 'ADD_ON_CHANGE',
        endorsementStatus: 'IN_REVIEW',
        policyNumber: 'POL000000001033',
        registrationNumber: 'MH02BC3456',
        requestDate: '2026-02-28',
        description:
            'Addition of Return to Invoice cover for near-total loss scenarios',
        changesSummary: {
            'Return to Invoice Cover': { from: 'Not Covered', to: 'Covered' },
        },
        additionalPremium: 3200,
        refundPremium: 0,
        requestedBy: 'Meena Iyer',
        documents: [],
        timeline: [
            makeEvent(
                'ev-048',
                'ENDORSEMENT',
                'Request Submitted',
                'Return to Invoice cover addition request raised',
                '2026-02-28T09:00:00',
                'Meena Iyer',
                'COMPLETED'
            ),
            makeEvent(
                'ev-049',
                'SERVICE',
                'Under Review',
                'Eligibility and vehicle age assessment in progress',
                '2026-02-28T14:00:00',
                'Agent UW01',
                'IN_PROGRESS'
            ),
        ],
    },
    {
        endorsementId: 'end-021',
        endorsementNumber: 'END000000000129',
        endorsementType: 'ADD_ON_CHANGE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        requestDate: '2025-11-12',
        effectiveDate: '2025-11-14',
        approvedDate: '2025-11-14',
        description: 'Addition of Consumables Cover and Tyre Protection',
        changesSummary: {
            'Consumables Cover': { from: 'Not Covered', to: 'Covered' },
            'Tyre Protection': { from: 'Not Covered', to: 'Covered' },
        },
        additionalPremium: 1850,
        refundPremium: 0,
        requestedBy: 'Priya Patel',
        approvedBy: 'Agent UW02',
        documents: [],
        timeline: [
            makeEvent(
                'ev-050',
                'ENDORSEMENT',
                'Request Submitted',
                'Consumables Cover and Tyre Protection addition request raised',
                '2025-11-12T10:00:00',
                'Priya Patel',
                'COMPLETED'
            ),
            makeEvent(
                'ev-051',
                'ENDORSEMENT',
                'Approved',
                'Consumables Cover and Tyre Protection added to policy',
                '2025-11-14T11:30:00',
                'Agent UW02',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-022',
        endorsementNumber: 'END000000000130',
        endorsementType: 'VEHICLE_DETAILS',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001090',
        registrationNumber: 'GJ05CD7890',
        requestDate: '2026-02-20',
        effectiveDate: '2026-02-22',
        approvedDate: '2026-02-22',
        description:
            'Vehicle color change recorded after official RTO RC update',
        changesSummary: {
            'Vehicle Color': { from: 'Pearl White', to: 'Matte Black' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Sunita Roy',
        approvedBy: 'Agent UW03',
        documents: [
            makeDoc('doc-021', 'Updated RC Copy.pdf', '2026-02-20', '1.3 MB'),
        ],
        timeline: [
            makeEvent(
                'ev-052',
                'ENDORSEMENT',
                'Request Submitted',
                'Vehicle color change endorsement request raised',
                '2026-02-20T09:30:00',
                'Sunita Roy',
                'COMPLETED'
            ),
            makeEvent(
                'ev-053',
                'SERVICE',
                'Under Review',
                'Updated RC verification in progress',
                '2026-02-21T10:00:00',
                'Agent UW03',
                'COMPLETED'
            ),
            makeEvent(
                'ev-054',
                'ENDORSEMENT',
                'Approved',
                'Vehicle color updated to Matte Black in policy records',
                '2026-02-22T12:00:00',
                'Agent UW03',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-023',
        endorsementNumber: 'END000000000136',
        endorsementType: 'HYPOTHECATION_ADD',
        endorsementStatus: 'IN_REVIEW',
        policyNumber: 'POL000000001090',
        registrationNumber: 'GJ05CD7890',
        requestDate: '2026-03-11',
        description:
            'Addition of Kotak Mahindra Bank hypothecation for new personal loan',
        changesSummary: {
            'Hypothecation Party': { from: 'None', to: 'Kotak Mahindra Bank' },
            'Loan Account No': { from: '-', to: 'KMB/GJ/2026/00512' },
        },
        additionalPremium: 150,
        refundPremium: 0,
        requestedBy: 'Sunita Roy',
        documents: [
            makeDoc('doc-022', 'Loan Agreement.pdf', '2026-03-11', '1.0 MB'),
        ],
        timeline: [
            makeEvent(
                'ev-055',
                'ENDORSEMENT',
                'Request Submitted',
                'Hypothecation addition request raised',
                '2026-03-11T10:00:00',
                'Sunita Roy',
                'COMPLETED'
            ),
            makeEvent(
                'ev-056',
                'SERVICE',
                'Under Review',
                'Loan agreement verification in progress',
                '2026-03-11T14:00:00',
                'Agent UW03',
                'IN_PROGRESS'
            ),
        ],
    },
    {
        endorsementId: 'end-024',
        endorsementNumber: 'END000000000137',
        endorsementType: 'NCB_CORRECTION',
        endorsementStatus: 'PENDING',
        policyNumber: 'POL000000001028',
        registrationNumber: 'DL8CAB2345',
        requestDate: '2026-03-13',
        description:
            'NCB correction from 25% to 35% — additional claim-free year verified',
        changesSummary: {
            'NCB Rate': { from: '25%', to: '35%' },
            'Refund Amount': { from: '-', to: '₹3,200' },
        },
        additionalPremium: 0,
        refundPremium: 3200,
        requestedBy: 'Priya Patel',
        documents: [
            makeDoc(
                'doc-023',
                'Claim History Certificate.pdf',
                '2026-03-13',
                '1.6 MB'
            ),
        ],
        timeline: [
            makeEvent(
                'ev-057',
                'ENDORSEMENT',
                'Request Submitted',
                'NCB correction request raised',
                '2026-03-13T09:00:00',
                'Priya Patel',
                'COMPLETED'
            ),
            makeEvent(
                'ev-058',
                'SERVICE',
                'Pending Review',
                'Claim history certificate verification pending',
                '2026-03-13T09:10:00',
                'System',
                'IN_PROGRESS'
            ),
        ],
    },
    {
        endorsementId: 'end-025',
        endorsementNumber: 'END000000000138',
        endorsementType: 'ADD_ON_CHANGE',
        endorsementStatus: 'REJECTED',
        policyNumber: 'POL000000001031',
        registrationNumber: 'KA01MK5678',
        requestDate: '2026-03-09',
        description:
            'Request to add Zero Depreciation cover — not applicable for TP-only policy',
        changesSummary: {
            'Zero Depreciation': { from: 'Not Applicable', to: 'Requested' },
        },
        additionalPremium: 0,
        refundPremium: 0,
        requestedBy: 'Arjun Nair',
        documents: [],
        timeline: [
            makeEvent(
                'ev-059',
                'ENDORSEMENT',
                'Request Submitted',
                'Zero Depreciation cover addition request raised',
                '2026-03-09T10:00:00',
                'Arjun Nair',
                'COMPLETED'
            ),
            makeEvent(
                'ev-060',
                'SERVICE',
                'Under Review',
                'Policy type eligibility check in progress',
                '2026-03-09T10:30:00',
                'System',
                'COMPLETED'
            ),
            makeEvent(
                'ev-061',
                'ENDORSEMENT',
                'Rejected',
                'Zero Depreciation not available on Liability-only policies',
                '2026-03-09T11:00:00',
                'System',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-026',
        endorsementNumber: 'END000000000140',
        endorsementType: 'COVER_TYPE_CHANGE',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001096',
        registrationNumber: 'KA-01-MN-4521',
        requestDate: '2025-08-15',
        effectiveDate: '2025-08-17',
        approvedDate: '2025-08-17',
        description:
            'Downgrade from Comprehensive to Third Party Only on request',
        changesSummary: {
            'Coverage Type': { from: 'Comprehensive', to: 'Third Party Only' },
        },
        additionalPremium: 0,
        refundPremium: 6589,
        requestedBy: 'Rahul Sharma',
        approvedBy: 'Agent UW01',
        documents: [
            makeDoc('doc-024', 'Request Letter.pdf', '2025-08-15', '340 KB'),
        ],
        timeline: [
            makeEvent(
                'ev-062',
                'ENDORSEMENT',
                'Request Submitted',
                'Cover type change request raised by policyholder',
                '2025-08-15T10:00:00',
                'Rahul Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-063',
                'SERVICE',
                'Under Review',
                'Eligibility check and premium refund calculation in progress',
                '2025-08-16T11:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
            makeEvent(
                'ev-064',
                'ENDORSEMENT',
                'Approved',
                'Cover type changed to TP Only; refund of ₹6,589 processed',
                '2025-08-17T14:00:00',
                'Agent UW01',
                'COMPLETED'
            ),
        ],
    },
    {
        endorsementId: 'end-027',
        endorsementNumber: 'END000000000141',
        endorsementType: 'HYPOTHECATION_CHANGE',
        endorsementStatus: 'IN_REVIEW',
        policyNumber: 'POL000000001096',
        registrationNumber: 'KA-01-MN-4521',
        requestDate: '2026-03-13',
        description: 'Transfer of hypothecation from HDFC Bank to ICICI Bank',
        changesSummary: {
            Financer: { from: 'HDFC Bank', to: 'ICICI Bank' },
            'Loan A/C': { from: '****4521', to: '****8834' },
            Branch: { from: 'Koramangala', to: 'Indiranagar' },
        },
        additionalPremium: 590,
        refundPremium: 0,
        requestedBy: 'Rahul Sharma',
        documents: [
            makeDoc(
                'doc-025',
                'ICICI Loan Agreement.pdf',
                '2026-03-13',
                '1.2 MB'
            ),
            makeDoc('doc-026', 'HDFC NOC.pdf', '2026-03-13', '540 KB'),
        ],
        timeline: [
            makeEvent(
                'ev-065',
                'ENDORSEMENT',
                'Request Submitted',
                'Hypothecation change request raised',
                '2026-03-13T09:30:00',
                'Rahul Sharma',
                'COMPLETED'
            ),
            makeEvent(
                'ev-066',
                'SERVICE',
                'Under Review',
                'Loan documents verification in progress',
                '2026-03-13T14:00:00',
                'Agent UW01',
                'IN_PROGRESS'
            ),
        ],
    },
    {
        endorsementId: 'end-028',
        endorsementNumber: 'END000000000147',
        endorsementType: 'GVW_REVISION',
        endorsementStatus: 'APPROVED',
        policyNumber: 'POL000000001090',
        registrationNumber: 'GJ05CD7890',
        requestDate: '2026-02-05',
        effectiveDate: '2026-02-07',
        approvedDate: '2026-02-07',
        description: 'GVW revised to 7,500 kg as per updated RTO certificate',
        changesSummary: {
            'Gross Vehicle Weight': {
                from: 'N/A (Private Car)',
                to: '7,500 kg',
            },
            'TP Premium Bracket': { from: 'N/A', to: '5,000–12,000 kg' },
        },
        additionalPremium: 1475,
        refundPremium: 0,
        requestedBy: 'Sunita Roy',
        approvedBy: 'Agent UW03',
        documents: [
            makeDoc(
                'doc-027',
                'RTO GVW Certificate.pdf',
                '2026-02-05',
                '1.1 MB'
            ),
        ],
        timeline: [
            makeEvent(
                'ev-067',
                'ENDORSEMENT',
                'Request Submitted',
                'GVW revision request raised',
                '2026-02-05T10:00:00',
                'Sunita Roy',
                'COMPLETED'
            ),
            makeEvent(
                'ev-068',
                'SERVICE',
                'Under Review',
                'RTO certificate verification in progress',
                '2026-02-06T11:00:00',
                'Agent UW03',
                'COMPLETED'
            ),
            makeEvent(
                'ev-069',
                'ENDORSEMENT',
                'Approved',
                'GVW revised; TP premium bracket updated',
                '2026-02-07T13:00:00',
                'Agent UW03',
                'COMPLETED'
            ),
        ],
    },
]

// ─── Hook Return Type ─────────────────────────────────────────────────────────

export interface IUseMotorEndorsementReturn {
    endorsements: IMotorEndorsementRow[]
    isLoading: boolean
    endorsementDetail: IMotorEndorsement | null
    isLoadingDetail: boolean
    activeTab: EndorsementDetailTab
    setActiveTab: (tab: EndorsementDetailTab) => void
    statusFilter: string
    setStatusFilter: (v: string) => void
    typeFilter: string
    setTypeFilter: (v: string) => void
    searchQuery: string
    setSearchQuery: (v: string) => void
    wizardStep: number
    setWizardStep: (step: number) => void
    selectedType: MotorEndorsementType | null
    setSelectedType: (type: MotorEndorsementType | null) => void
    changeForm: Record<string, string>
    setChangeForm: (form: Record<string, string>) => void
    premiumResult: IEndorsementPremiumResult | null
    isPremiumCalculating: boolean
    handleCalculatePremium: (
        type: MotorEndorsementType,
        values: Record<string, unknown>
    ) => Promise<void>
    handleViewEndorsement: (id: string) => void
    handleNewEndorsement: (policyId?: string) => void
    handleApprove: () => void
    handleReject: () => void
    handleSubmitEndorsement: () => void
    submittedRef: string | null
}

// ─── Reference number generator ──────────────────────────────────────────────

function generateEndorsementRef(): string {
    const year = new Date().getFullYear()
    // Demo data tops out at END000000000147; new submissions start at 00256
    const seq = 256 + (Date.now() % 40) // 256–295 — looks real, never clashes with demo
    return `END-${year}-${String(seq).padStart(5, '0')}`
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useMotorEndorsement = (
    endorsementId?: string
): IUseMotorEndorsementReturn => {
    const navigate = useNavigate()

    // ── List state ──────────────────────────────────────────────────────────
    const [statusFilter, setStatusFilter] = useState('')
    const [typeFilter, setTypeFilter] = useState('')
    const [searchQuery, setSearchQuery] = useState('')

    // ── Detail state ────────────────────────────────────────────────────────
    const [activeTab, setActiveTab] = useState<EndorsementDetailTab>('info')

    const endorsementDetail = endorsementId
        ? (DEMO_ENDORSEMENTS.find((e) => e.endorsementId === endorsementId) ??
          null)
        : null

    // ── Wizard state ────────────────────────────────────────────────────────
    const [wizardStep, setWizardStep] = useState(1)
    const [selectedType, setSelectedType] =
        useState<MotorEndorsementType | null>(null)
    const [changeForm, setChangeForm] = useState<Record<string, string>>({})
    const [premiumResult, setPremiumResult] =
        useState<IEndorsementPremiumResult | null>(null)
    const [isPremiumCalculating, setIsPremiumCalculating] = useState(false)
    const [submittedRef, setSubmittedRef] = useState<string | null>(null)

    // Clear premium result when type changes
    useEffect(() => {
        setPremiumResult(null)
    }, [selectedType])

    // ── Handlers ────────────────────────────────────────────────────────────
    const handleViewEndorsement = (id: string) => {
        navigate(
            PATHS.PRODUCT.MOTOR_ENDORSEMENT_DETAIL.replace(':endorsementId', id)
        )
    }

    const handleNewEndorsement = (policyId?: string) => {
        navigate(
            PATHS.PRODUCT.MOTOR_ENDORSEMENT_CREATE.replace(
                ':policyId',
                policyId ?? 'new'
            )
        )
    }

    const handleApprove = () => {
        logger.info('Motor endorsement approve action', { endorsementId })
        toast.info('Approve action coming soon')
    }

    const handleReject = () => {
        logger.info('Motor endorsement reject action', { endorsementId })
        toast.info('Reject action coming soon')
    }

    const handleCalculatePremium = async (
        type: MotorEndorsementType,
        values: Record<string, unknown>
    ) => {
        setIsPremiumCalculating(true)
        setPremiumResult(null)
        const result = await calculateEndorsementPremium(type, values)
        setPremiumResult(result)
        setIsPremiumCalculating(false)
    }

    const handleSubmitEndorsement = () => {
        logger.info('Motor endorsement submit', { selectedType, changeForm })
        setSubmittedRef(generateEndorsementRef())
    }

    return {
        endorsements: DEMO_ENDORSEMENTS,
        isLoading: false,
        endorsementDetail,
        isLoadingDetail: false,
        activeTab,
        setActiveTab,
        statusFilter,
        setStatusFilter,
        typeFilter,
        setTypeFilter,
        searchQuery,
        setSearchQuery,
        wizardStep,
        setWizardStep,
        selectedType,
        setSelectedType,
        changeForm,
        setChangeForm,
        premiumResult,
        isPremiumCalculating,
        handleCalculatePremium,
        handleViewEndorsement,
        handleNewEndorsement,
        handleApprove,
        handleReject,
        handleSubmitEndorsement,
        submittedRef,
    }
}
