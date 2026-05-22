import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useLanguage } from '@/context/LanguageContext'
import type { RiProduct } from '@/types/reinsurance'
import { clsx } from 'clsx'
import { Briefcase, Package } from 'lucide-react'

interface ProductViewModalProps {
    isOpen: boolean
    product: RiProduct | null
    lobName?: string
    onClose: () => void
}

export const ProductViewModal = ({
    isOpen,
    product,
    lobName,
    onClose,
}: ProductViewModalProps) => {
    const { t } = useLanguage()

    if (!product) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            closable
            title={t(
                'reinsurance.pages.products.viewProduct',
                'Product Details'
            )}
            icon={<Package className="w-5 h-5" />}
            size="md"
            footer={
                <div className="flex justify-end">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.close', 'Close')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-3">
                {/* Header Card */}
                <div className="flex items-start gap-3 p-3 bg-linear-to-r from-violet-50 to-violet-100/50 dark:from-violet-900/30 dark:to-violet-800/20 rounded-xl border border-violet-100 dark:border-violet-700/40">
                    <div className="p-2.5 bg-violet-100 dark:bg-violet-900/40 rounded-xl shrink-0">
                        <Package className="w-6 h-6 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="font-mono text-sm font-medium text-violet-700 dark:text-violet-300 bg-violet-100 dark:bg-violet-900/50 px-2 py-0.5 rounded">
                                {product.productid}
                            </span>
                            <span
                                className={clsx(
                                    'px-2 py-0.5 text-xs font-medium rounded-full',
                                    product.isActive
                                        ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                )}
                            >
                                {product.isActive
                                    ? t('reinsurance.filters.active', 'Active')
                                    : t(
                                          'reinsurance.filters.inactive',
                                          'Inactive'
                                      )}
                            </span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                            {product.productname}
                        </h3>
                        {product.shortform && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {product.shortform}
                            </p>
                        )}
                    </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-2">
                    <InfoItem label="Product ID" value={product.productid} />
                    {product.shortform && (
                        <InfoItem
                            label="Short Name"
                            value={product.shortform}
                        />
                    )}
                    {(lobName || product.lob) && (
                        <InfoItem
                            label={t(
                                'reinsurance.tables.headers.lineOfBusiness',
                                'Line of Business'
                            )}
                            value={lobName || product.lob}
                            fullWidth={!product.shortform}
                        />
                    )}
                    {product.policyType && (
                        <InfoItem
                            label="Product Type"
                            value={product.policyType}
                        />
                    )}
                    {product.departmentName &&
                        product.departmentName !== product.lob && (
                            <InfoItem
                                label="Sub-LOB"
                                value={product.departmentName}
                            />
                        )}
                </div>

                {product.description && (
                    <div className="px-2 py-1.5 bg-slate-50 dark:bg-slate-700/50 rounded-md">
                        <dt className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-1">
                            Description
                        </dt>
                        <dd className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                            {product.description}
                        </dd>
                    </div>
                )}

                {(lobName || product.lob) && (
                    <div className="flex items-center gap-2 px-2 py-1">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                            {lobName || product.lob}
                        </span>
                    </div>
                )}
            </div>
        </Modal>
    )
}

interface InfoItemProps {
    label: string
    value: string
    fullWidth?: boolean
}

const InfoItem = ({ label, value, fullWidth }: InfoItemProps) => (
    <div
        className={clsx(
            'px-2 py-1.5 bg-slate-50 dark:bg-slate-700/50 rounded-md border border-transparent dark:border-slate-600/30',
            fullWidth && 'col-span-2'
        )}
    >
        <dt className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-0.5">
            {label}
        </dt>
        <dd className="text-xs font-medium text-slate-800 dark:text-slate-200">
            {value || '-'}
        </dd>
    </div>
)
