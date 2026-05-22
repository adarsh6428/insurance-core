import React from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { logger } from '@/utils/logger'

// =============================================================================
// Types
// =============================================================================

interface IErrorBoundaryProps {
    children: React.ReactNode
    /** Custom fallback to render instead of the default error UI */
    fallback?: React.ReactNode
    /** Called when an error is caught */
    onError?: (error: Error, info: React.ErrorInfo) => void
    /** Label shown above the error message - useful for identifying which section failed */
    label?: string
}

interface IErrorBoundaryState {
    hasError: boolean
    error: Error | null
}

// =============================================================================
// Default Fallback UI
// =============================================================================

interface IErrorFallbackProps {
    error: Error | null
    label?: string
    onReset: () => void
}

const ErrorFallback: React.FC<IErrorFallbackProps> = ({
    error,
    label,
    onReset,
}) => (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-6 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-800/40 dark:bg-rose-950/20">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-900/30">
            <AlertTriangle className="h-8 w-8 text-rose-500 dark:text-rose-400" />
        </div>

        <div className="max-w-sm space-y-2">
            {label && (
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-400 dark:text-rose-500">
                    {label}
                </p>
            )}
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                Something went wrong
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
                {error?.message ||
                    'An unexpected error occurred in this section.'}
            </p>
        </div>

        <div className="flex items-center gap-3">
            <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
            </button>
            <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600"
            >
                <Home className="h-3.5 w-3.5" />
                Go home
            </button>
        </div>
    </div>
)

// =============================================================================
// Error Boundary Class Component
// =============================================================================

export class ErrorBoundary extends React.Component<
    IErrorBoundaryProps,
    IErrorBoundaryState
> {
    constructor(props: IErrorBoundaryProps) {
        super(props)
        this.state = { hasError: false, error: null }
    }

    static getDerivedStateFromError(error: Error): IErrorBoundaryState {
        return { hasError: true, error }
    }

    componentDidCatch(error: Error, info: React.ErrorInfo): void {
        logger.error('[ErrorBoundary] Uncaught error', {
            error: error.message,
            componentStack: info.componentStack,
            label: this.props.label,
        })
        this.props.onError?.(error, info)
    }

    private handleReset = (): void => {
        this.setState({ hasError: false, error: null })
    }

    render(): React.ReactNode {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback
            }

            return (
                <ErrorFallback
                    error={this.state.error}
                    label={this.props.label}
                    onReset={this.handleReset}
                />
            )
        }

        return this.props.children
    }
}
