import React from 'react'
import { ErrorBoundary } from '@/components/ui'
import { overridable } from '@/lib/overridable'
import { GHIQuotationListing } from './components/GHIQuotationListing'

export const GHIWorkspace = overridable('GHIWorkspace', () => {
    return (
        <ErrorBoundary label="GHI Workspace">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                <GHIQuotationListing showHeader />
            </div>
        </ErrorBoundary>
    )
})
