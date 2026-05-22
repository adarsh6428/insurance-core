import type { RatingMasterItem } from '@/services/reinsurance/mockService'
import { Loader2, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface RatingsTableProps {
    agencyName: string
    ratings: RatingMasterItem[]
    isLoading: boolean
    onAddRating: () => void
    onEditRating: (rating: RatingMasterItem) => void
    onDeleteRating: (rating: RatingMasterItem) => void
}

export const RatingsTable = ({
    agencyName,
    ratings,
    isLoading,
    onAddRating,
    onEditRating,
    onDeleteRating,
}: RatingsTableProps) => {
    const { t } = useTranslation()

    return (
        <div className="bg-gray-50 dark:bg-slate-900/50 border-t border-gray-200 dark:border-slate-700 px-3 py-3">
            <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <Star className="w-3.5 h-3.5 text-primary-500" />
                    {t(
                        'reinsurance.pages.ratingAgencies.ratingCodesFor',
                        'Rating Codes for {{agency}}',
                        { agency: agencyName }
                    )}
                </h3>
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onAddRating()
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    {t(
                        'reinsurance.pages.ratingAgencies.addRating',
                        'Add Rating'
                    )}
                </button>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                    <span className="ml-2 text-xs text-gray-500">
                        {t(
                            'reinsurance.pages.ratingAgencies.loadingRatings',
                            'Loading ratings...'
                        )}
                    </span>
                </div>
            ) : ratings.length === 0 ? (
                <div className="text-center py-4">
                    <Star className="w-6 h-6 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t(
                            'reinsurance.pages.ratingAgencies.noRatings',
                            'No ratings defined for this agency'
                        )}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {t(
                            'reinsurance.pages.ratingAgencies.clickAddRating',
                            'Click "Add Rating" to create rating codes'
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
                                        'reinsurance.tables.headers.rank',
                                        'Rank'
                                    )}
                                </th>
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t('reinsurance.common.code', 'Code')}
                                </th>
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.common.description',
                                        'Description'
                                    )}
                                </th>
                                <th className="text-left py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.tables.headers.category',
                                        'Category'
                                    )}
                                </th>
                                <th className="text-center py-1.5 px-2 font-medium">
                                    {t(
                                        'reinsurance.tables.headers.cbrEligible',
                                        'CBR Eligible'
                                    )}
                                </th>
                                <th className="text-right py-1.5 px-2 font-medium">
                                    {t('reinsurance.common.actions', 'Actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                            {ratings
                                .sort((a, b) => a.ratingRank - b.ratingRank)
                                .map((rating) => (
                                    <tr
                                        key={rating.id}
                                        className="hover:bg-white dark:hover:bg-slate-800/50"
                                    >
                                        <td className="py-1.5 px-2">
                                            <span className="text-gray-500 dark:text-gray-400">
                                                #{rating.ratingRank}
                                            </span>
                                        </td>
                                        <td className="py-1.5 px-2">
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {rating.ratingCode}
                                            </span>
                                        </td>
                                        <td className="py-2 px-2 text-gray-700 dark:text-gray-300">
                                            {rating.ratingDescription}
                                        </td>
                                        <td className="py-2 px-2 text-gray-500 dark:text-gray-400">
                                            {rating.ratingCategory ===
                                            'investmentgrade'
                                                ? 'Investment Grade'
                                                : rating.ratingCategory ===
                                                    'speculativegrade'
                                                  ? 'Speculative Grade'
                                                  : rating.ratingCategory ||
                                                    '-'}
                                        </td>
                                        <td className="py-2 px-2 text-center">
                                            {rating.isCbrEligible ? (
                                                <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 rounded">
                                                    {t('common.yes', 'Yes')}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 rounded">
                                                    {t('common.no', 'No')}
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-1.5 px-2">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        onEditRating(rating)
                                                    }}
                                                    className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                                                    title="Edit"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        onDeleteRating(rating)
                                                    }}
                                                    className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded transition-colors"
                                                    title="Delete"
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
