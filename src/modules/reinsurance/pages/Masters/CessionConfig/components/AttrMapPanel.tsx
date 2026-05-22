/**
 * AttrMapPanel
 * Embedded grid for managing RI Cession Group Attribute Mappings
 * Shows inside the AddCessionPage after the cession group is saved (has an ID)
 */
import { useMemo } from 'react'
import { Database, MessageCircle, Plus, Pencil, Trash2 } from 'lucide-react'

import { Button, IconButton } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import type { Column } from '../../../shared'
import { RiDataTable } from '../../../shared'
import { useAttrMap } from '../hooks/useAttrMap'
import type { IRICessionGroupAttrMap } from '../types'
import { AGGREGATION_OPTIONS } from '../types'
import { AttrMapFormModal } from './AttrMapFormModal'
import { AttrMapDeleteModal } from './AttrMapDeleteModal'

interface AttrMapPanelProps {
    ricessiongroupid: number | null
    transactionCodeOptions: { value: string; label: string }[]
    productOptions: { value: string; label: string }[]
}

function SourceTypeBadge({ sourcetype }: { sourcetype: string }) {
    const config =
        sourcetype === 'POLICYLEVEL'
            ? {
                  label: 'Policy Level',
                  cls: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
              }
            : sourcetype === 'COVERLEVEL'
              ? {
                    label: 'Cover Level',
                    cls: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
                }
              : sourcetype === 'CONSTANT'
                ? {
                      label: 'Constant',
                      cls: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
                  }
                : {
                      label: sourcetype,
                      cls: 'bg-gray-100 dark:bg-gray-900/30 text-gray-700 dark:text-gray-300',
                  }
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full whitespace-nowrap ${config.cls}`}
        >
            {config.label}
        </span>
    )
}

function AttributeTypeBadge({ type }: { type: string }) {
    const isSI = type === 'SI'
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full ${
                isSI
                    ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300'
                    : 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300'
            }`}
        >
            {isSI ? 'SI' : 'Premium'}
        </span>
    )
}

