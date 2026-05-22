/**
 * HouseBankMasterPage - Read-only view of House Bank Master in Banking module
 *
 * Reuses HousebankPanel from config module in readOnly mode.
 * Data is managed in Config > Accounting Setup; this page provides read-only access for Banking users.
 *
 * NOTE: Cross-module import is intentional — avoids duplicating the panel component.
 * The panel's readOnly prop disables all mutation actions (add/edit/delete).
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Building2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
// Intentional cross-module import: reusing config panel in read-only mode
// eslint-disable-next-line @typescript-eslint/no-restricted-imports
import { HousebankPanel } from '@modules/config/pages/AccountingSetup/panels/HousebankPanel'

export const HouseBankMasterPage: React.FC = () => {
    const { t } = useTranslation()

    return (
        <div className="space-y-4">
            <PageHeader
                title={t('banking.houseBankMaster.title', 'House Bank Master')}
                subtitle={t(
                    'banking.houseBankMaster.subtitle',
                    'View house bank account configurations'
                )}
                icon={Building2}
            />
            <Card>
                <HousebankPanel readOnly />
            </Card>
        </div>
    )
}
