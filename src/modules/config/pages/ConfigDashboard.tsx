/**
 * Config Dashboard Page
 * Main landing page for the Config module with overview stats and quick actions
 */

import clsx from 'clsx'
import { useEffect, useRef, useState, useMemo } from 'react'
import {
    ChevronRight,
    Database,
    EyeIcon,
    GitBranch,
    MoreVertical,
    Plus,
    Settings,
    Sparkles,
    Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { ListingHeader } from '@/components/ui'
import { useNavigate } from 'react-router-dom'

import {
    Button,
    TooltipIconButton,
    DraggableTable,
    OverflowActionsMenu,
    type IDraggableColumn,
} from '@/components/ui'
import { useAuthStore } from '@/store'
import {
    applyPresetTheme,
    resolveApiThemeKey,
} from '@/components/ui/ThemeSwitcher'

import {
    useFilteredInsurers,
    useUserTemplateDetails,
} from '../hooks/useConfigDashboard'
import type { Insurer } from '../types'
import ProductSetupList from './ProductSetup/ProductSetupList'
import AddNewProductModal from './ProductSetup/AddNewProductModal'

// ============================================================================
// Quick Action Card Component
// ============================================================================

interface QuickActionProps {
    title: string
    description?: string
    icon: React.ElementType
    onClick: () => void
    variant?: 'primary' | 'secondary'
}

function QuickActionCard({
    title,
    description,
    icon: Icon,
    onClick,
    variant = 'secondary',
}: QuickActionProps) {
    const isPrimary = variant === 'primary'

    return (
        <Button
            onClick={onClick}
            variant="ghost"
            className={clsx(`
        group relative py-1 sm:py-2.5 px-1 sm:px-2 rounded-xl border transition-all duration-300
        ${
            isPrimary
                ? 'bg-linear-to-br from-primary-500 to-primary-600 border-primary-400 text-white shadow-lg shadow-primary-500/25 hover:shadow-xl hover:shadow-primary-500/30'
                : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-primary-200 dark:hover:border-primary-700 hover:shadow-lg'
        }
        hover:-translate-y-0.5
        text-left w-full justify-start items-start
      `)}
        >
            <div className="flex items-center gap-3 sm:gap-2 w-full">
                {/* Icon */}
                <div
                    className={clsx(`
            p-2 sm:p-2.5 rounded-lg shrink-0
            ${
                isPrimary
                    ? 'bg-white/20'
                    : 'bg-primary-50 dark:bg-primary-900/20'
            }
          `)}
                >
                    <Icon
                        className={clsx(
                            `w-4 h-4 sm:w-5 sm:h-5 ${
                                isPrimary
                                    ? 'text-white'
                                    : 'text-primary-600 dark:text-primary-400'
                            }`
                        )}
                    />
                </div>
                <div className="flex-1 min-w-0">
                    <h4
                        className={clsx(
                            `font-medium text-xs sm:text-sm ${
                                isPrimary
                                    ? 'text-white'
                                    : 'text-gray-900 dark:text-white'
                            }`
                        )}
                    >
                        {title}
                    </h4>

                    <p
                        className={clsx(
                            `text-xs sm:text-sm mt-0.5 line-clamp-2 ${
                                isPrimary
                                    ? 'text-primary-100'
                                    : 'text-gray-500 dark:text-gray-400'
                            }`
                        )}
                    >
                        {description}
                    </p>
                </div>

                {/* Arrow */}
                <ChevronRight
                    className={clsx(`
            w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 hidden sm:block
            ${isPrimary ? 'text-white' : 'text-primary-500'}
          `)}
                />
            </div>
        </Button>
    )
}

// ============================================================================
// Main Dashboard Component
// ============================================================================

export default function ConfigDashboard() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [activeProductType, setActiveProductType] = useState('PRODUCT')
    const [insurerSearch, setInsurerSearch] = useState('')
    const { selectedConfig, setSelectedConfig } = useAuthStore()

    // Store the default companycode on mount, restore it when returning to dashboard
    const defaultCompanyCodeRef = useRef(selectedConfig?.companycode)

    useEffect(() => {
        // On mount (returning to dashboard), restore the default companycode
        if (
            defaultCompanyCodeRef.current &&
            selectedConfig?.companycode !== defaultCompanyCodeRef.current
        ) {
            setSelectedConfig({
                ...selectedConfig,
                companycode: defaultCompanyCodeRef.current,
            })
        }
    }, [])
    // Handler to set insurer companycode and navigate
    const handleInsurerQuickAction = (insurer: Insurer, path: string) => {
        setSelectedConfig({
            ...selectedConfig,
            companycode: insurer?.insurerCode,
        })
        navigate(path)
    }

    // Determine what to show based on regtype
    const regtype = selectedConfig?.regtype || 'REG'
    const showProducts = regtype === 'REGCOMPANY'

    const { filteredInsurers: insurers, isLoading: insurersLoading } =
        useFilteredInsurers()

    // Fetch user template details and auto-apply theme
    const { data: templateDetails } = useUserTemplateDetails()

    // Auto-apply API theme only once per session (after login)
    // After that, respect user's manual theme selection from Settings
    useEffect(() => {
        if (!templateDetails) return
        if (sessionStorage.getItem('theme-applied')) return

        sessionStorage.setItem('theme-applied', 'true')
        const themeConfig = templateDetails.themeconfig
        const themeKey = resolveApiThemeKey(themeConfig)
        applyPresetTheme(themeKey, themeConfig)
    }, [templateDetails])

    // Handler for insurer edit button - updates selectedConfig with insurer code
    const handleInsurerEdit = (insurer: Insurer) => {
        // Update selectedConfig with insurer's code as companycode
        const updatedConfig = {
            ...selectedConfig,
            companycode: insurer?.insurerCode,
        }

        setSelectedConfig(updatedConfig)
        // Navigate to products page with insurer parameter
        navigate(`/config/product-setup?insurer=${insurer?.insurerCode}`)
    }

    const typeLabel = useMemo(() => {
        if (activeProductType === 'RIDER')
            return t('config.products.type.rider', 'Rider')
        if (activeProductType === 'COMBO')
            return t('config.products.type.combo', 'Combo')
        return t('config.products.type.product', 'Product')
    }, [activeProductType, t])

    const quickActions = [
        ...(showProducts
            ? [
                  {
                      title: t('config.dashboard.newType', `New ${typeLabel}`),
                      description: t(
                          'config.dashboard.newTypeDesc',
                          `Create a new insurance ${typeLabel.toLowerCase()}`
                      ),
                      icon: Plus,
                      onClick: () => setIsAddModalOpen(true),
                      variant: 'primary' as const,
                  },
              ]
            : []),

        {
            title: t('config.quickAccess.sourceConfig', 'Source Config'),
            description: t(
                'config.quickAccess.sourceConfigDesc',
                'Configure data sources and imports'
            ),
            icon: Database,
            onClick: () => navigate('/config/source'),
        },
        {
            title: t('config.quickAccess.lobSetup', 'LOB Setup'),
            description: t(
                'config.quickAccess.lobSetupDesc',
                'Manage Line of Business settings'
            ),
            icon: GitBranch,
            onClick: () => navigate('/config/lob-setup'),
        },
        {
            title: t('config.quickAccess.apiConfig', 'API Config'),
            description: t(
                'config.quickAccess.apiConfigDesc',
                'Configure API endpoints and keys'
            ),
            icon: Settings,
            onClick: () => navigate('/config/api-config'),
        },
        {
            title: t('config.quickAccess.partnerConfig', 'Partner Config'),
            description: t(
                'config.quickAccess.partnerConfigDesc',
                'Manage partner configurations'
            ),
            icon: Users,
            onClick: () => navigate('/config/partner-config'),
        },
    ]

    // Define table columns based on what we're showing
    const columns: IDraggableColumn<any>[] = [
        {
            key: 'companyId',
            header: t('config.dashboard.companyId', 'Company ID'),
            render: (item) => {
                const insurer = item as Insurer
                return <span>{insurer?.companyId}</span>
            },
        },
        {
            key: 'insurerName',
            header: t('config.dashboard.insurerName', 'Insurer Name'),
            render: (item) => {
                const insurer = item as Insurer

                return (
                    <div className="flex items-center gap-3">
                        <span>{insurer?.insurerName}</span>
                    </div>
                )
            },
        },
        {
            key: 'insurerCode',
            header: t('config.dashboard.insurerCode', 'Insurer Code'),
            render: (item) => {
                const insurer = item as Insurer
                return <span>{insurer?.insurerCode}</span>
            },
        },
        {
            key: 'actions',
            header: t('config.dashboard.actions', 'Actions'),
            render: (item) => {
                const insurer = item as Insurer

                return (
                    <div className="flex items-center gap-3">
                        <TooltipIconButton
                            icon={<EyeIcon className="w-4 h-4" />}
                            tooltip={t('config.dashboard.view', 'View')}
                            onClick={() => handleInsurerEdit(insurer)}
                            className="flex items-center justify-center gap-3 cursor-pointer"
                        />
                        <OverflowActionsMenu
                            icon={MoreVertical}
                            tooltipLabel={t(
                                'config.dashboard.moreActions',
                                'More Actions'
                            )}
                            actions={[
                                {
                                    key: 'sourceConfig',
                                    label: t(
                                        'config.quickAccess.sourceConfig',
                                        'Source Config'
                                    ),
                                    icon: Database,
                                    onClick: () =>
                                        handleInsurerQuickAction(
                                            insurer,
                                            '/config/source'
                                        ),
                                },
                                {
                                    key: 'lobSetup',
                                    label: t(
                                        'config.quickAccess.lobSetup',
                                        'LOB Setup'
                                    ),
                                    icon: GitBranch,
                                    onClick: () =>
                                        handleInsurerQuickAction(
                                            insurer,
                                            '/config/lob-setup'
                                        ),
                                },
                                {
                                    key: 'apiConfig',
                                    label: t(
                                        'config.quickAccess.apiConfig',
                                        'API Config'
                                    ),
                                    icon: Settings,
                                    onClick: () =>
                                        handleInsurerQuickAction(
                                            insurer,
                                            '/config/api-config'
                                        ),
                                },
                                {
                                    key: 'partnerConfig',
                                    label: t(
                                        'config.quickAccess.partnerConfig',
                                        'Partner Config'
                                    ),
                                    icon: Users,
                                    onClick: () =>
                                        handleInsurerQuickAction(
                                            insurer,
                                            '/config/partner-config'
                                        ),
                                },
                            ]}
                        />
                    </div>
                )
            },
        },
    ]

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
            {!showProducts ? (
                <div className="w-full pt-0 pb-3">
                    <ListingHeader
                        title={t(
                            'config.dashboard.title',
                            'Configuration Dashboard'
                        )}
                        subtitle={t(
                            'config.dashboard.subtitle',
                            'Manage product configuration, keywords, formulas, and validation rules'
                        )}
                        icon={Settings}
                        hiddenControls={['filter', 'sort']}
                        searchValue={insurerSearch}
                        onSearchChange={setInsurerSearch}
                        searchPlaceholder={t(
                            'config.dashboard.searchInsurers',
                            'Search insurers...'
                        )}
                    />
                </div>
            ) : null}

            <div className="w-full pb-4">
                {showProducts ? (
                    <ProductSetupList
                        isEmbedded
                        onTypeChange={setActiveProductType}
                        title={t(
                            'config.dashboard.title',
                            'Configuration Dashboard'
                        )}
                        subtitle={t(
                            'config.dashboard.subtitle',
                            'Manage product configuration, keywords, formulas, and validation rules'
                        )}
                        icon={Settings}
                        aside={
                            <div className="flex flex-col">
                                <div className="flex items-center gap-2 mb-2">
                                    <Sparkles className="w-4 h-4 text-primary-500" />
                                    <h2 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">
                                        {t(
                                            'config.dashboard.quickActions',
                                            'Quick Actions'
                                        )}
                                    </h2>
                                </div>
                                <div className="space-y-2 sm:space-y-2">
                                    {quickActions.map((action, index) => (
                                        <QuickActionCard
                                            key={index}
                                            title={action.title}
                                            // description={action.description}
                                            icon={action.icon}
                                            onClick={action.onClick}
                                            variant={action.variant}
                                        />
                                    ))}
                                </div>
                            </div>
                        }
                    />
                ) : (
                    <div className="grid lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-8">
                        {/* Insurers Section */}
                        <div className="lg:col-span-2 xl:col-span-3 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                                <Sparkles className="w-4 h-4 text-primary-500" />
                                <h2 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">
                                    {t('config.dashboard.insurers', 'Insurers')}
                                </h2>
                            </div>
                            <DraggableTable
                                columns={columns}
                                data={insurers}
                                keyExtractor={(item) => String(item.companyId)}
                                config={{ enablePagination: true }}
                                searchTerm={insurerSearch}
                                loading={insurersLoading}
                                emptyMessage={t(
                                    'config.dashboard.noInsurersFound',
                                    'No insurers found'
                                )}
                                mobileConfig={{ titleKey: 'insurerName' }}
                            />
                        </div>

                        {/* Quick Actions Section */}
                        <div className="lg:col-span-1 min-w-0 pt-0 xl:pt-1">
                            <div className="flex items-center gap-2 mb-2">
                                <Sparkles className="w-4 h-4 text-primary-500" />
                                <h2 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">
                                    {t(
                                        'config.dashboard.quickActions',
                                        'Quick Actions'
                                    )}
                                </h2>
                            </div>
                            <div className="space-y-2 sm:space-y-2">
                                {quickActions.map((action, index) => (
                                    <QuickActionCard
                                        key={index}
                                        title={action.title}
                                        // description={action.description}
                                        icon={action.icon}
                                        onClick={action.onClick}
                                        variant={action.variant}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Add New Product Modal - only render when showing products to avoid triggering getproductmasterlist on insurers view */}
            {showProducts && (
                <AddNewProductModal
                    isOpen={isAddModalOpen}
                    onClose={() => setIsAddModalOpen(false)}
                    productType={
                        activeProductType as 'PRODUCT' | 'RIDER' | 'COMBO'
                    }
                />
            )}
        </div>
    )
}
