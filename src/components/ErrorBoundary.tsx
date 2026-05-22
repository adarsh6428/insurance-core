/**
 * ErrorBoundary - Catch and handle React component errors gracefully
 *
 * Usage: Wrap around routes or components that might throw errors
 * <ErrorBoundary fallback={<ErrorPage />}>
 *   <App />
 * </ErrorBoundary>
 */
import { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, RefreshCw, Home, Copy } from 'lucide-react'
import {
    withTranslation,
    type WithTranslation,
} from '@/context/LanguageContext'
import { Button, IconButton } from './ui/Button'
import { logger } from '@/utils/logger'
import { useModuleStore } from '@/store/moduleStore'
import { MODULES } from '@/config/modules'

interface Props extends WithTranslation {
    children: ReactNode
    fallback?: ReactNode
    onError?: (error: Error, errorInfo: ErrorInfo) => void
}

interface State {
    hasError: boolean
    error: Error | null
    errorInfo: ErrorInfo | null
}

class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props)
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
        }
    }

    static getDerivedStateFromError(error: Error): Partial<State> {
        return { hasError: true, error }
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
        this.setState({ errorInfo })

        // Log error to console in development
        if (import.meta.env.DEV) {
            console.error('[ErrorBoundary] error.message:', error?.message)
            console.error('[ErrorBoundary] error.stack:', error?.stack)
            console.error('[ErrorBoundary] error:', error)
            logger.error('ErrorBoundary', 'Caught an error', {
                error,
                errorInfo,
            })
        }

        // Call optional error handler
        this.props.onError?.(error, errorInfo)
    }

    handleReset = (): void => {
        this.setState({ hasError: false, error: null, errorInfo: null })
    }

    handleReload = (): void => {
        window.location.reload()
    }

    handleGoHome = (): void => {
        // Get selected module from store
        const selectedModule = useModuleStore.getState().selectedModule

        if (selectedModule && MODULES[selectedModule]) {
            // If module is selected and has a dashboard, redirect there
            window.location.href = MODULES[selectedModule].defaultRoute
        } else {
            // Otherwise, go to module selection page
            window.location.href = '/modules'
        }
    }

    render(): ReactNode {
        if (this.state.hasError) {
            // Use custom fallback if provided
            if (this.props.fallback) {
                return this.props.fallback
            }

            // Default error UI
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
                    <div className="max-w-md w-full bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 text-center">
                        {/* Error Icon */}
                        <div className="mx-auto w-16 h-16 rounded-full bg-rose-100 dark:bg-slate-800 flex items-center justify-center mb-6">
                            <AlertTriangle className="w-8 h-8 text-rose-600 dark:text-rose-400" />
                        </div>

                        {/* Error Message */}
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                            {this.props.t('errors.somethingWentWrong')}
                        </h1>
                        <p className="text-slate-600 dark:text-slate-400 mb-6">
                            {this.props.t('errors.unexpectedError')}
                        </p>

                        {/* Error Details (Development Only) */}
                        {import.meta.env.DEV && this.state.error && (
                            <details className="mb-6 text-left">
                                <summary className="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 flex items-center gap-2">
                                    {this.props.t('errors.errorDetails')}
                                    <IconButton
                                        variant="ghost"
                                        size="xs"
                                        onClick={(e) => {
                                            e.preventDefault()
                                            const text = [
                                                this.state.error?.toString(),
                                                this.state.errorInfo
                                                    ?.componentStack,
                                            ]
                                                .filter(Boolean)
                                                .join('\n')
                                            navigator.clipboard.writeText(text)
                                        }}
                                        aria-label="Copy error details"
                                        title="Copy error details"
                                        icon={<Copy className="w-3.5 h-3.5" />}
                                    />
                                </summary>
                                <div className="mt-2 p-3 bg-slate-100 dark:bg-slate-700 rounded-lg overflow-auto max-h-40">
                                    <pre className="text-xs text-rose-600 dark:text-rose-400 whitespace-pre-wrap">
                                        {this.state.error.toString()}
                                    </pre>
                                    {this.state.errorInfo?.componentStack && (
                                        <pre className="text-xs text-slate-500 dark:text-slate-400 mt-2 whitespace-pre-wrap">
                                            {
                                                this.state.errorInfo
                                                    .componentStack
                                            }
                                        </pre>
                                    )}
                                </div>
                            </details>
                        )}

                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <Button
                                variant="outline"
                                onClick={this.handleGoHome}
                                icon={<Home className="w-4 h-4" />}
                            >
                                {this.props.t('errors.goHome')}
                            </Button>
                            <Button
                                variant="primary"
                                onClick={this.handleReload}
                                icon={<RefreshCw className="w-4 h-4" />}
                            >
                                {this.props.t('errors.reloadPage')}
                            </Button>
                        </div>
                    </div>
                </div>
            )
        }

        return this.props.children
    }
}

export default withTranslation()(ErrorBoundary)
