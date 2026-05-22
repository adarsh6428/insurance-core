import { useMemo } from 'react'

import type { IGTLUWGroupData } from '../types/gtlUW.types'

import { useGTLQuotationAttribute } from './queries/useGTLQueries'

// =============================================================================
// Types
// =============================================================================

interface IUseGTLUWGroupDataReturn {
    groupData: IGTLUWGroupData | null
    isLoading: boolean
}

// =============================================================================
// Helpers
// =============================================================================

const EMPTY_GROUP_DATA: IGTLUWGroupData = {
    proposerName: '',
    proposerPan: '',
    customerType: '',
    clientCode: '',
    industryType: '',
    industryCategory: '',
    legalEntityType: '',
    contactPersonName: '',
    proposerEmail: '',
    proposerContact: '',
    secondaryContactName: '',
    secondaryEmail: '',
    secondaryContact: '',
    buildingName: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
    gstNumber: '',
    bankName: '',
    bankAccountNumber: '',
    bankBranch: '',
    ifscCode: '',
    rmName: '',
    rmEmpId: '',
    rmContact: '',
    rmEmail: '',
    channel: '',
    imdName: '',
    imdCode: '',
    imdType: '',
    imdContactPerson: '',
    imdContactNumber: '',
    imdContactEmail: '',
}

const str = (val: unknown): string => String(val || '')

function extractGroupData(
    attributes: Array<{
        attributetype: string
        data: Record<string, unknown>
    }> | null
): IGTLUWGroupData {
    if (!attributes) return EMPTY_GROUP_DATA

    const data: IGTLUWGroupData = { ...EMPTY_GROUP_DATA }

    for (const attr of attributes) {
        const d = attr.data
        if (attr.attributetype === 'CLIENTDETAIL') {
            data.proposerName = str(d.PROPOSERNAME || d.proposerName)
            data.proposerPan = str(d.PROPOSERPAN || d.proposerPan)
            data.customerType = str(d.CUSTOMERTYPE || d.customerType)
            data.clientCode = str(d.CLIENTCODE || d.clientCode)
            data.industryType = str(d.INDUSTRYTYPE || d.industryType)
            data.industryCategory = str(
                d.INDUSTRYCATEGORY || d.industryCategory
            )
            data.legalEntityType = str(d.LEGALENTITYTYPE || d.legalEntityType)
            data.contactPersonName = str(
                d.CONTACTPERSONNAME || d.contactPersonName
            )
            data.proposerEmail = str(d.PROPOSEREMAIL || d.proposerEmail)
            data.proposerContact = str(
                d.PROPOSERCONTACTNUM || d.proposerContactNum
            )
            data.secondaryContactName = str(
                d.SECONDARYCONTACTPERSONNAME || d.secondaryContactPersonName
            )
            data.secondaryEmail = str(
                d.SECONDARYPROPOSEREMAIL || d.secondaryProposerEmail
            )
            data.secondaryContact = str(
                d.SECONDARYPROPOSERCONTACTNUM || d.secondaryProposerContactNum
            )
            data.buildingName = str(
                d.PROPOSERBUILDINGNAME || d.proposerBuildingName
            )
            data.addressLine1 = str(
                d.PROPOSERADDRESSLINE1 || d.proposerAddressLine1
            )
            data.city = str(d.PROPOSERCITY || d.proposerCity)
            data.state = str(d.PROPOSERSTATE || d.proposerState)
            data.pincode = str(d.PROPOSERPINCODE || d.proposerPincode)
            data.gstNumber = str(d.GSTNUMBER || d.gstNumber)
            data.bankName = str(d.BANKNAME || d.bankName)
            data.bankAccountNumber = str(d.BANKACCNUMBER || d.bankAccNumber)
            data.bankBranch = str(d.BANKBRCHNAME || d.bankBrchName)
            data.ifscCode = str(d.IFSCCODE || d.ifscCode)
        }
        if (attr.attributetype === 'RMDETAIL') {
            data.rmName = str(d.RMNAME || d.rmName)
            data.rmEmpId = str(d.RMEMPID || d.rmEmpId)
            data.rmContact = str(d.RMCONTACTNO || d.rmContactNo)
            data.rmEmail = str(d.RMEMAILID || d.rmEmailId)
            data.channel = str(d.PRCHANNEL || d.prChannel)
        }
        if (attr.attributetype === 'IMDDETAIL') {
            data.imdName = str(d.IMDNAME || d.imdName)
            data.imdCode = str(d.IMDCODE || d.imdCode)
            data.imdType = str(d.IMDTYPE || d.imdType)
            data.imdContactPerson = str(
                d.IMDCONTACTPERSONNAME || d.imdContactPersonName
            )
            data.imdContactNumber = str(
                d.IMDCONTACTPERSONNUMBER || d.imdContactPersonNumber
            )
            data.imdContactEmail = str(
                d.IMDCONTACTPERSONEMAILID || d.imdContactPersonEmailId
            )
        }
    }

    return data
}

// =============================================================================
// Hook
// =============================================================================

export function useGTLUWGroupData(
    groupId: string | undefined
): IUseGTLUWGroupDataReturn {
    const { data: attributes, isLoading } = useGTLQuotationAttribute(groupId, [
        'CLIENTDETAIL',
        'RMDETAIL',
        'IMDDETAIL',
    ])

    const groupData = useMemo<IGTLUWGroupData | null>(() => {
        if (!attributes) return null
        return extractGroupData(attributes)
    }, [attributes])

    return { groupData, isLoading }
}
