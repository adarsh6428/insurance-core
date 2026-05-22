/**
 * COIGenerator - Certificate of Insurance generator component.
 *
 * Allows selecting a member from a dropdown, previewing COI content,
 * and downloading individual or all COIs.
 */
import React, { useState, useMemo } from 'react'
import {
    Download,
    Loader2,
    User,
    ChevronDown,
    FileCheck,
    Users,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate, formatAmount } from '@/utils/formatters'
import type { IMemberRecord } from '../../types/ghi.types'

// ============================================================================
// Types
// ============================================================================

interface ICOIGeneratorProps {
    members: IMemberRecord[]
    downloadState: {
        coi: string | null
        allCois: boolean
    }
    onDownloadCOI: (member: IMemberRecord) => Promise<void>
    onDownloadAllCOIs: () => Promise<void>
}

// ============================================================================
// Component
// ============================================================================

export const COIGenerator: React.FC<ICOIGeneratorProps> = ({
    members,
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
                <p>{t('ghi.policy.noMembers', 'No members available')}</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Member Selector */}
            <div className="relative">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t('ghi.policy.selectMember', 'Select Member')}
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
                                {selectedMember.insuredRelationship}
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
                                    {member.insuredRelationship}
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
                                'ghi.policy.coiPreview',
                                'Certificate of Insurance'
                            )}
                        </span>
                    </div>
                    <div className="p-4 space-y-3">
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                            <COIField
                                label={t(
                                    'ghi.policy.memberName',
                                    'Member Name'
                                )}
                                value={selectedMember.insuredName}
                            />
                            <COIField
                                label={t(
                                    'ghi.policy.employeeId',
                                    'Employee ID'
                                )}
                                value={selectedMember.employeeId}
                            />
                            <COIField
                                label={t('ghi.policy.dob', 'Date of Birth')}
                                value={formatDate(selectedMember.insuredDOB)}
                            />
                            <COIField
                                label={t('ghi.policy.gender', 'Gender')}
                                value={selectedMember.gender}
                            />
                            <COIField
                                label={t(
                                    'ghi.policy.relationship',
                                    'Relationship'
                                )}
                                value={selectedMember.insuredRelationship}
                            />
                            <COIField
                                label={t(
                                    'ghi.policy.sumInsuredLabel',
                                    'Sum Insured'
                                )}
                                value={formatAmount(selectedMember.sumInsured)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
                <button
                    onClick={() =>
                        selectedMember && onDownloadCOI(selectedMember)
                    }
                    disabled={!selectedMember || isDownloadingCurrent}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isDownloadingCurrent ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Download className="w-4 h-4" />
                    )}
                    {t('ghi.policy.downloadCOI', 'Download COI')}
                </button>
                <button
                    onClick={onDownloadAllCOIs}
                    disabled={downloadState.allCois}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {downloadState.allCois ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Users className="w-4 h-4" />
                    )}
                    {downloadState.allCois
                        ? t('ghi.policy.generatingAll', 'Generating...')
                        : t(
                              'ghi.policy.downloadAllCOIs',
                              `Download All COIs (${members.length})`
                          )}
                </button>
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
