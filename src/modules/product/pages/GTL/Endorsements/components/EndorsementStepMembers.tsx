/**
 * EndorsementStepMembers - Member data entry table for GTL endorsements
 * Fields vary by endorsement type:
 *   MEMBER_ADDITION: all fields (name, age, gender, employee ID, salary, SA, occupation, nominee)
 *   MEMBER_DELETION: select existing member
 *   SALARY_REVISION: new salary, auto-calc new SA
 */
import { clsx } from 'clsx'
import { UserPlus, UserMinus, AlertCircle, X } from 'lucide-react'
import React from 'react'

import { Button, IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import { GTL_OCCUPATION_CLASS_LABELS } from '../../constants/gtl'
import type { IGTLEndorsementMember } from '../../services/gtlEndorsementService'
import type { GTLEndorsementType } from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementStepMembersProps {
    members: IGTLEndorsementMember[]
    selectedType: GTLEndorsementType | null
    validationErrors: Record<string, string[]>
    onAddMember?: () => void
    onRemoveMember: (serialNo: string) => void
    onUpdateMember?: (serialNo: string, field: string, value: unknown) => void
}

// ============================================================================
// Helpers
// ============================================================================

function getMemberSummary(
    member: IGTLEndorsementMember,
    selectedType: GTLEndorsementType | null
): string {
    const data = member.memberData
    const parts: string[] = []

    if (data.employeeId) parts.push(`ID: ${data.employeeId}`)
    if (data.age !== undefined) parts.push(`Age: ${data.age}`)
    if (data.gender) parts.push(data.gender)
    if (data.occupationClass)
        parts.push(
            GTL_OCCUPATION_CLASS_LABELS[data.occupationClass] ||
                data.occupationClass
        )

    if (selectedType === 'SALARY_REVISION' && data.salary) {
        parts.push(`Salary: ${formatAmount(data.salary)}`)
    }
    if (data.sumAssured) {
        parts.push(`SA: ${formatAmount(data.sumAssured)}`)
    }

    return parts.length > 0 ? parts.join(' | ') : 'Details pending'
}

function getStepTitle(
    selectedType: GTLEndorsementType | null,
    t: (key: string, fallback: string) => string
): string {
    switch (selectedType) {
        case 'MEMBER_ADDITION':
            return t('gtl.endorsement.addMembers', 'Add New Members')
        case 'MEMBER_DELETION':
            return t(
                'gtl.endorsement.selectMembersToRemove',
                'Select Members to Remove'
            )
        case 'SALARY_REVISION':
            return t(
                'gtl.endorsement.salaryRevisionMembers',
                'Salary Revision - Select Members'
            )
        case 'NOMINATION_CHANGE':
            return t(
                'gtl.endorsement.nominationChangeMembers',
                'Nomination Change - Select Members'
            )
        case 'OCCUPATION_RECLASS':
            return t(
                'gtl.endorsement.occupationReclassMembers',
                'Occupation Reclass - Select Members'
            )
        default:
            return t('gtl.endorsement.selectMembers', 'Select Members')
    }
}

// ============================================================================
// Sub-components
// ============================================================================

const MemberFieldRow: React.FC<{
    member: IGTLEndorsementMember
    selectedType: GTLEndorsementType | null
    onUpdate?: (field: string, value: unknown) => void
}> = ({ member, selectedType, onUpdate }) => {
    const { t } = useTranslation()
    const data = member.memberData

    if (selectedType === 'MEMBER_ADDITION') {
        return (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                <input
                    type="text"
                    placeholder={t('gtl.endorsement.field.name', 'Name')}
                    value={data.insuredName || ''}
                    onChange={(e) => onUpdate?.('insuredName', e.target.value)}
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                />
                <input
                    type="text"
                    placeholder={t(
                        'gtl.endorsement.field.employeeId',
                        'Employee ID'
                    )}
                    value={data.employeeId || ''}
                    onChange={(e) => onUpdate?.('employeeId', e.target.value)}
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                />
                <input
                    type="number"
                    placeholder={t('gtl.endorsement.field.age', 'Age')}
                    value={data.age ?? ''}
                    onChange={(e) =>
                        onUpdate?.(
                            'age',
                            e.target.value
                                ? parseInt(e.target.value, 10)
                                : undefined
                        )
                    }
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                />
                <select
                    value={data.gender || ''}
                    onChange={(e) => onUpdate?.('gender', e.target.value)}
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                >
                    <option value="">
                        {t('gtl.endorsement.field.gender', 'Gender')}
                    </option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="THIRD_GENDER">Third Gender</option>
                </select>
                <input
                    type="number"
                    placeholder={t('gtl.endorsement.field.salary', 'Salary')}
                    value={data.salary ?? ''}
                    onChange={(e) =>
                        onUpdate?.(
                            'salary',
                            e.target.value
                                ? parseFloat(e.target.value)
                                : undefined
                        )
                    }
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                />
                <input
                    type="number"
                    placeholder={t(
                        'gtl.endorsement.field.sumAssured',
                        'Sum Assured'
                    )}
                    value={data.sumAssured ?? ''}
                    onChange={(e) =>
                        onUpdate?.(
                            'sumAssured',
                            e.target.value
                                ? parseFloat(e.target.value)
                                : undefined
                        )
                    }
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                />
                <select
                    value={data.occupationClass || ''}
                    onChange={(e) =>
                        onUpdate?.('occupationClass', e.target.value)
                    }
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                >
                    <option value="">
                        {t(
                            'gtl.endorsement.field.occupationClass',
                            'Occupation Class'
                        )}
                    </option>
                    <option value="CLASS1">Class I</option>
                    <option value="CLASS2">Class II</option>
                    <option value="CLASS3">Class III</option>
                    <option value="CLASS4">Class IV</option>
                </select>
                <input
                    type="text"
                    placeholder={t(
                        'gtl.endorsement.field.nomineeName',
                        'Nominee Name'
                    )}
                    value={data.nomineeName || ''}
                    onChange={(e) => onUpdate?.('nomineeName', e.target.value)}
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                />
                <input
                    type="text"
                    placeholder={t(
                        'gtl.endorsement.field.nomineeRelationship',
                        'Nominee Relationship'
                    )}
                    value={data.nomineeRelationship || ''}
                    onChange={(e) =>
                        onUpdate?.('nomineeRelationship', e.target.value)
                    }
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                />
            </div>
        )
    }

    if (selectedType === 'SALARY_REVISION') {
        return (
            <div className="grid grid-cols-2 gap-2 mt-2">
                <input
                    type="number"
                    placeholder={t(
                        'gtl.endorsement.field.newSalary',
                        'New Salary'
                    )}
                    value={data.salary ?? ''}
                    onChange={(e) =>
                        onUpdate?.(
                            'salary',
                            e.target.value
                                ? parseFloat(e.target.value)
                                : undefined
                        )
                    }
                    className="rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs py-1.5 px-2 text-gray-700 dark:text-gray-300"
                />
                <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
                    {data.sumAssured
                        ? `New SA: ${formatAmount(data.sumAssured)}`
                        : t(
                              'gtl.endorsement.saAutoCalc',
                              'SA will be auto-calculated'
                          )}
                </div>
            </div>
        )
    }

    return null
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementStepMembers: React.FC<IEndorsementStepMembersProps> = ({
    members,
    selectedType,
    validationErrors,
    onAddMember,
    onRemoveMember,
    onUpdateMember,
}) => {
    const { t } = useTranslation()
    const isAddition = selectedType === 'MEMBER_ADDITION'

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {getStepTitle(selectedType, t)}
                </h3>
                {onAddMember && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onAddMember}
                        icon={
                            isAddition ? (
                                <UserPlus className="w-3.5 h-3.5" />
                            ) : (
                                <UserMinus className="w-3.5 h-3.5" />
                            )
                        }
                        className="text-primary-600! dark:text-primary-400! border-primary-300! dark:border-primary-700! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                    >
                        {t('gtl.endorsement.addMember', 'Add Member')}
                    </Button>
                )}
            </div>

            {members.length === 0 ? (
                <div className="text-center py-10">
                    <UserPlus className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {onAddMember
                            ? t(
                                  'gtl.endorsement.noMembersYet',
                                  'No members added yet. Click "Add Member" above to begin.'
                              )
                            : t(
                                  'gtl.endorsement.noMembersYetBulk',
                                  'No members added yet. Upload an Excel file above to import members.'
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
                                                    'gtl.endorsement.newMember',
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
                                        {getMemberSummary(member, selectedType)}
                                    </p>

                                    <MemberFieldRow
                                        member={member}
                                        selectedType={selectedType}
                                        onUpdate={
                                            onUpdateMember
                                                ? (field, value) =>
                                                      onUpdateMember(
                                                          member.serialNo,
                                                          field,
                                                          value
                                                      )
                                                : undefined
                                        }
                                    />

                                    {member.previousData &&
                                        Object.keys(member.previousData)
                                            .length > 0 && (
                                            <div className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
                                                {t(
                                                    'gtl.endorsement.previousValues',
                                                    'Previous'
                                                )}
                                                :{' '}
                                                {Object.entries(
                                                    member.previousData
                                                )
                                                    .map(
                                                        ([k, v]) => `${k}: ${v}`
                                                    )
                                                    .join(', ')}
                                            </div>
                                        )}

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
                                <IconButton
                                    icon={<X />}
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        onRemoveMember(member.serialNo)
                                    }
                                    className="text-gray-400! hover:text-rose-500! hover:bg-rose-50! dark:hover:bg-rose-900/20!"
                                />
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
