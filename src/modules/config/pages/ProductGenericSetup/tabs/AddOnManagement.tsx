/**
 * AddOnManagement (Rider) Tab
 *
 * Data sources:
 * - productridermap: riderid, pt, ppt, evalsequence, iswop (waiver), useridermode (modal factors)
 * - productmaster (prodtype='RIDER'): productid → productname (RIDER NAME)
 *
 * Flow: fetch both APIs in parallel → build productid→name map → merge into rows
 */
import { useMemo } from 'react'
import { DraggableTable } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/form-inputs/Select'
import type { Column } from '@/components/ui/Table'
import { useTranslation } from '@/context/LanguageContext'
import { useAddOnManagement } from '@/modules/config/hooks/ProductGenericSetup/useAddOnManagement'
import type { ITabProps } from '@/modules/config/types/ProductGenericSetup/types'
import type { IRiderRow } from '@/modules/config/types/ProductGenericSetup/addOnManagement.types'
import { Pencil } from 'lucide-react'
import { CalcTypeMappingModal } from './CalcTypeMappingModal'
import { RiderMapSidebar } from './RiderMapSidebar'
import { WopConfigSidebar } from './WopConfigSidebar'
import { Switch } from '@/components/ui/form-inputs/Switch'

// ─── Component ─────────────────────────────────────────────────────────────────

