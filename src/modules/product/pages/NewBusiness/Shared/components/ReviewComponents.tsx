/**
 * Shared Review Components
 * Reusable components for review/summary steps
 */
import React from 'react'
import {
    Edit2,
    FileCheck,
    AlertTriangle,
    Shield,
    CheckCircle2,
    CalendarDays,
    MapPin,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface ReviewSectionProps {
    title: string
    icon?: React.ReactNode
    children: React.ReactNode
    onEdit?: () => void
    className?: string
}

export const ReviewSection: React.FC<ReviewSectionProps> = ({
    title,
    icon,
    children,
    onEdit,
    className = '',
}) => {
    return (
        <div
            className={`bg-gray-50 dark:bg-slate-800 rounded-xl p-4 md:p-6 ${className}`}
        >
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-primary-200 dark:border-primary-800">
                <div className="flex items-center gap-2 text-primary-700 dark:text-primary-400 font-semibold">
                    {icon}
                    {title}
                </div>
                {onEdit && (
                    <button
                        onClick={onEdit}
                        className="flex items-center gap-1 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 transition-colors"
                    >
                        <Edit2 className="w-4 h-4" />
                        <span className="hidden sm:inline">Edit</span>
                    </button>
                )}
            </div>
            {children}
        </div>
    )
}

interface ReviewItemProps {
    label: string
    value: string | number | undefined | null
    className?: string
}

export const ReviewItem: React.FC<ReviewItemProps> = ({
    label,
    value,
    className = '',
}) => {
    const displayValue =
        value !== undefined && value !== null && value !== ''
            ? String(value)
            : '-'

    return (
        <div className={`py-1 ${className}`}>
            <span className="text-xs text-gray-500 dark:text-gray-400">
                {label}
            </span>
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {displayValue}
            </p>
        </div>
    )
}

interface ReviewGridProps {
    children: React.ReactNode
    columns?: 2 | 3 | 4
    className?: string
}

export const ReviewGrid: React.FC<ReviewGridProps> = ({
    children,
    columns = 3,
    className = '',
}) => {
    const gridCols = {
        2: 'grid-cols-1 sm:grid-cols-2',
        3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    }

    return (
        <div className={`grid ${gridCols[columns]} gap-4 ${className}`}>
            {children}
        </div>
    )
}

interface DeclarationCheckboxProps {
    checked: boolean
    onChange: (checked: boolean) => void
    label?: string
    className?: string
}

export const DeclarationCheckbox: React.FC<DeclarationCheckboxProps> = ({
    checked,
    onChange,
    label = 'I hereby declare that all the information provided above is true and accurate to the best of my knowledge. I understand that any misrepresentation may result in claim rejection.',
    className = '',
}) => {
    return (
        <div
            className={`bg-primary-50 dark:bg-slate-800 rounded-lg p-4 ${className}`}
        >
            <label className="flex items-start gap-3 cursor-pointer">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                    className="mt-1 w-5 h-5 text-primary-600 border-gray-300 dark:border-slate-600 rounded focus:ring-primary-500 dark:bg-slate-700"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                    {label}
                </span>
            </label>
        </div>
    )
}

/**
 * Insurance Declaration Component
 * Professional declaration with improved wording and UI for insurance products
 */
interface InsuranceDeclarationProps {
    checked: boolean
    onChange: (checked: boolean) => void
    className?: string
    proposerName?: string
    /** Disable the checkbox (e.g., after proposal submission) */
    disabled?: boolean
    /** Date of proposal (display format, e.g., "10-03-2026") */
    dateOfProposal?: string
    /** Place of proposal (e.g., "Bengaluru") */
    placeOfProposal?: string
}

export const InsuranceDeclaration: React.FC<InsuranceDeclarationProps> = ({
    checked,
    onChange,
    className = '',
    proposerName,
    disabled = false,
    dateOfProposal,
    placeOfProposal,
}) => {
    const { t } = useTranslation()

    return (
        <div
            className={`bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden ${className}`}
        >
            {/* Header */}
            <div className="bg-linear-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800 px-5 py-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                        <FileCheck className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white text-lg">
                            {t('declaration.title', 'Proposal Declaration')}
                        </h3>
                        <p className="text-primary-100 text-sm">
                            {t(
                                'declaration.subtitle',
                                'Please read and accept the declaration below'
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* Declaration Content */}
            <div className="p-5 space-y-4">
                {/* Truth & Accuracy */}
                <div className="flex gap-3">
                    <div className="shrink-0 mt-0.5">
                        <div className="p-1.5 bg-primary-100 dark:bg-slate-700 rounded-full">
                            <Shield className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                        </div>
                    </div>
                    <div>
                        <h4 className="font-medium text-gray-800 dark:text-gray-200 text-sm mb-1">
                            {t('declaration.truthTitle', 'Truth & Accuracy')}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                            {t(
                                'declaration.truthText',
                                'I/We declare that all statements, answers, and particulars provided in this proposal are true, complete, and accurate to the best of my/our knowledge and belief. No material information has been withheld or misrepresented.'
                            )}
                        </p>
                    </div>
                </div>

                {/* Contract Basis */}
                <div className="flex gap-3">
                    <div className="shrink-0 mt-0.5">
                        <div className="p-1.5 bg-emerald-100 dark:bg-slate-700 rounded-full">
                            <FileCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                    </div>
                    <div>
                        <h4 className="font-medium text-gray-800 dark:text-gray-200 text-sm mb-1">
                            {t('declaration.contractTitle', 'Contract Basis')}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                            {t(
                                'declaration.contractText',
                                'I/We agree that this proposal, together with any additional information provided, shall form the basis of the insurance contract between me/us and the Company. I/We have read and understood the terms, conditions, and exclusions of the proposed policy.'
                            )}
                        </p>
                    </div>
                </div>

                {/* Warning */}
                <div className="flex gap-3 bg-amber-50 dark:bg-slate-800 rounded-lg p-3 border border-amber-200 dark:border-amber-800">
                    <div className="shrink-0">
                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                        <h4 className="font-medium text-amber-800 dark:text-amber-300 text-sm mb-1">
                            {t('declaration.warningTitle', 'Important Notice')}
                        </h4>
                        <p className="text-sm text-amber-700 dark:text-amber-400 leading-relaxed">
                            {t(
                                'declaration.warningText',
                                'Any false statement, suppression of material facts, or misrepresentation may render this policy void and result in forfeiture of all premiums paid and claims made.'
                            )}
                        </p>
                    </div>
                </div>

                {/* Date & Place of Proposal */}
                {(dateOfProposal || placeOfProposal) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {dateOfProposal && (
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                                <div className="shrink-0 p-1.5 bg-primary-100 dark:bg-slate-700 rounded-full">
                                    <CalendarDays className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                </div>
                                <div>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                        {t(
                                            'declaration.dateOfProposal',
                                            'Date of Proposal'
                                        )}
                                    </span>
                                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                        {dateOfProposal}
                                    </p>
                                </div>
                            </div>
                        )}
                        {placeOfProposal && (
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50">
                                <div className="shrink-0 p-1.5 bg-primary-100 dark:bg-slate-700 rounded-full">
                                    <MapPin className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                </div>
                                <div>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                        {t(
                                            'declaration.placeOfProposal',
                                            'Place of Proposal'
                                        )}
                                    </span>
                                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                        {placeOfProposal}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Divider */}
                <div className="border-t border-gray-200 dark:border-slate-700 pt-4">
                    {/* Acceptance Checkbox */}
                    <label
                        className={`flex items-start gap-3 group ${disabled ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                    >
                        <div className="relative shrink-0 mt-0.5">
                            <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                    !disabled && onChange(e.target.checked)
                                }
                                disabled={disabled}
                                className="peer sr-only"
                            />
                            <div
                                className={`w-6 h-6 rounded-md border-2 transition-all duration-200 flex items-center justify-center ${
                                    checked
                                        ? 'bg-primary-600 dark:bg-primary-500 border-primary-600 dark:border-primary-500'
                                        : disabled
                                          ? 'border-gray-300 dark:border-slate-600'
                                          : 'border-gray-300 dark:border-slate-600 group-hover:border-primary-400 dark:group-hover:border-primary-500'
                                }`}
                            >
                                {checked && (
                                    <CheckCircle2 className="w-4 h-4 text-white" />
                                )}
                            </div>
                        </div>
                        <div className="flex-1">
                            <span
                                className={`font-medium text-sm ${disabled ? 'text-gray-500 dark:text-gray-400' : 'text-gray-800 dark:text-gray-200'}`}
                            >
                                {t(
                                    'declaration.acceptTitle',
                                    'I/We Accept This Declaration'
                                )}
                            </span>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                {proposerName
                                    ? t(
                                          'declaration.acceptTextWithName',
                                          'I, {{name}}, confirm that I have read, understood, and agree to the above declaration. All information provided is true and accurate.',
                                          { name: proposerName }
                                      )
                                    : t(
                                          'declaration.acceptText',
                                          'I/We confirm that I/we have read, understood, and agree to the above declaration. All information provided is true and accurate to the best of my/our knowledge.'
                                      )}
                            </p>
                        </div>
                    </label>
                </div>
            </div>
        </div>
    )
}

// Export all components
export default {
    ReviewSection,
    ReviewItem,
    ReviewGrid,
    DeclarationCheckbox,
    InsuranceDeclaration,
}
