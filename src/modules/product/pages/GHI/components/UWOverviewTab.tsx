import React, { useState, useCallback } from 'react'
import { User, UserCog, Users, MapPin, Landmark, FileText } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { Button } from '@/components/ui/Button'
import { DocumentsPanel } from '@/components/Documents/DocumentsPanel'
import { SectionCard } from '@/components/ui/SectionCard'
import { InfoItem } from '@/components/ui/InfoItem'
import { useUWOverviewData } from '../hooks/useUWOverviewData'
import type {
    IUWGroupData,
    EditDrawerType,
    GroupSubTab,
} from '../types/ghiUW.types'
import { UWGroupSubTabs } from './UWGroupSubTabs'
import { UWPreviousPolicySubTab } from './UWPreviousPolicySubTab'
import { UWClaimsSubTab } from './UWClaimsSubTab'
import { UWDataQualitySubTab } from './UWDataQualitySubTab'

// =============================================================================
// Types
// =============================================================================

interface IKeywordValueEntry {
    keywordvalue: string
    keyworddisplay: string
}

interface UWOverviewTabProps {
    groupData: IUWGroupData | null
    isLoadingGroupData: boolean
    onOpenEditDrawer: (type: EditDrawerType) => void
    groupId: string
    keywordValues?: Record<string, IKeywordValueEntry[]>
    productId: number
}

// =============================================================================
// Helpers
// =============================================================================

const isFilledValue = (value: string | undefined): boolean =>
    !!value && value !== '—' && value !== '-'

const FilledInfoItem: React.FC<{
    label: string
    value: string | undefined
}> = ({ label, value }) => {
    if (!isFilledValue(value)) return null
    return <InfoItem label={label} value={value} />
}

// =============================================================================
// Component
// =============================================================================

