import { clsx } from 'clsx'
import {
    Settings2,
    Activity,
    Package,
    LayoutGrid,
    LayoutList,
    ArrowUpRight,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
    useNavigate,
    useParams,
    useSearchParams,
    useLocation,
} from 'react-router-dom'
import { ListingHeader, Card, Badge } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import type { ProductMaster } from '../../types'
import type {
    ConfigItemProps,
    ConfigSectionProps,
    ConfigAction,
} from '../../types/LobSetup/ui.types'

import { getBaseSetupConfig } from './BaseSetup.config'

// ─── Config Item (List Row)

export function ConfigItem({
    label,
    actions,
    icon: Icon = Activity,
}: ConfigItemProps) {
    return (
        <div
            className={clsx(
                'group flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3',
                'px-2 py-2.5 rounded-lg',
                'border-l-2 border-l-transparent hover:border-l-primary-400',
                'bg-white dark:bg-slate-900',
                'border border-slate-200 dark:border-slate-800',
                'hover:bg-primary-50/60 dark:hover:bg-primary-900/20',
                'transition-colors duration-150'
            )}
        >
            {/* Icon + Label */}
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div
                    className={clsx(
                        'w-7 h-7 shrink-0 rounded-md flex items-center justify-center',
                        'bg-slate-50 dark:bg-slate-800',
                        'border border-slate-200 dark:border-slate-700',
                        'group-hover:bg-primary-100 dark:group-hover:bg-primary-900/60',
                        'group-hover:border-primary-200 dark:group-hover:border-primary-700',
                        'transition-colors duration-150'
                    )}
                >
                    <Icon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-primary-500 dark:group-hover:text-primary-400 transition-colors duration-150" />
                </div>
                <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 tracking-tight leading-none truncate py-2">
                    {label}
                </span>
            </div>

            {/* Action Chips — indented under label on mobile */}
            <div className="flex flex-wrap items-center gap-1.5 pl-9 sm:pl-0 sm:shrink-0">
                {actions?.map((action: ConfigAction, idx: number) => (
                    <Badge
                        key={idx}
                        variant="primary"
                        onClick={action.onClick}
                        className="hover:scale-105 transition-transform duration-300"
                    >
                        <div className="flex items-center gap-1">
                            {action.label}
                            <ArrowUpRight className="size-4" />
                        </div>
                    </Badge>
                ))}
            </div>
        </div>
    )
}

// ─── Config Item Card (Grid)

export function ConfigItemCard({
    label,
    actions,
    icon: Icon = Activity,
}: ConfigItemProps) {
    return (
        <Card
            variant="elevated"
            padding="none"
            hover
            className={clsx(
                'group relative flex flex-col overflow-hidden',
                'p-3 sm:p-4 rounded-xl min-h-22.5'
            )}
        >
            {/* Top accent line */}
            <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-primary-400/60 via-primary-500/80 to-primary-400/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            {/* Icon + Label */}
            <div className="flex items-start gap-2">
                <div
                    className={clsx(
                        'w-7 h-7 shrink-0 rounded-md flex items-center justify-center mt-0.5',
                        'bg-slate-50 dark:bg-slate-700/60',
                        'border border-slate-200 dark:border-slate-600',
                        'group-hover:bg-primary-50 dark:group-hover:bg-primary-900/60',
                        'group-hover:border-primary-200 dark:group-hover:border-primary-700',
                        'group-hover:scale-105 group-hover:rotate-3',
                        'transition-all duration-300'
                    )}
                >
                    <Icon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400 group-hover:text-primary-500 dark:group-hover:text-primary-400 transition-colors duration-200" />
                </div>
                <span className="text-[12px] font-bold text-slate-800 dark:text-slate-100 tracking-tight leading-snug pt-1">
                    {label}
                </span>
            </div>

            {/* Action Chips */}
            <div className="flex flex-wrap gap-1 mt-3">
                {actions?.map((action: ConfigAction, idx: number) => (
                    <Badge
                        key={idx}
                        variant="primary"
                        onClick={action.onClick}
                        className="hover:scale-105 transition-transform duration-300"
                    >
                        <div className="flex items-center gap-1">
                            {action.label}
                            <ArrowUpRight className="size-4" />
                        </div>
                    </Badge>
                ))}
            </div>
        </Card>
    )
}

