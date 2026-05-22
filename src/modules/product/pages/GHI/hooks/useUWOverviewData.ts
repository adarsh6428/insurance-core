import { useMemo } from 'react'

import type { IUWGroupData } from '../types/ghiUW.types'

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

export interface IUseUWOverviewDataReturn {
    resolved: IResolvedValues
    sections: ISectionVisibility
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

// =============================================================================
// Hook
// =============================================================================

export function useUWOverviewData(
    groupData: IUWGroupData | null,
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

    return { resolved, sections }
}