export const UWOverviewTab: React.FC<UWOverviewTabProps> = ({
    groupData,
    isLoadingGroupData,
    onOpenEditDrawer,
    groupId,
    keywordValues,
    productId,
}) => {
    const { t } = useTranslation()
    const { resolved, sections } = useUWOverviewData(groupData, keywordValues)
    const [activeGroupSubTab, setActiveGroupSubTab] =
        useState<GroupSubTab>('groupInfo')

    const handleGroupSubTabChange = useCallback((tab: GroupSubTab) => {
        setActiveGroupSubTab(tab)
    }, [])

    const editButton = (drawerType: EditDrawerType) => (
        <Button
            variant="ghost"
            size="xs"
            onClick={() => onOpenEditDrawer(drawerType)}
        >
            {t('common.edit', 'Edit')}
        </Button>
    )

    return (
        <div className="space-y-6">
            {/* Group-level sub-tabs */}
            <UWGroupSubTabs
                activeSubTab={activeGroupSubTab}
                onSubTabChange={handleGroupSubTabChange}
            />

            {/* Group Info */}
            {activeGroupSubTab === 'groupInfo' && (
                <div className="space-y-6">
                    {/* Proposer Details */}
                    <SectionCard
                        icon={User}
                        title={t('ghi.uw.proposerDetails', 'Proposer Details')}
                        headerAction={editButton('proposer')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : groupData && sections.hasProposerData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="Proposer Name"
                                    value={groupData.proposerName}
                                />
                                <FilledInfoItem
                                    label="PAN"
                                    value={groupData.proposerPan}
                                />
                                <FilledInfoItem
                                    label="Customer Type"
                                    value={resolved.customerType}
                                />
                                <FilledInfoItem
                                    label="Client Code"
                                    value={groupData.clientCode}
                                />
                                <FilledInfoItem
                                    label="Industry Type"
                                    value={resolved.industryType}
                                />
                                <FilledInfoItem
                                    label="Industry Category"
                                    value={resolved.industryCategory}
                                />
                                <FilledInfoItem
                                    label="Legal Entity"
                                    value={resolved.legalEntityType}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'ghi.uw.noProposerData',
                                    'No proposer details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* Contact & Address */}
                    <SectionCard
                        icon={MapPin}
                        title={t('ghi.uw.contactAddress', 'Contact & Address')}
                        headerAction={editButton('proposer')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : groupData && sections.hasContactData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="Contact Person"
                                    value={groupData.contactPersonName}
                                />
                                <FilledInfoItem
                                    label="Email"
                                    value={groupData.proposerEmail}
                                />
                                <FilledInfoItem
                                    label="Contact No."
                                    value={groupData.proposerContact}
                                />
                                <FilledInfoItem
                                    label="Secondary Contact"
                                    value={groupData.secondaryContactName}
                                />
                                <FilledInfoItem
                                    label="Secondary Email"
                                    value={groupData.secondaryEmail}
                                />
                                <FilledInfoItem
                                    label="Secondary Phone"
                                    value={groupData.secondaryContact}
                                />
                                <FilledInfoItem
                                    label="Building"
                                    value={groupData.buildingName}
                                />
                                <FilledInfoItem
                                    label="Address"
                                    value={groupData.addressLine1}
                                />
                                <FilledInfoItem
                                    label="City"
                                    value={groupData.city}
                                />
                                <FilledInfoItem
                                    label="State"
                                    value={groupData.state}
                                />
                                <FilledInfoItem
                                    label="Pincode"
                                    value={groupData.pincode}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'ghi.uw.noContactData',
                                    'No contact details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* RM Details */}
                    <SectionCard
                        icon={UserCog}
                        title={t('ghi.uw.rmDetails', 'RM Details')}
                        headerAction={editButton('rmImd')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : groupData && sections.hasRmData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="RM Name"
                                    value={groupData.rmName}
                                />
                                <FilledInfoItem
                                    label="RM Emp ID"
                                    value={groupData.rmEmpId}
                                />
                                <FilledInfoItem
                                    label="RM Contact"
                                    value={groupData.rmContact}
                                />
                                <FilledInfoItem
                                    label="RM Email"
                                    value={groupData.rmEmail}
                                />
                                <FilledInfoItem
                                    label="Channel"
                                    value={resolved.channel}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'ghi.uw.noRmData',
                                    'No RM details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* IMD Details */}
                    <SectionCard
                        icon={Users}
                        title={t('ghi.uw.imdDetails', 'IMD Details')}
                        headerAction={editButton('rmImd')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : groupData && sections.hasImdData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="IMD Name"
                                    value={groupData.imdName}
                                />
                                <FilledInfoItem
                                    label="IMD Code"
                                    value={groupData.imdCode}
                                />
                                <FilledInfoItem
                                    label="IMD Type"
                                    value={resolved.imdType}
                                />
                                <FilledInfoItem
                                    label="Contact Person"
                                    value={groupData.imdContactPerson}
                                />
                                <FilledInfoItem
                                    label="Contact Number"
                                    value={groupData.imdContactNumber}
                                />
                                <FilledInfoItem
                                    label="Contact Email"
                                    value={groupData.imdContactEmail}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'ghi.uw.noImdData',
                                    'No IMD details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* GST & Banking */}
                    <SectionCard
                        icon={Landmark}
                        title={t('ghi.uw.gstBanking', 'GST & Banking')}
                        headerAction={editButton('proposer')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : groupData && sections.hasGstBankingData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="GST Number"
                                    value={groupData.gstNumber}
                                />
                                <FilledInfoItem
                                    label="Bank Name"
                                    value={groupData.bankName}
                                />
                                <FilledInfoItem
                                    label="Account Number"
                                    value={groupData.bankAccountNumber}
                                />
                                <FilledInfoItem
                                    label="Branch"
                                    value={groupData.bankBranch}
                                />
                                <FilledInfoItem
                                    label="IFSC Code"
                                    value={groupData.ifscCode}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'ghi.uw.noGstBankingData',
                                    'No GST & banking details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* Documents */}
                    {groupId && (
                        <SectionCard
                            icon={FileText}
                            title={t('ghi.uw.documents', 'Documents')}
                        >
                            <DocumentsPanel
                                referenceIdKey="quotationid"
                                referenceIdValue={groupId}
                                compact
                                collapsible
                                defaultExpanded
                            />
                        </SectionCard>
                    )}
                </div>
            )}

            {/* Previous Policy */}
            {activeGroupSubTab === 'previousPolicy' && (
                <UWPreviousPolicySubTab
                    groupId={groupId}
                    productId={productId}
                />
            )}

            {/* Claims (merged upload + analytics) */}
            {activeGroupSubTab === 'claims' && (
                <UWClaimsSubTab groupId={groupId} />
            )}

            {/* Data Quality */}
            {activeGroupSubTab === 'dataQuality' && (
                <UWDataQualitySubTab groupId={groupId} productId={productId} />
            )}
        </div>
    )
}