// ─── Config Section

export function ConfigSection({
    title,
    icon: Icon,
    items,
    viewMode = 'list',
}: ConfigSectionProps & { viewMode?: 'grid' | 'list' }) {
    return (
        <div className="space-y-1.5">
            {/* Section Header */}
            <div className="flex items-center gap-2 pl-2 border-l-[3px] border-primary-400 dark:border-primary-500">
                <Icon className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400 shrink-0" />
                <h2 className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-[0.22em] leading-none">
                    {title}
                </h2>
                {/* <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                {items?.length > 0 && (
                    <Badge variant="default" size="xs">
                        {items.length}
                    </Badge>
                )} */}
            </div>

            {/* Content */}
            {viewMode === 'list' ? (
                <div className="flex flex-col gap-1.5 pl-0.5">
                    {items?.map((item, idx) => (
                        <ConfigItem key={idx} {...item} />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
                    {items?.map((item, idx) => (
                        <ConfigItemCard key={idx} {...item} />
                    ))}
                </div>
            )}
        </div>
    )
}

// ─── Main Page Component

export function BaseSetup() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const { id } = useParams()
    const { selectedConfig, setSelectedConfig } = useAuthStore()
    const [searchParams] = useSearchParams()
    const parentLobId = searchParams.get('lob')

    const [viewMode, setViewMode] = useState<'grid' | 'list'>('list')
    const isProductMode = location.pathname.includes('/products/')
    const productContext = location.state?.product as ProductMaster | undefined

    const { lobConfigData, productConfigData } = getBaseSetupConfig({
        t,
        navigate,
        selectedConfig,
        setSelectedConfig,
        productContext,
        parentLobId,
        id,
        isProductMode,
    })

    const activeConfigData = isProductMode ? productConfigData : lobConfigData

    const pageTitle = productContext
        ? `${productContext.productname?.toUpperCase()} ${t('config.baseSetup.configurationSuffix', 'CONFIGURATION')}`
        : `${
              isProductMode
                  ? (id?.toUpperCase().replace(/^PROD/, '') ?? '')
                  : parentLobId
                    ? parentLobId.toUpperCase()
                    : 'DOMAIN'
          } ${t('config.baseSetup.configurationSuffix', 'CONFIGURATION')}`

    const pageSubtitle = productContext
        ? t(
              'config.baseSetup.subtitle.productContext',
              'Manage granular settings and business logic for {{lobname}} / {{sublobname}} ({{productcode}})',
              {
                  lobname: productContext.lobname,
                  sublobname: productContext.sublobname,
                  productcode: productContext.productcode?.replace(/^PROD/, ''),
              }
          )
        : isProductMode
          ? t(
                'config.baseSetup.subtitle.product',
                'Manage granular settings and business logic for product {{id}}.',
                { id: id?.toUpperCase().replace(/^PROD/, '') }
            )
          : t(
                'config.baseSetup.subtitle.domain',
                'Manage core module settings, business rules, and transaction masters for domain {{id}}.',
                { id: id?.toUpperCase() }
            )

    // Reset session data on mount
    useEffect(() => {
        setSelectedConfig({
            ...selectedConfig,
            transactioncode: null,
            calcstep: null,
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    return (
        <div className="px-1 sm:px-1 lg:px-0 py-0 space-y-3">
            <ListingHeader
                title={pageTitle}
                subtitle={pageSubtitle}
                icon={isProductMode ? Package : Settings2}
                actions={[
                    {
                        key: 'viewToggle',
                        label: viewMode === 'list' ? 'Grid View' : 'List View',
                        icon:
                            viewMode === 'list' ? (
                                <LayoutGrid className="w-4 h-4" />
                            ) : (
                                <LayoutList className="w-4 h-4" />
                            ),
                        onClick: () =>
                            setViewMode((prev) =>
                                prev === 'list' ? 'grid' : 'list'
                            ),
                        variant: 'outline',
                        iconOnly: true,
                    },
                ]}
                hiddenControls={['search', 'filter', 'sort']}
            />

            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {activeConfigData?.map((section, idx) => (
                    <ConfigSection key={idx} {...section} viewMode={viewMode} />
                ))}
            </div>
        </div>
    )
}

export default BaseSetup
