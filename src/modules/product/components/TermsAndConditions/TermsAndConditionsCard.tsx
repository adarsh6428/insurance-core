import { clsx } from 'clsx'
import { Plus, Sparkles } from 'lucide-react'
import { useState, useMemo, useCallback } from 'react'

import {
    Button,
    CheckboxList,
    SelectModal,
    SelectOption,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type {
    TermsCardProps,
    TermItem,
    TermType,
} from '@/types/TermsAndConditions.types'
import {
    SECTION_CONFIG,
    MODAL_TITLE_KEYS,
    EMPTY_MESSAGE_KEYS,
} from './constants'

// Extended props with sectionType and readOnly mode
interface ExtendedTermsCardProps extends TermsCardProps {
    sectionType?: TermType
    /** Read-only mode - disables add, edit, toggle actions */
    readOnly?: boolean
    /** Whether user can create new items (UW/HOUW/ADMIN only) */
    canCreate?: boolean
}

export const TermsAndConditionsCard = ({
    title,
    sectionType = 'CLAUSE',
    items,
    onChange,
    onAdd,
    readOnly = false,
    canCreate = true,
}: ExtendedTermsCardProps) => {
    const { t } = useTranslation()
    const [isModalOpen, setIsModalOpen] = useState(false)

    const config = SECTION_CONFIG[sectionType] || SECTION_CONFIG['CLAUSE']
    const Icon = config.icon

    // Memoize visibleItems so downstream useMemos have a stable reference
    const visibleItems = useMemo(
        () => items?.filter((item) => item?.isvisible) || [],
        [items]
    )
    const selectedCount = useMemo(
        () => visibleItems.filter((item) => item?.isdefaultselected).length,
        [visibleItems]
    )
    const totalCount = visibleItems.length

    // Convert items to CheckboxList format
    // Items are disabled if: readOnly mode OR user's role is not in editablebyroles
    const checkboxItems = useMemo(
        () =>
            visibleItems.map((item) => ({
                id: item?.termsconditionid || '',
                label: item?.description1 || '',
                checked: item?.isdefaultselected || false,
                disabled: readOnly || !item?.isEditable,
            })),
        [visibleItems, readOnly]
    )

    // Convert non-visible items to SelectModal options
    // Only show items that the user can edit (based on editablebyroles)
    const availableOptions = useMemo(() => {
        const hiddenItems = Array.isArray(items)
            ? items?.filter((item) => !item?.isvisible && item?.isEditable)
            : []

        return hiddenItems.map((item) => ({
            value: item?.termsconditionid || '',
            label: item?.description1 || item?.termcode || '',
            isvisible: false,
        }))
    }, [items])

    // Handle modal submit
    const handleModalSubmit = useCallback(
        (selectedOptions: SelectOption[]) => {
            selectedOptions.forEach((option) => {
                let selectedItem = items?.find(
                    (item) => item?.termsconditionid === option.value
                )
                if (!selectedItem) {
                    selectedItem = items?.find(
                        (item) => item?.termcode === option.value
                    )
                }

                if (selectedItem) {
                    onAdd({
                        ...selectedItem,
                        isdefaultselected: true,
                        isvisible: true,
                        isEditable: true,
                        termcategory: 'master',
                        termcode: selectedItem?.termcode,
                    })
                } else {
                    // Handle new item creation
                    onAdd({
                        termcode: option.value,
                        description1: option.label,
                        termcategory: 'new',
                        isdefaultselected: true,
                        isvisible: true,
                        isEditable: true,
                    } as TermItem)
                }
            })
        },
        [items, onAdd]
    )

    const getModalTitle = () => {
        const keys = MODAL_TITLE_KEYS[sectionType]
        if (!keys)
            return canCreate
                ? t('common.addOrChoose', 'Add or Choose')
                : t('common.choose', 'Choose')
        return canCreate
            ? t(keys.addKey, keys.addFallback)
            : t(keys.chooseKey, keys.chooseFallback)
    }

    const getButtonLabel = () => {
        return canCreate
            ? t('common.addOrChoose', 'Add / Choose')
            : t('common.choose', 'Choose')
    }

    const getEmptyMessage = () => {
        const keys = EMPTY_MESSAGE_KEYS[sectionType]
        return keys
            ? t(keys.key, keys.fallback)
            : t('common.noDataAvailable', 'No data available')
    }

    return (
        <>
            <div
                className={clsx(
                    'group relative overflow-hidden rounded-xl',
                    'bg-white dark:bg-slate-900/80',
                    'border border-slate-200/80 dark:border-slate-700/60',
                    'shadow-sm hover:shadow-md dark:shadow-black/10 dark:hover:shadow-black/20',
                    'transition-all duration-300 ease-out',
                    'backdrop-blur-sm'
                )}
            >
                {/* Premium gradient accent bar */}
                <div
                    className={clsx(
                        'absolute top-0 left-0 right-0 h-1',
                        'bg-gradient-to-r',
                        config.bar,
                        config.barDark,
                        'opacity-90 group-hover:opacity-100',
                        'transition-opacity duration-300'
                    )}
                />

                {/* Subtle corner glow effect */}
                <div
                    className={clsx(
                        'absolute -top-12 -right-12 w-24 h-24',
                        'bg-gradient-to-br opacity-10 group-hover:opacity-20',
                        config.bar,
                        'rounded-full blur-2xl',
                        'transition-opacity duration-500'
                    )}
                />

                {/* Header */}
                <div className="flex items-center justify-between relative z-10 px-5 pt-5 pb-4 border-b border-slate-100/80 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                        {/* Icon container with professional styling */}
                        <div
                            className={clsx(
                                'relative w-11 h-11 flex items-center justify-center rounded-xl',
                                'ring-1 shadow-sm',
                                config.lightBg,
                                config.iconRing,
                                'transition-all duration-300',
                                'group-hover:shadow-md group-hover:scale-105'
                            )}
                        >
                            <div
                                className={clsx(
                                    'absolute inset-0 rounded-xl bg-gradient-to-br',
                                    config.gradientFrom,
                                    config.gradientTo,
                                    'opacity-0 group-hover:opacity-10',
                                    'transition-opacity duration-300'
                                )}
                            />
                            <Icon
                                className={clsx(
                                    'w-5 h-5 relative z-10',
                                    config.iconColor
                                )}
                            />
                        </div>

                        {/* Title and counter */}
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight truncate">
                                    {title}
                                </h3>

                                {/* Counter badge */}
                                {totalCount > 0 && (
                                    <span
                                        className={clsx(
                                            'inline-flex items-center justify-center px-2.5 py-0.5 rounded-full',
                                            'text-xs font-medium tabular-nums',
                                            config.badge,
                                            'transition-all duration-200'
                                        )}
                                    >
                                        {selectedCount}/{totalCount}
                                    </span>
                                )}
                            </div>

                            {/* Subtitle showing status */}
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                {totalCount === 0
                                    ? t(
                                          'common.noDataAvailable',
                                          'No items available'
                                      )
                                    : `${selectedCount} ${t('common.of', 'of')} ${totalCount} ${t('common.selected', 'selected')}`}
                            </p>
                        </div>
                    </div>

                    {/* Add Button - hidden in readOnly mode or when no options available and can't create */}
                    {!readOnly &&
                        (availableOptions.length > 0 || canCreate) && (
                            <Button
                                variant="outline"
                                size="sm"
                                icon={<Plus className="w-3.5 h-3.5" />}
                                onClick={() => setIsModalOpen(true)}
                            >
                                {getButtonLabel()}
                            </Button>
                        )}
                </div>

                {/* Content */}
                <div className="relative z-10 p-5">
                    {totalCount === 0 ? (
                        /* Empty State */
                        <div
                            className={clsx(
                                'flex flex-col items-center justify-center py-12 px-6 text-center rounded-xl',
                                config.emptyBg,
                                'border border-dashed',
                                config.emptyBorder
                            )}
                        >
                            {/* Empty state icon */}
                            <div
                                className={clsx(
                                    'w-14 h-14 rounded-2xl flex items-center justify-center mb-4',
                                    'ring-1 shadow-sm',
                                    config.lightBg,
                                    config.iconRing,
                                    'transition-transform duration-300',
                                    'group-hover:scale-105'
                                )}
                            >
                                <Icon
                                    className={clsx(
                                        'w-7 h-7 opacity-60',
                                        config.emptyIconColor
                                    )}
                                />
                            </div>

                            {/* Empty message */}
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
                                {getEmptyMessage()}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                                {canCreate
                                    ? t(
                                          'common.addOrChooseFirst',
                                          'Add or choose your first item'
                                      )
                                    : t(
                                          'common.chooseFirst',
                                          'Choose your first item'
                                      )}
                            </p>

                            {/* Add action button - hidden in readOnly mode or when no options available and can't create */}
                            {!readOnly &&
                                (availableOptions.length > 0 || canCreate) && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        icon={<Plus className="w-4 h-4" />}
                                        onClick={() => setIsModalOpen(true)}
                                    >
                                        {getModalTitle()}
                                    </Button>
                                )}
                        </div>
                    ) : (
                        /* Checkbox List with items */
                        <div className="space-y-1">
                            <CheckboxList
                                items={checkboxItems}
                                onChange={onChange}
                                columns={2}
                                variant={config.variant}
                                size="md"
                                gap="md"
                            />
                        </div>
                    )}
                </div>

                {/* Footer with custom items indicator (if any) */}
                {totalCount > 0 &&
                    visibleItems.some(
                        (item) => item.termcategory === 'new'
                    ) && (
                        <div className="relative z-10 px-5 pb-4 pt-0">
                            <div
                                className={clsx(
                                    'flex items-center gap-2 px-3 py-2 rounded-lg',
                                    'bg-slate-50 dark:bg-slate-800/50',
                                    'border border-slate-100 dark:border-slate-700/50',
                                    'text-xs text-slate-500 dark:text-slate-400'
                                )}
                            >
                                <Sparkles className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                                <span>
                                    {t(
                                        'common.customItemsAdded',
                                        'Custom items have been added to this section'
                                    )}
                                </span>
                            </div>
                        </div>
                    )}
            </div>

            {/* Modal using reusable SelectModal */}
            <SelectModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleModalSubmit}
                title={getModalTitle()}
                subtitle={
                    canCreate
                        ? t(
                              'termsAndConditions.selectExistingOrCreate',
                              'Select existing or create new items'
                          )
                        : t(
                              'termsAndConditions.selectExisting',
                              'Select from available items'
                          )
                }
                options={availableOptions}
                creatable={canCreate}
                isMulti={true}
            />
        </>
    )
}
