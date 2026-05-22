import { Calculator, FunctionSquare, Pencil, Plus, Layers } from 'lucide-react'
import React, { useCallback, useState } from 'react'

import {
    Button,
    DraggableTable,
    ListingHeader,
    SectionCard,
} from '@/components/ui'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import {
    FormulaTabBar,
    FORMULA_TABS,
    VariesOnPopover,
    AddFormulaPanel,
    AddGroupPanel,
    ChangeFormulaTemplatePanel,
    UploadFormulaPanel,
    AddFormulaChoiceModal,
} from '@/modules/config/components/Formula'
import {
    useFormulaListPage,
    parseVariesOn,
} from '@/modules/config/hooks/useFormulaListPage'
import { useConfigStore } from '@/modules/config/store/configStore'
import type { ICalculationFormula } from '@/modules/config/types'

// ============================================================================
// Constants
// ============================================================================

const GROUP_VARIANT = 'primary' as const

// ============================================================================
// FormulaList Page
// ============================================================================

export const FormulaList: React.FC = () => {
    const {
        activeTab,
        setActiveTab,
        enabledTabs,
        getTabDisabledReason,
        tabCounts,
        searchValue,
        handleSearchChange,
        filteredGroups,
        totalFormulas,
        hasAnyFormulas,
        handleGroupReorder,
        isDirty,
        isLoading,
        primaryActions,
        overflowActions,
        tableConfig,
        columns,
        t,
        handleVariesOnChange,
        handleSaveVariesOn,
        isSavingVariesOn,
        variesOnKeywordOptions,
        editFormulaId,
        isPanelOpen,
        isEditMode,
        existingFormula,
        handleEditFormula,
        handleCloseEdit,
        deleteFormulaTarget,
        isDeletingFormula,
        handleCloseDeleteConfirm,
        handleConfirmDelete,
        editabilityFilter,
        setEditabilityFilter,
        editabilityCounts,
        isUploadOpen,
        handleCloseUpload,
        isResetConfirmOpen,
        isResettingFormula,
        handleCloseResetConfirm,
        handleConfirmReset,
        isAddGroupOpen,
        handleCloseAddGroup,
        isGenerateTemplateOpen,
        handleOpenGenerateTemplate,
        handleCloseGenerateTemplate,
        apiParams,
        config,
    } = useFormulaListPage()

    const { selectedProduct } = useConfigStore()

    // Track if user has started editing (clicked Add Formula) in this session
    const [hasStarted, setHasStarted] = useState(false)

    // Choice modal state — shown in empty state when no formulas for selected filter
    const [isChoiceModalOpen, setIsChoiceModalOpen] = useState(false)

    // Header "Add Formula" button — directly opens the add form panel
    const handleAddFormula = useCallback(
        (id?: string) => {
            setHasStarted(true)
            handleEditFormula(id)
        },
        [handleEditFormula]
    )

    // Choice modal handlers — shown from empty state
    const handleChoiceStartFromScratch = useCallback(() => {
        setIsChoiceModalOpen(false)
        setHasStarted(true)
        handleEditFormula()
    }, [handleEditFormula])

    const handleChoiceSelectTemplate = useCallback(() => {
        setIsChoiceModalOpen(false)
        setHasStarted(true)
        handleOpenGenerateTemplate()
    }, [handleOpenGenerateTemplate])

    return (
        <div className="max-w-7xl mx-auto space-y-1 sm:space-y-2">
            <ListingHeader
                title={t('formula.title', 'Formulas')}
                subtitle={t(
                    'formula.subtitle',
                    'Manage calculation formulas and sequences'
                )}
                icon={Calculator}
                searchValue={searchValue}
                onSearchChange={handleSearchChange}
                searchPlaceholder={t(
                    'formula.searchPlaceholder',
                    'Search keyword or formula...'
                )}
                actions={
                    hasAnyFormulas || hasStarted
                        ? [
                              {
                                  key: 'add',
                                  label: t('formula.addFormula', 'Add Formula'),
                                  icon: <Plus className="w-4 h-4" />,
                                  onClick: () => handleAddFormula(),
                                  variant: 'primary',
                              },
                          ]
                        : []
                }
            />

            {/* Product level info bar */}
            {selectedProduct ? (
                <div className="flex items-center gap-4 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                            {t('config.formula.product', 'Product')}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {selectedProduct.productname ||
                                config.productname ||
                                '—'}
                        </span>
                    </div>
                    <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                            {t('config.formula.lob', 'LOB')}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {selectedProduct.lobcode || config.lob || '—'}
                        </span>
                    </div>
                    {selectedProduct.sublobcode || config.sublob ? (
                        <>
                            <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                    {t('config.formula.subLob', 'Sub LOB')}
                                </span>
                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    {selectedProduct.sublobcode ||
                                        config.sublob ||
                                        '—'}
                                </span>
                            </div>
                        </>
                    ) : null}
                    {config.calcstep ? (
                        <>
                            <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                    {t('config.formula.calcStep', 'Calc Step')}
                                </span>
                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                    {config.calcstep}
                                </span>
                            </div>
                        </>
                    ) : null}
                </div>
            ) : null}

            {/* Tab bar with actions — always visible */}
            {hasAnyFormulas || hasStarted ? (
                <>
                    <FormulaTabBar
                        activeTab={activeTab}
                        onTabChange={setActiveTab}
                        enabledTabs={enabledTabs}
                        getDisabledReason={getTabDisabledReason}
                        tabCounts={tabCounts}
                        primaryActions={primaryActions}
                        overflowActions={overflowActions}
                        isDirty={isDirty}
                        editabilityFilter={editabilityFilter}
                        onEditabilityFilterChange={setEditabilityFilter}
                        editabilityCounts={editabilityCounts}
                    />

                    {/* Info bar */}
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {
                                FORMULA_TABS.find((tab) => tab.id === activeTab)
                                    ?.label
                            }
                        </span>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            {totalFormulas}{' '}
                            {t('formula.formulasIn', 'formulas in')}{' '}
                            {filteredGroups.length}{' '}
                            {filteredGroups.length === 1
                                ? t('formula.group', 'group')
                                : t('formula.groups', 'groups')}
                        </p>
                    </div>
                </>
            ) : null}

            {/* Content */}
            {isLoading ? (
                <SectionLoader size="lg" padding="lg" />
            ) : !hasAnyFormulas && !hasStarted ? (
                /* Empty state — first time with no data */
                <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 py-20 sm:py-28">
                    <div className="flex flex-col items-center text-center">
                        {/* Concentric circles decoration */}
                        <div className="relative w-32 h-32 mb-6">
                            <div className="absolute inset-0 rounded-full border border-slate-100 dark:border-slate-700/50" />
                            <div className="absolute inset-3 rounded-full border border-slate-100 dark:border-slate-700/40" />
                            <div className="absolute inset-6 rounded-full border border-slate-150 dark:border-slate-700/30" />
                            <div className="absolute inset-9 rounded-full border border-slate-200 dark:border-slate-600/40" />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center shadow-sm">
                                    <Layers className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                                </div>
                            </div>
                        </div>

                        <h3 className="text-base font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            {t(
                                'formula.noFormulasYet',
                                'No formulas added yet'
                            )}
                        </h3>
                        <p className="text-sm text-slate-400 dark:text-slate-500 mb-6 max-w-xs">
                            {t(
                                'formula.noFormulasDesc',
                                'Start by adding your first formula to define calculation rules.'
                            )}
                        </p>

                        <Button
                            variant="primary"
                            size="md"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={() => setIsChoiceModalOpen(true)}
                            className="rounded-lg px-6 shadow-lg shadow-primary-500/20"
                        >
                            {t('formula.addFormula', 'Add Formula')}
                        </Button>
                    </div>
                </div>
            ) : filteredGroups.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 py-16 sm:py-20">
                    <div className="flex flex-col items-center text-center">
                        <div className="w-14 h-14 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center shadow-sm mb-4">
                            <Layers className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                        </div>
                        <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            {searchValue
                                ? t(
                                      'formula.noSearchResults',
                                      'No formulas match your search'
                                  )
                                : t(
                                      'formula.noFormulasForFilter',
                                      'No formulas found for this selection'
                                  )}
                        </h3>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mb-5 max-w-xs">
                            {searchValue
                                ? t(
                                      'formula.tryDifferentSearch',
                                      'Try a different search term or clear the filter.'
                                  )
                                : t(
                                      'formula.addFormulaForFilter',
                                      'Add a formula to get started with this configuration.'
                                  )}
                        </p>
                        {!searchValue ? (
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<Plus className="w-3.5 h-3.5" />}
                                onClick={() => setIsChoiceModalOpen(true)}
                                className="rounded-lg px-5"
                            >
                                {t('formula.addFormula', 'Add Formula')}
                            </Button>
                        ) : null}
                    </div>
                </div>
            ) : (
                <div className="space-y-1 sm:space-y-2">
                    {filteredGroups.map((group, groupIndex) => {
                        const hasGroup = group.groupname != null
                        const groupKey = hasGroup
                            ? String(group.groupname)
                            : `ungrouped-${groupIndex}`

                        // Parse varieson from group properties
                        const variesOnItems = parseVariesOn(
                            group.groupproperties?.varieson ?? []
                        )
                        const variesOnKeywords = variesOnItems
                            .map((v) => v.keyword)
                            .filter(Boolean)
                        const hasVariesOn = variesOnKeywords.length > 0

                        // Desktop = table, Mobile = cards (handled by DraggableTable via mobileConfig)
                        const tableContent = (
                            <DraggableTable<ICalculationFormula>
                                data={group.calculationformula}
                                onReorder={(reordered) =>
                                    handleGroupReorder(
                                        group.groupname,
                                        reordered
                                    )
                                }
                                columns={columns}
                                keyExtractor={(item) =>
                                    item.calculationformulaid
                                }
                                config={tableConfig}
                                stickyHeader
                                emptyMessage={t(
                                    'formula.noResults',
                                    'No formulas found'
                                )}
                                showTableHeader={false}
                                mobileConfig={{
                                    titleKey: 'formulakeyword',
                                    subtitleKey: 'formulasetup',
                                    actions: (item) =>
                                        item.iseditable !== false
                                            ? [
                                                  {
                                                      key: 'edit',
                                                      label: t(
                                                          'common.edit',
                                                          'Edit'
                                                      ),
                                                      icon: Pencil,
                                                      onClick: () =>
                                                          handleEditFormula(
                                                              item.calculationformulaid
                                                          ),
                                                  },
                                              ]
                                            : [],
                                }}
                            />
                        )

                        // Ungrouped with no varieson: plain container
                        if (!hasGroup && !hasVariesOn) {
                            return (
                                <div
                                    key={groupKey}
                                    className="rounded-xl border bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-700/60 shadow-sm p-2"
                                >
                                    {tableContent}
                                </div>
                            )
                        }

                        return (
                            <SectionCard
                                key={groupKey}
                                title={
                                    hasGroup
                                        ? `${t('config.formula.group', 'Group')} ${group.groupname}`
                                        : ''
                                }
                                subtitle={''}
                                icon={FunctionSquare}
                                variant={GROUP_VARIANT}
                                totalCount={group.calculationformula.length}
                                showCounter={false}
                                collapsible
                                size="sm"
                                showheaderAction={!hasVariesOn}
                                headerAction={
                                    <div
                                        className="flex items-center gap-1.5"
                                        role="presentation"
                                        onClick={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => e.stopPropagation()}
                                    >
                                        <VariesOnPopover
                                            items={variesOnItems}
                                            onChange={(items) =>
                                                handleVariesOnChange(
                                                    group.groupname,
                                                    items
                                                )
                                            }
                                            keywordOptions={
                                                variesOnKeywordOptions
                                            }
                                            onSave={() =>
                                                handleSaveVariesOn(
                                                    group.groupname,
                                                    variesOnItems
                                                )
                                            }
                                            isSaving={isSavingVariesOn}
                                        />
                                    </div>
                                }
                            >
                                {tableContent}
                            </SectionCard>
                        )
                    })}
                </div>
            )}

            {/* Add / Edit formula slide panel */}
            <AddFormulaPanel
                isOpen={isPanelOpen}
                onClose={handleCloseEdit}
                editFormulaId={editFormulaId}
                isEditMode={isEditMode}
                productId={Number(apiParams.productid)}
                apiParams={apiParams}
                activeTab={activeTab}
                existingFormula={existingFormula}
            />

            {/* Add Group slide panel */}
            <AddGroupPanel
                isOpen={isAddGroupOpen}
                onClose={handleCloseAddGroup}
                apiParams={apiParams}
                activeTab={activeTab}
            />

            {/* Change Formula Template slide panel */}
            <ChangeFormulaTemplatePanel
                isOpen={isGenerateTemplateOpen}
                onClose={handleCloseGenerateTemplate}
                apiParams={apiParams}
            />

            {/* Upload Formula slide panel */}
            <UploadFormulaPanel
                isOpen={isUploadOpen}
                onClose={handleCloseUpload}
                apiParams={apiParams}
                companycode={config.companycode}
                regcode={config.regcode}
            />

            {/* Delete confirmation modal */}
            <DeleteConfirmModal
                isOpen={!!deleteFormulaTarget}
                onClose={handleCloseDeleteConfirm}
                onConfirm={handleConfirmDelete}
                isDeleting={isDeletingFormula}
                title={t('config.formula.deleteFormula', 'Delete Formula')}
                message={t(
                    'config.formula.deleteConfirmMessage',
                    'Are you sure you want to delete this formula? This action cannot be undone.'
                )}
                details={
                    deleteFormulaTarget ? (
                        <code className="text-xs font-mono font-bold">
                            {deleteFormulaTarget.formulakeyword}
                        </code>
                    ) : null
                }
            />

            {/* Reset formula template confirmation modal */}
            <DeleteConfirmModal
                isOpen={isResetConfirmOpen}
                onClose={handleCloseResetConfirm}
                onConfirm={handleConfirmReset}
                isDeleting={isResettingFormula}
                title={t(
                    'config.formula.resetFormulaTemplate',
                    'Reset Formula Template'
                )}
                message={t(
                    'config.formula.resetConfirmMessage',
                    'Are you sure you want to reset the formula template? All current formulas will be removed and replaced with defaults. This action cannot be undone.'
                )}
            />

            {/* Add Formula choice modal */}
            <AddFormulaChoiceModal
                isOpen={isChoiceModalOpen}
                onClose={() => setIsChoiceModalOpen(false)}
                onStartFromScratch={handleChoiceStartFromScratch}
                onSelectFromTemplates={handleChoiceSelectTemplate}
            />
        </div>
    )
}
