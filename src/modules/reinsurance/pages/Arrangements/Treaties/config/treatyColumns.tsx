/**
 * Column definitions for treaties table
 */
import type { Treaty } from '@/types/reinsurance'
import type { TreatyTypeMaster } from '@/types/reinsurance/masters.types'
import type { TFunction } from '@/context/LanguageContext'
import type { Column } from '../../../shared'
import { TreatyNameCell, TreatyPeriodCell, TreatyTypeCell } from '../components'
import { TreatyCategoryCell } from '../components/cells/TreatyCategoryCell'
import { formatTreatyDate } from '../utils'
import { Calendar } from 'lucide-react'

export function getTreatyColumns(
    t: TFunction,
    treatyTypeMasters: TreatyTypeMaster[] = []
): Column<Treaty>[] {
    return [
        {
            key: 'treatyName',
            header: t('reinsurance.pages.treaties.treaty', 'Treaty'),
            sortable: true,
            render: (item) => <TreatyNameCell treaty={item} />,
        },
        {
            key: 'treatyType',
            header: t('reinsurance.common.type', 'Type'),
            render: (item) => (
                <TreatyTypeCell
                    treaty={item}
                    treatyTypeMasters={treatyTypeMasters}
                />
            ),
        },
        {
            key: 'treatyCategory',
            header: t('reinsurance.pages.treaties.category', 'Category'),
            render: (item) => <TreatyCategoryCell treaty={item} />,
        },
        {
            key: 'effectivePeriod',
            header: t(
                'reinsurance.tables.headers.effectivePeriod',
                'Effective Period'
            ),
            render: (item) => <TreatyPeriodCell treaty={item} />,
        },
        {
            key: 'uwPeriod',
            header: t(
                'reinsurance.tables.headers.uwPeriod',
                'Underwriting Period'
            ),
            render: (item) =>
                item.uwFrom ? (
                    <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500 shrink-0" />
                        <div className="text-sm">
                            <div className="text-gray-900 dark:text-white">
                                {formatTreatyDate(item.uwFrom)}
                            </div>
                            <div className="text-gray-500 dark:text-gray-400">
                                to{' '}
                                {item.uwTo ? formatTreatyDate(item.uwTo) : ''}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-sm text-gray-500">-</div>
                ),
        },
    ]
}
