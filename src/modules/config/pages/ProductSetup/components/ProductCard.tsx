import {
    Package,
    Tag,
    Calendar,
    Lock,
    Settings,
    Repeat,
    Code,
    History,
    Fingerprint,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { IconButton, Tooltip, Badge, StatusBadge } from '@/components/ui'
import type { ProductMaster } from '../../../types/ProductSetup/ProductSetup.types'

interface ProductCardProps {
    product: ProductMaster
    onBaseSetup: () => void
    onTransactionSetup: () => void
    onApiSetup: () => void
    onProductVersion: () => void
    onUinDetails: () => void
}

export function ProductCard({
    product,
    onBaseSetup,
    onTransactionSetup,
    onApiSetup,
    onProductVersion,
    onUinDetails,
}: ProductCardProps) {
    const { t } = useTranslation()

    return (
        <div className="group relative bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-5 hover:shadow-lg hover:shadow-primary-500/10 hover:-translate-y-0.5 transition-all duration-300">
            {/* Lock indicator */}
            {product.islocked && (
                <div className="absolute top-4 right-4">
                    <Lock className="w-4 h-4 text-gray-400" />
                </div>
            )}

            {/* Header */}
            <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shrink-0">
                    <Package className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                        {product.productname}
                    </h3>
                    <p className="text-sm text-gray-400 dark:text-gray-500 font-mono">
                        {product.productcode}
                    </p>
                </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2 mb-4">
                <Badge
                    variant={
                        product.producttype === 'RIDER'
                            ? 'info'
                            : product.producttype === 'COMBO'
                              ? 'secondary'
                              : 'primary'
                    }
                    size="sm"
                >
                    {product.producttype}
                </Badge>
                <StatusBadge status={product.status} />
            </div>

            {/* Meta Info */}
            <div className="space-y-2 mb-4 text-[13px] text-gray-600 dark:text-slate-400">
                <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-slate-400" />
                    <span className="truncate">
                        {product.lobname} • {product.sublobname}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>
                        {t('config.products.version', 'Version')}{' '}
                        {product.version}
                    </span>
                </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-700/50">
                <div className="flex items-center gap-1.5 w-full justify-between">
                    <Tooltip
                        content={t(
                            'config.productSetup.actions.baseSetup',
                            'Base Setup'
                        )}
                    >
                        <IconButton
                            variant="ghost"
                            size="sm"
                            icon={<Settings className="w-4 h-4" />}
                            onClick={onBaseSetup}
                            aria-label="Base Setup"
                            className="hover:bg-primary-50 dark:hover:bg-primary-900/10 hover:text-primary-600 dark:hover:text-primary-400"
                        />
                    </Tooltip>
                    <Tooltip
                        content={t(
                            'config.productSetup.actions.transactionSetup',
                            'Transaction Setup'
                        )}
                    >
                        <IconButton
                            variant="ghost"
                            size="sm"
                            icon={<Repeat className="w-4 h-4" />}
                            onClick={onTransactionSetup}
                            aria-label="Transaction Setup"
                            className="hover:bg-primary-50 dark:hover:bg-primary-900/10 hover:text-primary-600 dark:hover:text-primary-400"
                        />
                    </Tooltip>
                    <Tooltip
                        content={t(
                            'config.productSetup.actions.apiSetup',
                            'API Setup'
                        )}
                    >
                        <IconButton
                            variant="ghost"
                            size="sm"
                            icon={<Code className="w-4 h-4" />}
                            onClick={onApiSetup}
                            aria-label="API Setup"
                            className="hover:bg-primary-50 dark:hover:bg-primary-900/10 hover:text-primary-600 dark:hover:text-primary-400"
                        />
                    </Tooltip>
                    <Tooltip
                        content={t(
                            'config.productSetup.actions.productVersion',
                            'Product Version'
                        )}
                    >
                        <IconButton
                            variant="ghost"
                            size="sm"
                            icon={<History className="w-4 h-4" />}
                            onClick={onProductVersion}
                            aria-label="Product Version"
                            className="hover:bg-primary-50 dark:hover:bg-primary-900/10 hover:text-primary-600 dark:hover:text-primary-400"
                        />
                    </Tooltip>
                    <Tooltip
                        content={t(
                            'config.productSetup.actions.uinDetails',
                            'UIN Details'
                        )}
                    >
                        <IconButton
                            variant="ghost"
                            size="sm"
                            icon={<Fingerprint className="w-4 h-4" />}
                            onClick={onUinDetails}
                            aria-label="UIN Details"
                            className="hover:bg-primary-50 dark:hover:bg-primary-900/10 hover:text-primary-600 dark:hover:text-primary-400"
                        />
                    </Tooltip>
                </div>
            </div>
        </div>
    )
}
