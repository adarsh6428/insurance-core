/**
 * QueryState - Unified state handler for TanStack Query results
 *
 * Automatically handles loading, error, and empty states from useQuery results.
 * Provides consistent UI patterns across the application with zero boilerplate.
 *
 * @example
 * const query = useApplicationsList();
 * return (
 *   <QueryState query={query} emptyMessage="No applications found">
 *     {(data) => data.map(app => <AppCard key={app.id} {...app} />)}
 *   </QueryState>
 * );
 */
import { ReactNode } from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { RefreshCw, AlertCircle, Inbox, WifiOff } from 'lucide-react'
import { Button } from './Button'
import { Loader } from './Loader'

// TanStack Query result shape
interface QueryResult<TData> {
    data: TData | undefined
    isLoading: boolean
    isFetching?: boolean
    isError: boolean
    error: Error | null
    refetch?: () => void
    isRefetching?: boolean
}

interface QueryStateProps<TData> {
    /** TanStack Query result object */
    query: QueryResult<TData>
    /** Render function for successful data */
    children: (data: TData) => ReactNode
    /** Custom loading component */
    loadingComponent?: ReactNode
    /** Custom error component */
    errorComponent?: ReactNode
    /** Custom empty component */
    emptyComponent?: ReactNode
    /** Icon for empty state */
    emptyIcon?: ReactNode
    /** Message for empty state */
    emptyMessage?: string
    /** Description for empty state */
    emptyDescription?: string
    /** Check if data is empty (default: checks array length or undefined) */
    isEmpty?: (data: TData) => boolean
    /** Size variant */
    size?: 'sm' | 'md' | 'lg'
    /** Additional className */
    className?: string
    /** Show skeleton instead of spinner while loading */
    skeleton?: ReactNode
    /** Show refetching indicator overlay */
    showRefetchIndicator?: boolean
}

const sizeConfig = {
    sm: {
        container: 'py-8',
        iconWrapper: 'w-12 h-12 rounded-xl',
        icon: 'w-6 h-6',
        title: 'text-sm',
        description: 'text-xs',
        spinner: 'w-8 h-8',
    },
    md: {
        container: 'py-12',
        iconWrapper: 'w-16 h-16 rounded-2xl',
        icon: 'w-8 h-8',
        title: 'text-base',
        description: 'text-sm',
        spinner: 'w-10 h-10',
    },
    lg: {
        container: 'py-16',
        iconWrapper: 'w-20 h-20 rounded-2xl',
        icon: 'w-10 h-10',
        title: 'text-lg',
        description: 'text-base',
        spinner: 'w-12 h-12',
    },
}

