import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Layers, PercentSquare } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { PATHS } from '@/routes/paths'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useUWRatesTree } from '../../../hooks/UW/useUWRatesTree'
import type { IActiveSelection } from '../../../types/UW/uwRates.types'
import { LobAccordion } from './components/LobAccordion'

export function UWRates() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { lobTree, isLoading } = useUWRatesTree()
    const { selectedConfig, setSelectedConfig } = useAuthStore()

    const [activeSelection, setActiveSelection] = useState<IActiveSelection>({
        lob: null,
        sublob: null,
        productid: null,
    })
    const [expandedLobs, setExpandedLobs] = useState<Set<string>>(new Set())
    const [expandedSubLobs, setExpandedSubLobs] = useState<Set<string>>(
        new Set()
    )

    // Toggle lob expansion. Collapsing a lob also collapses all its sub-lobs.
    const toggleLob = useCallback((lobValue: string) => {
        setExpandedLobs((prev) => {
            const next = new Set(prev)
            if (next.has(lobValue)) {
                next.delete(lobValue)
                setExpandedSubLobs((prevSub) => {
                    const nextSub = new Set(prevSub)
                    for (const key of prevSub) {
                        if (key.startsWith(`${lobValue}:`)) nextSub.delete(key)
                    }
                    return nextSub
                })
            } else {
                next.add(lobValue)
            }
            return next
        })
    }, [])

    // Toggle sub-lob expansion
    const toggleSubLob = useCallback((key: string) => {
        setExpandedSubLobs((prev) => {
            const next = new Set(prev)
            if (next.has(key)) next.delete(key)
            else next.add(key)
            return next
        })
    }, [])

    // Handle view item click from any level (LOB, Sub-LOB, Product)
    const handleViewItem = useCallback(
        (
            lob: string,
            sublob: string | null,
            productid: number | null,
            productname: string | null,
            transactioncode: string | null,
            calcstep: string | null
        ) => {
            setActiveSelection({ lob, sublob, productid })
            setSelectedConfig({
                ...selectedConfig,
                lob,
                sublob,
                productid,
                productname,
                transactioncode: transactioncode || 'ISSU',
                calcstep: calcstep || 'NBQUOTE',
            })
            navigate(PATHS.CONFIG.UW_RATE_TABLE)
        },
        [selectedConfig, setSelectedConfig, navigate]
    )

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center">
                    <PercentSquare className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                    <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {t('config.nav.uwRates', 'UW Rates')}
                    </h1>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t(
                            'config.uw.ratesDescription',
                            'LOB, Sub-LOB & Product hierarchy'
                        )}
                    </p>
                </div>
            </div>

            {/* Tree */}
            {isLoading ? (
                <SectionLoader />
            ) : lobTree?.length === 0 ? (
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-slate-700 flex items-center justify-center mx-auto mb-3">
                        <Layers className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {t('config.uw.noData', 'No LOB data available')}
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {lobTree?.map((lob) => (
                        <LobAccordion
                            key={lob?.lobValue}
                            lob={lob}
                            isExpanded={expandedLobs.has(lob?.lobValue)}
                            expandedSubLobs={expandedSubLobs}
                            activeSelection={activeSelection}
                            onToggleLob={toggleLob}
                            onToggleSubLob={toggleSubLob}
                            onViewItem={handleViewItem}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
