import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { HelmetProvider } from 'react-helmet-async'
import { BrowserRouter } from 'react-router-dom'

import {
    FeedbackModalProvider,
    FeedbackProvider,
    Toast,
    ToastStack,
} from '@/components/ui/feedback'

import ErrorBoundary from './components/ErrorBoundary'
import { ScrollToTop } from './components/ui/ScrollToTop'
import { MODULES } from './config/modules'
import { LanguageProvider } from './context/LanguageContext'
import { queryClient } from './lib/queryClient'
import AppRoutes from './routes'
import { HydrationGate } from './routes/guards'

// ==============================================
// Console helpers for development
// ==============================================
// Expose module toggle functions to browser console
if (typeof window !== 'undefined') {
    // Enable KnowledgeHub module from console: showKnowledgeBot()
    ;(window as unknown as { showKnowledgeBot: () => void }).showKnowledgeBot =
        () => {
            sessionStorage.setItem('knowledgehub_enabled', 'true')
            MODULES.knowledgehub.enabled = true
            console.log(
                '✅ KnowledgeHub module enabled. Refresh the page to see it.'
            )
        }
    // Disable KnowledgeHub module from console: hideKnowledgeBot()
    ;(window as unknown as { hideKnowledgeBot: () => void }).hideKnowledgeBot =
        () => {
            sessionStorage.removeItem('knowledgehub_enabled')
            MODULES.knowledgehub.enabled = false
            console.log(
                '❌ KnowledgeHub module disabled. Refresh the page to hide it.'
            )
        }
}

// ==============================================
// App Component
// ==============================================

function App() {
    return (
        <HelmetProvider>
            <LanguageProvider>
                <QueryClientProvider client={queryClient}>
                    <FeedbackProvider>
                        <ErrorBoundary>
                            <HydrationGate>
                                <BrowserRouter
                                    future={{
                                        v7_startTransition: true,
                                        v7_relativeSplatPath: true,
                                    }}
                                >
                                    <ScrollToTop />
                                    <FeedbackModalProvider />
                                    <AppRoutes />
                                </BrowserRouter>
                            </HydrationGate>
                        </ErrorBoundary>

                        {/* Toast notifications */}
                        <Toast />
                        <ToastStack />

                        {/* React Query DevTools - only in development */}
                        <ReactQueryDevtools initialIsOpen={false} />
                    </FeedbackProvider>
                </QueryClientProvider>
            </LanguageProvider>
        </HelmetProvider>
    )
}

export default App
