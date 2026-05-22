/**
 * MembersReviewStep — Step 2: Review insured members with health profiles
 */
import { useState } from 'react'
import {
    Users,
    Plus,
    Trash2,
    ArrowRight,
    ArrowLeft,
    AlertTriangle,
    Activity,
    Pill,
    Heart,
    ChevronDown,
    ChevronUp,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import type {
    IHealthInsuredMember,
    HealthRelationship,
} from '../../types/health.types'

interface MembersReviewStepProps {
    members: IHealthInsuredMember[]
    onAddMember: (member: IHealthInsuredMember) => void
    onRemoveMember: (memberId: string) => void
    onNext: () => void
    onPrev: () => void
}

const RELATIONSHIP_OPTIONS: { value: HealthRelationship; label: string }[] = [
    { value: 'SELF', label: 'Self' },
    { value: 'SPOUSE', label: 'Spouse' },
    { value: 'SON', label: 'Son' },
    { value: 'DAUGHTER', label: 'Daughter' },
    { value: 'FATHER', label: 'Father' },
    { value: 'MOTHER', label: 'Mother' },
    { value: 'FATHER_IN_LAW', label: 'Father-in-Law' },
    { value: 'MOTHER_IN_LAW', label: 'Mother-in-Law' },
]

function calculateAge(dob: string): number {
    const birth = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    if (
        today.getMonth() < birth.getMonth() ||
        (today.getMonth() === birth.getMonth() &&
            today.getDate() < birth.getDate())
    )
        age--
    return age
}

function getBmiColor(bmi?: number): string {
    if (!bmi) return 'text-slate-400'
    if (bmi < 18.5) return 'text-amber-500'
    if (bmi < 25) return 'text-emerald-500'
    if (bmi < 30) return 'text-amber-500'
    return 'text-red-500'
}

function getBmiBg(bmi?: number): string {
    if (!bmi) return 'bg-slate-100 dark:bg-slate-700'
    if (bmi < 18.5) return 'bg-amber-50 dark:bg-amber-900/20'
    if (bmi < 25) return 'bg-emerald-50 dark:bg-emerald-900/20'
    if (bmi < 30) return 'bg-amber-50 dark:bg-amber-900/20'
    return 'bg-red-50 dark:bg-red-900/20'
}

export const MembersReviewStep = ({
    members,
    onAddMember,
    onRemoveMember,
    onNext,
    onPrev,
}: MembersReviewStepProps) => {
    const { t } = useTranslation()
    const [showAddForm, setShowAddForm] = useState(false)
    const [expandedMember, setExpandedMember] = useState<string | null>(
        members[0]?.memberId || null
    )
    const [newMember, setNewMember] = useState({
        name: '',
        dob: '',
        gender: 'MALE' as 'MALE' | 'FEMALE',
        relationship: 'SON' as HealthRelationship,
    })

    const handleAdd = () => {
        if (!newMember.name || !newMember.dob) return
        onAddMember({
            memberId: `MEM-NEW-${Date.now()}`,
            name: newMember.name,
            dob: newMember.dob,
            age: calculateAge(newMember.dob),
            gender: newMember.gender,
            relationship: newMember.relationship,
            sumInsured: members[0]?.sumInsured || 1000000,
        })
        setNewMember({ name: '', dob: '', gender: 'MALE', relationship: 'SON' })
        setShowAddForm(false)
    }

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                        {t('health.renewal.insuredMembers', 'Insured Members')}
                    </h3>
                    <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded-full">
                        {members.length} members
                    </span>
                </div>
                <Button
                    variant="ghost"
                    size="sm"
                    icon={<Plus />}
                    onClick={() => setShowAddForm(true)}
                >
                    {t('health.renewal.addMember', 'Add Member')}
                </Button>
            </div>

            {/* Member Cards */}
            <div className="space-y-3">
                {members.map((member) => {
                    const isExpanded = expandedMember === member.memberId
                    const hasHealthData =
                        member.bmi ||
                        member.currentMedications?.length ||
                        member.claimHistory?.length
                    return (
                        <div
                            key={member.memberId}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden transition-shadow hover:shadow-sm"
                        >
                            {/* Member Header */}
                            <div
                                className="flex items-center gap-3 px-4 py-3 cursor-pointer"
                                onClick={() =>
                                    setExpandedMember(
                                        isExpanded ? null : member.memberId
                                    )
                                }
                            >
                                <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-sm font-bold text-primary-600 dark:text-primary-400 shrink-0">
                                    {member.name.charAt(0)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                            {member.name}
                                        </p>
                                        <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded uppercase">
                                            {member.relationship}
                                        </span>
                                        {member.waitingPeriodStatus ===
                                            'COMPLETED' && (
                                            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-1.5 py-0.5 rounded">
                                                WP Complete
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        {member.age} years ·{' '}
                                        {member.gender === 'MALE'
                                            ? 'Male'
                                            : 'Female'}{' '}
                                        · DOB: {member.dob}
                                        {member.preExistingConditions?.length
                                            ? ` · PED: ${member.preExistingConditions.join(', ')}`
                                            : ''}
                                    </p>
                                </div>

                                {/* Quick Health Indicators */}
                                <div className="flex items-center gap-2 shrink-0">
                                    {member.bmi && (
                                        <div
                                            className={`px-2 py-1 rounded-lg text-center ${getBmiBg(member.bmi)}`}
                                        >
                                            <p className="text-[9px] text-slate-400 uppercase tracking-wider font-medium">
                                                BMI
                                            </p>
                                            <p
                                                className={`text-xs font-bold tabular-nums ${getBmiColor(member.bmi)}`}
                                            >
                                                {member.bmi.toFixed(1)}
                                            </p>
                                        </div>
                                    )}
                                    {member.relationship !== 'SELF' && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                onRemoveMember(member.memberId)
                                            }}
                                            className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                            title="Remove member"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                    {hasHealthData &&
                                        (isExpanded ? (
                                            <ChevronUp className="w-4 h-4 text-slate-400" />
                                        ) : (
                                            <ChevronDown className="w-4 h-4 text-slate-400" />
                                        ))}
                                </div>
                            </div>

                            {/* Expanded Health Profile */}
                            {isExpanded && hasHealthData && (
                                <div className="px-4 pb-4 border-t border-slate-100 dark:border-slate-700 pt-3">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {/* Vitals */}
                                        {(member.height ||
                                            member.weight ||
                                            member.bloodGroup) && (
                                            <div className="rounded-lg bg-slate-50 dark:bg-slate-700/30 p-3">
                                                <div className="flex items-center gap-1.5 mb-2">
                                                    <Activity className="w-3.5 h-3.5 text-primary-500" />
                                                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                        Vitals
                                                    </p>
                                                </div>
                                                <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                                                    {member.height && (
                                                        <p>
                                                            Height:{' '}
                                                            <span className="font-medium text-slate-800 dark:text-slate-200">
                                                                {member.height}
                                                            </span>
                                                        </p>
                                                    )}
                                                    {member.weight && (
                                                        <p>
                                                            Weight:{' '}
                                                            <span className="font-medium text-slate-800 dark:text-slate-200">
                                                                {member.weight}
                                                            </span>
                                                        </p>
                                                    )}
                                                    {member.bloodGroup && (
                                                        <p>
                                                            Blood Group:{' '}
                                                            <span className="font-medium text-slate-800 dark:text-slate-200">
                                                                {
                                                                    member.bloodGroup
                                                                }
                                                            </span>
                                                        </p>
                                                    )}
                                                    {member.bmiCategory && (
                                                        <p>
                                                            BMI Status:{' '}
                                                            <span
                                                                className={`font-semibold ${getBmiColor(member.bmi)}`}
                                                            >
                                                                {
                                                                    member.bmiCategory
                                                                }
                                                            </span>
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Medications & Habits */}
                                        <div className="rounded-lg bg-slate-50 dark:bg-slate-700/30 p-3">
                                            <div className="flex items-center gap-1.5 mb-2">
                                                <Pill className="w-3.5 h-3.5 text-amber-500" />
                                                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                    Medical
                                                </p>
                                            </div>
                                            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                                                {member.currentMedications
                                                    ?.length ? (
                                                    <p>
                                                        Medications:{' '}
                                                        <span className="font-medium text-slate-800 dark:text-slate-200">
                                                            {member.currentMedications.join(
                                                                ', '
                                                            )}
                                                        </span>
                                                    </p>
                                                ) : (
                                                    <p>
                                                        Medications:{' '}
                                                        <span className="text-emerald-500 font-medium">
                                                            None
                                                        </span>
                                                    </p>
                                                )}
                                                <p>
                                                    Smoker:{' '}
                                                    <span className="font-medium text-slate-800 dark:text-slate-200">
                                                        {member.smoker
                                                            ? 'Yes'
                                                            : 'No'}
                                                    </span>
                                                </p>
                                                <p>
                                                    Alcohol:{' '}
                                                    <span className="font-medium text-slate-800 dark:text-slate-200">
                                                        {member.alcoholConsumption ||
                                                            'None'}
                                                    </span>
                                                </p>
                                                {member.lastHealthCheckup && (
                                                    <p>
                                                        Last Check-up:{' '}
                                                        <span className="font-medium text-slate-800 dark:text-slate-200">
                                                            {
                                                                member.lastHealthCheckup
                                                            }
                                                        </span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Claim History */}
                                        <div className="rounded-lg bg-slate-50 dark:bg-slate-700/30 p-3">
                                            <div className="flex items-center gap-1.5 mb-2">
                                                <Heart className="w-3.5 h-3.5 text-red-500" />
                                                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                    Claims
                                                </p>
                                            </div>
                                            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                                                {member.claimHistory?.length ? (
                                                    member.claimHistory.map(
                                                        (claim, i) => (
                                                            <p key={i}>
                                                                {claim.year}:{' '}
                                                                <span className="font-medium text-slate-800 dark:text-slate-200">
                                                                    ₹
                                                                    {claim.amount.toLocaleString(
                                                                        'en-IN'
                                                                    )}
                                                                </span>
                                                                <span className="text-slate-400">
                                                                    {' '}
                                                                    —{' '}
                                                                    {
                                                                        claim.reason
                                                                    }
                                                                </span>
                                                            </p>
                                                        )
                                                    )
                                                ) : (
                                                    <p className="text-emerald-500 font-medium">
                                                        No claims filed
                                                    </p>
                                                )}
                                                {member.preExistingConditions
                                                    ?.length ? (
                                                    <p className="mt-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-600">
                                                        PED:{' '}
                                                        {member.preExistingConditions.map(
                                                            (c) => (
                                                                <span
                                                                    key={c}
                                                                    className="inline-block mr-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                                                >
                                                                    {c}
                                                                </span>
                                                            )
                                                        )}
                                                    </p>
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* Add Member Form */}
            {showAddForm && (
                <div className="rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50/50 dark:bg-primary-900/10 p-5 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Plus className="w-4 h-4 text-primary-600" />
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            Add New Member
                        </h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                Name *
                            </label>
                            <input
                                type="text"
                                value={newMember.name}
                                onChange={(e) =>
                                    setNewMember((prev) => ({
                                        ...prev,
                                        name: e.target.value,
                                    }))
                                }
                                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                placeholder="Full name"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                Date of Birth *
                            </label>
                            <input
                                type="date"
                                value={newMember.dob}
                                onChange={(e) =>
                                    setNewMember((prev) => ({
                                        ...prev,
                                        dob: e.target.value,
                                    }))
                                }
                                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                Gender
                            </label>
                            <select
                                value={newMember.gender}
                                onChange={(e) =>
                                    setNewMember((prev) => ({
                                        ...prev,
                                        gender: e.target.value as
                                            | 'MALE'
                                            | 'FEMALE',
                                    }))
                                }
                                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            >
                                <option value="MALE">Male</option>
                                <option value="FEMALE">Female</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                                Relationship
                            </label>
                            <select
                                value={newMember.relationship}
                                onChange={(e) =>
                                    setNewMember((prev) => ({
                                        ...prev,
                                        relationship: e.target
                                            .value as HealthRelationship,
                                    }))
                                }
                                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            >
                                {RELATIONSHIP_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleAdd}
                            disabled={!newMember.name || !newMember.dob}
                        >
                            Add Member
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowAddForm(false)}
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            )}

            {members.length === 0 && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                        At least one insured member is required to proceed with
                        renewal.
                    </p>
                </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-2">
                <Button
                    variant="ghost"
                    size="lg"
                    icon={<ArrowLeft />}
                    onClick={onPrev}
                >
                    {t('common.back', 'Back')}
                </Button>
                <Button
                    variant="primary"
                    size="lg"
                    icon={<ArrowRight />}
                    iconPosition="right"
                    onClick={onNext}
                    disabled={members.length === 0}
                >
                    {t('health.renewal.reviewCoverage', 'Review Coverage')}
                </Button>
            </div>
        </div>
    )
}
