import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { clsx } from 'clsx'
import { Settings2, ChevronDown, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/form-inputs/Select'
import type { SelectValue } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore, getSelectedConfig } from '@/store/authStore'
import { useFieldValueCodeOptions } from '../../../hooks/useKeywords'
import toast from '@/utils/toast'
import {
    getMappingKeywordGroupId,
    saveDynamicModuleForm,
} from '../../../services/keywordService'
import type { IRegcodePopoverProps } from '../../../types'

// ============================================================================
// RegcodePopover
// ============================================================================

export const RegcodePopover: React.FC<IRegcodePopoverProps> = ({
    apiFilter,
}) => {
    const { t } = useTranslation()
    const { selectedConfig, setSelectedConfig } = useAuthStore()
    const [isOpen, setIsOpen] = useState(false)
    const [selectedRegcode, setSelectedRegcode] = useState(() => {
        const { regcode } = getSelectedConfig()
        return regcode || apiFilter.companycode || ''
    })
    const [isApplying, setIsApplying] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    const { data: rawOptions = [], isLoading: isLoadingRegcodes } =
        useFieldValueCodeOptions('REGCODEApp', apiFilter)

    const regcodeOptions = useMemo(
        () =>
            rawOptions.map((opt) => ({
                value: String(opt.regcode ?? ''),
                label: String(opt.regname ?? ''),
            })),
        [rawOptions]
    )

    const currentRegcode = selectedConfig.regcode || apiFilter.companycode

    // Close on outside click / Escape
    useEffect(() => {
        if (!isOpen) return

        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement
            // Ignore clicks inside the popover or inside portaled Select dropdowns
            if (dropdownRef.current?.contains(target)) return
            if (target.closest?.('[role="listbox"]')) return
            setIsOpen(false)
        }

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        document.addEventListener('keydown', handleEscape)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [isOpen])

    const handleToggle = useCallback(() => {
        setIsOpen((prev) => !prev)
    }, [])

    const handleApply = useCallback(async () => {
        if (!selectedRegcode) return
        setIsApplying(true)
        try {
            const calcstep =
                apiFilter.prodtype === 'PRODUCT' ? 'NBQUOTE' : 'PROP'

            // Step 1: Get mapping keyword group IDs
            const keywordGroupIds = await getMappingKeywordGroupId({
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                riderid: apiFilter.riderid || null,
                prodtype: apiFilter.prodtype || 'PRODUCT',
                lob: apiFilter.lob || null,
                sublob: apiFilter.sublob || null,
                transactioncode: apiFilter.transactioncode,
                calcstep,
                companycode: apiFilter.companycode,
                param: {},
            })

            // Step 2: Save dynamic module form
            const param: Record<string, unknown> =
                keywordGroupIds.length > 0
                    ? { keywordgroupid: keywordGroupIds }
                    : {}

            await saveDynamicModuleForm({
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                riderid: apiFilter.riderid || null,
                prodtype: apiFilter.prodtype || 'PRODUCT',
                lob: apiFilter.lob || null,
                sublob: apiFilter.sublob || null,
                transactioncode: apiFilter.transactioncode,
                calcstep,
                companycode: apiFilter.companycode,
                filterdataquery: null,
                skipSave: false,
                param,
            })

            // Update global config
            setSelectedConfig({
                ...selectedConfig,
                regcode: selectedRegcode,
            })

            toast.success(
                t(
                    'config.newKeywordsV1.regcodeApplied',
                    `Dynamic fields applied for regcode: ${selectedRegcode}`
                )
            )
            setIsOpen(false)
        } catch {
            toast.error(
                t(
                    'config.newKeywordsV1.regcodeApplyFailed',
                    'Failed to apply dynamic fields. Please try again.'
                )
            )
        } finally {
            setIsApplying(false)
        }
    }, [selectedRegcode, apiFilter, selectedConfig, setSelectedConfig, t])

    const hasChanged = selectedRegcode !== currentRegcode

    const handleSelectChange = useCallback(
        (value: SelectValue | SelectValue[]) => {
            setSelectedRegcode(String(value))
        },
        []
    )

    return (
        <div ref={dropdownRef} className="relative">
            {/* Trigger button */}
            <Button
                variant="outline"
                size="sm"
                icon={<Settings2 className="w-4 h-4" />}
                onClick={handleToggle}
                aria-label={t(
                    'config.newKeywordsV1.addDynamicFields',
                    'Add Dynamic Fields'
                )}
            >
                <span className="hidden sm:inline">
                    {t(
                        'config.newKeywordsV1.addDynamicFields',
                        'Dynamic Fields'
                    )}
                </span>
                <ChevronDown
                    className={clsx(
                        'w-3.5 h-3.5 transition-transform duration-200',
                        isOpen && 'rotate-180'
                    )}
                />
            </Button>

            {/* Popover */}
            {isOpen ? (
                <div
                    className={clsx(
                        'absolute right-0 top-full mt-2 z-50',
                        'w-80 rounded-xl overflow-hidden',
                        'bg-white dark:bg-slate-800',
                        'border border-slate-200 dark:border-slate-700',
                        'shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50',
                        'animate-fade-in'
                    )}
                >
                    {/* Header */}
                    <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-700">
                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {t(
                                'config.newKeywordsV1.dynamicFieldsTitle',
                                'Dynamic Fields'
                            )}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {t(
                                'config.newKeywordsV1.dynamicFieldsDesc',
                                'Select a regcode to load dynamic field configurations.'
                            )}
                        </p>
                    </div>

                    {/* Body */}
                    <div className="p-4 space-y-3">
                        {/* Current regcode badge */}
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'config.newKeywordsV1.currentRegcode',
                                    'Current:'
                                )}
                            </span>
                            <Badge
                                variant="primary"
                                size="xs"
                                icon={<CheckCircle className="w-3 h-3" />}
                            >
                                {currentRegcode}
                            </Badge>
                        </div>

                        {/* Regcode select */}
                        <Select
                            label={t(
                                'config.newKeywordsV1.selectRegcode',
                                'Select Regcode'
                            )}
                            value={selectedRegcode}
                            onChange={handleSelectChange}
                            options={regcodeOptions}
                            placeholder={
                                isLoadingRegcodes
                                    ? t('common.loading', 'Loading...')
                                    : undefined
                            }
                            disabled={isLoadingRegcodes || isApplying}
                            size="sm"
                        />

                        {/* Apply button */}
                        <Button
                            variant="primary"
                            size="sm"
                            fullWidth
                            loading={isApplying}
                            disabled={
                                !selectedRegcode || isApplying || !hasChanged
                            }
                            onClick={handleApply}
                        >
                            {isApplying
                                ? t('common.applying', 'Applying...')
                                : t(
                                      'config.newKeywordsV1.applyDynamicFields',
                                      'Apply'
                                  )}
                        </Button>
                    </div>
                </div>
            ) : null}
        </div>
    )
}
