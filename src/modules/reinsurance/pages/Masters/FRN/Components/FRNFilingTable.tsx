/**
 * FRN Filing Table Component
 * Expanded panel showing FRN records for a selected reinsurer
 */
import { FileText, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import type { IFRNMaster } from '../types'

interface FRNFilingTableProps {
    frnName: string
    filings: IFRNMaster[]
    isLoading: boolean
    onAddFiling: () => void
    onEditFiling: (filing: IFRNMaster) => void
    onDeleteFiling: (filing: IFRNMaster) => void
}

export const FRNFilingTable = ({
    frnName,
    filings,
    isLoading,
    onAddFiling,
    onEditFiling,
    onDeleteFiling,
}: FRNFilingTableProps) => {
    const { t } = useTranslation()

    return (
        <div className="bg-gray-50 dark:bg-slate-900/50 border-t border-gray-200 dark:border-slate-700 px-3 py-3">
            <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-primary-500" />
                    {t(
                        'reinsurance.pages.frn.filingsFor',
                        'Filing References for {{name}}',
                        { name: frnName }
                    )}
                </h3>
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onAddFiling()
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    {t('reinsurance.pages.frn.addFiling', 'Add Filing')}
                </button>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                    <span className="ml-2 text-xs text-gray-500">
                        {t(
                            'reinsurance.pages.frn.loadingFilings',
                            'Loading filings...'
                        )}
                    </span>
                </div>
            ) : filings.length === 0 ? (
                <div className="text-center py-4">
                    <FileText className="w-6 h-6 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t(
                            'reinsurance.pages.frn.noFilings',
                            'No filing references found'
                        )}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {t(
                            'reinsurance.pages.frn.clickAddFiling',
                            'Click "Add Filing" to create a filing reference'
                        )}
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="text-xs text-gray-500 dark:text-gray-400 uppercase">
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.pages.frn.filingRefNo',
                                        'Filing Reference No'
                                    )}
                                </th>
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.pages.frn.validFrom',
                                        'Valid From'
                                    )}
                                </th>
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.pages.frn.validTo',
                                        'Valid To'
                                    )}
                                </th>
                                <th className="text-right py-1.5 px-2 font-medium">
                                    {t('reinsurance.common.actions', 'Actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                            {filings.map((filing) => (
                                <tr
                                    key={filing.frnmasterid}
                                    className="hover:bg-white dark:hover:bg-slate-800/50"
                                >
                                    <td className="py-1.5 px-2">
                                        <span className="font-semibold text-gray-900 dark:text-white">
                                            {filing.frnnumber}
                                        </span>
                                    </td>
                                    <td className="py-1.5 px-2 text-gray-700 dark:text-gray-300">
                                        {filing.validfrom?.split('T')[0] ||
                                            filing.validfrom}
                                    </td>
                                    <td className="py-1.5 px-2">
                                        {filing.validto ? (
                                            <span className="text-gray-700 dark:text-gray-300">
                                                {filing.validto.split('T')[0] ||
                                                    filing.validto}
                                            </span>
                                        ) : (
                                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                                {t('common.active', 'Active')}
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-1.5 px-2">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onEditFiling(filing)
                                                }}
                                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                                                title={t('common.edit', 'Edit')}
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onDeleteFiling(filing)
                                                }}
                                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded transition-colors"
                                                title={t(
                                                    'common.delete',
                                                    'Delete'
                                                )}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
