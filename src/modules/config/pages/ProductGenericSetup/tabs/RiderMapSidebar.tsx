/**
 * RiderMapSidebar — SlidePanel listing available (unmapped) riders
 * with search, multi-select, and "Map Selected Riders" action.
 */
import { useState, useMemo, useEffect } from 'react'
import { clsx } from 'clsx'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { useTranslation } from '@/context/LanguageContext'
import type {
    ProductMasterRiderRecord,
    RiderMapSidebarProps,
} from '@/modules/config/types/ProductGenericSetup/addOnManagement.types'

export const RiderMapSidebar: React.FC<RiderMapSidebarProps> = ({
    isOpen,
    onClose,
    riders,
    mappedRiderIds,
    isSaving,
    onSave,
}) => {
    const { t } = useTranslation()
    const [search, setSearch] = useState('')
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

    // Initialize selection with already-mapped rider IDs when sidebar opens
    useEffect(() => {
        if (isOpen) {
            setSelectedIds(new Set(mappedRiderIds))
            setSearch('')
        }
    }, [isOpen, mappedRiderIds])

    const handleClose = () => {
        onClose()
    }

    // Filter riders by search
    const filteredRiders = useMemo(() => {
        if (!search.trim()) return riders
        const query = search.toLowerCase()
        return riders.filter((r) => r.productname.toLowerCase().includes(query))
    }, [riders, search])

    const toggleRider = (productid: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev)
            if (next.has(productid)) {
                next.delete(productid)
            } else {
                next.add(productid)
            }
            return next
        })
    }

    // Only send newly selected (not already mapped) rider IDs
    const newlySelectedIds = useMemo(
        () => Array.from(selectedIds).filter((id) => !mappedRiderIds.has(id)),
        [selectedIds, mappedRiderIds]
    )

    const handleSave = async () => {
        if (newlySelectedIds.length === 0) return
        await onSave(Array.from(selectedIds))
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={handleClose}
            title={t(
                'config.products.addOnManagement.availableRiders',
                'Available Riders'
            )}
            size="sm"
            position="right"
            footer={
                <div className="flex items-center justify-between w-full">
                    <span className="text-sm text-primary-600 font-medium">
                        {newlySelectedIds.length}{' '}
                        {t(
                            'config.products.addOnManagement.newSelected',
                            'new selected'
                        )}
                    </span>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSave}
                        loading={isSaving}
                        // disabled={newlySelectedIds.length === 0}
                    >
                        {t(
                            'config.products.addOnManagement.mapSelectedRiders',
                            'Map Selected Riders'
                        )}
                    </Button>
                </div>
            }
        >
            <div className="space-y-3 p-4">
                {/* Search */}
                <Input
                    placeholder={t('common.search', 'Search')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    size="sm"
                />

                {/* Rider list */}
                <div className="space-y-1">
                    {filteredRiders.length === 0 ? (
                        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                            {t(
                                'config.products.addOnManagement.noRidersAvailable',
                                'No riders available'
                            )}
                        </p>
                    ) : (
                        filteredRiders.map((rider) => {
                            const isSelected = selectedIds.has(rider.productid)
                            return (
                                <Button
                                    key={rider.productid}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => toggleRider(rider.productid)}
                                    className={clsx(
                                        'w-full justify-start! gap-3 px-3 py-2.5 h-auto text-left!',
                                        isSelected
                                            ? 'border-primary-300 bg-primary-50 dark:border-primary-600 dark:bg-primary-900/20'
                                            : 'border-gray-200 bg-white hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-750'
                                    )}
                                >
                                    <div
                                        className={clsx(
                                            'flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
                                            isSelected
                                                ? 'bg-primary-500 border-primary-500 text-white'
                                                : 'border-gray-300 dark:border-gray-600'
                                        )}
                                    >
                                        {isSelected && (
                                            <svg
                                                className="w-3 h-3"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                                strokeWidth={3}
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M5 13l4 4L19 7"
                                                />
                                            </svg>
                                        )}
                                    </div>
                                    <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                        {rider.productname}
                                    </span>
                                </Button>

                                // <Checkbox
                                //     key={rider.productid}
                                //     label={rider.productname}
                                //     checked={selectedIds.has(rider.productid)}
                                //     onChange={() => toggleRider(rider.productid)}
                                //     size="sm"
                                // />
                            )
                        })
                    )}
                </div>
            </div>
        </SlidePanel>
    )
}
