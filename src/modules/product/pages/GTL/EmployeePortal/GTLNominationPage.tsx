/**
 * GTLNominationPage
 *
 * Manage nominees with CRUD operations, share % validation (must total 100%),
 * minor/appointee handling, and visual share chart.
 */
import { Users, Plus, Percent } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useTranslation } from '@/context/LanguageContext'

import { NominationCard } from './components/NominationCard'
import { NominationEditForm } from './components/NominationEditForm'
import { NomineeShareChart } from './components/NomineeShareChart'
import { useNominationManagement } from './hooks/useNominationManagement'

// ============================================================================
// Component
// ============================================================================

export const GTLNominationPage: React.FC = () => {
    const { t } = useTranslation()

    const {
        nominees,
        totalSharePercent,
        isShareValid,
        isEditing,
        formData,
        errors,
        isSaving,
        startAdd,
        startEdit,
        cancelEdit,
        updateField,
        handleSave,
        handleDelete,
    } = useNominationManagement()

    return (
        <ErrorBoundary label="GTL Nomination">
            <div className="space-y-5 p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                            <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {t(
                                    'gtl.nomination.title',
                                    'Nomination Details'
                                )}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.nomination.subtitle',
                                    'Manage your nominees and benefit share allocation'
                                )}
                            </p>
                        </div>
                    </div>
                    {!isEditing && (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={startAdd}
                            icon={<Plus className="h-4 w-4" />}
                            className="bg-blue-600! hover:bg-blue-700! dark:bg-blue-500! dark:hover:bg-blue-600!"
                        >
                            {t('gtl.nomination.addNominee', 'Add Nominee')}
                        </Button>
                    )}
                </div>

                {/* Share validation banner */}
                <div
                    className={
                        'rounded-xl border p-4 ' +
                        (isShareValid
                            ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-900/10'
                            : 'border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-900/10')
                    }
                >
                    <div className="flex items-center gap-2">
                        <Percent
                            className={
                                'h-4 w-4 ' +
                                (isShareValid
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400')
                            }
                        />
                        <p
                            className={
                                'text-sm ' +
                                (isShareValid
                                    ? 'text-emerald-800 dark:text-emerald-300'
                                    : 'text-amber-800 dark:text-amber-300')
                            }
                        >
                            {isShareValid
                                ? t(
                                      'gtl.nomination.shareValid',
                                      'Total share allocation is 100%. All set!'
                                  )
                                : t(
                                      'gtl.nomination.shareNote',
                                      `Total share is ${totalSharePercent}%. Must equal 100%.`
                                  )}
                        </p>
                    </div>
                </div>

                {/* Share Chart */}
                <NomineeShareChart
                    nominees={nominees}
                    totalSharePercent={totalSharePercent}
                    isShareValid={isShareValid}
                />

                {/* Edit/Add Form */}
                {isEditing && (
                    <NominationEditForm
                        formData={formData}
                        errors={errors}
                        isSaving={isSaving}
                        isNew={isEditing === 'NEW'}
                        onUpdateField={updateField}
                        onSave={handleSave}
                        onCancel={cancelEdit}
                    />
                )}

                {/* Nominee Cards */}
                {nominees.length > 0 ? (
                    <div className="space-y-3">
                        {nominees.map((nominee) => (
                            <NominationCard
                                key={nominee.id}
                                nominee={nominee}
                                onEdit={startEdit}
                                onDelete={handleDelete}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-16 dark:border-slate-600">
                        <Users className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                        <h3 className="mb-1 text-base font-semibold text-slate-700 dark:text-slate-300">
                            {t(
                                'gtl.nomination.noNominees',
                                'No Nominees Added'
                            )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.nomination.noNomineesDesc',
                                'Add at least one nominee for your term life benefit.'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    )
}
