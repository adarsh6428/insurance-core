/**
 * ReceiptMappingSection - Main reusable component for receipt mapping
 * Supports both embedded (inline in form) and modal modes
 */
import React, { useEffect, useMemo, useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { AlertCircle, ChevronLeft, Save, Link2, Loader2 } from 'lucide-react'
import { clsx } from 'clsx'
import { FormSection, SectionLoader } from '@/components/ui'
import { useConfigSettings } from '@/services/configService'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { PurposeSelector } from './PurposeSelector'
import { AllocationTable } from './AllocationTable'
import { MappingProgressCard } from './MappingProgressCard'
import { useReceiptMapping } from './useReceiptMapping'
import type { ReceiptMappingSectionProps } from './types'

export const ReceiptMappingSection: React.FC<ReceiptMappingSectionProps> = ({
    mode,
    payerId,
    payerType,
    availableAmount,
    isMandatory,
    currencyCode = 'INR',
    initialMappings = [],
    initialPurpose = null,
    initialPurposes = [],
    allowMultiplePurposes = false,
    instrument,
    allowedPurposes: allowedPurposesProp,
    excludeReferenceId,
    onAllocationsChange,
    onPurposeChange,
    onPurposesChange,
    onValidationChange,
    isEditable = true,
    onSave,
    onCancel,
}) => {
    const { t } = useTranslation()
    const [isSaving, setIsSaving] = useState(false)

    // Track which accordion sections are expanded (for multi-purpose mode)
    const [expandedSections, setExpandedSections] = useState<Set<string>>(
        new Set()
    )

    // Toggle accordion section expand/collapse
    const toggleSectionExpand = useCallback((type: string) => {
        setExpandedSections((prev) => {
            const next = new Set(prev)
            if (next.has(type)) {
                next.delete(type)
            } else {
                next.add(type)
            }
            return next
        })
    }, [])

    // Fetch receipt config for allowed purposes
    const { data: receiptConfig } = useConfigSettings('ReceiptConfig')

    // Get allowed purposes from config based on instrument (centralized logic)
    // If allowedPurposesProp is provided, use it as override
    const allowedPurposes = useMemo(() => {
        // If explicit prop provided, use it
        if (allowedPurposesProp !== undefined) {
            return allowedPurposesProp
        }
        // Otherwise, look up from config based on instrument
        if (!receiptConfig || !instrument) {
            return []
        }
        const allowedPurposesConfig = receiptConfig.getValueAsJson<
            Record<string, string[]>
        >('AllowedPurposesForInstrument')
        if (!allowedPurposesConfig) {
            return []
        }
        return allowedPurposesConfig[instrument]?.filter(Boolean) || []
    }, [allowedPurposesProp, receiptConfig, instrument])

    const {
        selectedPurpose,
        selectedPurposes,
        allocations,
        purposeOptions,
        isLoading,
        loadingReferences,
        setSelectedPurpose,
        togglePurpose,
        handleAllocationToggle,
        handleAmountChange,
        totalAllocated,
        mappingProgress,
        groupedReferences,
        validation,
        buildMappingEntries,
    } = useReceiptMapping({
        payerId,
        payerType,
        availableAmount,
        isMandatory,
        initialMappings,
        initialPurpose,
        initialPurposes,
        allowMultiplePurposes,
        allowedPurposes,
        excludeReferenceId,
        onAllocationsChange,
        onPurposeChange,
        onPurposesChange,
        enabled: !!payerId && !!payerType,
    })

    // Notify parent of validation changes
    useEffect(() => {
        onValidationChange?.(validation.isValid, validation.error)
    }, [validation, onValidationChange])

    // Auto-expand all sections when references load (for accordion mode)
    useEffect(() => {
        if (
            allowMultiplePurposes &&
            Object.keys(groupedReferences).length > 0
        ) {
            setExpandedSections(new Set(Object.keys(groupedReferences)))
        }
    }, [allowMultiplePurposes, groupedReferences])

    // Handle save (modal mode only)
    const handleSave = async () => {
        if (!validation.isValid) {
            toast.error(
                validation.error ||
                    t(
                        'receipts.invalidMapping',
                        'Please check your allocations.'
                    )
            )
            return
        }

        const entries = buildMappingEntries()
        if (entries.length === 0 && isMandatory) {
            toast.error(
                t(
                    'receipts.noSelections',
                    'Please select at least one reference to map.'
                )
            )
            return
        }

        setIsSaving(true)
        try {
            await onSave?.(entries)
        } catch (error) {
            logger.error('ReceiptMappingSection', 'Save mapping error:', error)
            toast.error(
                t('common.error', 'An error occurred. Please try again.')
            )
        } finally {
            setIsSaving(false)
        }
    }

    // If no payer selected, show prompt
    if (!payerId || !payerType) {
        return (
            <FormSection
                icon={<Link2 />}
                title={t('receipts.referenceMapping', 'Reference Mapping')}
                subtitle={t(
                    'receipts.selectPayerFirst',
                    'Select a payer to enable reference mapping'
                )}
            >
                <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                    <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-3">
                        <Link2 className="w-6 h-6 text-slate-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        {t(
                            'receipts.selectPayerToMap',
                            'Select a payer above to find references for mapping'
                        )}
                    </p>
                </div>
            </FormSection>
        )
    }

    // Embedded mode - render as form section
    if (mode === 'embedded') {
        return (
            <FormSection
                icon={<Link2 />}
                title={t('receipts.referenceMapping', 'Reference Mapping')}
                subtitle={
                    isMandatory
                        ? t(
                              'receipts.mappingRequiredDesc',
                              'This instrument requires mapping to a reference'
                          )
                        : t(
                              'receipts.mappingOptionalDesc',
                              'Optionally map this receipt to a reference'
                          )
                }
                theme={isMandatory ? 'primary' : undefined}
            >
                <div className="space-y-6">
                    {/* Purpose Selection */}
                    <PurposeSelector
                        options={purposeOptions}
                        selectedPurpose={selectedPurpose}
                        selectedPurposes={selectedPurposes}
                        allowMultiple={allowMultiplePurposes}
                        onSelect={setSelectedPurpose}
                        onToggle={togglePurpose}
                        isLoading={isLoading}
                        disabled={!isEditable}
                    />

                    {/* Allocation Tables */}
                    {(allowMultiplePurposes
                        ? selectedPurposes.length > 0
                        : selectedPurpose) && (
                        <div className="mt-6">
                            {loadingReferences && allocations.length === 0 ? (
                                <SectionLoader size="lg" padding="lg" />
                            ) : allocations.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-12 text-center bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                                    <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-3">
                                        <AlertCircle className="w-7 h-7 text-slate-400" />
                                    </div>
                                    <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                                        {t(
                                            'receipts.noDueReferences',
                                            'No due references found'
                                        )}
                                    </h3>
                                    <p className="text-sm text-slate-500 mt-1">
                                        {t(
                                            'receipts.noDueReferencesDesc',
                                            'No outstanding dues for the selected purpose.'
                                        )}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* Allocation tables - full width in embedded mode */}
                                    {Object.entries(groupedReferences).map(
                                        ([type, refs]) => (
                                            <AllocationTable
                                                key={type}
                                                type={type}
                                                allocations={refs}
                                                onToggle={
                                                    handleAllocationToggle
                                                }
                                                onAmountChange={
                                                    handleAmountChange
                                                }
                                                disabled={!isEditable}
                                                isExpanded={
                                                    allowMultiplePurposes
                                                        ? expandedSections.has(
                                                              type
                                                          )
                                                        : undefined
                                                }
                                                onToggleExpand={
                                                    allowMultiplePurposes
                                                        ? () =>
                                                              toggleSectionExpand(
                                                                  type
                                                              )
                                                        : undefined
                                                }
                                                currencyCode={currencyCode}
                                            />
                                        )
                                    )}

                                    {/* Validation error inline */}
                                    {!validation.isValid &&
                                        validation.error && (
                                            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                                                <div className="flex items-start gap-2">
                                                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                                                    <p className="text-xs text-red-700 dark:text-red-300">
                                                        {validation.error}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </FormSection>
        )
    }

    // Modal mode - render full layout with frozen footer
    return (
        <div className="flex flex-col h-[calc(100vh-180px)] sm:h-[calc(100vh-200px)] max-h-[85vh] sm:max-h-[700px]">
            {/* Scrollable content area */}
            <div className="flex-1 overflow-y-auto px-1 space-y-4 sm:space-y-6">
                {/* Purpose Selection */}
                <PurposeSelector
                    options={purposeOptions}
                    selectedPurpose={selectedPurpose}
                    selectedPurposes={selectedPurposes}
                    allowMultiple={allowMultiplePurposes}
                    onSelect={setSelectedPurpose}
                    onToggle={togglePurpose}
                    isLoading={isLoading}
                    disabled={!isEditable}
                />

                {/* Allocation Tables */}
                {(allowMultiplePurposes
                    ? selectedPurposes.length > 0
                    : selectedPurpose) && (
                    <div className="mt-6">
                        {loadingReferences && allocations.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16">
                                <Loader2 className="w-10 h-10 animate-spin text-primary-500 mb-4" />
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {t(
                                        'receipts.fetchingDues',
                                        'Fetching due references...'
                                    )}
                                </p>
                            </div>
                        ) : allocations.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 text-center">
                                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                                    <AlertCircle className="w-8 h-8 text-slate-400" />
                                </div>
                                <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">
                                    {t(
                                        'receipts.noDueReferences',
                                        'No due references found'
                                    )}
                                </h3>
                                <p className="text-sm text-slate-500 mt-1">
                                    {t(
                                        'receipts.noDueReferencesDesc',
                                        'No outstanding dues for the selected purpose.'
                                    )}
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4 lg:gap-6">
                                {/* Summary card - shows first on mobile, sidebar on desktop */}
                                <div className="lg:hidden">
                                    <MappingProgressCard
                                        total={mappingProgress.total}
                                        previouslyMapped={
                                            mappingProgress.previouslyMapped
                                        }
                                        newlyAllocated={
                                            mappingProgress.newlyAllocated
                                        }
                                        remaining={mappingProgress.remaining}
                                        currencyCode={currencyCode}
                                    />
                                </div>

                                {/* Allocation tables */}
                                <div className="lg:col-span-8 space-y-4 lg:space-y-6">
                                    {Object.entries(groupedReferences).map(
                                        ([type, refs]) => (
                                            <AllocationTable
                                                key={type}
                                                type={type}
                                                allocations={refs}
                                                onToggle={
                                                    handleAllocationToggle
                                                }
                                                onAmountChange={
                                                    handleAmountChange
                                                }
                                                disabled={!isEditable}
                                                isExpanded={
                                                    allowMultiplePurposes
                                                        ? expandedSections.has(
                                                              type
                                                          )
                                                        : undefined
                                                }
                                                onToggleExpand={
                                                    allowMultiplePurposes
                                                        ? () =>
                                                              toggleSectionExpand(
                                                                  type
                                                              )
                                                        : undefined
                                                }
                                                currencyCode={currencyCode}
                                            />
                                        )
                                    )}
                                </div>

                                {/* Summary sidebar - hidden on mobile, visible on desktop */}
                                <div className="hidden lg:block lg:col-span-4">
                                    <div className="sticky top-0">
                                        <MappingProgressCard
                                            total={mappingProgress.total}
                                            previouslyMapped={
                                                mappingProgress.previouslyMapped
                                            }
                                            newlyAllocated={
                                                mappingProgress.newlyAllocated
                                            }
                                            remaining={
                                                mappingProgress.remaining
                                            }
                                            currencyCode={currencyCode}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Frozen Footer - responsive */}
            <div className="shrink-0 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 pt-3 sm:pt-4 mt-3 sm:mt-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <button
                    onClick={onCancel}
                    disabled={isSaving}
                    className={clsx(
                        'group px-4 sm:px-5 py-2.5 rounded-lg',
                        'text-sm font-semibold',
                        'text-slate-600 dark:text-slate-400',
                        'hover:text-slate-900 dark:hover:text-slate-100',
                        'hover:bg-slate-100 dark:hover:bg-slate-800',
                        'transition-all duration-200',
                        'flex items-center justify-center gap-2',
                        'disabled:opacity-50 disabled:cursor-not-allowed'
                    )}
                >
                    <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                    {t('common.cancel', 'Cancel')}
                </button>

                <button
                    onClick={handleSave}
                    disabled={
                        (allowMultiplePurposes
                            ? selectedPurposes.length === 0
                            : !selectedPurpose) ||
                        (totalAllocated === 0 && isMandatory) ||
                        totalAllocated > availableAmount ||
                        isSaving
                    }
                    className={clsx(
                        'group px-4 sm:px-6 py-2.5 rounded-lg',
                        'text-sm font-semibold text-white',
                        'bg-primary-600 dark:bg-primary-500',
                        'hover:bg-primary-700 dark:hover:bg-primary-600',
                        'shadow-lg shadow-primary-600-20 dark:shadow-primary-500-20',
                        'hover:shadow-xl hover:shadow-primary-600-30',
                        'transition-all duration-200',
                        'flex items-center gap-2 justify-center',
                        'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none'
                    )}
                >
                    {isSaving ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span className="hidden sm:inline">
                                {t('common.processing', 'Processing...')}
                            </span>
                            <span className="sm:hidden">
                                {t('common.saving', 'Saving...')}
                            </span>
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4" />
                            {t('receipts.saveMapping', 'Save Mapping')}
                        </>
                    )}
                </button>
            </div>
        </div>
    )
}

export default ReceiptMappingSection
