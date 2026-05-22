import {
    User,
    UserCog,
    Users,
    MapPin,
    Landmark,
    FileText,
    Shield,
    Activity,
} from 'lucide-react'
import React, { useState, useCallback } from 'react'

import { DocumentsPanel } from '@/components/Documents/DocumentsPanel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { InfoItem } from '@/components/ui/InfoItem'
import { SectionLoader } from '@/components/ui/loading'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import { GTL_OCCUPATION_CLASS_LABELS, GTL_SA_TYPES } from '../constants/gtl'
import type {
    IGTLUWGroupData,
    GTLEditDrawerType,
    GTLGroupSubTab,
} from '../types/gtlUW.types'

import { UWClaimsSubTab } from './UWClaimsSubTab'
import { UWDataQualitySubTab } from './UWDataQualitySubTab'
import { UWPreviousPolicySubTab } from './UWPreviousPolicySubTab'

// =============================================================================
// Types
// =============================================================================

interface IUWOverviewTabProps {
    groupData: IGTLUWGroupData | null
    isLoadingGroupData: boolean
    onOpenEditDrawer: (type: GTLEditDrawerType) => void
    groupId: string
    productId: number
    totalSA?: number
    freeCoverLimit?: number
    occupationClassMix?: Record<string, number>
    stpResult?: string | null
}

// =============================================================================
// Helpers
// =============================================================================

const isFilledValue = (value: string | undefined): boolean =>
    !!value && value !== '\u2014' && value !== '-'

const FilledInfoItem: React.FC<{
    label: string
    value: string | undefined
}> = ({ label, value }) => {
    if (!isFilledValue(value)) return null
    return <InfoItem label={label} value={value} />
}

// =============================================================================
// Sub-tab navigation
// =============================================================================

const GROUP_SUB_TABS: Array<{ key: GTLGroupSubTab; label: string }> = [
    { key: 'groupInfo', label: 'Group Info' },
    { key: 'previousPolicy', label: 'Previous Policy' },
    { key: 'claims', label: 'Claims' },
    { key: 'dataQuality', label: 'Data Quality' },
]

// =============================================================================
// Component
// =============================================================================

