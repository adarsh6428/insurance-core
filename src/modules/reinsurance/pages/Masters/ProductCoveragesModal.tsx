import { useEffect, useState } from 'react'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { useLanguage } from '@/context/LanguageContext'
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { logger } from '@/utils/logger'
import type { RiProduct } from '@/types/reinsurance'
import { Loader2, Shield } from 'lucide-react'

interface Coverage {
    coverageCode: string
    coverageName: string
}

interface ProductCoveragesDrawerProps {
    isOpen: boolean
    product: RiProduct | null
    onClose: () => void
}

export const ProductCoveragesModal = ({
    isOpen,
    product,
    onClose,
}: ProductCoveragesDrawerProps) => {
    const { t } = useLanguage()
    const [coverages, setCoverages] = useState<Coverage[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [search, setSearch] = useState('')

    useEffect(() => {
        if (isOpen && product) {
            loadCoverages()
        } else {
            setCoverages([])
            setSearch('')
        }
    }, [isOpen, product])

    const loadCoverages = async () => {
        if (!product) return
        setIsLoading(true)
        try {
            const { companycode, regcode } = getSelectedConfig()
            const response = await apiClient.post(
                API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_PRODUCT_MAP,
                {
                    productid: Number(product.productid),
                    companycode,
                    regcode,
                    riderid: '0',
                    transactioncode: 'ISSU',
                    calcstep: 'NBQUOTE',
                    prodtype: 'PRODUCT',
                    lob: product.lobId || product.lob,
                    sublob: product.departmentId,
                }
            )
            if (response.data?.statusCode === 200 && response.data?.response) {
                const raw = Array.isArray(response.data.response)
                    ? response.data.response
                    : [response.data.response]
                const unique = new Map<string, Coverage>()
                raw.forEach(
                    (item: { coveragecode: string; coveragename?: string }) => {
                        if (
                            item.coveragecode &&
                            !unique.has(item.coveragecode)
                        ) {
                            unique.set(item.coveragecode, {
                                coverageCode: item.coveragecode,
                                coverageName:
                                    item.coveragename || item.coveragecode,
                            })
                        }
                    }
                )
                setCoverages(Array.from(unique.values()))
            } else {
                setCoverages([])
            }
        } catch (error) {
            logger.error('Failed to load product coverages:', error)
            setCoverages([])
        } finally {
            setIsLoading(false)
        }
    }

    // Filter and sort coverages in ascending order by coverage name (case-insensitive)
    const filtered = coverages
        .filter(
            (c) =>
                c.coverageName.toLowerCase().includes(search.toLowerCase()) ||
                c.coverageCode.toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) =>
            a.coverageName
                .toLowerCase()
                .localeCompare(b.coverageName.toLowerCase())
        )

    return (
        <InformationSidebar
            isOpen={isOpen}
            onClose={onClose}
            title={
                product
                    ? `${product.productname}`
                    : t('reinsurance.pages.products.coverages', 'Coverages')
            }
            subtitle={t('reinsurance.pages.products.coverages', 'Coverages')}
            badgeCount={coverages.length || undefined}
        >
            {isLoading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                    <span className="ml-2 text-sm text-slate-500">
                        Loading coverages...
                    </span>
                </div>
            ) : coverages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                    <Shield className="w-8 h-8 text-slate-400 mb-3" />
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        No coverages found
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        No coverages configured for this product
                    </p>
                </div>
            ) : (
                <div className="p-4 space-y-3">
                    {/* Search + count */}
                    <div className="flex items-center gap-3">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search coverages..."
                            className="flex-1 h-8 px-3 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-400 text-slate-900 dark:text-white placeholder-slate-400"
                        />
                        <span className="text-xs text-slate-400 shrink-0">
                            {filtered.length} / {coverages.length}
                        </span>
                    </div>

                    {/* Coverage list */}
                    <div className="space-y-1.5">
                        {filtered.map((coverage) => (
                            <div
                                key={coverage.coverageCode}
                                className="flex items-center gap-2.5 px-3 py-2.5 bg-white dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600/40 rounded-lg"
                            >
                                <div className="p-1 bg-violet-50 dark:bg-violet-900/30 rounded shrink-0">
                                    <Shield className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                                        {coverage.coverageName}
                                    </p>
                                    <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                        {coverage.coverageCode}
                                    </p>
                                </div>
                            </div>
                        ))}
                        {filtered.length === 0 && (
                            <p className="text-xs text-slate-400 text-center py-6">
                                No coverages match "{search}"
                            </p>
                        )}
                    </div>
                </div>
            )}
        </InformationSidebar>
    )
}
