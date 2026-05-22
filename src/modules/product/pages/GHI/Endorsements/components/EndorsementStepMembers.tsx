import React from 'react'
import { clsx } from 'clsx'
import { UserPlus, UserMinus, AlertCircle, X } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IGHIEndorsementMember,
    GHIEndorsementType,
} from '../../types/ghiEndorsement.types'

interface IEndorsementStepMembersProps {
    members: IGHIEndorsementMember[]
    selectedType: GHIEndorsementType | null
    validationErrors: Record<string, string[]>
    onAddMember: () => void
    onRemoveMember: (serialNo: string) => void
}

export const EndorsementStepMembers: React.FC<IEndorsementStepMembersProps> = ({
    members,
    selectedType,
    validationErrors,
    onAddMember,
    onRemoveMember,
}) => {
    const { t } = useTranslation()
    const isAddition = selectedType === 'ADDITION'
    const isDeletion = selectedType === 'DELETION'

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {isAddition
                        ? t('endorsement.addMembers', 'Add Members')
                        : isDeletion
                          ? t(
                                'endorsement.selectMembersToRemove',
                                'Select Members to Remove'
                            )
                          : t('endorsement.selectMembers', 'Select Members')}
                </h3>
                <button
                    type="button"
                    onClick={onAddMember}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-600 dark:text-primary-400 border border-primary-300 dark:border-primary-700 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                >
                    {isAddition ? (
                        <UserPlus className="w-3.5 h-3.5" />
                    ) : (
                        <UserMinus className="w-3.5 h-3.5" />
                    )}
                    {t('endorsement.addMember', 'Add Member')}
                </button>
            </div>

            {members.length === 0 ? (
                <div className="text-center py-10">
                    <UserPlus className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {t(
                            'endorsement.noMembersYet',
                            'No members added yet. Click the button above to add members.'
                        )}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {members.map((member) => {
                        const errors = validationErrors[member.serialNo] || []
                        return (
                            <div
                                key={member.serialNo}
                                className={clsx(
                                    'flex items-start gap-3 p-3 rounded-lg border transition-colors',
                                    errors.length > 0
                                        ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/10'
                                        : 'border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50'
                                )}
                            >
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-gray-600 dark:text-gray-400">
                                    {member.serialNo}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                            {member.memberData.insuredName ||
                                                t(
                                                    'ghi.endorsement.newMember',
                                                    'New Member'
                                                )}
                                        </span>
                                        <span
                                            className={clsx(
                                                'text-[10px] px-1.5 py-0.5 rounded font-medium',
                                                member.action === 'ADD'
                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                    : member.action === 'DELETE'
                                                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                                                      : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                            )}
                                        >
                                            {member.action}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                        {[
                                            member.memberData.age &&
                                                `Age: ${member.memberData.age}`,
                                            member.memberData.gender,
                                            member.memberData
                                                .insuredRelationship,
                                        ]
                                            .filter(Boolean)
                                            .join(' | ') ||
                                            t(
                                                'ghi.endorsement.detailsPending',
                                                'Details pending'
                                            )}
                                    </p>
                                    {errors.length > 0 && (
                                        <div className="mt-1 space-y-0.5">
                                            {errors.map((err, idx) => (
                                                <p
                                                    key={`err-${member.serialNo}-${idx}`}
                                                    className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1"
                                                >
                                                    <AlertCircle className="w-3 h-3 flex-shrink-0" />
                                                    {err}
                                                </p>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onRemoveMember(member.serialNo)
                                    }
                                    className="p-1 rounded text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