export const UWOverviewTab: React.FC<IUWOverviewTabProps> = ({
    groupData,
    isLoadingGroupData,
    onOpenEditDrawer,
    groupId,
    productId,
    totalSA,
    freeCoverLimit,
    occupationClassMix,
    stpResult,
}) => {
    const { t } = useTranslation()
    const [activeGroupSubTab, setActiveGroupSubTab] =
        useState<GTLGroupSubTab>('groupInfo')

    const handleGroupSubTabChange = useCallback((tab: GTLGroupSubTab) => {
        setActiveGroupSubTab(tab)
    }, [])

    const editButton = (drawerType: GTLEditDrawerType) => (
        <Button
            variant="ghost"
            size="xs"
            onClick={() => onOpenEditDrawer(drawerType)}
        >
            {t('common.edit', 'Edit')}
        </Button>
    )

    const hasProposerData = groupData && isFilledValue(groupData.proposerName)
    const hasContactData =
        groupData &&
        (isFilledValue(groupData.contactPersonName) ||
            isFilledValue(groupData.proposerEmail))
    const hasRmData = groupData && isFilledValue(groupData.rmName)
    const hasImdData = groupData && isFilledValue(groupData.imdName)
    const hasGstBankingData =
        groupData &&
        (isFilledValue(groupData.gstNumber) ||
            isFilledValue(groupData.bankName))

    return (
        <div className="space-y-6">
            {/* Group-level sub-tabs */}
            <div className="flex items-center gap-1 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl px-2 py-1 overflow-x-auto border border-slate-200/60 dark:border-slate-700/60">
                {GROUP_SUB_TABS.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => handleGroupSubTabChange(tab.key)}
                        className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                            activeGroupSubTab === tab.key
                                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
                        }`}
                    >
                        {t(`gtl.uw.groupSubTabs.${tab.key}`, tab.label)}
                    </button>
                ))}
            </div>

            {/* Group Info */}
            {activeGroupSubTab === 'groupInfo' && (
                <div className="space-y-6">
                    {/* Risk Summary Card -- GTL-specific */}
                    {(totalSA !== undefined ||
                        freeCoverLimit !== undefined ||
                        stpResult) && (
                        <SectionCard
                            icon={Activity}
                            title={t('gtl.uw.riskSummary', 'Risk Summary')}
                        >
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {totalSA !== undefined && (
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                            {t(
                                                'gtl.uw.totalSA',
                                                'Total Sum Assured'
                                            )}
                                        </span>
                                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                            {formatCurrency(totalSA)}
                                        </span>
                                    </div>
                                )}
                                {freeCoverLimit !== undefined && (
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                            {t(
                                                'gtl.uw.fcl',
                                                'Free Cover Limit'
                                            )}
                                        </span>
                                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                            {formatCurrency(freeCoverLimit)}
                                        </span>
                                    </div>
                                )}
                                {stpResult && (
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                            {t(
                                                'gtl.uw.stpStatus',
                                                'STP Status'
                                            )}
                                        </span>
                                        <Badge
                                            variant={
                                                stpResult === 'NEEW'
                                                    ? 'success'
                                                    : 'warning'
                                            }
                                            size="sm"
                                        >
                                            {stpResult === 'NEEW'
                                                ? 'Pass'
                                                : 'Fail'}
                                        </Badge>
                                    </div>
                                )}
                                {occupationClassMix &&
                                    Object.keys(occupationClassMix).length >
                                        0 && (
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'gtl.uw.occupationMix',
                                                    'Occupation Class Mix'
                                                )}
                                            </span>
                                            <div className="flex flex-wrap gap-1">
                                                {Object.entries(
                                                    occupationClassMix
                                                ).map(([cls, count]) => (
                                                    <Badge
                                                        key={cls}
                                                        variant="default"
                                                        size="xs"
                                                    >
                                                        {GTL_OCCUPATION_CLASS_LABELS[
                                                            cls
                                                        ] ?? cls}
                                                        : {count}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                            </div>
                        </SectionCard>
                    )}

                    {/* Proposer Details */}
                    <SectionCard
                        icon={User}
                        title={t('gtl.uw.proposerDetails', 'Proposer Details')}
                        headerAction={editButton('proposer')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : hasProposerData ? (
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
                                    value={groupData.customerType}
                                />
                                <FilledInfoItem
                                    label="Client Code"
                                    value={groupData.clientCode}
                                />
                                <FilledInfoItem
                                    label="Industry Type"
                                    value={groupData.industryType}
                                />
                                <FilledInfoItem
                                    label="Industry Category"
                                    value={groupData.industryCategory}
                                />
                                <FilledInfoItem
                                    label="Legal Entity"
                                    value={groupData.legalEntityType}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'gtl.uw.noProposerData',
                                    'No proposer details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* Contact & Address */}
                    <SectionCard
                        icon={MapPin}
                        title={t('gtl.uw.contactAddress', 'Contact & Address')}
                        headerAction={editButton('proposer')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : hasContactData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="Contact Person"
                                    value={groupData!.contactPersonName}
                                />
                                <FilledInfoItem
                                    label="Email"
                                    value={groupData!.proposerEmail}
                                />
                                <FilledInfoItem
                                    label="Contact No."
                                    value={groupData!.proposerContact}
                                />
                                <FilledInfoItem
                                    label="Secondary Contact"
                                    value={groupData!.secondaryContactName}
                                />
                                <FilledInfoItem
                                    label="Secondary Email"
                                    value={groupData!.secondaryEmail}
                                />
                                <FilledInfoItem
                                    label="Secondary Phone"
                                    value={groupData!.secondaryContact}
                                />
                                <FilledInfoItem
                                    label="Building"
                                    value={groupData!.buildingName}
                                />
                                <FilledInfoItem
                                    label="Address"
                                    value={groupData!.addressLine1}
                                />
                                <FilledInfoItem
                                    label="City"
                                    value={groupData!.city}
                                />
                                <FilledInfoItem
                                    label="State"
                                    value={groupData!.state}
                                />
                                <FilledInfoItem
                                    label="Pincode"
                                    value={groupData!.pincode}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'gtl.uw.noContactData',
                                    'No contact details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* RM Details */}
                    <SectionCard
                        icon={UserCog}
                        title={t('gtl.uw.rmDetails', 'RM Details')}
                        headerAction={editButton('rmImd')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : hasRmData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="RM Name"
                                    value={groupData!.rmName}
                                />
                                <FilledInfoItem
                                    label="RM Emp ID"
                                    value={groupData!.rmEmpId}
                                />
                                <FilledInfoItem
                                    label="RM Contact"
                                    value={groupData!.rmContact}
                                />
                                <FilledInfoItem
                                    label="RM Email"
                                    value={groupData!.rmEmail}
                                />
                                <FilledInfoItem
                                    label="Channel"
                                    value={groupData!.channel}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'gtl.uw.noRmData',
                                    'No RM details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* IMD Details */}
                    <SectionCard
                        icon={Users}
                        title={t('gtl.uw.imdDetails', 'IMD Details')}
                        headerAction={editButton('rmImd')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : hasImdData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="IMD Name"
                                    value={groupData!.imdName}
                                />
                                <FilledInfoItem
                                    label="IMD Code"
                                    value={groupData!.imdCode}
                                />
                                <FilledInfoItem
                                    label="IMD Type"
                                    value={groupData!.imdType}
                                />
                                <FilledInfoItem
                                    label="Contact Person"
                                    value={groupData!.imdContactPerson}
                                />
                                <FilledInfoItem
                                    label="Contact Number"
                                    value={groupData!.imdContactNumber}
                                />
                                <FilledInfoItem
                                    label="Contact Email"
                                    value={groupData!.imdContactEmail}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'gtl.uw.noImdData',
                                    'No IMD details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* GST & Banking */}
                    <SectionCard
                        icon={Landmark}
                        title={t('gtl.uw.gstBanking', 'GST & Banking')}
                        headerAction={editButton('proposer')}
                    >
                        {isLoadingGroupData ? (
                            <SectionLoader size="sm" padding="sm" />
                        ) : hasGstBankingData ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                <FilledInfoItem
                                    label="GST Number"
                                    value={groupData!.gstNumber}
                                />
                                <FilledInfoItem
                                    label="Bank Name"
                                    value={groupData!.bankName}
                                />
                                <FilledInfoItem
                                    label="Account Number"
                                    value={groupData!.bankAccountNumber}
                                />
                                <FilledInfoItem
                                    label="Branch"
                                    value={groupData!.bankBranch}
                                />
                                <FilledInfoItem
                                    label="IFSC Code"
                                    value={groupData!.ifscCode}
                                />
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                                {t(
                                    'gtl.uw.noGstBankingData',
                                    'No GST & banking details available'
                                )}
                            </p>
                        )}
                    </SectionCard>

                    {/* Documents */}
                    {groupId && (
                        <SectionCard
                            icon={FileText}
                            title={t('gtl.uw.documents', 'Documents')}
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

            {/* Claims */}
            {activeGroupSubTab === 'claims' && (
                <UWClaimsSubTab groupId={groupId} />
            )}

            {/* Data Quality */}
            {activeGroupSubTab === 'dataQuality' && (
                <UWDataQualitySubTab groupId={groupId} />
            )}
        </div>
    )
}