export const AddOnManagementTab: React.FC<ITabProps> = ({ onSave }) => {
    const { t } = useTranslation()
    const {
        rows,
        loading,
        error,
        calcTypeModalRider,
        handleCalculationType,
        handleCalcTypeMappingSave,
        handleCloseCalcTypeModal,
        handleRowFieldChange,
        handleReorder,
        tableConfig,
        PT_PPT_OPTIONS,
        isRiderSidebarOpen,
        masterRiders,
        mappedRiderIds,
        isSavingRiders,
        handleOpenRiderSidebar,
        handleCloseRiderSidebar,
        handleSaveSelectedRiders,
        wopSidebarRider,
        wopProductOptions,
        isSavingWopConfig,
        handleOpenWopSidebar,
        handleCloseWopSidebar,
        handleWopConfigSave,
        isSavingChanges,
        handleSaveChanges,
        handleModalFactorsChange,
        // Calculation Type modal
        calcTypeMappings,
        isLoadingCalcTypes,
        isSavingCalcTypes,
    } = useAddOnManagement()

    // ── Columns ─────────────────────────────────────────────────────────────
    const columns = useMemo<Column<IRiderRow>[]>(
        () => [
            {
                key: 'riderName',
                header: t(
                    'config.products.addOnManagement.riderName',
                    'Rider Name'
                ),
                render: (item) => (
                    <span className="font-medium text-gray-900 dark:text-white">
                        {item.riderName}
                    </span>
                ),
            },
            {
                key: 'modalFactors',
                header: t(
                    'config.products.addOnManagement.modalFactors',
                    'Use Rider Modal Factor?'
                ),
                render: (item) => (
                    <Switch
                        checked={item.modalFactors === 'Yes'}
                        onChange={(val) =>
                            handleModalFactorsChange(item.id, val)
                        }
                        size="sm"
                    />
                ),
            },
            {
                key: 'pt',
                header: t('config.products.addOnManagement.pt', 'PT'),
                render: (item) => (
                    <Select
                        value={item.pt}
                        options={PT_PPT_OPTIONS}
                        onChange={(val) =>
                            handleRowFieldChange(item.id, 'pt', Number(val))
                        }
                        size="sm"
                    />
                ),
            },
            {
                key: 'ppt',
                header: t('config.products.addOnManagement.ppt', 'PPT'),
                render: (item) => (
                    <Select
                        value={item.ppt}
                        options={PT_PPT_OPTIONS}
                        onChange={(val) =>
                            handleRowFieldChange(item.id, 'ppt', Number(val))
                        }
                        size="sm"
                    />
                ),
            },
            {
                key: 'riderWaiver',
                header: t(
                    'config.products.addOnManagement.riderWaivers',
                    'Rider Waivers'
                ),
                render: (item) => {
                    const isWop =
                        item.sublob?.toUpperCase() === 'RIDER_LIFE_WOP'

                    if (isWop) {
                        const isCompleted =
                            !!item.wopproducts && item.wopproducts.length > 0
                        return (
                            <div className="flex items-center gap-2">
                                <span
                                    className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                                        isCompleted
                                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                    }`}
                                >
                                    {isCompleted
                                        ? t('common.completed', 'Completed')
                                        : t('common.pending', 'Pending')}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleOpenWopSidebar(item)}
                                    className="p-1 rounded-md text-primary-600 hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-900/20 transition-colors"
                                    title={t(
                                        'config.products.addOnManagement.editWopConfig',
                                        'Edit WOP Configuration'
                                    )}
                                >
                                    <Pencil className="w-4 h-4" />
                                </button>
                            </div>
                        )
                    }

                    return (
                        <span
                            className={
                                item.riderWaiver === 'Yes'
                                    ? 'inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                    : 'inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                            }
                        >
                            {item.riderWaiver}
                        </span>
                    )
                },
            },
            {
                key: 'calculationType' as const,
                header: t(
                    'config.products.addOnManagement.calculationType',
                    'Calculation Type'
                ),
                render: (item: IRiderRow) =>
                    item.lob?.toUpperCase() === 'HLTH' ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCalculationType(item)}
                        >
                            {t(
                                'config.products.addOnManagement.calculationType',
                                'Calculation Type'
                            )}
                        </Button>
                    ) : null,
            },
            // {
            //     key: 'applicableRiders',
            //     header: t(
            //         'config.products.addOnManagement.applicableRiders',
            //         'Applicable Riders'
            //     ),
            // },
            // {
            //     key: 'evalSequence',
            //     header: t(
            //         'config.products.addOnManagement.evalSequence',
            //         'evalSequence'
            //     ),
            //     render: (item) => (
            //         <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 text-sm font-semibold">
            //             {item.evalSequence}
            //         </span>
            //     ),
            // },
        ],
        [
            t,
            handleRowFieldChange,
            handleCalculationType,
            handleOpenWopSidebar,
            handleModalFactorsChange,
            PT_PPT_OPTIONS,
        ]
    )

    // ── Render ──────────────────────────────────────────────────────────────
    return (
        <div className="space-y-2">
            {error && (
                <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-2">
                    {error}
                </div>
            )}

            {/* Header with Map New Riders button */}
            <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-primary-700 dark:text-primary-300">
                    {t(
                        'config.products.addOnManagement.applicableRiders',
                        'Applicable Riders'
                    )}{' '}
                    ({rows.length})
                </h3>
                <Button
                    variant="primary"
                    size="sm"
                    onClick={handleOpenRiderSidebar}
                >
                    {t(
                        'config.products.addOnManagement.mapNewRiders',
                        'Map New Riders'
                    )}
                </Button>
            </div>

            <DraggableTable<IRiderRow>
                columns={columns}
                data={rows}
                keyExtractor={(item) => item.id}
                onReorder={handleReorder}
                config={tableConfig}
                loading={loading}
                emptyMessage={t(
                    'config.products.addOnManagement.emptyMessage',
                    'No riders configured for this product'
                )}
                mobileConfig={{
                    titleKey: 'riderName',
                    subtitleKey: 'pt',
                }}
            />

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                <Button
                    onClick={handleSaveChanges}
                    variant="primary"
                    className="w-full sm:w-auto order-1 sm:order-2"
                    size="sm"
                    disabled={isSavingChanges}
                    loading={isSavingChanges}
                >
                    {t(
                        'config.products.addOnManagement.saveConfiguration',
                        'Save Changes'
                    )}
                </Button>
            </div>

            <CalcTypeMappingModal
                isOpen={!!calcTypeModalRider}
                onClose={handleCloseCalcTypeModal}
                riderRow={calcTypeModalRider}
                onSave={handleCalcTypeMappingSave}
                mappings={calcTypeMappings}
                isLoading={isLoadingCalcTypes}
                isSaving={isSavingCalcTypes}
            />

            <RiderMapSidebar
                isOpen={isRiderSidebarOpen}
                onClose={handleCloseRiderSidebar}
                riders={masterRiders}
                mappedRiderIds={mappedRiderIds}
                isSaving={isSavingRiders}
                onSave={handleSaveSelectedRiders}
            />

            <WopConfigSidebar
                isOpen={!!wopSidebarRider}
                onClose={handleCloseWopSidebar}
                riderRow={wopSidebarRider}
                productOptions={wopProductOptions}
                isSaving={isSavingWopConfig}
                onSave={handleWopConfigSave}
            />
        </div>
    )
}
