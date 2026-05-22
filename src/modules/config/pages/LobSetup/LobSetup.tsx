import { clsx } from 'clsx'
import {
    ChevronDown,
    ChevronUp,
    Code,
    FileText,
    Plus,
    Repeat,
    Settings,
    Zap,
    Layers,
    Landmark,
    Box,
    RefreshCw,
    AlertCircle,
    LayoutGrid,
} from 'lucide-react'
import { useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    IconButton,
    LoadingPlaceholder,
    Tooltip,
    Card,
    Button,
    ListingHeader,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'
import { useLobSetupData } from '../../hooks/LobSetup/useLobSetupData'
import {
    SubLOBData,
    RowActionsProps,
    CommonRowProps,
} from '../../types/LobSetup'

/**
 * RowActions - Internal helper for rendering action icons for LOB/Sub-LOB
 */
function RowActions({ onAction }: RowActionsProps) {
    const { t } = useTranslation()
    const actions = [
        {
            icon: Settings,
            label: t('config.lob.actions.baseSetup', 'Base Setup'),
        },
        { icon: Code, label: t('config.lob.actions.apiSetup', 'API Setup') },
        { icon: Zap, label: t('config.lob.actions.stpSetup', 'STP Setup') },
        {
            icon: Repeat,
            label: t(
                'config.lob.actions.transactionSetup',
                'Transaction Setup'
            ),
        },
        {
            icon: FileText,
            label: t('config.lob.actions.workflowSetup', 'Workflow Setup'),
        },
    ]

    return (
        <div className="flex items-center gap-0.5 sm:gap-2 mr-1 sm:mr-4">
            <div className="flex items-center gap-0.5 sm:gap-1">
                {actions.map((action) => (
                    <Tooltip key={action.label} content={action.label}>
                        <IconButton
                            icon={
                                <action.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            }
                            aria-label={action.label}
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                onAction?.(action.label)
                            }}
                            className="p-1.5! rounded-md! w-auto! h-auto! text-gray-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                        />
                    </Tooltip>
                ))}
            </div>
        </div>
    )
}

/**
 * CommonRow - Premium row component for LOB/Sub-LOB listings
 */