export function QueryState<TData>({
    query,
    children,
    loadingComponent,
    errorComponent,
    emptyComponent,
    emptyIcon,
    emptyMessage,
    emptyDescription,
    isEmpty,
    size = 'md',
    className,
    skeleton,
    showRefetchIndicator = true,
}: QueryStateProps<TData>) {
    const { t } = useTranslation()
    const config = sizeConfig[size]

    const {
        data,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
        isRefetching,
    } = query

    // Default isEmpty check
    const checkEmpty =
        isEmpty ??
        ((d: TData) => {
            if (d === undefined || d === null) return true
            if (Array.isArray(d)) return d.length === 0
            if (typeof d === 'object') return Object.keys(d).length === 0
            return false
        })

    // Map QueryState size to Loader size
    const getLoaderSize = (): 'sm' | 'md' | 'lg' => {
        if (size === 'sm') return 'sm'
        if (size === 'lg') return 'lg'
        return 'md'
    }

    // Loading state
    if (isLoading) {
        if (skeleton) return <>{skeleton}</>
        if (loadingComponent) return <>{loadingComponent}</>

        return (
            <div
                className={clsx(
                    config.container,
                    'text-center animate-fade-in',
                    className
                )}
            >
                <div className="flex flex-col items-center gap-4">
                    {/* Theme-aware loader from user preferences */}
                    <Loader size={getLoaderSize()} />
                    <div className="space-y-1">
                        <p
                            className={clsx(
                                config.title,
                                'font-medium text-slate-600 dark:text-slate-300'
                            )}
                        >
                            {t('common.loading', 'Loading...')}
                        </p>
                        <p
                            className={clsx(
                                config.description,
                                'text-slate-400 dark:text-slate-500'
                            )}
                        >
                            {t('common.pleaseWait', 'Please wait')}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    // Error state
    if (isError) {
        if (errorComponent) return <>{errorComponent}</>

        const isNetworkError =
            error?.message?.includes('Network') ||
            error?.message?.includes('fetch')
        const ErrorIcon = isNetworkError ? WifiOff : AlertCircle

        return (
            <div
                className={clsx(
                    config.container,
                    'text-center animate-fade-in',
                    className
                )}
            >
                <div className="flex flex-col items-center gap-4">
                    <div
                        className={clsx(
                            config.iconWrapper,
                            'flex items-center justify-center',
                            'bg-rose-100 dark:bg-rose-900/30'
                        )}
                    >
                        <ErrorIcon
                            className={clsx(
                                config.icon,
                                'text-rose-500 dark:text-rose-400'
                            )}
                        />
                    </div>
                    <div className="space-y-2 max-w-sm">
                        <p
                            className={clsx(
                                config.title,
                                'font-semibold text-slate-800 dark:text-slate-200'
                            )}
                        >
                            {isNetworkError
                                ? t('errors.networkError', 'Connection Error')
                                : t(
                                      'errors.somethingWentWrong',
                                      'Something went wrong'
                                  )}
                        </p>
                        <p
                            className={clsx(
                                config.description,
                                'text-slate-500 dark:text-slate-400'
                            )}
                        >
                            {error?.message ||
                                t(
                                    'errors.tryAgainLater',
                                    'Please try again later'
                                )}
                        </p>
                    </div>
                    {refetch && (
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<RefreshCw className="w-4 h-4" />}
                            onClick={() => refetch()}
                        >
                            {t('common.retry', 'Retry')}
                        </Button>
                    )}
                </div>
            </div>
        )
    }

    // Empty state
    if (data !== undefined && checkEmpty(data)) {
        if (emptyComponent) return <>{emptyComponent}</>

        return (
            <div
                className={clsx(
                    config.container,
                    'text-center animate-fade-in',
                    className
                )}
            >
                <div className="flex flex-col items-center gap-4">
                    <div
                        className={clsx(
                            config.iconWrapper,
                            'flex items-center justify-center',
                            'bg-slate-100 dark:bg-slate-800'
                        )}
                    >
                        {emptyIcon ? (
                            <span
                                className={clsx(
                                    config.icon,
                                    'text-slate-400 dark:text-slate-500 flex items-center justify-center'
                                )}
                            >
                                {emptyIcon}
                            </span>
                        ) : (
                            <Inbox
                                className={clsx(
                                    config.icon,
                                    'text-slate-400 dark:text-slate-500'
                                )}
                            />
                        )}
                    </div>
                    <div className="space-y-1">
                        <p
                            className={clsx(
                                config.title,
                                'font-medium text-slate-600 dark:text-slate-300'
                            )}
                        >
                            {emptyMessage ||
                                t('common.noData', 'No data available')}
                        </p>
                        {emptyDescription && (
                            <p
                                className={clsx(
                                    config.description,
                                    'text-slate-400 dark:text-slate-500'
                                )}
                            >
                                {emptyDescription}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        )
    }

    // Success state with data
    if (data === undefined) {
        return null
    }

    return (
        <div className="relative">
            {/* Refetching indicator */}
            {showRefetchIndicator && (isFetching || isRefetching) && (
                <div className="absolute top-2 right-2 z-10">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xs rounded-full shadow-md border border-slate-200 dark:border-slate-700">
                        <RefreshCw className="w-3.5 h-3.5 text-primary-500 animate-spin" />
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            {t('common.updating', 'Updating...')}
                        </span>
                    </div>
                </div>
            )}

            {/* Render children with data */}
            {children(data)}
        </div>
    )
}

QueryState.displayName = 'QueryState'

export default QueryState
