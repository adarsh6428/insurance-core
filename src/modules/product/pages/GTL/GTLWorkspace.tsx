/**
 * GTL Workspace
 * Quotation & Policy listing for Group Term Life module
 * with Quotations/Policies tab bar.
 */
import { FileText, Plus, Shield } from 'lucide-react'
import React, { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { GTLPolicyListing } from './components/GTLPolicyListing'
import { GTLQuotationListing } from './components/GTLQuotationListing'
import { GTL_PRODUCT } from './constants/gtl'
import { useGTLStore } from './store/gtlStore'

type WorkspaceTab = 'quotations' | 'policies'

export const GTLWorkspace = overridable('GTLWorkspace', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [activeTab, setActiveTab] = useState<WorkspaceTab>('quotations')

    const handleNewQuote = useCallback(() => {
        useGTLStore.getState().reset()
        navigate(`/product/quote/LIFE/GTL/${GTL_PRODUCT.PRODUCT_ID}?sublob=GTL`)
    }, [navigate])

    return (
        <ErrorBoundary label="GTL Workspace">
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {t('gtl.workspace.title', 'GTL Workspace')}
                        </h1>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.workspace.subtitle',
                                'Group Term Life Insurance'
                            )}
                        </p>
                    </div>
                    {activeTab === 'quotations' && (
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Plus />}
                            onClick={handleNewQuote}
                        >
                            {t('gtl.workspace.newQuote', 'New Quotation')}
                        </Button>
                    )}
                </div>

                {/* Tab Bar */}
                <div className="mb-6 flex gap-1 border-b border-slate-200 dark:border-slate-700">
                    <button
                        type="button"
                        onClick={() => setActiveTab('quotations')}
                        className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === 'quotations'
                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                        <FileText className="w-4 h-4" />
                        {t('gtl.workspace.quotationsTab', 'Quotations')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('policies')}
                        className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === 'policies'
                                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                        <Shield className="w-4 h-4" />
                        {t('gtl.workspace.policiesTab', 'Policies')}
                    </button>
                </div>

                {/* Tab Content */}
                {activeTab === 'quotations' && (
                    <GTLQuotationListing showHeader={false} />
                )}
                {activeTab === 'policies' && <GTLPolicyListing />}
            </div>
        </ErrorBoundary>
    )
})
