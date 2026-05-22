import { clsx } from 'clsx'
import { ScrollText, CheckCircle2, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { Button, SectionLoader, useFeedbackContext } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useSaveTermsAndConditions } from '@/hooks/mutations/useTermsAndConditionsMutations'
import {
    useTermsAndConditions,
    useAdditionalTermsAndConditions,
} from '@/hooks/queries/useTermsAndConditions'
import { queryClient, queryKeys } from '@/lib/queryClient'
import { useAuthStore } from '@/store/authStore'
import type {
    RawTermItem,
    TermItem,
    TermJsonItem,
    TermsAndConditionsProps,
    TermsAndConditionsSubmitForm,
    TermSection,
    TermType,
} from '@/types/TermsAndConditions.types'
import { logger } from '@/utils/logger'
import { getJourneySessionConfig } from '@/utils/cacheUtils'
import { buildTermConditionPayload } from '@/services/termsAndConditionsService'

import { TermsAndConditionsCard } from './TermsAndConditionsCard'
import { TERM_SECTION_TYPES, TERM_SECTION_KEYS } from './constants'

/** Check if a user role is in a comma-separated role list */
function isRoleInList(
    roleList: string | undefined,
    userRole: string | undefined
): boolean {
    if (!roleList || !userRole) return false
    const allowedRoles = roleList.split(',').map((r) => r.trim().toUpperCase())
    return allowedRoles.includes(userRole.toUpperCase())
}

/**
 * TermsAndConditions Component
 *
 * Supports two modes:
 * 1. Controlled mode (wizard flow): Uses `value` and `onChange` props
 *    - Data stored in parent's formData
 *    - No internal save - parent handles saving via saveTermsFromFormData service
 * 2. Uncontrolled mode (standalone): Uses internal state with save button
 *    - For ApplicationDetail and other standalone uses
 */