function CommonRow({
    name,
    productCount,
    icon: Icon,
    color,
    isSubLob = false,
    isExpanded = false,
    onToggle,
    onAction,
}: CommonRowProps) {
    const { t } = useTranslation()
    const colorMap: Record<string, string> = {
        emerald:
            'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-100/50 dark:border-emerald-800/30',
        blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400 border-blue-100/50 dark:border-blue-800/30',
        amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400 border-amber-100/50 dark:border-amber-800/30',
        indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400 border-indigo-100/50 dark:border-indigo-800/30',
        rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400 border-rose-100/50 dark:border-rose-800/30',
        cyan: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/30 dark:text-cyan-400 border-cyan-100/50 dark:border-cyan-800/30',
        violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400 border-violet-100/50 dark:border-violet-800/30',
        primary:
            'bg-primary-50 text-primary-600 dark:bg-primary-950/30 dark:text-primary-400 border-primary-100/50 dark:border-primary-800/30',
        gray: 'bg-gray-50 text-gray-600 dark:bg-slate-800/50 dark:text-slate-400 border-gray-200 dark:border-slate-700',
    }

    const themeClass = colorMap[color] || colorMap.primary

    return (
        <div
            className={clsx(
                'group relative transition-all duration-300',
                !isSubLob ? 'px-1 py-0.5' : 'px-1 py-0'
            )}
        >
            <div
                className={clsx(
                    'flex flex-col sm:flex-row sm:items-center rounded-xl sm:rounded-2xl py-2 px-3.5 sm:px-4 gap-2 sm:gap-0 cursor-pointer',
                    'border transition-all duration-300',
                    !isSubLob
                        ? 'bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 shadow-xs hover:shadow-md hover:border-primary-200 dark:hover:border-primary-800'
                        : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:border-gray-100 dark:hover:border-slate-700 ml-5 sm:ml-10 border-l-2 border-l-gray-100 dark:border-l-slate-700'
                )}
                onClick={() => (!isSubLob ? onToggle?.() : null)}
            >
                <div className="flex-1 flex items-center gap-3 sm:gap-4">
                    <div
                        className={clsx(
                            'w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center border shadow-xs transition-all duration-500 group-hover:scale-105 group-hover:rotate-3',
                            themeClass
                        )}
                    >
                        <Icon
                            className="w-4 h-4 sm:w-4.5 sm:h-4.5"
                            strokeWidth={2}
                        />
                    </div>
                    <div className="flex flex-col">
                        <h4
                            className={clsx(
                                'font-display transition-colors',
                                !isSubLob
                                    ? 'font-bold text-slate-800 dark:text-slate-100 text-sm sm:text-base'
                                    : 'font-semibold text-slate-600 dark:text-slate-400 text-xs sm:text-sm'
                            )}
                        >
                            {name}
                        </h4>
                        {!isSubLob && (
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-medium hidden sm:block mt-0.5">
                                {/* {t(
                                    'config.lob.domainBusinessUnit',
                                    'Domain Business Unit'
                                )} */}
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-between sm:contents">
                    <div className="flex-1 flex sm:justify-center">
                        <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 px-3 py-1 rounded-full flex items-center gap-1.5 transition-colors hover:border-primary-200">
                            <Layers className="w-3 h-3 text-primary-500" />
                            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                                {productCount}{' '}
                                <span className="text-slate-400 dark:text-slate-500 font-medium">
                                    {t('config.lob.products', 'Products')}
                                </span>
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <RowActions onAction={onAction} />
                        {!isSubLob && (
                            <div className="w-8 h-8 flex items-center justify-center">
                                {onToggle ? (
                                    <IconButton
                                        variant="ghost"
                                        size="sm"
                                        icon={
                                            isExpanded ? (
                                                <ChevronUp className="w-4 h-4" />
                                            ) : (
                                                <ChevronDown className="w-4 h-4" />
                                            )
                                        }
                                        aria-label={
                                            isExpanded
                                                ? t(
                                                      'common.collapse',
                                                      'Collapse'
                                                  )
                                                : t('common.expand', 'Expand')
                                        }
                                        className={clsx(
                                            'p-1.5! rounded-md! w-auto! h-auto! transition-all duration-300',
                                            isExpanded
                                                ? 'bg-primary-50! dark:bg-primary-900/20! text-primary-500!'
                                                : 'text-slate-400! hover:text-slate-600! hover:bg-slate-100! dark:hover:bg-slate-700!'
                                        )}
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onToggle?.()
                                        }}
                                    />
                                ) : null}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export function LobSetup() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { setSelectedConfig } = useAuthStore()
    const [expandedLobs, setExpandedLobs] = useState<Record<string, boolean>>(
        {}
    )
    const [searchTerm, setSearchTerm] = useState('')

    const { data: lobs = [], isLoading, error, refetch } = useLobSetupData()

    const toggleLob = (id: string) => {
        setExpandedLobs((prev) => ({ ...prev, [id]: !prev[id] }))
    }

    // Auto-expand LOBs when searching if they contain a matching sub-LOB
    useEffect(() => {
        if (!searchTerm) return
        const term = searchTerm.toLowerCase()
        const newExpanded: Record<string, boolean> = {}
        lobs.forEach((lob) => {
            const hasMatchingSub = lob.subLobs.some(
                (sub) =>
                    sub.name.toLowerCase().includes(term) ||
                    sub.code?.toLowerCase().includes(term)
            )
            if (hasMatchingSub) {
                newExpanded[lob.id] = true
            }
        })
        if (Object.keys(newExpanded).length > 0) {
            setExpandedLobs((prev) => ({ ...prev, ...newExpanded }))
        }
    }, [searchTerm, lobs])

    const headerActions = [
        {
            key: 'add',
            label: t('config.lob.addNew', 'Add New Domain'),
            icon: <Plus className="w-5 h-5" />,
            onClick: () => {},
            variant: 'primary' as const,
            iconOnly: false,
        },
    ]

    const handleAction = (action: string, id: string, parentId?: string) => {
        const isAllLob = id === 'ALL'
        const currentConfig = useAuthStore.getState().selectedConfig
        // Update global selectedConfig with flow context
        setSelectedConfig({
            ...currentConfig,
            lob: isAllLob ? null : parentId || id,
            sublob: isAllLob ? null : parentId ? id : null,
            productid: null,
            productname: null,
            riderid: null,
            prodtype: null,
            transactioncode: null,
            transactionname: null,
            calcstep: null,
            versionid: null,
            ratetype: null,
            from: 'LOBLEVEL',
        })

        if (action === 'Base Setup') {
            const url = parentId
                ? `/config/lob-setup/base-setup/${id}?lob=${parentId}`
                : `/config/lob-setup/base-setup/${id}`
            navigate(url)
        } else if (action === 'API Setup') {
            navigate('/config/api-config')
        } else if (action === 'STP Setup') {
            const url = parentId
                ? `/config/lob-setup/stp-setup/${id}?lob=${parentId}`
                : `/config/lob-setup/stp-setup/${id}`
            navigate(url)
        } else if (action === 'Transaction Setup') {
            const url = parentId
                ? `/config/lob-setup/base-setup/${id}/transactions?lob=${parentId}`
                : `/config/lob-setup/base-setup/${id}/transactions`
            navigate(url)
        }
    }

    const filteredLobs = useMemo(() => {
        const allLob = {
            id: 'ALL',
            name: t('config.lob.allLob', 'ALL'),
            code: 'ALL',
            productCount: lobs.reduce((acc, lob) => acc + lob.productCount, 0),
            icon: LayoutGrid,
            color: 'gray',
            subLobs: [],
        }

        const combinedLobs = [allLob, ...lobs]

        if (!searchTerm) return combinedLobs
        const term = searchTerm.toLowerCase()
        return combinedLobs.filter(
            (lob) =>
                lob.name.toLowerCase().includes(term) ||
                lob.code.toLowerCase().includes(term) ||
                lob.subLobs.some(
                    (sub) =>
                        sub.name.toLowerCase().includes(term) ||
                        sub.code?.toLowerCase().includes(term)
                )
        )
    }, [lobs, searchTerm, t])

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <LoadingPlaceholder
                    size="lg"
                    message={t(
                        'config.lob.loading',
                        'Syncing domain configurations...'
                    )}
                />
            </div>
        )
    }

    if (error) {
        return (
            <Card className="max-w-xl mx-auto mt-20 p-8 text-center">
                <div className="w-20 h-20 rounded-3xl bg-rose-50 dark:bg-rose-900/10 flex items-center justify-center mx-auto mb-6 border border-rose-100">
                    <AlertCircle className="w-10 h-10 text-rose-500" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                    {t('config.lob.syncFailed', 'Sync Failed')}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 mb-8">
                    {t(
                        'config.lob.syncFailedDesc',
                        'Unable to connect to the configuration server.'
                    )}
                </p>
                <Button
                    variant="primary"
                    size="lg"
                    icon={<RefreshCw className="w-5 h-5" />}
                    onClick={() => refetch()}
                >
                    {t('config.lob.retryConnection', 'Retry Connection')}
                </Button>
            </Card>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950">
            <div className="p-1 sm:px-4 lg:p-1 space-y-1">
                <ListingHeader
                    title={t('config.lob.title', 'Lines of Business')}
                    subtitle={t(
                        'config.lob.subtitle',
                        'Configure core domains and business rules across the enterprise.'
                    )}
                    icon={Landmark}
                    actions={headerActions}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'config.lob.searchPlaceholder',
                        'Search domains by name or code...'
                    )}
                />

                <div className="space-y-1.5 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    {filteredLobs.map((lob) => (
                        <div key={lob.id} className="animate-fade-in">
                            <CommonRow
                                name={lob.name}
                                productCount={lob.productCount}
                                icon={lob.icon}
                                color={lob.color}
                                isExpanded={expandedLobs[lob.id]}
                                onToggle={
                                    lob.subLobs.length > 0
                                        ? () => toggleLob(lob.id)
                                        : undefined
                                }
                                onAction={(action) =>
                                    handleAction(action, lob.id)
                                }
                            />
                            {expandedLobs[lob.id] && (
                                <div className="mt-1 space-y-1 animate-in slide-in-from-top-2 duration-300">
                                    {lob.subLobs.map((sub: SubLOBData) => (
                                        <CommonRow
                                            key={sub.id}
                                            name={sub.name}
                                            productCount={sub.productCount}
                                            icon={sub.icon}
                                            color={sub.color}
                                            isSubLob
                                            onAction={(action) =>
                                                handleAction(
                                                    action,
                                                    sub.id,
                                                    lob.id
                                                )
                                            }
                                        />
                                    ))}
                                    {lob.id !== 'ALL' ? (
                                        <div className="ml-8 sm:ml-14 py-0.5">
                                            <Button className="flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-primary-600 dark:text-primary-400 uppercase tracking-widest hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors">
                                                <Plus className="w-3.5 h-3.5" />{' '}
                                                {t(
                                                    'config.lob.registerSubLob',
                                                    'Register New Sub-LOB'
                                                )}
                                            </Button>
                                        </div>
                                    ) : null}
                                </div>
                            )}
                        </div>
                    ))}

                    {filteredLobs.length === 0 ? (
                        <div className="py-32 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-inner">
                            <div className="w-24 h-24 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center mx-auto mb-6 border border-white shadow-xl">
                                <Box className="w-10 h-10 text-slate-300" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
                                {t(
                                    'config.lob.noDomainsFound',
                                    'No Domains Found'
                                )}
                            </h3>
                            <p className="text-slate-500">
                                {t(
                                    'config.lob.noDomainsFoundDesc',
                                    'Try adjusting your search criteria.'
                                )}
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                className="mt-8 rounded-xl"
                                onClick={() => setSearchTerm('')}
                            >
                                {t('config.lob.clearSearch', 'Clear Search')}
                            </Button>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    )
}

export default LobSetup
