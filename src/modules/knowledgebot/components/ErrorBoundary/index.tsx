/**
 * Error Boundary Component for KnowledgeBot module
 * Catches JavaScript errors in child component tree and displays a fallback UI
 */
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { logger } from '@/utils/logger';
import { useTranslation } from '@/context/LanguageContext';

// Translation props injected by the wrapper
interface TranslationStrings {
  title: string;
  description: string;
  errorDetails: string;
  tryAgain: string;
}

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  translations?: TranslationStrings;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    logger.error('ErrorBoundary', 'ErrorBoundary caught an error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { translations } = this.props;
      const title = translations?.title || 'Something went wrong';
      const description = translations?.description || 'An unexpected error occurred. Please try refreshing the page or contact support if the problem persists.';
      const errorDetails = translations?.errorDetails || 'Error details';
      const tryAgain = translations?.tryAgain || 'Try Again';

      return (
        <Card variant="default" padding="lg" className="text-center">
          <div className="flex flex-col items-center py-8">
            <div className="p-4 rounded-full bg-red-100 dark:bg-red-900/20 mb-4">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
              {title}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md">
              {description}
            </p>
            {this.state.error && (
              <details className="mb-6 text-left w-full max-w-lg">
                <summary className="cursor-pointer text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                  {errorDetails}
                </summary>
                <pre className="mt-2 p-3 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs text-slate-600 dark:text-slate-400 overflow-auto">
                  {this.state.error.message}
                </pre>
              </details>
            )}
            <Button variant="primary" onClick={this.handleRetry} icon={<RefreshCw />}>
              {tryAgain}
            </Button>
          </div>
        </Card>
      );
    }

    return this.props.children;
  }
}

// Wrapper component that provides translations to the class component
export const TranslatedErrorBoundary: React.FC<Omit<Props, 'translations'>> = (props) => {
  const { t } = useTranslation();
  const translations: TranslationStrings = {
    title: t('knowledgehub.errorBoundary.title', 'Something went wrong'),
    description: t('knowledgehub.errorBoundary.description', 'An unexpected error occurred. Please try refreshing the page or contact support if the problem persists.'),
    errorDetails: t('knowledgehub.errorBoundary.errorDetails', 'Error details'),
    tryAgain: t('knowledgehub.errorBoundary.tryAgain', 'Try Again'),
  };
  return <ErrorBoundary {...props} translations={translations} />;
};

// HOC for wrapping functional components with error boundary (uses translated version)
export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  fallback?: ReactNode
): React.FC<P> {
  const WithErrorBoundary: React.FC<P> = (props) => (
    <TranslatedErrorBoundary fallback={fallback}>
      <WrappedComponent {...props} />
    </TranslatedErrorBoundary>
  );

  WithErrorBoundary.displayName = `WithErrorBoundary(${WrappedComponent.displayName || WrappedComponent.name || 'Component'})`;

  return WithErrorBoundary;
}

export default ErrorBoundary;
