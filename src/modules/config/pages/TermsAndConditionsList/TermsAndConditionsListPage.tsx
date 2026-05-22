/**
 * Terms & Conditions List Page
 * Flat view with radio toggle: All T&C | LOB | Product
 */

import { useMemo } from 'react'
import { Plus, FileText, RefreshCw } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader, Tabs } from '@/components/ui'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { DeleteConfirmModal as SharedDeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { TermsAndConditionsEditor } from '../../components/TermsAndConditionsEditor'
import { useTermsAndConditionsList } from './hooks/useTermsAndConditionsList'
import { VIEW_OPTIONS } from './constants'
import type { TermListView } from './types'
import {
    AllTnCContent,
    LobStepContent,
    ProductStepContent,
    TermDetailModal,
} from './Components'

export function TermsAndConditionsListPage() {
    const { t } = useTranslation()

    const {
        activeStep,
        setActiveStep,
        searchText,
        setSearchText,
        editorOpen,
        setEditorOpen,
        editItem,
        defaultTermType,
        deleteItem,
        setDeleteItem,
        viewItem,
        setViewItem,
        items,
        isLoading,
        deleteMutation,
        handleAdd,
        handleEdit,
        handleView,
        handleDelete,
        handleConfirmDelete,
        handleEditorSave,
        refetch,
        viewCounts,
    } = useTermsAndConditionsList()

    // Header config
    const headerActions: ListingAction[] = useMemo(
        () => [
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: <RefreshCw className="w-4 h-4" />,
                onClick: () => refetch(),
                variant: 'outline',
            },
            {
                key: 'add',
                label: t('config.termsConditions.addNew', 'Add New'),
                icon: <Plus className="w-4 h-4" />,
                onClick: () => handleAdd(),
                variant: 'primary',
            },
        ],
        [t, refetch, handleAdd]
    )

    return (
        <div className="space-y-5">
            <ListingHeader
                title={t('config.termsConditions.title', 'Terms & Conditions')}
                subtitle={t(
                    'config.termsConditions.subtitle',
                    'Manage clauses, exclusions, and warranties for your products'
                )}
                icon={FileText}
                actions={headerActions}
                searchValue={searchText}
                onSearchChange={setSearchText}
                searchPlaceholder={t(
                    'config.termsConditions.searchPlaceholder',
                    'Search by code, description, coverage...'
                )}
            />

            {/* View Switcher — Pill tabs with counts */}
            <Tabs
                variant="pills"
                size="sm"
                activeTab={activeStep}
                onChange={(tabId) => setActiveStep(tabId as TermListView)}
                tabs={VIEW_OPTIONS.map((opt) => ({
                    id: opt.value,
                    label: t(opt.labelKey, opt.fallback),
                    badge: viewCounts[opt.value],
                }))}
            />

            {isLoading ? (
                <SectionLoader />
            ) : (
                <>
                    {activeStep === 'all' && (
                        <AllTnCContent
                            items={items}
                            searchText={searchText}
                            onView={handleView}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                            onAdd={handleAdd}
                        />
                    )}

                    {activeStep === 'lob' && (
                        <LobStepContent
                            items={items}
                            searchText={searchText}
                            onView={handleView}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                            onAdd={handleAdd}
                        />
                    )}

                    {activeStep === 'product' && (
                        <ProductStepContent
                            items={items}
                            searchText={searchText}
                            onView={handleView}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                            onAdd={handleAdd}
                        />
                    )}
                </>
            )}

            {/* Editor Modal */}
            <TermsAndConditionsEditor
                isOpen={editorOpen}
                onClose={() => setEditorOpen(false)}
                onSave={handleEditorSave}
                editItem={editItem}
                defaultTermType={defaultTermType}
            />

            {/* View Detail */}
            <TermDetailModal
                item={viewItem}
                isOpen={!!viewItem}
                onClose={() => setViewItem(null)}
                onEdit={() => {
                    if (viewItem) {
                        setViewItem(null)
                        handleEdit(viewItem)
                    }
                }}
            />

            {/* Delete Confirmation */}
            <SharedDeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleConfirmDelete}
                isDeleting={deleteMutation.isPending}
                title={t(
                    'config.termsConditions.deleteTitle',
                    'Delete Term & Condition'
                )}
                message={t(
                    'config.termsConditions.deleteConfirm',
                    `Are you sure you want to delete "${deleteItem?.termcode}"? This action cannot be undone.`
                )}
                details={
                    deleteItem ? (
                        <span className="text-sm font-medium text-rose-700 dark:text-rose-300">
                            {deleteItem.termcode}
                        </span>
                    ) : null
                }
            />
        </div>
    )
}
