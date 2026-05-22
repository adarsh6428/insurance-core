/**
 * ViewCoveragesModal - Display product coverages from product configuration
 * Shows coverages mapped to product using GetProductCoverageMap API
 */
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Eye, Shield, X, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { SectionLoader } from '@/components/ui'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type { RiProduct } from '@/types/reinsurance'

// ============================================================================
// Types
// ============================================================================

interface ProductCoverage {
    coveragecode: string
    coveragename: string
    coveragegroup?: string
    coveragegroupname?: string
}

interface ViewCoveragesModalProps {
    isOpen: boolean
    product: RiProduct | null
    onClose: () => void
}

// ============================================================================
// Main Component
// ============================================================================

export function ViewCoveragesModal({
    isOpen,
    product,
    onClose,
}: ViewCoveragesModalProps) {
    const { t } = useTranslation()
    const [coverages, setCoverages] = useState<ProductCoverage[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [searchTerm, setSearchTerm] = useState('')

    // Load data when modal opens
    const loadData = useCallback(async () => {
        if (!product?.productid) return

        setIsLoading(true)
        setError(null)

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
                const data = Array.isArray(response.data.response)
                    ? response.data.response
                    : [response.data.response]
                setCoverages(data)
            } else {
                setError('Failed to load coverages')
            }
        } catch (err) {
            console.error('Failed to load coverages:', err)
            setError('An error occurred while loading data')
        } finally {
            setIsLoading(false)
        }
    }, [product?.productid, product?.lobId, product?.lob])

    useEffect(() => {
        if (isOpen && product) {
            loadData()
            setSearchTerm('')
        }
    }, [isOpen, product, loadData])

    // Filter coverages by search term
    const filteredCoverages = coverages.filter(
        (coverage) =>
            coverage.coveragename
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase()) ||
            coverage.coveragecode
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase())
    )

    if (!product) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex flex-col gap-1">
                    <span>
                        {t(
                            'reinsurance.pages.products.viewCoverages',
                            'Product Coverages'
                        )}
                    </span>
                    <div className="text-sm font-normal text-slate-700 dark:text-slate-300">
                        {product.productname}{' '}
                        <span className="font-mono font-medium text-slate-600 dark:text-slate-400">
                            ({product.productid})
                        </span>
                    </div>
                </div>
            }
            icon={<Eye className="w-5 h-5" />}
            size="xl"
        >
            <div className="space-y-4">
                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t(
                            'reinsurance.pages.products.searchCoverages',
                            'Search coverages...'
                        )}
                        className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                </div>

                {/* Error Message */}
                {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Loading State */}
                {isLoading ? (
                    <SectionLoader size="lg" />
                ) : filteredCoverages.length === 0 ? (
                    <div className="p-12 text-center">
                        <Shield className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {searchTerm
                                ? t(
                                      'reinsurance.pages.products.noCoveragesFound',
                                      'No coverages found matching your search'
                                  )
                                : t(
                                      'reinsurance.pages.products.noCoverages',
                                      'No coverages found for this product'
                                  )}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-2 bg-slate-100 dark:bg-slate-800/50 rounded-lg">
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                                {t('reinsurance.common.total', 'Total')}:{' '}
                                {filteredCoverages.length}{' '}
                                {t('reinsurance.common.coverages', 'Coverages')}
                            </span>
                        </div>

                        {/* Coverages List */}
                        <div className="max-h-[500px] overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                            <table className="w-full">
                                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                            {t(
                                                'reinsurance.common.code',
                                                'Code'
                                            )}
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 dark:text-slate-400">
                                            {t(
                                                'reinsurance.common.coverageName',
                                                'Coverage Name'
                                            )}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                    {filteredCoverages.map(
                                        (coverage, index) => (
                                            <tr
                                                key={`${coverage.coveragecode}-${index}`}
                                                className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                            >
                                                <td className="px-4 py-3">
                                                    <span className="text-sm font-mono font-medium text-slate-900 dark:text-white">
                                                        {coverage.coveragecode}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <Shield className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />
                                                        <span className="text-sm text-slate-700 dark:text-slate-300">
                                                            {
                                                                coverage.coveragename
                                                            }
                                                        </span>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
                <Button variant="outline" onClick={onClose} icon={<X />}>
                    {t('common.close', 'Close')}
                </Button>
            </div>
        </Modal>
    )
}

export default ViewCoveragesModal
