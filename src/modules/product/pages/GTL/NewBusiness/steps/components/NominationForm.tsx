/**
 * NominationForm - Nomination management for GTL members
 *
 * Add/edit/remove nominees with fields: name, relationship, DOB, share %.
 * Minor nominee requires appointee name. Share % must total 100%.
 * Table view with inline editing.
 */
import clsx from 'clsx'
import {
    Plus,
    Trash2,
    AlertTriangle,
    CheckCircle2,
    UserPlus,
} from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'

import { Button, IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'

import type { IGTLNomineeDetails } from '../../../types/gtl.types'

interface INominationFormProps {
    nominees: IGTLNomineeDetails[]
    onNomineesChange: (nominees: IGTLNomineeDetails[]) => void
    readOnly?: boolean
}

const RELATIONSHIPS = [
    'Spouse',
    'Son',
    'Daughter',
    'Father',
    'Mother',
    'Brother',
    'Sister',
    'Legal Guardian',
    'Other',
]

const createEmptyNominee = (): IGTLNomineeDetails => ({
    name: '',
    dob: '',
    relationship: '',
    sharePercent: 0,
})

const isMinorByDOB = (dob: string): boolean => {
    if (!dob) return false
    const birthDate = new Date(dob)
    const today = new Date()
    const age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (
        monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
        return age - 1 < 18
    }
    return age < 18
}

export const NominationForm: React.FC<INominationFormProps> = ({
    nominees,
    onNomineesChange,
    readOnly,
}) => {
    const { t } = useTranslation()
    const [editingIndex, setEditingIndex] = useState<number | null>(null)

    const totalShare = useMemo(
        () => nominees.reduce((sum, n) => sum + n.sharePercent, 0),
        [nominees]
    )

    const isShareValid = Math.abs(totalShare - 100) < 0.01
    const hasMinorWithoutAppointee = nominees.some(
        (n) => n.isMinor && !n.appointeeName
    )

    const handleAdd = useCallback(() => {
        const remaining = 100 - totalShare
        const newNominee = {
            ...createEmptyNominee(),
            sharePercent: Math.max(0, remaining),
        }
        onNomineesChange([...nominees, newNominee])
        setEditingIndex(nominees.length)
    }, [nominees, onNomineesChange, totalShare])

    const handleRemove = useCallback(
        (index: number) => {
            const updated = nominees.filter((_, i) => i !== index)
            onNomineesChange(updated)
            if (editingIndex === index) setEditingIndex(null)
        },
        [nominees, onNomineesChange, editingIndex]
    )

    const handleFieldChange = useCallback(
        (index: number, field: keyof IGTLNomineeDetails, value: unknown) => {
            const updated = [...nominees]
            const nominee = { ...updated[index], [field]: value }

            // Auto-detect minor status from DOB
            if (field === 'dob') {
                nominee.isMinor = isMinorByDOB(value as string)
                if (!nominee.isMinor) {
                    nominee.appointeeName = undefined
                    nominee.appointeeRelationship = undefined
                }
            }

            updated[index] = nominee
            onNomineesChange(updated)
        },
        [nominees, onNomineesChange]
    )

    return (
        <div className="space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                        {t('gtl.wizard.plans.nominations', 'Nominations')}
                    </h4>
                    <span className="text-[10px] text-gray-400 dark:text-gray-500">
                        ({nominees.length}{' '}
                        {t('gtl.wizard.plans.nominees', 'nominees')})
                    </span>
                </div>
                {!readOnly && (
                    <Button
                        size="sm"
                        onClick={handleAdd}
                        className="text-[11px]! bg-primary-50! dark:bg-primary-900/20! text-primary-700! dark:text-primary-300! hover:bg-primary-100! dark:hover:bg-primary-900/30!"
                    >
                        <Plus className="w-3 h-3" />
                        {t('gtl.wizard.plans.addNominee', 'Add Nominee')}
                    </Button>
                )}
            </div>

            {/* Share validation status */}
            <div
                className={clsx(
                    'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs',
                    isShareValid
                        ? 'bg-green-50 dark:bg-green-900/10 text-green-700 dark:text-green-400'
                        : 'bg-amber-50 dark:bg-amber-900/10 text-amber-700 dark:text-amber-400'
                )}
            >
                {isShareValid ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                )}
                <span>
                    {t(
                        'gtl.wizard.plans.shareTotal',
                        'Total share: {{total}}%',
                        {
                            total: totalShare.toFixed(0),
                        }
                    )}
                    {!isShareValid &&
                        ` - ${t('gtl.wizard.plans.shareMust100', 'Must total 100%')}`}
                </span>
            </div>

            {/* Minor without appointee warning */}
            {hasMinorWithoutAppointee && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-400 text-xs">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {t(
                        'gtl.wizard.plans.minorNeedsAppointee',
                        'Minor nominee(s) require an appointee name.'
                    )}
                </div>
            )}

            {/* Nominees table */}
            {nominees.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-lg">
                    <p className="text-sm text-gray-400 dark:text-gray-500">
                        {t(
                            'gtl.wizard.plans.noNominees',
                            'No nominees added yet.'
                        )}
                    </p>
                </div>
            ) : (
                <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-x-auto overflow-y-hidden">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                <th className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                                    #
                                </th>
                                <th className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                                    {t('gtl.wizard.plans.nomineeName', 'Name')}
                                </th>
                                <th className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                                    {t(
                                        'gtl.wizard.plans.relationship',
                                        'Relationship'
                                    )}
                                </th>
                                <th className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                                    {t('gtl.wizard.plans.dob', 'Date of Birth')}
                                </th>
                                <th className="px-3 py-2 text-center font-medium text-gray-500 dark:text-gray-400">
                                    {t(
                                        'gtl.wizard.plans.sharePercent',
                                        'Share %'
                                    )}
                                </th>
                                <th className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400">
                                    {t(
                                        'gtl.wizard.plans.appointee',
                                        'Appointee'
                                    )}
                                </th>
                                {!readOnly && (
                                    <th className="px-3 py-2 text-center font-medium text-gray-500 dark:text-gray-400 w-10">
                                        {/* Actions */}
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {nominees.map((nominee, idx) => {
                                const isEditing = editingIndex === idx
                                const isMinor =
                                    nominee.isMinor || isMinorByDOB(nominee.dob)

                                return (
                                    <tr
                                        key={`nominee-${idx}`}
                                        className={clsx(
                                            'border-b border-gray-100 dark:border-slate-800 last:border-0',
                                            isEditing &&
                                                'bg-primary-50/30 dark:bg-primary-900/5',
                                            isMinor &&
                                                'bg-amber-50/30 dark:bg-amber-900/5'
                                        )}
                                        onClick={() =>
                                            !readOnly && setEditingIndex(idx)
                                        }
                                    >
                                        <td className="px-3 py-2 text-gray-400">
                                            {idx + 1}
                                        </td>
                                        <td className="px-3 py-1.5">
                                            {readOnly ? (
                                                <span className="text-gray-900 dark:text-gray-100">
                                                    {nominee.name || '-'}
                                                </span>
                                            ) : (
                                                <input
                                                    type="text"
                                                    value={nominee.name}
                                                    onChange={(e) =>
                                                        handleFieldChange(
                                                            idx,
                                                            'name',
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Full name"
                                                    className="w-full text-xs border border-gray-300 dark:border-slate-600 rounded px-2 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                                                />
                                            )}
                                        </td>
                                        <td className="px-3 py-1.5">
                                            {readOnly ? (
                                                <span className="text-gray-900 dark:text-gray-100">
                                                    {nominee.relationship ||
                                                        '-'}
                                                </span>
                                            ) : (
                                                <select
                                                    value={nominee.relationship}
                                                    onChange={(e) =>
                                                        handleFieldChange(
                                                            idx,
                                                            'relationship',
                                                            e.target.value
                                                        )
                                                    }
                                                    className="w-full text-xs border border-gray-300 dark:border-slate-600 rounded px-2 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                                                >
                                                    <option value="">
                                                        Select
                                                    </option>
                                                    {RELATIONSHIPS.map((r) => (
                                                        <option
                                                            key={r}
                                                            value={r}
                                                        >
                                                            {r}
                                                        </option>
                                                    ))}
                                                </select>
                                            )}
                                        </td>
                                        <td className="px-3 py-1.5">
                                            {readOnly ? (
                                                <span className="text-gray-900 dark:text-gray-100">
                                                    {nominee.dob || '-'}
                                                </span>
                                            ) : (
                                                <input
                                                    type="date"
                                                    value={nominee.dob}
                                                    onChange={(e) =>
                                                        handleFieldChange(
                                                            idx,
                                                            'dob',
                                                            e.target.value
                                                        )
                                                    }
                                                    className="w-full text-xs border border-gray-300 dark:border-slate-600 rounded px-2 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                                                />
                                            )}
                                            {isMinor && (
                                                <span className="text-[9px] text-amber-600 dark:text-amber-400 font-semibold">
                                                    MINOR
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-1.5 text-center">
                                            {readOnly ? (
                                                <span className="text-gray-900 dark:text-gray-100">
                                                    {nominee.sharePercent}%
                                                </span>
                                            ) : (
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={100}
                                                    value={
                                                        nominee.sharePercent ||
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        handleFieldChange(
                                                            idx,
                                                            'sharePercent',
                                                            Math.min(
                                                                100,
                                                                Math.max(
                                                                    0,
                                                                    Number(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                )
                                                            )
                                                        )
                                                    }
                                                    className="w-16 text-center text-xs border border-gray-300 dark:border-slate-600 rounded px-1.5 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100"
                                                />
                                            )}
                                        </td>
                                        <td className="px-3 py-1.5">
                                            {isMinor ? (
                                                readOnly ? (
                                                    <span className="text-gray-900 dark:text-gray-100">
                                                        {nominee.appointeeName ||
                                                            '-'}
                                                    </span>
                                                ) : (
                                                    <input
                                                        type="text"
                                                        value={
                                                            nominee.appointeeName ??
                                                            ''
                                                        }
                                                        onChange={(e) =>
                                                            handleFieldChange(
                                                                idx,
                                                                'appointeeName',
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder="Appointee name (required)"
                                                        className={clsx(
                                                            'w-full text-xs border rounded px-2 py-1 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100',
                                                            !nominee.appointeeName
                                                                ? 'border-red-300 dark:border-red-600'
                                                                : 'border-gray-300 dark:border-slate-600'
                                                        )}
                                                    />
                                                )
                                            ) : (
                                                <span className="text-[10px] text-gray-400 italic">
                                                    N/A
                                                </span>
                                            )}
                                        </td>
                                        {!readOnly && (
                                            <td className="px-3 py-1.5 text-center">
                                                <IconButton
                                                    icon={<Trash2 />}
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleRemove(idx)
                                                    }}
                                                    className="text-red-500! hover:bg-red-50! dark:hover:bg-red-900/20!"
                                                    aria-label={t(
                                                        'gtl.wizard.plans.removeNominee',
                                                        'Remove nominee'
                                                    )}
                                                />
                                            </td>
                                        )}
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
