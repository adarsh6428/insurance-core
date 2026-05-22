import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import {
    AccountingSection,
    ExecutionSection,
    CommunicationSection,
    StatusImpactSection,
    LockApplicabilitySection,
    OtherImpactsSection,
} from './components'
import { useExecutionSetup } from './hooks/useExecutionSetup'

export const ExecutionSetupPage: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const {
        // Toggle states
        accountingType,
        setAccountingType,
        executionType,
        setExecutionType,
        batchRules,
        communicationType,
        setCommunicationType,
        communicationRules,
        statusImpactType,
        setStatusImpactType,
        lockApplicabilityType,
        setLockApplicabilityType,

        // Table data
        statusImpactRows,
        lockRows,

        // Status Impact actions
        addStatusImpactRow,
        updateStatusImpactRow,
        removeStatusImpactRow,

        // Lock actions
        addLockRow,
        updateLockRow,
        removeLockRow,

        // Other impacts
        receiptCheck,
        setReceiptCheck,
        payoutImpact,
        setPayoutImpact,
        indirectTax,
        setIndirectTax,
        commissionImpact,
        setCommissionImpact,
        tdsApplicability,
        setTdsApplicability,

        // Save
        handleSaveDraft,
        handleCompleteAndSave,
    } = useExecutionSetup()

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
            {/* Header */}
            <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <IconButton
                    icon={<ArrowLeft className="w-5 h-5" />}
                    variant="ghost"
                    aria-label="Go back"
                    onClick={() => navigate(-1)}
                />
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {t('config.execution.pageTitle', 'Execution Setup')}
                </h1>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
                <AccountingSection
                    accountingType={accountingType}
                    onAccountingTypeChange={setAccountingType}
                />

                <ExecutionSection
                    executionType={executionType}
                    onExecutionTypeChange={setExecutionType}
                    batchRules={batchRules}
                />

                <CommunicationSection
                    communicationType={communicationType}
                    onCommunicationTypeChange={setCommunicationType}
                    communicationRules={communicationRules}
                />

                <StatusImpactSection
                    rows={statusImpactRows}
                    statusImpactType={statusImpactType}
                    onStatusImpactTypeChange={setStatusImpactType}
                    onAddRow={addStatusImpactRow}
                    onUpdateRow={updateStatusImpactRow}
                    onRemoveRow={removeStatusImpactRow}
                />

                <LockApplicabilitySection
                    rows={lockRows}
                    lockApplicabilityType={lockApplicabilityType}
                    onLockApplicabilityTypeChange={setLockApplicabilityType}
                    onAddRow={addLockRow}
                    onUpdateRow={updateLockRow}
                    onRemoveRow={removeLockRow}
                />

                <OtherImpactsSection
                    receiptCheck={receiptCheck}
                    onReceiptCheckChange={setReceiptCheck}
                    payoutImpact={payoutImpact}
                    onPayoutImpactChange={setPayoutImpact}
                    indirectTax={indirectTax}
                    onIndirectTaxChange={setIndirectTax}
                    commissionImpact={commissionImpact}
                    onCommissionImpactChange={setCommissionImpact}
                    tdsApplicability={tdsApplicability}
                    onTdsApplicabilityChange={setTdsApplicability}
                />
            </div>

            {/* Footer */}
            <div className="mx-4 mb-4 mt-1 flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3">
                <Button variant="outline" size="lg" onClick={handleSaveDraft}>
                    {t('config.execution.saveToDrafts', 'Save To Drafts')}
                </Button>
                <Button
                    variant="primary"
                    size="lg"
                    onClick={handleCompleteAndSave}
                >
                    {t('config.execution.completeAndSave', 'Complete & Save')}
                </Button>
            </div>
        </div>
    )
}
