// Re-export from modules/banking for backwards compatibility
// Finance pages have been moved to src/modules/banking/pages/
// Direct imports should use @modules/banking/pages/* paths

// Only re-export modules that have barrel exports
export * from '@modules/banking/pages/Receipts'
export * from '@modules/banking/pages/CashDeposits'
export * from '@modules/banking/pages/BankGuarantees'
export * from '@modules/banking/pages/CreditLines'
export * from '@modules/banking/pages/PaymentBatch'
export * from '@modules/banking/pages/StampDuty'
export * from '@modules/banking/pages/Accounts'
export * from '@modules/banking/pages/AccountingSetup'
export * from '@modules/banking/pages/BankingDashboard'
export * from '@modules/banking/pages/BankMaster'

// Note: Payouts and Refunds should be imported directly:
// import { PayoutWorkspace } from '@modules/banking/pages/Payouts/PayoutWorkspace'
// import SaveRefund from '@modules/banking/pages/Refunds/SaveRefund'