export const TermsAndConditions = ({
    lob,
    sublob,
    productId,
    quotationId: quotationIdProp,
    readOnly = false,
    canCreate = true,
    showSaveButton = true,
    value,
    onChange,
}: TermsAndConditionsProps) => {
    const { t } = useTranslation()
    const { user, selectedConfig } = useAuthStore()
    const { showSuccess, showError } = useFeedbackContext()
    const companycode = selectedConfig.companycode

    // Determine if we're in controlled mode
    const isControlled = onChange !== undefined

    // Get data from session storage as fallback
    const sessionData = useMemo(() => getJourneySessionConfig(), [])

    // Use prop if provided, otherwise fallback to session storage
    const quotationId = quotationIdProp || sessionData?.quotationid || ''

    // Default empty sections — built from shared constant
    const defaultSections: TermSection[] = useMemo(
        () =>
            TERM_SECTION_TYPES.map((type) => ({
                type,
                title: t(
                    TERM_SECTION_KEYS[type].key,
                    TERM_SECTION_KEYS[type].fallback
                ),
                items: [],
            })),
        [t]
    )

    // Internal state for uncontrolled mode
    const [internalSections, setInternalSections] =
        useState<TermSection[]>(defaultSections)
    const [existingTermsConditionId, setExistingTermsConditionId] = useState<
        string | null
    >(null)

    // Use controlled value if provided, otherwise use internal state
    const sections =
        isControlled && value?.isLoaded ? value.sections : internalSections

    // Fetch terms and conditions data from first API
    const {
        data: termsAndConditionsListing,
        isLoading: isLoadingTermsAndConditions,
    } = useTermsAndConditions({
        companycode: companycode,
        rolecode: user?.role || '',
        lob,
        sublob,
        productid: productId,
    })

    // Fetch Quotation pol listing data
    const { data: quotPolListing, isLoading: isLoadingQuotPolListing } =
        useAdditionalTermsAndConditions({
            companycode: companycode,
            quotationid: quotationId,
            filterparam: {
                rolecode: user?.role || '',
            },
            userid: user?.email || '',
        })

    // Mutation to save terms and conditions data
    const { mutate: saveTerms, isPending: isSaving } =
        useSaveTermsAndConditions()

    // Combining loading states for showing loader
    const isLoading = isLoadingTermsAndConditions || isLoadingQuotPolListing

    // Extract termsconditionid when quotPolListing loads/changes (for subsequent saves)
    useEffect(() => {
        if (quotPolListing) {
            const data = Array.isArray(quotPolListing)
                ? quotPolListing
                : [quotPolListing]
            if (data.length > 0 && data[0]?.termsconditionid) {
                setExistingTermsConditionId(data[0].termsconditionid)
            }
        }
    }, [quotPolListing])

    // Helper to update sections (handles both controlled and uncontrolled modes)
    const updateSections = useCallback(
        (updater: (prev: TermSection[]) => TermSection[]) => {
            if (isControlled && onChange) {
                // Controlled mode: call onChange with new TermsData
                const currentSections = value?.sections || defaultSections
                const newSections = updater(currentSections)
                onChange({
                    sections: newSections,
                    existingTermsConditionId:
                        value?.existingTermsConditionId ||
                        existingTermsConditionId,
                    isLoaded: true,
                })
            } else {
                // Uncontrolled mode: update internal state
                setInternalSections(updater)
            }
        },
        [
            isControlled,
            onChange,
            value,
            defaultSections,
            existingTermsConditionId,
        ]
    )

    // Handle item selection toggle
    const handleItemChange = useCallback(
        (sectionType: TermType, id: string) => {
            updateSections((prev) =>
                prev.map((section) =>
                    section.type === sectionType
                        ? {
                              ...section,
                              items: section.items.map((item) =>
                                  item.termsconditionid === id
                                      ? {
                                            ...item,
                                            isdefaultselected:
                                                !item.isdefaultselected,
                                        }
                                      : item
                              ),
                          }
                        : section
                )
            )
        },
        [updateSections]
    )

    // Handle adding new item to a section (updates existing or adds new)
    const handleAddItem = useCallback(
        (sectionType: TermType, newItem: TermItem) => {
            updateSections((prev) =>
                prev.map((section) => {
                    if (section.type !== sectionType) return section

                    // Check if item already exists by termsconditionid or termcode
                    const existingIndex = section.items.findIndex(
                        (item) =>
                            (item.termsconditionid &&
                                item.termsconditionid ===
                                    newItem.termsconditionid) ||
                            (item.termcode &&
                                item.termcode === newItem.termcode)
                    )

                    if (existingIndex >= 0) {
                        // Update existing item (make it visible and selected)
                        const updatedItems = [...section.items]
                        updatedItems[existingIndex] = {
                            ...updatedItems[existingIndex],
                            ...newItem,
                            isvisible: true,
                            isdefaultselected: true,
                        }
                        return { ...section, items: updatedItems }
                    } else {
                        // Add new item
                        return {
                            ...section,
                            items: [...section.items, newItem],
                        }
                    }
                })
            )
        },
        [updateSections]
    )

    /**
     * Handle submit for standalone mode (with save button)
     * For wizard flow, use saveTermsFromFormData service function instead
     */
    const handleSubmit = useCallback((): Promise<void> => {
        return new Promise((resolve, reject) => {
            if (!user) {
                resolve()
                return
            }

            // Check if there are any items to save
            const hasItems = sections.some(
                (section) => section.items.length > 0
            )
            if (!hasItems) {
                resolve()
                return
            }

            // Build payload using shared utility
            const termcondition = buildTermConditionPayload({
                quotationId,
                sections,
                existingTermsConditionId,
                userRole: user.role,
                userId: user.email,
            })

            const payload: TermsAndConditionsSubmitForm = {
                termcondition,
                userid: user.email || '',
                companycode: companycode,
            }

            saveTerms(payload, {
                onSuccess: () => {
                    queryClient.invalidateQueries({
                        queryKey: queryKeys.termsAndConditions.list({
                            companycode: companycode,
                            rolecode: user.role || '',
                            lob,
                            sublob,
                            productid: productId,
                        }),
                    })
                    queryClient.invalidateQueries({
                        queryKey: queryKeys.termsAndConditions.additional({
                            companycode: companycode,
                            quotationid: quotationId,
                            filterparam: {
                                rolecode: user.role || '',
                            },
                            userid: user.email || '',
                        }),
                    })
                    showSuccess(
                        t(
                            'termsAndConditions.savedSuccessfully',
                            'Terms and conditions have been saved successfully.'
                        )
                    )
                    resolve()
                },
                onError: (error: unknown) => {
                    const errorMessage =
                        (error instanceof Error ? error.message : null) ||
                        'Failed to save terms and conditions'
                    showError(errorMessage, {
                        variant: 'modal',
                        title: t(
                            'termsAndConditions.saveFailed',
                            'Save Failed'
                        ),
                    })
                    reject(new Error(errorMessage))
                },
            })
        })
    }, [
        user,
        sections,
        quotationId,
        existingTermsConditionId,
        companycode,
        lob,
        sublob,
        productId,
        saveTerms,
        showSuccess,
        showError,
        t,
    ])

    // Merge both API responses
    // Logic: If quotPolListing has saved data (non-empty), use it. Otherwise, use master list with defaults.
    const mergedData = useMemo<RawTermItem[] | null>(() => {
        // Wait for termsAndConditionsListing (master list) to load - it's required
        if (
            !termsAndConditionsListing ||
            !Array.isArray(termsAndConditionsListing) ||
            termsAndConditionsListing.length === 0
        ) {
            return null
        }

        const savedTermsMap = new Map<string, RawTermItem>()

        // Convert to array and check if it actually has items
        const quotPolListingData = quotPolListing
            ? Array.isArray(quotPolListing)
                ? quotPolListing
                : [quotPolListing]
            : []

        // Only treat as having saved data if there are actual items in the response
        const hasSavedData = quotPolListingData.length > 0

        if (hasSavedData) {
            quotPolListingData.forEach((item) => {
                if (!item?.termjson) return
                try {
                    const termJsonArray: TermJsonItem[] = JSON.parse(
                        item.termjson
                    )
                    termJsonArray.forEach((termItem) => {
                        // Process all termdetails (even if empty array - we just won't add any to map)
                        termItem.termdetails?.forEach((detail) => {
                            const key = `${termItem?.termtype}_${detail?.termcode}`
                            savedTermsMap.set(key, {
                                termtype: termItem?.termtype,
                                termcode: detail?.termcode,
                                coveragecode: detail?.coveragecode,
                                coveragename: detail?.coveragename,
                                termsconditionid:
                                    detail?.termsconditionid ||
                                    item?.termsconditionid,
                                description1: detail?.description1 || '',
                                isdefaultselected:
                                    detail?.isdefaultselected ?? false,
                                isEditable: false,
                                isvisible: detail?.isvisible ?? true,
                                termcategory: detail?.termcategory,
                            })
                        })
                    })
                } catch (e) {
                    logger.error(
                        'TermsAndConditions',
                        'Error parsing termjson',
                        e
                    )
                }
            })
        }

        // Start with master list from first API
        const resultMap = new Map<string, RawTermItem>()

        if (Array.isArray(termsAndConditionsListing)) {
            termsAndConditionsListing.forEach((item) => {
                const key = `${item?.termtype}_${item?.termcode}`

                if (hasSavedData) {
                    // If we have saved data, only use saved selections
                    const savedItem = savedTermsMap.get(key)
                    resultMap.set(key, {
                        ...item,
                        // Override with saved values if exists, otherwise set to false/not visible
                        isdefaultselected:
                            savedItem?.isdefaultselected ?? false,
                        isvisible: savedItem?.isvisible ?? false,
                        isEditable: item?.isEditable ?? false,
                    })
                } else {
                    // No saved data - use master list with its default values
                    resultMap.set(key, item)
                }
            })
        }

        return Array.from(resultMap.values())
    }, [termsAndConditionsListing, quotPolListing])

    // Update sections when merged data is loaded
    useEffect(() => {
        // Skip if controlled mode and data is already loaded
        if (isControlled && value?.isLoaded) {
            return
        }

        if (mergedData && mergedData.length > 0) {
            const userRole = user?.role

            const mapToItem = (item: RawTermItem): TermItem => {
                // Determine visibility: use visibletoroles if present, else fall back to isvisible
                const isVisible = item?.visibletoroles
                    ? isRoleInList(item.visibletoroles, userRole)
                    : (item?.isvisible ?? false)

                // Determine default selection: use defaultselectedbyroles if present, else fall back to isdefaultselected
                const isDefaultSelected = item?.defaultselectedbyroles
                    ? isRoleInList(item.defaultselectedbyroles, userRole)
                    : (item?.isdefaultselected ?? false)

                // Determine editability: use editablebyroles if present, else fall back to isEditable
                const isEditable = item?.editablebyroles
                    ? isRoleInList(item.editablebyroles, userRole)
                    : (item?.isEditable ?? false)

                return {
                    termsconditionid: item?.termsconditionid,
                    description1: item?.description1,
                    isdefaultselected: isDefaultSelected,
                    isEditable,
                    isvisible: isVisible,
                    termcode: item?.termcode,
                    coveragecode: item?.coveragecode,
                    coveragename: item?.coveragename,
                    termcategory: item?.termcategory,
                }
            }

            // Build new sections from merged data using shared constants
            const newSections: TermSection[] = TERM_SECTION_TYPES.map(
                (type) => ({
                    type,
                    title: t(
                        TERM_SECTION_KEYS[type].key,
                        TERM_SECTION_KEYS[type].fallback
                    ),
                    items: mergedData
                        .filter((item) => item?.termtype === type)
                        .map(mapToItem),
                })
            )

            if (isControlled && onChange) {
                // Controlled mode: notify parent with initial data
                onChange({
                    sections: newSections,
                    existingTermsConditionId,
                    isLoaded: true,
                })
            } else {
                // Uncontrolled mode: update internal state
                setInternalSections(newSections)
            }
        }
    }, [
        mergedData,
        t,
        isControlled,
        value?.isLoaded,
        onChange,
        existingTermsConditionId,
        user,
    ])

    // Calculate total selected items
    const { totalSelected, totalItems } = useMemo(() => {
        let selected = 0
        let total = 0
        for (const section of sections) {
            for (const item of section.items) {
                if (item.isvisible) {
                    total++
                    if (item.isdefaultselected) selected++
                }
            }
        }
        return { totalSelected: selected, totalItems: total }
    }, [sections])

    return (
        <>
            {isLoading ? (
                <SectionLoader size="lg" padding="lg" />
            ) : (
                <div className="space-y-6 animate-fade-in">
                    {/* Premium Header */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-slate-50/80 to-primary-50/30 dark:from-slate-900 dark:via-slate-800/80 dark:to-slate-900 border border-slate-200/80 dark:border-slate-700/60 shadow-sm">
                        {/* Decorative gradient bar */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary-500 via-primary-400 to-primary-500/60 dark:from-slate-500 dark:via-slate-400 dark:to-slate-500" />

                        {/* Subtle corner glow */}
                        <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-primary-400/10 to-transparent rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-gradient-to-tr from-secondary-400/10 to-transparent rounded-full blur-3xl pointer-events-none" />

                        <div className="relative px-6 py-5">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                {/* Title section */}
                                <div className="flex items-center gap-4">
                                    {/* Premium icon container */}
                                    <div className="relative group">
                                        <div className="absolute inset-0 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity duration-300" />
                                        <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 dark:from-primary-400 dark:to-primary-500 shadow-lg shadow-primary-500/25 ring-1 ring-white/20">
                                            <ScrollText className="w-7 h-7 text-white" />
                                        </div>
                                    </div>

                                    <div>
                                        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50 tracking-tight flex items-center gap-2">
                                            {t(
                                                'termsAndConditions.title',
                                                'Terms & Conditions'
                                            )}
                                            <Sparkles className="w-4 h-4 text-secondary-500 dark:text-secondary-400" />
                                        </h2>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                            {t(
                                                'termsAndConditions.subtitle',
                                                'Configure applicable clauses, warranties, and exclusions'
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Summary badge */}
                                {totalItems > 0 && (
                                    <div
                                        className={clsx(
                                            'flex items-center gap-2.5 px-4 py-2.5 rounded-full',
                                            'bg-white/80 dark:bg-slate-800/80',
                                            'border border-slate-200/60 dark:border-slate-700/60',
                                            'shadow-sm backdrop-blur-sm',
                                            'transition-all duration-300 hover:shadow-md'
                                        )}
                                    >
                                        <div
                                            className={clsx(
                                                'flex items-center justify-center w-6 h-6 rounded-full',
                                                totalSelected === totalItems
                                                    ? 'bg-emerald-100 dark:bg-emerald-800'
                                                    : 'bg-primary-100 dark:bg-primary-800'
                                            )}
                                        >
                                            <CheckCircle2
                                                className={clsx(
                                                    'w-4 h-4',
                                                    totalSelected === totalItems
                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                        : 'text-primary-600 dark:text-primary-400'
                                                )}
                                            />
                                        </div>
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                                            {t(
                                                'termsAndConditions.selectedOf',
                                                '{{selected}} of {{total}} selected',
                                                {
                                                    selected: totalSelected,
                                                    total: totalItems,
                                                }
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Cards Grid */}
                    <div className="grid gap-6 lg:grid-cols-1">
                        {sections?.map((section, index) => (
                            <div
                                key={section?.type}
                                className="animate-fade-in"
                                style={{ animationDelay: `${index * 100}ms` }}
                            >
                                <TermsAndConditionsCard
                                    title={section?.title}
                                    sectionType={section?.type}
                                    items={section?.items}
                                    onChange={(id) =>
                                        handleItemChange(section?.type, id)
                                    }
                                    onAdd={(item) =>
                                        handleAddItem(section?.type, item)
                                    }
                                    readOnly={readOnly}
                                    canCreate={canCreate}
                                />
                            </div>
                        ))}
                    </div>

                    {/* Submit Button with premium styling - hidden in readOnly mode or when showSaveButton is false */}
                    {!readOnly && showSaveButton && (
                        <div className="flex justify-end pt-2">
                            <Button
                                onClick={() => void handleSubmit()}
                                disabled={isSaving}
                                loading={isSaving}
                                className={clsx(
                                    'relative overflow-hidden',
                                    'px-8 py-3 rounded-xl',
                                    'font-medium text-white',
                                    'bg-gradient-to-r from-primary-600 to-primary-500',
                                    'hover:from-primary-700 hover:to-primary-600',
                                    'dark:from-primary-500 dark:to-primary-400',
                                    'dark:hover:from-primary-600 dark:hover:to-primary-500',
                                    'shadow-lg shadow-primary-500/25',
                                    'hover:shadow-xl hover:shadow-primary-500/30',
                                    'transition-all duration-300',
                                    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900'
                                )}
                            >
                                {isSaving
                                    ? t(
                                          'termsAndConditions.saving',
                                          'Saving...'
                                      )
                                    : t(
                                          'termsAndConditions.saveChanges',
                                          'Save Changes'
                                      )}
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </>
    )
}
