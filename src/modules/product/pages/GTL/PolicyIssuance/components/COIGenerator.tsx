/**
 * COIGenerator - Certificate of Insurance generator component for GTL.
 *
 * Allows selecting a member from a dropdown, previewing COI content
 * (member details, SA, coverage, nominees, policy period),
 * and downloading individual or bulk COIs.
 */
import { Download, User, ChevronDown, FileCheck, Users } from 'lucide-react'
import React, { useState, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate, formatAmount } from '@/utils/formatters'

import type { IGTLMemberRecord } from '../../types/gtl.types'
import type {
    IGTLDownloadState,
    IGTLPolicyData,
} from '../hooks/usePolicyDocuments'

// ============================================================================
// Types
// ============================================================================

interface ICOIGeneratorProps {
    members: IGTLMemberRecord[]
    policyData: IGTLPolicyData
    downloadState: IGTLDownloadState
    onDownloadCOI: (member: IGTLMemberRecord) => Promise<void>
    onDownloadAllCOIs: () => Promise<void>
}

// ============================================================================
// Component
// ============================================================================

export const COIGenerator: React.FC<ICOIGeneratorProps> = ({
    members,
    policyData,
    downloadState,
    onDownloadCOI,
    onDownloadAllCOIs,
}) => {
    const { t } = useTranslation()
    const [selectedIndex, setSelectedIndex] = useState<number>(0)
    const [isDropdownOpen, setIsDropdownOpen] = useState(false)

    const selectedMember = useMemo(
        () => members[selectedIndex] ?? null,
        [members, selectedIndex]
    )

    const memberKey = selectedMember
        ? selectedMember.employeeId + selectedMember.insuredName
        : ''
    const isDownloadingCurrent = downloadState.coi === memberKey

    if (members.length === 0) {
        return (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>
                    {t('gtl.policyIssuance.noMembers', 'No members available')}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Member Selector */}
            <div className="relative">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t('gtl.policyIssuance.selectMember', 'Select Member')}
                </label>
                <button
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="w-full flex items-center justify-between px-4 py-2.5 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg text-left hover:border-primary-300 dark:hover:border-primary-600 transition-colors"
                >
                    <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-900 dark:text-white">
                            {selectedMember?.insuredName ?? '-'}
                        </span>
                        {selectedMember && (
                            <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-600 px-2 py-0.5 rounded">
                                {selectedMember.employeeId}
                            </span>
                        )}
                    </div>
                    <ChevronDown
                        className={`w-4 h-4 text-gray-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
                    />
                </button>

                {isDropdownOpen && (
                    <div className="absolute z-10 mt-1 w-full bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                        {members.map((member, idx) => (
                            <button
                                key={`${member.employeeId}-${member.insuredName}`}
                                onClick={() => {
                                    setSelectedIndex(idx)
                                    setIsDropdownOpen(false)
                                }}
                                className={`w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors ${
                                    idx === selectedIndex
                                        ? 'bg-primary-50 dark:bg-primary-900/20'
                                        : ''
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-gray-900 dark:text-white">
                                        {member.insuredName}
                                    </span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                        ({member.employeeId})
                                    </span>
                                </div>
                                <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-600 px-2 py-0.5 rounded">
                                    {formatAmount(member.sumAssured)}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* COI Preview Card */}
            {selectedMember && (
                <div className="bg-gray-50 dark:bg-slate-700/80 rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                    <div className="bg-primary-600 px-4 py-3 flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-white" />
                        <span className="text-sm font-semibold text-white">
                            {t(
                                'gtl.policyIssuance.coiPreview',
                                'Certificate of Insurance'
                            )}
                        </span>
                    </div>
                    <div className="p-4 space-y-3">
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                            <COIField
                                label={t(
                                    'gtl.policyIssuance.memberName',
                                    'Member Name'
                                )}
                                value={selectedMember.insuredName}
                            />
                            <COIField
                                label={t(
                                    'gtl.policyIssuance.employeeId',
                                    'Employee ID'
                                )}
                                value={selectedMember.employeeId}
                            />
                            <COIField
                                label={t(
                                    'gtl.policyIssuance.dob',
                                    'Date of Birth'
                                )}
                                value={formatDate(selectedMember.insuredDOB)}
                            />
                            <COIField
                                label={t(
                                    'gtl.policyIssuance.sumAssured',
                                    'Sum Assured'
                                )}
                                value={formatAmount(selectedMember.sumAssured)}
                            />
                            <COIField
                                label={t(
                                    'gtl.policyIssuance.designation',
                                    'Designation'
                                )}
                                value={selectedMember.designation ?? '-'}
                            />
                            <COIField
                                label={t(
                                    'gtl.policyIssuance.occupationClass',
                                    'Occupation Class'
                                )}
                                value={selectedMember.occupationClass}
                            />
                        </div>

                        {/* Nominee Details */}
                        {selectedMember.nominees.length > 0 && (
                            <div className="border-t border-gray-200 dark:border-slate-600 pt-3">
                                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2">
                                    {t(
                                        'gtl.policyIssuance.nominees',
                                        'Nominees'
                                    )}
                                </p>
                                <div className="space-y-1.5">
                                    {selectedMember.nominees.map((nominee) => (
                                        <div
                                            key={`${nominee.name}-${nominee.relationship}`}
                                            className="flex items-center justify-between text-sm"
                                        >
                                            <span className="text-gray-700 dark:text-gray-300">
                                                {nominee.name} (
                                                {nominee.relationship})
                                            </span>
                                            <span className="font-medium text-gray-900 dark:text-white">
                                                {nominee.sharePercent}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Policy Period */}
                        <div className="border-t border-gray-200 dark:border-slate-600 pt-3">
                            <COIField
                                label={t(
                                    'gtl.policyIssuance.policyPeriod',
                                    'Policy Period'
                                )}
                                value={`${formatDate(policyData.policyStartDate)} - ${formatDate(policyData.policyEndDate)}`}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
                <Button
                    variant="primary"
                    icon={<Download />}
                    onClick={() =>
                        selectedMember && onDownloadCOI(selectedMember)
                    }
                    disabled={!selectedMember}
                    loading={isDownloadingCurrent}
                    loadingText={t(
                        'gtl.policyIssuance.downloadCOI',
                        'Download COI'
                    )}
                    className="flex-1!"
                >
                    {t('gtl.policyIssuance.downloadCOI', 'Download COI')}
                </Button>
                <Button
                    variant="outline"
                    icon={<Users />}
                    onClick={onDownloadAllCOIs}
                    loading={downloadState.allCois}
                    loadingText={t(
                        'gtl.policyIssuance.generatingAll',
                        'Generating...'
                    )}
                    className="flex-1!"
                >
                    {t(
                        'gtl.policyIssuance.downloadAllCOIs',
                        `Download All COIs (${members.length})`
                    )}
                </Button>
            </div>
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

const COIField: React.FC<{ label: string; value: string }> = ({
    label,
    value,
}) => (
    <div>
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-900 dark:text-white">
            {value}
        </p>
    </div>
)
