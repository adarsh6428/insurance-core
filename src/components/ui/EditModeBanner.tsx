/**
 * EditModeBanner - Shows contextual info about what can be edited
 * Displayed at the top of forms in edit mode
 */
import React from 'react'
import { Pencil, Lock, Info } from 'lucide-react'
import { clsx } from 'clsx'

interface EditModeBannerProps {
    /** Entity type being edited (e.g., "Receipt", "Cash Deposit") */
    entityType: string
    /** Current status of the entity */
    status?: string
    /** List of editable field names */
    editableFields?: string[]
    /** Custom message to display */
    message?: string
    /** Additional CSS classes */
    className?: string
}

export const EditModeBanner: React.FC<EditModeBannerProps> = ({
    entityType,
    status,
    editableFields,
    message,
    className,
}) => {
    const hasEditableFields = editableFields && editableFields.length > 0

    return (
        <div
            className={clsx(
                'relative overflow-hidden rounded-xl border',
                'bg-linear-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20',
                'border-amber-200 dark:border-amber-800',
                className
            )}
        >
            {/* Top accent line */}
            <div className="absolute top-0 inset-x-0 h-0.5 bg-linear-to-r from-amber-400 to-orange-400" />

            <div className="p-4">
                <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-800/50 flex items-center justify-center shrink-0">
                        <Pencil className="w-4.5 h-4.5 text-amber-600 dark:text-amber-400" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                                Editing {entityType}
                            </h4>
                            {status && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-amber-100 dark:bg-amber-800/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700">
                                    {status}
                                </span>
                            )}
                        </div>

                        {/* Message or editable fields */}
                        {message ? (
                            <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                                {message}
                            </p>
                        ) : hasEditableFields ? (
                            <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                                <span className="font-medium">
                                    You can edit:
                                </span>{' '}
                                {editableFields.join(', ')}
                            </p>
                        ) : (
                            <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                                Some fields may be locked based on current
                                status
                            </p>
                        )}

                        {/* Legend */}
                        <div className="mt-2.5 flex items-center gap-4 text-xs text-amber-600 dark:text-amber-400">
                            <span className="inline-flex items-center gap-1">
                                <span className="w-3 h-3 rounded border border-dashed border-slate-400 bg-slate-50 dark:bg-slate-800/50" />
                                <Lock className="w-3 h-3" />
                                <span>= Locked field</span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <span className="w-3 h-3 rounded border border-solid border-primary-400 bg-white dark:bg-slate-800" />
                                <span>= Editable field</span>
                            </span>
                        </div>
                    </div>

                    {/* Info icon */}
                    <Info className="w-4 h-4 text-amber-400 dark:text-amber-500 shrink-0" />
                </div>
            </div>
        </div>
    )
}

export default EditModeBanner
