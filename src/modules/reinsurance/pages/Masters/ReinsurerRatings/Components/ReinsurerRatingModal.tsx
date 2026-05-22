import {
    RHFDateInput,
    RHFDropdown,
    RHFTextInput,
} from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import { ratingMasterService } from '@/services/reinsurance'
import type { LookupOption, ReinsurerRating } from '@/types/reinsurance'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, IconButton } from '@/components/ui/Button'
import { Loader2, Save, Star, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { createPortal } from 'react-dom'
import {
    reinsurerRatingSchema,
    type ReinsurerRatingFormData,
} from '../schemas/reinsurerRating.schema'
import { getTodayApiFormat } from '@/constants/date'

interface ReinsurerRatingModalProps {
    isOpen: boolean
    editingRating: ReinsurerRating | null
    agencies: LookupOption[]
    reinsurers: LookupOption[]
    onClose: () => void
    onSave: (data: ReinsurerRatingFormData) => Promise<void>
}

export const ReinsurerRatingModal = ({
    isOpen,
    editingRating,
    agencies,
    reinsurers,
    onClose,
    onSave,
}: ReinsurerRatingModalProps) => {
    const { t } = useTranslation()
    const isEditMode = !!editingRating
    const [saving, setSaving] = useState(false)
    const [ratingCodes, setRatingCodes] = useState<LookupOption[]>([])
    const [isLoadingRatings, setIsLoadingRatings] = useState(false)

    const form = useForm<ReinsurerRatingFormData>({
        resolver: zodResolver(reinsurerRatingSchema),
        defaultValues: {
            reinsurerCode: '',
            agencyCode: '',
            ratingCode: '',
            effectiveFrom: getTodayApiFormat(),
            effectiveTo: '',
            remarks: '',
        },
    })

    const agencyCode = form.watch('agencyCode')
    const isInitialMount = useRef(true)

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            isInitialMount.current = true
            if (editingRating) {
                form.reset({
                    reinsurerCode: editingRating.reinsurerCode,
                    agencyCode: editingRating.agencyCode,
                    ratingCode: editingRating.ratingCode,
                    effectiveFrom: editingRating.effectiveFrom,
                    effectiveTo: editingRating.effectiveTo || '',
                    remarks: editingRating.remarks || '',
                })
            } else {
                form.reset({
                    reinsurerCode: '',
                    agencyCode: '',
                    ratingCode: '',
                    effectiveFrom: getTodayApiFormat(),
                    effectiveTo: '',
                    remarks: '',
                })
            }
        } else {
            setRatingCodes([])
        }
    }, [isOpen, editingRating, form])

    // Load rating codes when agency changes (cascading dropdown)
    // Reset rating code on user-initiated agency changes (skip initial mount)
    useEffect(() => {
        const loadRatingCodes = async () => {
            if (!agencyCode) {
                setRatingCodes([])
                return
            }
            setIsLoadingRatings(true)
            try {
                const codes = await ratingMasterService.lookup(agencyCode)
                setRatingCodes(codes)
            } catch (error) {
                console.error('Failed to load rating codes:', error)
                setRatingCodes([])
            } finally {
                setIsLoadingRatings(false)
            }
        }
        loadRatingCodes()

        // Reset rating code when agency changes after initial load
        if (isInitialMount.current) {
            isInitialMount.current = false
        } else {
            form.setValue('ratingCode', '')
        }
    }, [agencyCode, form])

    const onValid = async (data: ReinsurerRatingFormData) => {
        setSaving(true)
        try {
            await onSave(data)
        } catch {
            // parent handles error
        } finally {
            setSaving(false)
        }
    }

    // Handle escape key
    const handleEscape = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose()
            }
        },
        [isOpen, onClose]
    )

    useEffect(() => {
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [handleEscape])

    // Prevent body scroll
    useEffect(() => {
        if (isOpen) {
            const scrollbarWidth =
                window.innerWidth - document.documentElement.clientWidth
            document.body.style.overflow = 'hidden'
            document.body.style.paddingRight = `${scrollbarWidth}px`
        } else {
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
        }
        return () => {
            document.body.style.overflow = ''
            document.body.style.paddingRight = ''
        }
    }, [isOpen])

    if (!isOpen) return null

    const reinsurerOptions = reinsurers.map((r) => ({
        value: r.value,
        label: r.label,
    }))
    const agencyOptions = agencies
        .filter((a) => a.active)
        .map((a) => ({
            value: a.value,
            label: a.label,
            active: a.active,
        }))
    const ratingCodeOptions = ratingCodes.map((c) => ({
        value: c.value,
        label: c.label,
    }))

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg animate-fade-in">
                {/* Modal Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                            <Star className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {isEditMode
                                ? t(
                                      'reinsurance.pages.reinsurerRatings.editRating',
                                      'Edit Rating History'
                                  )
                                : t(
                                      'reinsurance.pages.reinsurerRatings.addRating',
                                      'Add Rating History'
                                  )}
                        </h2>
                    </div>
                    <IconButton
                        icon={<X />}
                        variant="ghost"
                        size="sm"
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600! dark:hover:text-gray-300!"
                        aria-label="Close"
                    />
                </div>

                <FormProvider {...form}>
                    <form onSubmit={form.handleSubmit(onValid)}>
                        {/* Modal Body */}
                        <div className="px-6 py-4 space-y-4">
                            <RHFDropdown
                                name="reinsurerCode"
                                label={t(
                                    'reinsurance.tables.headers.reinsurer',
                                    'Reinsurer'
                                )}
                                options={reinsurerOptions}
                                placeholder={t(
                                    'reinsurance.pages.reinsurerRatings.selectReinsurer',
                                    'Select Reinsurer'
                                )}
                                required
                            />

                            <RHFDropdown
                                name="agencyCode"
                                label={t(
                                    'reinsurance.tables.headers.ratingAgency',
                                    'Rating Agency'
                                )}
                                options={agencyOptions}
                                placeholder={t(
                                    'reinsurance.pages.reinsurerRatings.selectRatingAgency',
                                    'Select Rating Agency'
                                )}
                                required
                            />

                            {/* Rating Code - cascading dropdown */}
                            <div className="relative">
                                <RHFDropdown
                                    name="ratingCode"
                                    label={t(
                                        'reinsurance.pages.ratingAgencies.ratingCode',
                                        'Rating Code'
                                    )}
                                    options={ratingCodeOptions}
                                    placeholder={
                                        !agencyCode
                                            ? t(
                                                  'reinsurance.pages.reinsurerRatings.selectAgencyFirst',
                                                  'Select Rating Agency first'
                                              )
                                            : isLoadingRatings
                                              ? t(
                                                    'reinsurance.pages.ratingAgencies.loadingRatings',
                                                    'Loading ratings...'
                                                )
                                              : ratingCodes.length === 0
                                                ? t(
                                                      'reinsurance.pages.reinsurerRatings.noRatingsAvailable',
                                                      'No ratings available'
                                                  )
                                                : t(
                                                      'reinsurance.pages.reinsurerRatings.selectRatingCode',
                                                      'Select Rating Code'
                                                  )
                                    }
                                    disabled={!agencyCode || isLoadingRatings}
                                    required
                                />
                                {isLoadingRatings && (
                                    <div className="absolute right-8 top-9">
                                        <Loader2 className="w-4 h-4 text-gray-400 dark:text-gray-500 animate-spin" />
                                    </div>
                                )}
                                {!agencyCode && (
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.selectAgencyHint',
                                            'Please select a Rating Agency to see available rating codes'
                                        )}
                                    </p>
                                )}
                            </div>

                            {/* Effective Dates */}
                            <div className="grid grid-cols-2 gap-4">
                                <RHFDateInput
                                    name="effectiveFrom"
                                    label={t(
                                        'reinsurance.tables.headers.effectiveFrom',
                                        'Effective From'
                                    )}
                                    required
                                    storeAsString
                                />
                                <div>
                                    <RHFDateInput
                                        name="effectiveTo"
                                        label={t(
                                            'reinsurance.tables.headers.effectiveTo',
                                            'Effective To'
                                        )}
                                        storeAsString
                                    />
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                                        {t(
                                            'reinsurance.pages.reinsurerRatings.leaveEmptyHint',
                                            'Leave empty for current rating'
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Remarks */}
                            <RHFTextInput
                                name="remarks"
                                label={t('common.remarks', 'Remarks')}
                                placeholder={t(
                                    'reinsurance.pages.reinsurerRatings.remarksPlaceholder',
                                    'e.g., Annual rating review, Rating upgrade, etc.'
                                )}
                                inputClassName="text-sm"
                            />
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 rounded-b-xl">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onClose}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                size="sm"
                                icon={<Save className="w-4 h-4" />}
                                disabled={saving}
                                loading={saving}
                            >
                                {isEditMode
                                    ? t('common.update', 'Update')
                                    : t('common.save', 'Save')}
                            </Button>
                        </div>
                    </form>
                </FormProvider>
            </div>
        </div>,
        document.body
    )
}