export function AttrMapPanel({
    ricessiongroupid,
    transactionCodeOptions,
    productOptions,
}: AttrMapPanelProps) {
    const { t } = useTranslation()

    const {
        attrMaps,
        isLoading,
        isFormOpen,
        editingItem,
        isSaving,
        handleAdd,
        handleEdit,
        handleFormClose,
        handleSave,
        deleteTarget,
        isDeleteConfirmOpen,
        isDeleting,
        handleDeleteRequest,
        handleDeleteCancel,
        handleDeleteConfirm,
    } = useAttrMap(ricessiongroupid)

    const columns: Column<IRICessionGroupAttrMap>[] = useMemo(
        () => [
            {
                key: 'productid',
                header: t('reinsurance.attrMap.product', 'Product'),
                width: '150px',
                render: (item) => {
                    if (item.productid == null) {
                        return (
                            <span className="text-xs text-gray-400">All</span>
                        )
                    }
                    const prod = productOptions.find(
                        (o) => o.value === String(item.productid)
                    )
                    return (
                        <div className="flex flex-col">
                            <span className="text-xs text-gray-700 dark:text-gray-300">
                                {prod ? prod.label : String(item.productid)}
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">
                                ID: {item.productid}
                            </span>
                        </div>
                    )
                },
            },
            {
                key: 'attributetype',
                header: t('reinsurance.attrMap.type', 'Type'),
                width: '80px',
                render: (item) => (
                    <AttributeTypeBadge type={item.attributetype} />
                ),
            },
            {
                key: 'sourcetype',
                header: t('reinsurance.attrMap.source', 'Source'),
                width: '140px',
                render: (item) => (
                    <SourceTypeBadge sourcetype={item.sourcetype} />
                ),
            },
            {
                key: 'attributekey',
                header: t('reinsurance.attrMap.key', 'Key / Value'),
                width: '160px',
                render: (item) => {
                    if (item.sourcetype === 'CONSTANT') {
                        return (
                            <span className="font-mono text-sm text-gray-900 dark:text-white">
                                {item.constantvalue?.toLocaleString() ??
                                    '\u2014'}
                            </span>
                        )
                    }
                    if (item.attributekey) {
                        return (
                            <span className="font-mono text-sm text-gray-900 dark:text-white">
                                {item.attributekey}
                            </span>
                        )
                    }
                    return (
                        <span className="text-xs text-gray-400">
                            {'\u2014'}
                        </span>
                    )
                },
            },
            {
                key: 'aggregationoperation',
                header: t('reinsurance.attrMap.aggregation', 'Agg.'),
                width: '120px',
                render: (item) => {
                    if (!item.aggregationoperation) {
                        return (
                            <span className="text-xs text-gray-400">
                                {'\u2014'}
                            </span>
                        )
                    }
                    const aggLabel =
                        AGGREGATION_OPTIONS.find(
                            (o) => o.value === item.aggregationoperation
                        )?.label ?? item.aggregationoperation
                    return (
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                            {aggLabel}
                        </span>
                    )
                },
            },
            {
                key: 'transactioncode',
                header: t(
                    'reinsurance.attrMap.transactionCode',
                    'Transaction Code'
                ),
                width: '150px',
                render: (item) =>
                    item.transactioncode ? (
                        <span className="text-xs font-mono text-gray-700 dark:text-gray-300">
                            {item.transactioncode}
                        </span>
                    ) : (
                        <span className="text-xs text-gray-400">
                            All (default)
                        </span>
                    ),
            },
            {
                key: 'actions',
                header: '',
                width: '80px',
                render: (item) => (
                    <div className="flex items-center gap-1">
                        {item.remarks && (
                            <span title={item.remarks}>
                                <IconButton
                                    icon={<MessageCircle />}
                                    variant="ghost"
                                    size="sm"
                                    className="text-gray-400 hover:bg-gray-50! dark:hover:bg-gray-900/20! cursor-default"
                                    aria-label={item.remarks}
                                />
                            </span>
                        )}
                        <IconButton
                            icon={<Pencil />}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(item)}
                            className="text-blue-600 dark:text-blue-400 hover:bg-blue-50! dark:hover:bg-blue-900/20!"
                            aria-label={t('common.edit', 'Edit')}
                        />
                        <IconButton
                            icon={<Trash2 />}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteRequest(item)}
                            className="text-red-600 dark:text-red-400 hover:bg-red-50! dark:hover:bg-red-900/20!"
                            aria-label={t('common.delete', 'Delete')}
                        />
                    </div>
                ),
            },
        ],
        [t, handleEdit, handleDeleteRequest, productOptions]
    )

    if (!ricessiongroupid || ricessiongroupid <= 0) {
        return (
            <div className="border border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-8 text-center">
                <Database className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t(
                        'reinsurance.attrMap.saveFirst',
                        'Save the cession group first to configure SI & Premium attribute mappings.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="border border-slate-200 dark:border-slate-700 rounded-xl">
            {/* Section Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                    <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                            {t(
                                'reinsurance.attrMap.sectionTitle',
                                'SI & Premium Attribute Mappings'
                            )}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {t(
                                'reinsurance.attrMap.sectionSubtitle',
                                'Configure how Sum Insured and Premium are resolved for cession calculation'
                            )}
                        </p>
                    </div>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    icon={<Plus className="w-4 h-4" />}
                    onClick={handleAdd}
                >
                    {t('reinsurance.attrMap.addButton', 'Add Mapping')}
                </Button>
            </div>

            {/* Table */}
            <div className="p-4">
                <RiDataTable
                    data={attrMaps}
                    columns={columns}
                    isLoading={isLoading}
                    page={1}
                    pageSize={100}
                    total={attrMaps.length}
                    onPageChange={() => {}}
                    onPageSizeChange={() => {}}
                    emptyMessage={t(
                        'reinsurance.attrMap.noData',
                        'No attribute mappings configured. Click "Add Mapping" to define SI and Premium resolution.'
                    )}
                    compact
                />
            </div>

            {/* Add/Edit Modal */}
            <AttrMapFormModal
                isOpen={isFormOpen}
                isSaving={isSaving}
                ricessiongroupid={ricessiongroupid}
                editingItem={editingItem}
                transactionCodeOptions={transactionCodeOptions}
                productOptions={productOptions}
                onSave={handleSave}
                onClose={handleFormClose}
            />

            {/* Delete Confirm Modal */}
            <AttrMapDeleteModal
                isOpen={isDeleteConfirmOpen}
                isDeleting={isDeleting}
                item={deleteTarget}
                onConfirm={handleDeleteConfirm}
                onCancel={handleDeleteCancel}
            />
        </div>
    )
}
