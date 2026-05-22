import { TableProperties, AlertTriangle, RefreshCw } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

// =============================================================================
// Types
// =============================================================================

interface IUWRatesTabProps {
    quotationId: string
}

// =============================================================================
// Component
// =============================================================================

export const UWRatesTab: React.FC<IUWRatesTabProps> = ({ quotationId }) => {
    const { t } = useTranslation()

    // GTL rate table follows the same pattern as GHI — placeholder for hook integration
    // In full implementation, this would use a useGTLUWRateTableData hook analogous to GHI

    return (
        <SectionCard
            icon={TableProperties}
            iconColor="text-indigo-600 dark:text-indigo-400"
            title={t('gtl.uw.endorsementRates', 'Endorsement Rates')}
            subtitle={`Plan: ${quotationId}`}
        >
            <div className="flex flex-col items-center justify-center py-12 gap-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center">
                    <TableProperties className="w-6 h-6 text-indigo-500 dark:text-indigo-400" />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-md">
                    {t(
                        'gtl.uw.ratesPlaceholder',
                        'Rate table management for GTL endorsement rates. Generate or view saved rates for this plan.'
                    )}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 text-center">
                    {t(
                        'gtl.uw.ratesComingSoon',
                        'Full rate table editor with per-mille and age-band rates will be available after DB setup.'
                    )}
                </p>
            </div>
        </SectionCard>
    )
}
