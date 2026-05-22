/**
 * DependentManagementPage
 *
 * Add/remove dependents page. Shows current dependents as cards,
 * supports adding via inline form (endorsement ADDITION) and
 * removing with confirmation (endorsement DELETION).
 */
import React from 'react'
import {
    Users,
    UserPlus,
    AlertCircle,
    AlertTriangle,
    Loader2,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'

import { useDependentManagement } from './hooks/useDependentManagement'
import { DependentCard } from './components/DependentCard'
import { DependentAddForm } from './components/DependentAddForm'

// ============================================================================
// Component
// ============================================================================

export const DependentManagementPage: React.FC = () => {
    const { t } = useTranslation()
    const {
        dependents,
        isLoading,
        isAddFormOpen,
        formData,
        formErrors,
        isSubmitting,
        pendingRemoveId,
        openAddForm,
        closeAddForm,
        updateField,
        handleAddSubmit,
        handleRemove,
        confirmRemove,
        cancelRemove,
    } = useDependentManagement()

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    const pendingDependent = pendingRemoveId
        ? dependents.find((d) => d.memberId === pendingRemoveId)
        : null

    return (
        <div className="space-y-5 p-6">
            {/* ---- Header ---- */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                        <Users className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.employeePortal.dependentManagement',
                                'Dependent Management'
                            )}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'ghi.employeePortal.dependentSubtitle',
                                'Add or remove covered dependents'
                            )}
                        </p>
                    </div>
                </div>

                {!isAddFormOpen && (
                    <button
                        type="button"
                        onClick={openAddForm}
                        className={
                            'flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium ' +
                            'text-white shadow-sm transition-colors hover:bg-blue-700 ' +
                            'dark:bg-blue-500 dark:hover:bg-blue-600'
                        }
                    >
                        <UserPlus className="h-4 w-4" />
                        {t('ghi.employeePortal.addDependent', 'Add Dependent')}
                    </button>
                )}
            </div>

            {/* ---- Add Dependent Form ---- */}
            {isAddFormOpen && (
                <DependentAddForm
                    formData={formData}
                    errors={formErrors}
                    isSubmitting={isSubmitting}
                    onUpdateField={updateField}
                    onSubmit={handleAddSubmit}
                    onCancel={closeAddForm}
                />
            )}

            {/* ---- Removal Confirmation Modal ---- */}
            {pendingRemoveId && pendingDependent && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-900/10">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div className="flex-1">
                            <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                                {t(
                                    'ghi.employeePortal.confirmRemoval',
                                    'Confirm Dependent Removal'
                                )}
                            </h4>
                            <p className="mt-1 text-sm text-amber-700 dark:text-amber-300/80">
                                {t(
                                    'ghi.employeePortal.removalWarning',
                                    'Are you sure you want to remove'
                                )}{' '}
                                <strong>{pendingDependent.name}</strong>?{' '}
                                {t(
                                    'ghi.employeePortal.removalNote',
                                    'This will submit a deletion endorsement request for approval.'
                                )}
                            </p>
                            <div className="mt-3 flex gap-3">
                                <button
                                    type="button"
                                    onClick={confirmRemove}
                                    disabled={isSubmitting}
                                    className={
                                        'flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-1.5 text-sm font-medium ' +
                                        'text-white transition-colors hover:bg-rose-700 disabled:opacity-50'
                                    }
                                >
                                    {isSubmitting && (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    )}
                                    {t(
                                        'ghi.employeePortal.confirmRemove',
                                        'Remove'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelRemove}
                                    disabled={isSubmitting}
                                    className={
                                        'rounded-lg border border-slate-200 px-4 py-1.5 text-sm font-medium ' +
                                        'text-slate-700 transition-colors hover:bg-slate-50 ' +
                                        'dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
                                    }
                                >
                                    {t('common.cancel', 'Cancel')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ---- Dependents List ---- */}
            {dependents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('ghi.employeePortal.noDependents', 'No Dependents')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.noDependentsDesc',
                            'Click "Add Dependent" to add a family member.'
                        )}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {dependents.map((dep) => (
                        <DependentCard
                            key={dep.memberId}
                            dependent={dep}
                            onRemove={handleRemove}
                        />
                    ))}
                </div>
            )}

            {/* ---- Info footer ---- */}
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t(
                        'ghi.employeePortal.endorsementNote',
                        'All dependent additions and removals are processed as endorsement requests and require approval. Premium adjustments will be calculated automatically.'
                    )}
                </p>
            </div>
        </div>
    )
}
