import { useMemo } from 'react'

import {
    GTL_OCCUPATION_CLASS_LABELS,
    GTL_GROUP_SIZE_LABELS,
    GTL_SA_TYPES,
} from '../constants/gtl'
import type { IGTLUWGroupData, IGTLUWQuoteData } from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IKeywordValueEntry {
    keywordvalue: string
    keyworddisplay: string
}

interface IResolvedValues {
    customerType: string
    industryType: string
    industryCategory: string
    legalEntityType: string
    imdType: string
    channel: string
}

interface ISectionVisibility {
    hasProposerData: boolean
    hasContactData: boolean
    hasRmData: boolean
    hasImdData: boolean
    hasGstBankingData: boolean
}

interface IRiskIndicators {
    groupSizeCategory: string
    groupSizeLabel: string
    occupationMixSummary: string
    saTypeLabel: string
    hasHighRiskOccupation: boolean
    averageAge: number
    totalSA: number
    freeCoverLimit: number
    totalLives: number
}

export interface IUseUWOverviewDataReturn {
    resolved: IResolvedValues
    sections: ISectionVisibility
    riskIndicators: IRiskIndicators
}

// =============================================================================
// Helpers
// =============================================================================

const isFilledValue = (value: string | undefined): boolean =>
    !!value && value !== '—' && value !== '-'

const resolveDisplayValue = (
    keywordValues: Record<string, IKeywordValueEntry[]> | undefined,
    keyword: string,
    code: string
): string => {
    if (!keywordValues || !code) return code || ''
    const values = keywordValues[keyword]
    if (!values) return code
    const match = values.find((v) => v.keywordvalue === code)
    return match?.keyworddisplay || code
}

function getGroupSizeCategory(lives: number): string {
    if (lives >= 2000) return 'ENTERPRISE'
    if (lives >= 500) return 'LARGE'
    if (lives >= 100) return 'MEDIUM'
    return 'SMALL'
}

function buildOccupationMixSummary(
    occupationClassMix: Record<string, number>
): string {
    const parts: string[] = []
    for (const [cls, count] of Object.entries(occupationClassMix)) {
        if (count > 0) {
            const label = GTL_OCCUPATION_CLASS_LABELS[cls] || cls
            parts.push(`${label}: ${count}`)
        }
    }
    return parts.length > 0 ? parts.join(', ') : 'N/A'
}

function getSATypeLabel(saType: string): string {
    switch (saType) {
        case GTL_SA_TYPES.FLAT:
            return 'Flat SA'
        case GTL_SA_TYPES.GRADED:
            return 'Graded SA'
        case GTL_SA_TYPES.MULTIPLE_OF_SALARY:
            return 'Multiple of Salary'
        default:
            return saType || 'N/A'
    }
}

// =============================================================================
// Hook
// =============================================================================

export function useUWOverviewData(
    groupData: IGTLUWGroupData | null,
    quoteData: IGTLUWQuoteData | null,
    keywordValues?: Record<string, IKeywordValueEntry[]>
): IUseUWOverviewDataReturn {
    const resolved = useMemo<IResolvedValues>(() => {
        if (!groupData) {
            return {
                customerType: '',
                industryType: '',
                industryCategory: '',
                legalEntityType: '',
                imdType: '',
                channel: '',
            }
        }
        return {
            customerType: resolveDisplayValue(
                keywordValues,
                'CUSTOMERTYPE',
                groupData.customerType
            ),
            industryType: resolveDisplayValue(
                keywordValues,
                'INDUSTRYTYPE',
                groupData.industryType
            ),
            industryCategory: resolveDisplayValue(
                keywordValues,
                'INDUSTRYCATEGORY',
                groupData.industryCategory
            ),
            legalEntityType: resolveDisplayValue(
                keywordValues,
                'LEGALENTITYTYPE',
                groupData.legalEntityType
            ),
            imdType: resolveDisplayValue(
                keywordValues,
                'IMDTYPE',
                groupData.imdType
            ),
            channel: resolveDisplayValue(
                keywordValues,
                'PRCHANNEL',
                groupData.channel
            ),
        }
    }, [groupData, keywordValues])

    const sections = useMemo<ISectionVisibility>(() => {
        if (!groupData) {
            return {
                hasProposerData: false,
                hasContactData: false,
                hasRmData: false,
                hasImdData: false,
                hasGstBankingData: false,
            }
        }
        return {
            hasProposerData: [
                groupData.proposerName,
                groupData.proposerPan,
                resolved.customerType,
                groupData.clientCode,
                resolved.industryType,
                resolved.industryCategory,
                resolved.legalEntityType,
            ].some(isFilledValue),
            hasContactData: [
                groupData.contactPersonName,
                groupData.proposerEmail,
                groupData.proposerContact,
                groupData.secondaryContactName,
                groupData.secondaryEmail,
                groupData.secondaryContact,
                groupData.buildingName,
                groupData.addressLine1,
                groupData.city,
                groupData.state,
                groupData.pincode,
            ].some(isFilledValue),
            hasRmData: [
                groupData.rmName,
                groupData.rmEmpId,
                groupData.rmContact,
                groupData.rmEmail,
                resolved.channel,
            ].some(isFilledValue),
            hasImdData: [
                groupData.imdName,
                groupData.imdCode,
                resolved.imdType,
                groupData.imdContactPerson,
                groupData.imdContactNumber,
                groupData.imdContactEmail,
            ].some(isFilledValue),
            hasGstBankingData: [
                groupData.gstNumber,
                groupData.bankName,
                groupData.bankAccountNumber,
                groupData.bankBranch,
                groupData.ifscCode,
            ].some(isFilledValue),
        }
    }, [groupData, resolved])

    const riskIndicators = useMemo<IRiskIndicators>(() => {
        if (!quoteData) {
            return {
                groupSizeCategory: '',
                groupSizeLabel: '',
                occupationMixSummary: 'N/A',
                saTypeLabel: 'N/A',
                hasHighRiskOccupation: false,
                averageAge: 0,
                totalSA: 0,
                freeCoverLimit: 0,
                totalLives: 0,
            }
        }

        const groupSizeCategory = getGroupSizeCategory(quoteData.totalLives)
        const hasHighRiskOccupation =
            (quoteData.occupationClassMix?.CLASS3 || 0) > 0 ||
            (quoteData.occupationClassMix?.CLASS4 || 0) > 0

        return {
            groupSizeCategory,
            groupSizeLabel:
                GTL_GROUP_SIZE_LABELS[groupSizeCategory] || groupSizeCategory,
            occupationMixSummary: buildOccupationMixSummary(
                quoteData.occupationClassMix || {}
            ),
            saTypeLabel: getSATypeLabel(quoteData.saType),
            hasHighRiskOccupation,
            averageAge: quoteData.avgAge || 0,
            totalSA: quoteData.totalSA || 0,
            freeCoverLimit: quoteData.freeCoverLimit || 0,
            totalLives: quoteData.totalLives || 0,
        }
    }, [quoteData])

    return { resolved, sections, riskIndicators }
}
