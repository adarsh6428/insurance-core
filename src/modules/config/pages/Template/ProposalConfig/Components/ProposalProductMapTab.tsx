import { FileText, Search } from 'lucide-react'
import React from 'react'

import { Pagination } from '@/components/ui'
import { Select } from '@/components/ui/form-inputs/Select'
import { useTranslation } from '@/context/LanguageContext'
import type { IProductMapTableRow } from '../../../../types/Template/proposal.types'
import type { IProposalProductMapTabProps } from './types'

// ============ COMPONENT ============

export const ProposalProductMapTab: React.FC<IProposalProductMapTabProps> = ({
    paginatedData,
    isLoading,
    searchTerm,
    currentPage,
    onPageChange,
    totalCount,
    pageSize,
    proposalOptions,
    onProposalSelect,
    getSelectedProposal,
}) => {
    const { t } = useTranslation()

    return (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-2 px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    {t('config.template.proposal.productName', 'Product Name')}
                </span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    {t(
                        'config.template.proposal.proposalName',
                        'Proposal Name'
                    )}
                </span>
            </div>

            {/* Body */}
            {isLoading ? (
                <div className="py-16 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
                </div>
            ) : paginatedData.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                    {searchTerm ? (
                        <>
                            <Search className="w-8 h-8 mb-2 opacity-40" />
                            <p className="text-sm">
                                {t(
                                    'config.template.proposal.noResults',
                                    'No results found.'
                                )}
                            </p>
                        </>
                    ) : (
                        <>
                            <FileText className="w-8 h-8 mb-2 opacity-40" />
                            <p className="text-sm">
                                {t(
                                    'config.template.proposal.noRecords',
                                    'No records found.'
                                )}
                            </p>
                        </>
                    )}
                </div>
            ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {paginatedData.map((row) => (
                        <ProductMapRow
                            key={row.productid}
                            row={row}
                            proposalOptions={proposalOptions}
                            selectedValue={getSelectedProposal(row)}
                            onSelect={(value) =>
                                onProposalSelect(row.productid, value)
                            }
                        />
                    ))}
                </div>
            )}

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700">
                <Pagination
                    currentPage={currentPage}
                    pageSize={pageSize}
                    totalCount={totalCount}
                    onPageChange={onPageChange}
                />
            </div>
        </div>
    )
}

// ============ SUB-COMPONENTS ============

function ProductMapRow({
    row,
    proposalOptions,
    selectedValue,
    onSelect,
}: {
    row: IProductMapTableRow
    proposalOptions: { value: string; label: string }[]
    selectedValue: string
    onSelect: (value: string) => void
}) {
    return (
        <div className="grid grid-cols-2 items-center px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-150">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate pr-4">
                {row.productname}
            </span>
            <div>
                <Select
                    value={selectedValue}
                    onChange={(value) => onSelect(String(value))}
                    options={proposalOptions}
                    size="sm"
                    placeholder=""
                />
            </div>
        </div>
    )
}
