import React, { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { Layout } from '@/components/layout/Layout'
import { SessionValidityProvider } from '@/context'
import { useTranslation } from '@/context/LanguageContext'

import {
    PageLoader,
    ProtectedRoute,
    PublicRoute,
    SmartHomeRedirect,
} from './guards'

// ==============================================
// Lazy loaded components for code splitting
// ==============================================

// Auth & Module Selection
const Login = lazy(() =>
    import('@/pages/Login').then((m) => ({ default: m.Login }))
)
const ModulePortal = lazy(() =>
    import('@/pages/ModulePortal').then((m) => ({ default: m.ModulePortal }))
)

// Main pages
const Dashboard = lazy(() =>
    import('@/components/Dashboard').then((m) => ({ default: m.Dashboard }))
)
const LOBPage = lazy(() => import('@/components/Products/LOBPage'))

// Product Module - New Business (Quote Wizard + Workspace)
const Quote = lazy(() =>
    import('@modules/product/pages/NewBusiness/Quote').then((m) => ({
        default: m.Quote,
    }))
)
const Proposal = lazy(() =>
    import('@modules/product/pages/NewBusiness/Proposal').then((m) => ({
        default: m.Proposal,
    }))
)
const NewBusinessWorkspace = lazy(() =>
    import('@modules/product/pages/NewBusiness/NewBusinessWorkspace').then(
        (m) => ({ default: m.NewBusinessWorkspace })
    )
)

// Product Module - Applications
const Applications = lazy(() =>
    import('@modules/product/components/Applications').then((m) => ({
        default: m.Applications,
    }))
)
const ApplicationDetail = lazy(() =>
    import('@modules/product/pages/ApplicationDetail').then((m) => ({
        default: m.ApplicationDetail,
    }))
)

// Banking Module (Finance Domain)
const Receipts = lazy(() =>
    import('@modules/banking/pages/Receipts').then((m) => ({
        default: m.Receipts,
    }))
)
const SaveReceipt = lazy(() =>
    import('@modules/banking/pages/Receipts/SaveReceipt').then((m) => ({
        default: m.SaveReceipt,
    }))
)
const ReceiptDetail = lazy(() =>
    import('@modules/banking/pages/Receipts/ReceiptDetail').then((m) => ({
        default: m.ReceiptDetail,
    }))
)
const CashDeposits = lazy(() =>
    import('@modules/banking/pages/CashDeposits').then((m) => ({
        default: m.CashDeposits,
    }))
)
const SaveCashDeposit = lazy(() =>
    import('@modules/banking/pages/CashDeposits/SaveCashDeposit').then((m) => ({
        default: m.SaveCashDeposit,
    }))
)
const CashDepositDetail = lazy(() =>
    import('@modules/banking/pages/CashDeposits/CashDepositDetail').then(
        (m) => ({ default: m.CashDepositDetail })
    )
)
const BankGuarantees = lazy(() =>
    import('@modules/banking/pages/BankGuarantees').then((m) => ({
        default: m.BankGuarantees,
    }))
)
const SaveBankGuarantee = lazy(() =>
    import('@modules/banking/pages/BankGuarantees/SaveBankGuarantee').then(
        (m) => ({ default: m.SaveBankGuarantee })
    )
)
const BankGuaranteeDetail = lazy(() =>
    import('@modules/banking/pages/BankGuarantees/BankGuaranteeDetail').then(
        (m) => ({ default: m.BankGuaranteeDetail })
    )
)
const CreditLines = lazy(() =>
    import('@modules/banking/pages/CreditLines').then((m) => ({
        default: m.CreditLines,
    }))
)
const SaveCreditLine = lazy(() =>
    import('@modules/banking/pages/CreditLines/SaveCreditLine').then((m) => ({
        default: m.SaveCreditLine,
    }))
)
const CreditLineDetail = lazy(() =>
    import('@modules/banking/pages/CreditLines/CreditLineDetail').then((m) => ({
        default: m.CreditLineDetail,
    }))
)
const BankMasterPage = lazy(() =>
    import('@modules/banking/pages/BankMaster').then((m) => ({
        default: m.BankMasterPage,
    }))
)
const HouseBankMasterPage = lazy(() =>
    import('@modules/banking/pages/HouseBankMaster').then((m) => ({
        default: m.HouseBankMasterPage,
    }))
)
const Payouts = lazy(() =>
    import('@modules/banking/pages/Payouts').then((m) => ({
        default: m.Payouts,
    }))
)
const PayoutWorkspace = lazy(() =>
    import('@modules/banking/pages/Payouts/PayoutWorkspace').then((m) => ({
        default: m.PayoutWorkspace,
    }))
)
const PayoutDetailView = lazy(() =>
    import('@modules/banking/pages/Payouts/PayoutDetailView').then((m) => ({
        default: m.PayoutDetailView,
    }))
)
const PaymentBatch = lazy(() =>
    import('@modules/banking/pages/PaymentBatch').then((m) => ({
        default: m.PaymentBatch,
    }))
)
const PaymentBatchDetail = lazy(() =>
    import('@modules/banking/pages/PaymentBatch/PaymentBatchDetail').then(
        (m) => ({ default: m.PaymentBatchDetail })
    )
)
const SaveRefund = lazy(
    () => import('@modules/banking/pages/Refunds/SaveRefund')
)
const StampDuty = lazy(() =>
    import('@modules/banking/pages/StampDuty').then((m) => ({
        default: m.StampDuty,
    }))
)
const SaveStampDuty = lazy(
    () => import('@modules/banking/pages/StampDuty/SaveStampDuty')
)
const StampDutyDetail = lazy(() =>
    import('@modules/banking/pages/StampDuty/StampDutyDetail').then((m) => ({
        default: m.StampDutyDetail,
    }))
)
const BankingDashboard = lazy(() =>
    import('@modules/banking/pages/BankingDashboard').then((m) => ({
        default: m.BankingDashboard,
    }))
)

// KnowledgeHub Module
const KnowledgeHubDashboard = lazy(() =>
    import('@modules/knowledgebot/pages/KnowledgeHub').then((m) => ({
        default: m.KnowledgeHub,
    }))
)
const KnowledgeUnits = lazy(() =>
    import('@modules/knowledgebot/pages/KnowledgeUnits').then((m) => ({
        default: m.KnowledgeUnits,
    }))
)
const KnowledgeUnitDetail = lazy(() =>
    import('@modules/knowledgebot/pages/KnowledgeUnits/KnowledgeUnitDetail').then(
        (m) => ({
            default: m.default,
        })
    )
)
const KnowledgeCategories = lazy(() =>
    import('@modules/knowledgebot/pages/Categories').then((m) => ({
        default: m.Categories,
    }))
)
const UploadContent = lazy(() =>
    import('@modules/knowledgebot/pages/Upload').then((m) => ({
        default: m.UploadContent,
    }))
)
const KnowledgeSearch = lazy(() =>
    import('@modules/knowledgebot/pages/Search').then((m) => ({
        default: m.default,
    }))
)
const KnowledgeAdmin = lazy(() =>
    import('@modules/knowledgebot/pages/Admin').then((m) => ({
        default: m.default,
    }))
)
const KnowledgeAnalytics = lazy(() =>
    import('@modules/knowledgebot/pages/Analytics').then((m) => ({
        default: m.default,
    }))
)
const KnowledgeChat = lazy(() =>
    import('@modules/knowledgebot/pages/Chat').then((m) => ({
        default: m.ChatPage,
    }))
)
const KnowledgeMetrics = lazy(() =>
    import('@modules/knowledgebot/pages/Metrics').then((m) => ({
        default: m.default,
    }))
)
const KnowledgeProcessing = lazy(() =>
    import('@modules/knowledgebot/pages/Processing').then((m) => ({
        default: m.default,
    }))
)
const KnowledgeTranscriptions = lazy(() =>
    import('@modules/knowledgebot/pages/Transcriptions').then((m) => ({
        default: m.default,
    }))
)
const ContentStudio = lazy(() =>
    import('@modules/knowledgebot/pages/ContentStudio').then((m) => ({
        default: m.default,
    }))
)
const KnowledgeWorkspace = lazy(() =>
    import('@modules/knowledgebot/pages/Workspace').then((m) => ({
        default: m.default,
    }))
)
const KnowledgeDocumentation = lazy(() =>
    import('@modules/knowledgebot/pages/Documentation').then((m) => ({
        default: m.default,
    }))
)
const GitKnowledgeChecker = lazy(() =>
    import('@modules/knowledgebot/pages/GitKnowledgeChecker').then((m) => ({
        default: m.default,
    }))
)

// Operations Domain
const ServiceRequestWorkspace = lazy(() =>
    import('@/pages/Operations/ServiceRequests/ServiceRequestWorkspace').then(
        (m) => ({ default: m.ServiceRequestWorkspace })
    )
)
const ServiceRequestDetailView = lazy(() =>
    import('@/pages/Operations/ServiceRequests/ServiceRequestDetailView').then(
        (m) => ({ default: m.ServiceRequestDetailView })
    )
)
const SaveServiceRequest = lazy(
    () => import('@/pages/Operations/ServiceRequests/SaveServiceRequest')
)
const ServiceRequestListing = lazy(() =>
    import('@/pages/Operations/ServiceRequests/ServiceRequestListing').then(
        (m) => ({ default: m.ServiceRequestListing })
    )
)

// Claims Domain
const ClaimsWorkspace = lazy(() =>
    import('@/pages/Claims').then((m) => ({ default: m.ClaimsWorkspace }))
)
const ClaimDetail = lazy(() =>
    import('@/pages/Claims').then((m) => ({ default: m.ClaimDetail }))
)
const IntimateNewClaim = lazy(() =>
    import('@/pages/Claims').then((m) => ({ default: m.IntimateNewClaim }))
)
const ClaimReports = lazy(() =>
    import('@/pages/Claims').then((m) => ({ default: m.ClaimReports }))
)
const ClaimsEnquiry = lazy(() =>
    import('@/pages/Claims').then((m) => ({ default: m.ClaimsEnquiry }))
)

// Accounts Domain (Banking Module)
const GeneralLedger = lazy(() =>
    import('@modules/banking/pages/Accounts').then((m) => ({
        default: m.GeneralLedger,
    }))
)
const AccountTransactions = lazy(() =>
    import('@modules/banking/pages/Accounts').then((m) => ({
        default: m.AccountTransactions,
    }))
)
const AccountingConfig = lazy(() =>
    import('@modules/config/pages/AccountingSetup').then((m) => ({
        default: m.AccountingConfig,
    }))
)
const AccountingListing = lazy(() =>
    import('@modules/banking/pages/Accounting').then((m) => ({
        default: m.AccountingListing,
    }))
)
const AccountingDetail = lazy(() =>
    import('@modules/banking/pages/Accounting/AccountingDetail').then((m) => ({
        default: m.AccountingDetail,
    }))
)

// Product Module - Policies
const Policies = lazy(() =>
    import('@modules/product/pages/Policies').then((m) => ({
        default: m.Policies,
    }))
)
const PolicyDetail = lazy(() =>
    import('@modules/product/pages/Policies/PolicyDetail').then((m) => ({
        default: m.PolicyDetail,
    }))
)

// Product Module - Endorsements
const Endorsements = lazy(() =>
    import('@modules/product/pages/Endorsements').then((m) => ({
        default: m.EndorsementsPage,
    }))
)
const EndorsementWorkspace = lazy(() =>
    import('@modules/product/pages/Endorsements').then((m) => ({
        default: m.EndorsementWorkspace,
    }))
)
const EndorsementDetailView = lazy(() =>
    import('@modules/product/pages/Endorsements').then((m) => ({
        default: m.EndorsementDetailView,
    }))
)
// EndorsementActionView removed — merged into EndorsementDetailView
const InitiateEndorsement = lazy(() =>
    import('@modules/product/pages/Endorsements').then((m) => ({
        default: m.InitiateEndorsement,
    }))
)
const EndorsementPaymentPage = lazy(() =>
    import('@modules/product/pages/Endorsements').then((m) => ({
        default: m.EndorsementPaymentPage,
    }))
)

// Product Module - GHI (Group Health Insurance)
const GHIWorkspace = lazy(() =>
    import('@modules/product/pages/GHI/GHIWorkspace').then((m) => ({
        default: m.GHIWorkspace,
    }))
)
const GHIQuotationDetail = lazy(() =>
    import('@modules/product/pages/GHI/GHIQuotationDetail').then((m) => ({
        default: m.GHIQuotationDetail,
    }))
)
const GHIUWReview = lazy(() =>
    import('@modules/product/pages/GHI/GHIUWReview').then((m) => ({
        default: m.GHIUWReview,
    }))
)
const GHIGroupDetail = lazy(() =>
    import('@modules/product/pages/GHI/GHIGroupDetail').then((m) => ({
        default: m.GHIGroupDetail,
    }))
)
const GHIMemberUpload = lazy(() =>
    import('@modules/product/pages/GHI/MemberDataUpload/GHIMemberUpload').then(
        (m) => ({ default: m.GHIMemberUpload })
    )
)

// GHI - Endorsements
const GHIEndorsementWorkspace = lazy(() =>
    import('@modules/product/pages/GHI/Endorsements/GHIEndorsementWorkspace').then(
        (m) => ({ default: m.GHIEndorsementWorkspace })
    )
)
const GHIEndorsementCreate = lazy(() =>
    import('@modules/product/pages/GHI/Endorsements/GHIEndorsementCreate').then(
        (m) => ({ default: m.GHIEndorsementCreate })
    )
)
const GHIEndorsementDetail = lazy(() =>
    import('@modules/product/pages/GHI/Endorsements/GHIEndorsementDetail').then(
        (m) => ({ default: m.GHIEndorsementDetail })
    )
)

// GHI - Renewal Workflow
const RenewalDashboard = lazy(() =>
    import('@modules/product/pages/GHI/Renewal/RenewalDashboard').then((m) => ({
        default: m.RenewalDashboard,
    }))
)
const RenewalComparison = lazy(() =>
    import('@modules/product/pages/GHI/Renewal/RenewalComparison').then(
        (m) => ({
            default: m.RenewalComparison,
        })
    )
)
const WhatIfModeler = lazy(() =>
    import('@modules/product/pages/GHI/Renewal/WhatIfModeler').then((m) => ({
        default: m.WhatIfModeler,
    }))
)

// GHI - Employee Portal
const EmployeeDashboard = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/EmployeeDashboard').then(
        (m) => ({ default: m.EmployeeDashboard })
    )
)
const HealthCardPage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/HealthCardPage').then(
        (m) => ({ default: m.HealthCardPage })
    )
)
const CoverageSummaryPage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/CoverageSummaryPage').then(
        (m) => ({ default: m.CoverageSummaryPage })
    )
)
const HospitalSearchPage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/HospitalSearchPage').then(
        (m) => ({ default: m.HospitalSearchPage })
    )
)
const PolicyDocumentsPage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/PolicyDocumentsPage').then(
        (m) => ({ default: m.PolicyDocumentsPage })
    )
)
const ClaimFilePage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/ClaimFilePage').then(
        (m) => ({ default: m.ClaimFilePage })
    )
)
const ClaimStatusPage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/ClaimStatusPage').then(
        (m) => ({ default: m.ClaimStatusPage })
    )
)
const ClaimHistoryPage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/ClaimHistoryPage').then(
        (m) => ({ default: m.ClaimHistoryPage })
    )
)
const DependentManagementPage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/DependentManagementPage').then(
        (m) => ({ default: m.DependentManagementPage })
    )
)
const SIUtilizationPage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/SIUtilizationPage').then(
        (m) => ({ default: m.SIUtilizationPage })
    )
)
const ProfilePage = lazy(() =>
    import('@modules/product/pages/GHI/EmployeePortal/ProfilePage').then(
        (m) => ({ default: m.ProfilePage })
    )
)

// GHI - HR Portal
const HRDashboard = lazy(() =>
    import('@modules/product/pages/GHI/HRPortal/HRDashboard').then((m) => ({
        default: m.HRDashboard,
    }))
)
const MemberCensusPage = lazy(() =>
    import('@modules/product/pages/GHI/HRPortal/MemberCensusPage').then(
        (m) => ({
            default: m.MemberCensusPage,
        })
    )
)
const HRAnalyticsDashboard = lazy(() =>
    import('@modules/product/pages/GHI/HRPortal/HRAnalyticsDashboard').then(
        (m) => ({ default: m.HRAnalyticsDashboard })
    )
)

// GHI - Broker Portal
const BrokerDashboard = lazy(() =>
    import('@modules/product/pages/GHI/BrokerPortal/BrokerDashboard').then(
        (m) => ({ default: m.BrokerDashboard })
    )
)
const BrokerPipeline = lazy(() =>
    import('@modules/product/pages/GHI/BrokerPortal/BrokerPipeline').then(
        (m) => ({ default: m.BrokerPipeline })
    )
)
const CommissionTracker = lazy(() =>
    import('@modules/product/pages/GHI/BrokerPortal/CommissionTracker').then(
        (m) => ({ default: m.CommissionTracker })
    )
)

// GHI - Policy Issuance
const PolicyIssuedView = lazy(() =>
    import('@modules/product/pages/GHI/PolicyIssuance/PolicyIssuedView').then(
        (m) => ({ default: m.PolicyIssuedView })
    )
)

// Claims Adjudication (GHI)
const GHIClaimsWorkspace = lazy(() =>
    import('@modules/product/pages/Claims/ClaimsWorkspace').then((m) => ({
        default: m.ClaimsWorkspace,
    }))
)
const GHIClaimDetail = lazy(() =>
    import('@modules/product/pages/Claims/ClaimDetail').then((m) => ({
        default: m.ClaimDetail,
    }))
)
const GHIClaimIntimate = lazy(() =>
    import('@modules/product/pages/Claims/ClaimIntimate').then((m) => ({
        default: m.ClaimIntimate,
    }))
)

// Product Module - GTL (Group Term Life)
const GTLWorkspace = lazy(() =>
    import('@modules/product/pages/GTL/GTLWorkspace').then((m) => ({
        default: m.GTLWorkspace,
    }))
)
const GTLQuotationDetail = lazy(() =>
    import('@modules/product/pages/GTL/GTLQuotationDetail').then((m) => ({
        default: m.GTLQuotationDetail,
    }))
)
const GTLUWReview = lazy(() =>
    import('@modules/product/pages/GTL/GTLUWReview').then((m) => ({
        default: m.GTLUWReview,
    }))
)
const GTLGroupDetail = lazy(() =>
    import('@modules/product/pages/GTL/GTLGroupDetail').then((m) => ({
        default: m.GTLGroupDetail,
    }))
)
const GTLMemberUpload = lazy(() =>
    import('@modules/product/pages/GTL/MemberDataUpload/GTLMemberUpload').then(
        (m) => ({ default: m.GTLMemberUpload })
    )
)
// GTL - Endorsements
const GTLEndorsementWorkspace = lazy(() =>
    import('@modules/product/pages/GTL/Endorsements/GTLEndorsementWorkspace').then(
        (m) => ({ default: m.GTLEndorsementWorkspace })
    )
)
const GTLEndorsementCreate = lazy(() =>
    import('@modules/product/pages/GTL/Endorsements/GTLEndorsementCreate').then(
        (m) => ({ default: m.GTLEndorsementCreate })
    )
)
const GTLEndorsementDetail = lazy(() =>
    import('@modules/product/pages/GTL/Endorsements/GTLEndorsementDetail').then(
        (m) => ({ default: m.GTLEndorsementDetail })
    )
)
// GTL - Renewal Workflow
const GTLRenewalDashboard = lazy(() =>
    import('@modules/product/pages/GTL/Renewal/GTLRenewalDashboard').then(
        (m) => ({
            default: m.GTLRenewalDashboard,
        })
    )
)
const GTLRenewalComparison = lazy(() =>
    import('@modules/product/pages/GTL/Renewal/GTLRenewalComparison').then(
        (m) => ({ default: m.GTLRenewalComparison })
    )
)
const GTLWhatIfModeler = lazy(() =>
    import('@modules/product/pages/GTL/Renewal/GTLWhatIfModeler').then((m) => ({
        default: m.GTLWhatIfModeler,
    }))
)
// GTL - Employee Portal
const GTLEmployeeDashboard = lazy(() =>
    import('@modules/product/pages/GTL/EmployeePortal/GTLEmployeeDashboard').then(
        (m) => ({ default: m.GTLEmployeeDashboard })
    )
)
const GTLCoveragePage = lazy(() =>
    import('@modules/product/pages/GTL/EmployeePortal/GTLCoveragePage').then(
        (m) => ({ default: m.GTLCoveragePage })
    )
)
const GTLClaimFilePage = lazy(() =>
    import('@modules/product/pages/GTL/EmployeePortal/GTLClaimFilePage').then(
        (m) => ({ default: m.GTLClaimFilePage })
    )
)
const GTLClaimStatusPage = lazy(() =>
    import('@modules/product/pages/GTL/EmployeePortal/GTLClaimStatusPage').then(
        (m) => ({ default: m.GTLClaimStatusPage })
    )
)
const GTLClaimHistoryPage = lazy(() =>
    import('@modules/product/pages/GTL/EmployeePortal/GTLClaimHistoryPage').then(
        (m) => ({ default: m.GTLClaimHistoryPage })
    )
)
const GTLNominationPage = lazy(() =>
    import('@modules/product/pages/GTL/EmployeePortal/GTLNominationPage').then(
        (m) => ({ default: m.GTLNominationPage })
    )
)
const GTLCOIPage = lazy(() =>
    import('@modules/product/pages/GTL/EmployeePortal/GTLCOIPage').then(
        (m) => ({ default: m.GTLCOIPage })
    )
)
const GTLProfilePage = lazy(() =>
    import('@modules/product/pages/GTL/EmployeePortal/GTLProfilePage').then(
        (m) => ({ default: m.GTLProfilePage })
    )
)
// GTL - HR Portal
const GTLHRDashboard = lazy(() =>
    import('@modules/product/pages/GTL/HRPortal/GTLHRDashboard').then((m) => ({
        default: m.GTLHRDashboard,
    }))
)
const GTLMemberCensusPage = lazy(() =>
    import('@modules/product/pages/GTL/HRPortal/GTLMemberCensusPage').then(
        (m) => ({ default: m.GTLMemberCensusPage })
    )
)
const GTLHRAnalyticsDashboard = lazy(() =>
    import('@modules/product/pages/GTL/HRPortal/GTLHRAnalyticsDashboard').then(
        (m) => ({ default: m.GTLHRAnalyticsDashboard })
    )
)
// GTL - Broker Portal
const GTLBrokerDashboard = lazy(() =>
    import('@modules/product/pages/GTL/BrokerPortal/GTLBrokerDashboard').then(
        (m) => ({ default: m.GTLBrokerDashboard })
    )
)
const GTLBrokerPipeline = lazy(() =>
    import('@modules/product/pages/GTL/BrokerPortal/GTLBrokerPipeline').then(
        (m) => ({ default: m.GTLBrokerPipeline })
    )
)
const GTLCommissionTracker = lazy(() =>
    import('@modules/product/pages/GTL/BrokerPortal/GTLCommissionTracker').then(
        (m) => ({ default: m.GTLCommissionTracker })
    )
)
// GTL - Policy Issuance
const GTLPolicyIssuedView = lazy(() =>
    import('@modules/product/pages/GTL/PolicyIssuance/GTLPolicyIssuedView').then(
        (m) => ({ default: m.GTLPolicyIssuedView })
    )
)
const GTLPolicyDetail = lazy(() =>
    import('@modules/product/pages/GTL/PolicyDetail/GTLPolicyDetail').then(
        (m) => ({ default: m.GTLPolicyDetail })
    )
)
// GTL - Claims
const GTLClaimsWorkspace = lazy(() =>
    import('@modules/product/pages/GTL/ClaimsAnalytics/GTLClaimsWorkspace').then(
        (m) => ({ default: m.GTLClaimsWorkspace })
    )
)
const GTLClaimDetail = lazy(() =>
    import('@modules/product/pages/GTL/ClaimsAnalytics/GTLClaimDetail').then(
        (m) => ({ default: m.GTLClaimDetail })
    )
)
const GTLClaimIntimate = lazy(() =>
    import('@modules/product/pages/GTL/ClaimsAnalytics/GTLClaimIntimate').then(
        (m) => ({ default: m.GTLClaimIntimate })
    )
)

// Product Module - Motor Insurance
const MotorWorkspace = lazy(() =>
    import('@modules/product/pages/Motor/MotorWorkspace').then((m) => ({
        default: m.MotorWorkspace,
    }))
)
const MotorQuotationDetail = lazy(() =>
    import('@modules/product/pages/Motor/MotorQuotationDetail').then((m) => ({
        default: m.MotorQuotationDetail,
    }))
)
const MotorUWReview = lazy(() =>
    import('@modules/product/pages/Motor/MotorUWReview').then((m) => ({
        default: m.MotorUWReview,
    }))
)
const MotorQuoteWizard = lazy(() =>
    import('@modules/product/pages/Motor/NewBusiness/MotorQuoteWizard').then(
        (m) => ({ default: m.MotorQuoteWizard })
    )
)
const MotorCustomerDashboard = lazy(() =>
    import('@modules/product/pages/Motor/CustomerPortal/MotorCustomerDashboard').then(
        (m) => ({ default: m.MotorCustomerDashboard })
    )
)
const MotorCustomerQuote = lazy(() =>
    import('@modules/product/pages/Motor/CustomerPortal/MotorCustomerQuote').then(
        (m) => ({ default: m.MotorCustomerQuote })
    )
)
const MotorRenewalWizard = lazy(() =>
    import('@modules/product/pages/Motor/Renewal/MotorRenewalWizard').then(
        (m) => ({ default: m.MotorRenewalWizard })
    )
)
const MotorProposalWizard = lazy(() =>
    import('@modules/product/pages/Motor/Proposal/MotorProposalWizard').then(
        (m) => ({ default: m.MotorProposalWizard })
    )
)
const MotorPolicyDetail = lazy(() =>
    import('@modules/product/pages/Motor/PolicyDetail/MotorPolicyDetail').then(
        (m) => ({ default: m.MotorPolicyDetail })
    )
)
const MotorClaimsWorkspace = lazy(() =>
    import('@modules/product/pages/Motor/ClaimsWorkspace/MotorClaimsWorkspace').then(
        (m) => ({ default: m.MotorClaimsWorkspace })
    )
)
const MotorClaimIntimate = lazy(() =>
    import('@modules/product/pages/Motor/ClaimsWorkspace/MotorClaimIntimate').then(
        (m) => ({ default: m.MotorClaimIntimate })
    )
)
const MotorClaimDetail = lazy(() =>
    import('@modules/product/pages/Motor/ClaimsWorkspace/MotorClaimDetail').then(
        (m) => ({ default: m.MotorClaimDetail })
    )
)
const MotorEndorsementWorkspace = lazy(() =>
    import('@modules/product/pages/Motor/Endorsements/MotorEndorsementWorkspace').then(
        (m) => ({ default: m.MotorEndorsementWorkspace })
    )
)
const MotorEndorsementCreate = lazy(() =>
    import('@modules/product/pages/Motor/Endorsements/MotorEndorsementCreate').then(
        (m) => ({ default: m.MotorEndorsementCreate })
    )
)
const MotorEndorsementDetail = lazy(() =>
    import('@modules/product/pages/Motor/Endorsements/MotorEndorsementDetail').then(
        (m) => ({ default: m.MotorEndorsementDetail })
    )
)
const MotorCustomerPolicyView = lazy(() =>
    import('@modules/product/pages/Motor/CustomerPortal/MotorPolicyView').then(
        (m) => ({ default: m.MotorPolicyView })
    )
)
const MotorClaimStatus = lazy(() =>
    import('@modules/product/pages/Motor/CustomerPortal/MotorClaimStatus').then(
        (m) => ({ default: m.MotorClaimStatus })
    )
)
const MotorCustomerDocuments = lazy(() =>
    import('@modules/product/pages/Motor/CustomerPortal/MotorDocuments').then(
        (m) => ({ default: m.MotorDocuments })
    )
)
const MotorRequestEndorsement = lazy(() =>
    import('@modules/product/pages/Motor/CustomerPortal/MotorRequestEndorsement').then(
        (m) => ({ default: m.MotorRequestEndorsement })
    )
)

// Product Module - Health Insurance (Demo)
const HealthInsuranceWorkspace = lazy(() =>
    import('@modules/product/pages/HealthInsurance/HealthWorkspace').then(
        (m) => ({ default: m.HealthWorkspace })
    )
)
const HealthPolicyDetail = lazy(() =>
    import('@modules/product/pages/HealthInsurance/PolicyDetail/HealthPolicyDetail').then(
        (m) => ({ default: m.HealthPolicyDetail })
    )
)
const HealthEndorsementWorkspace = lazy(() =>
    import('@modules/product/pages/HealthInsurance/Endorsements/HealthEndorsementWorkspace').then(
        (m) => ({ default: m.HealthEndorsementWorkspace })
    )
)
const HealthEndorsementDetail = lazy(() =>
    import('@modules/product/pages/HealthInsurance/Endorsements/HealthEndorsementDetail').then(
        (m) => ({ default: m.HealthEndorsementDetail })
    )
)
const HealthEndorsementCreate = lazy(() =>
    import('@modules/product/pages/HealthInsurance/Endorsements/HealthEndorsementCreate').then(
        (m) => ({ default: m.HealthEndorsementCreate })
    )
)
const HealthRenewalWizard = lazy(() =>
    import('@modules/product/pages/HealthInsurance/Renewal/HealthRenewalWizard').then(
        (m) => ({ default: m.HealthRenewalWizard })
    )
)

// Reinsurance Module - Masters
const RiCountries = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.Countries,
    }))
)
const RiCurrencies = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.Currencies,
    }))
)
const RiReinsurers = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.Reinsurers,
    }))
)
const RiFrn = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.FRN,
    }))
)
const RiBrokers = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.Brokers,
    }))
)
const RiPeriods = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.Periods,
    }))
)
const RiRatingAgencies = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.RatingAgencies,
    }))
)
const RiReinsurerRatings = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.ReinsurerRatings,
    }))
)
const RiProducts = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.Products,
    }))
)
const RiProductCoverMapping = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.ProductCoverMapping,
    }))
)
const RiProductRiGroupMapping = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.ProductRiGroupMapping,
    }))
)
const RiGrading = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.GradingPage,
    }))
)
const RiPMLConfig = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.PMLConfigPage,
    }))
)
const RiPiGnpi = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.PiGnpi,
    }))
)
const RiCoverageGroup = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.RICoverageGroup,
    }))
)
const RiCoverageGroupMapping = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.RICoverageGroupMapping,
    }))
)
const RiProductConfig = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.RIProductConfig,
    }))
)
const ProductCessionListPage = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.ProductCessionListPage,
    }))
)
const RiReinsuranceProduct = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.ReinsuranceProduct,
    }))
)
const RiGroupsMaster = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.RiGroups,
    }))
)
const RiAddCessionPage = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.AddCessionPage,
    }))
)

const RiAttrMapPage = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.AttrMapPage,
    }))
)

// Reinsurance Module - Help & Documentation
const RiApplicationGuide = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.ApplicationGuide,
    }))
)
const RiFunctionalGuide = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.FunctionalGuide,
    }))
)
const RiDocumentation = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.Documentation,
    }))
)
const RiApiReference = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.ApiReference,
    }))
)
const RiDatabaseSchema = lazy(() =>
    import('@modules/reinsurance/pages/Masters').then((m) => ({
        default: m.DatabaseSchema,
    }))
)

// Reinsurance Module - Arrangements
const RiTreaties = lazy(() =>
    import('@modules/reinsurance/pages/Arrangements').then((m) => ({
        default: m.Treaties,
    }))
)
const RiPrograms = lazy(() =>
    import('@modules/reinsurance/pages/Arrangements').then((m) => ({
        default: m.Programs,
    }))
)
const RiFacultativePlacements = lazy(() =>
    import('@modules/reinsurance/pages/Arrangements').then((m) => ({
        default: m.FacultativePlacements,
    }))
)
const RiRetrocessions = lazy(() =>
    import('@modules/reinsurance/pages/Arrangements').then((m) => ({
        default: m.Retrocessions,
    }))
)
const RiTreatyOpeningBalances = lazy(() =>
    import('@modules/reinsurance/pages/Arrangements').then((m) => ({
        default: m.TreatyOpeningBalances,
    }))
)

// Reinsurance Module - Underwriting
const RiProposalOverrides = lazy(() =>
    import('@modules/reinsurance/pages/Underwriting').then((m) => ({
        default: m.ProposalOverrides,
    }))
)
const RiAlterCessions = lazy(() =>
    import('@modules/reinsurance/pages/Underwriting').then((m) => ({
        default: m.AlterCessions,
    }))
)

// Reinsurance Module - Claims
const RiCatastrophicClaims = lazy(() =>
    import('@modules/reinsurance/pages/Claims').then((m) => ({
        default: m.CatastrophicClaims,
    }))
)
const RiClaimDetails = lazy(() =>
    import('@modules/reinsurance/pages/Claims').then((m) => ({
        default: m.ClaimDetails,
    }))
)
const RiRiskXlRecovery = lazy(() =>
    import('@modules/reinsurance/pages/Claims').then((m) => ({
        default: m.RiskXlRecoveryPage,
    }))
)
const RiStopLossXl = lazy(() =>
    import('@modules/reinsurance/pages/Claims').then((m) => ({
        default: m.StopLossXlPage,
    }))
)
const RiPla = lazy(() =>
    import('@modules/reinsurance/pages/Claims').then((m) => ({
        default: m.PlaPage,
    }))
)
const RiCla = lazy(() =>
    import('@modules/reinsurance/pages/Claims').then((m) => ({
        default: m.ClaPage,
    }))
)

// Reinsurance Module - Accounting
const RiTreatyAccounting = lazy(() =>
    import('@modules/reinsurance/pages/Accounting').then((m) => ({
        default: m.TreatyAccountingPage,
    }))
)
const RiSettlements = lazy(() =>
    import('@modules/reinsurance/pages/Accounting').then((m) => ({
        default: m.SettlementsPage,
    }))
)
const RiGlEntries = lazy(() =>
    import('@modules/reinsurance/pages/Accounting').then((m) => ({
        default: m.GlEntriesPage,
    }))
)
const RiPortfolioTransfers = lazy(() =>
    import('@modules/reinsurance/pages/Accounting').then((m) => ({
        default: m.PortfolioTransfersPage,
    }))
)
const RiStatementsOfAccount = lazy(() =>
    import('@modules/reinsurance/pages/Accounting').then((m) => ({
        default: m.StatementsOfAccountPage,
    }))
)
const RiCashCalls = lazy(() =>
    import('@modules/reinsurance/pages/Accounting').then((m) => ({
        default: m.CashCallsPage,
    }))
)
const RiReceipts = lazy(() =>
    import('@modules/reinsurance/pages/Accounting').then((m) => ({
        default: m.RiReceiptsPage,
    }))
)

// Reinsurance Module - Enquiry
const RiPolicyEnquiry = lazy(() =>
    import('@modules/reinsurance/pages/Enquiry').then((m) => ({
        default: m.PolicyEnquiryPage,
    }))
)
const RiClaimsEnquiry = lazy(() =>
    import('@modules/reinsurance/pages/Enquiry').then((m) => ({
        default: m.ClaimsEnquiryPage,
    }))
)
const RiClaimDetail = lazy(() =>
    import('@modules/reinsurance/pages/Enquiry').then((m) => ({
        default: m.ClaimDetailPage,
    }))
)

// Reinsurance Module - Performance
const RiExposureAnalysis = lazy(() =>
    import('@modules/reinsurance/pages/Performance').then((m) => ({
        default: m.ExposureAnalysis,
    }))
)
const RiTreatyPerformance = lazy(() =>
    import('@modules/reinsurance/pages/Performance').then((m) => ({
        default: m.TreatyPerformance,
    }))
)
const RiNonProportionalPerformance = lazy(() =>
    import('@modules/reinsurance/pages/Performance').then((m) => ({
        default: m.NonProportionalPerformance,
    }))
)

// Reinsurance Module - Reports
const RiEntityReports = lazy(() =>
    import('@modules/reinsurance/pages/Reports').then((m) => ({
        default: m.EntityReports,
    }))
)
const RiAllocationRecovery = lazy(() =>
    import('@modules/reinsurance/pages/Reports').then((m) => ({
        default: m.AllocationRecovery,
    }))
)
const RiAccountingReports = lazy(() =>
    import('@modules/reinsurance/pages/Reports').then((m) => ({
        default: m.AccountingReports,
    }))
)
const RiBordereauxReports = lazy(() =>
    import('@modules/reinsurance/pages/Reports').then((m) => ({
        default: m.BordereauxReports,
    }))
)
const RiGlReports = lazy(() =>
    import('@modules/reinsurance/pages/Reports').then((m) => ({
        default: m.GlReports,
    }))
)
const RiIrdaReports = lazy(() =>
    import('@modules/reinsurance/pages/Reports').then((m) => ({
        default: m.IrdaReports,
    }))
)

// Reinsurance Module - Dashboard
const RiDashboard = lazy(() =>
    import('@modules/reinsurance/pages/Dashboard').then((m) => ({
        default: m.ReinsuranceDashboard,
    }))
)

// Reinsurance Module - Settings
const RiRoleManagement = lazy(() =>
    import('@modules/reinsurance/pages/Settings').then((m) => ({
        default: m.RoleManagement,
    }))
)
const RiMenuManagement = lazy(() =>
    import('@modules/reinsurance/pages/Settings').then((m) => ({
        default: m.MenuManagement,
    }))
)

// Config Module - Product Configuration
const ConfigDashboard = lazy(
    () => import('@modules/config/pages/ConfigDashboard')
)
const ConfigCacheManagement = lazy(() =>
    import('@modules/config/pages/CacheManagement').then((m) => ({
        default: m.CacheManagementPage,
    }))
)
const ConfigProductList = lazy(() =>
    import('@modules/config/pages/ProductList').then((m) => ({
        default: m.default,
    }))
)
const ConfigRateTableList = lazy(() =>
    import('@modules/config/pages/RateTable/RateTableList').then((m) => ({
        default: m.default,
    }))
)
const ConfigFormulaList = lazy(() =>
    import('@/modules/config/pages/Formula/FormulaList').then((m) => ({
        default: m.FormulaList,
    }))
)
const ConfigFunctionsList = lazy(() =>
    import('@/modules/config/pages/Functions/FunctionsList').then((m) => ({
        default: m.default,
    }))
)
const ConfigValidationRuleList = lazy(() =>
    import('@modules/config/pages/Validations/ValidationRuleList').then(
        (m) => ({
            default: m.default,
        })
    )
)
const StatusMappingPage = lazy(() =>
    import('@modules/config/pages/StatusMapping/StatusMappingPage').then(
        (m) => ({
            default: m.default,
        })
    )
)
const ExecutionSetupPage = lazy(() =>
    import('@modules/config/pages/LobSetup/ExecutionSetup/ExecutionSetupPage').then(
        (m) => ({
            default: m.ExecutionSetupPage,
        })
    )
)
const BatchRulePage = lazy(() =>
    import('@modules/config/pages/LobSetup/ExecutionSetup/components/BatchRulePage').then(
        (m) => ({
            default: m.BatchRulePage,
        })
    )
)
const CommunicationRulePage = lazy(() =>
    import('@modules/config/pages/LobSetup/ExecutionSetup/components/CommunicationRulePage').then(
        (m) => ({
            default: m.CommunicationRulePage,
        })
    )
)
const ConfigSuitabilityList = lazy(() =>
    import('@modules/config/pages/SuitabilityList').then((m) => ({
        default: m.SuitabilityList,
    }))
)
const ConfigSuitabilityGrids = lazy(() =>
    import('@modules/config/pages/SuitabilityGridsPage').then((m) => ({
        default: m.SuitabilityGridsPage,
    }))
)
const ConfigSuitabilitySets = lazy(() =>
    import('@modules/config/pages/SuitabilitySetsPage').then((m) => ({
        default: m.SuitabilitySetsPage,
    }))
)
const ConfigSuitabilityKeywords = lazy(() =>
    import('@modules/config/pages/SuitabilityKeywordsPage').then((m) => ({
        default: m.SuitabilityKeywordsPage,
    }))
)
const ConfigSource = lazy(() =>
    import('@/modules/config/pages/Source/SourceConfig').then((m) => ({
        default: m.SourceConfig,
    }))
)
const ConfigSubSource = lazy(() =>
    import('@modules/config/pages/Source/SubSource').then((m) => ({
        default: m.SubSource,
    }))
)
const ConfigTemplate = lazy(() =>
    import('@modules/config/pages/Template/TemplatePage').then((m) => ({
        default: m.TemplatePage,
    }))
)
const ConfigTemplateDetail = lazy(() =>
    import('@modules/config/pages/Template/TemplateDetailPage').then((m) => ({
        default: m.TemplateDetailPage,
    }))
)
const ConfigTemplateProductDetail = lazy(() =>
    import('@modules/config/pages/Template/ProductConfig').then((m) => ({
        default: m.ProductDetailPage,
    }))
)
const ConfigTemplateProductConfigDetail = lazy(() =>
    import('@modules/config/pages/Template/ProductConfig').then((m) => ({
        default: m.ProductConfigDetailPage,
    }))
)
const ConfigTemplateProposalDetail = lazy(() =>
    import('@modules/config/pages/Template/ProposalConfig').then((m) => ({
        default: m.ProposalDetailPage,
    }))
)
const ConfigTemplateProposalKeywords = lazy(() =>
    import('@modules/config/pages/Template/ProposalConfig/ProposalKeywords').then(
        (m) => ({
            default: m.ProposalKeywordsPage,
        })
    )
)
const ConfigTemplateRiderListing = lazy(() =>
    import('@modules/config/pages/Template/ProductConfig/Riders').then((m) => ({
        default: m.RiderListingPage,
    }))
)
const ConfigTemplateRiderDetails = lazy(() =>
    import('@modules/config/pages/Template/ProductConfig/Riders').then((m) => ({
        default: m.RiderDetailsPage,
    }))
)
const ConfigTemplateFundListing = lazy(() =>
    import('@modules/config/pages/Template/ProductConfig/Funds').then((m) => ({
        default: m.FundListingPage,
    }))
)
const ConfigTemplateFundDetails = lazy(() =>
    import('@modules/config/pages/Template/ProductConfig/Funds').then((m) => ({
        default: m.FundDetailsPage,
    }))
)
const ConfigTemplateFundMoreDetails = lazy(() =>
    import('@modules/config/pages/Template/ProductConfig/Funds').then((m) => ({
        default: m.FundMoreDetailsPage,
    }))
)
const ConfigSectionDetail = lazy(() =>
    import('@modules/config/pages/Template/SectionDetail/SectionDetailPage').then(
        (m) => ({
            default: m.SectionDetailPage,
        })
    )
)
const ConfigVariationPage = lazy(() =>
    import('@modules/config/pages/Template/Variation/VariationPage').then(
        (m) => ({
            default: m.VariationPage,
        })
    )
)
const ConfigContentDetail = lazy(() =>
    import('@modules/config/pages/Template/ContentDetailPage').then((m) => ({
        default: m.ContentDetailPage,
    }))
)
const ConfigTemplateProductAccess = lazy(() =>
    import('@modules/product/pages/TemplateProducts').then((m) => ({
        default: m.TemplateProductsPage,
    }))
)
const ConfigNewKeywordListV1 = lazy(() =>
    import('@modules/config/pages/NewKeywordListV1/NewKeywordListV1').then(
        (m) => ({
            default: m.default,
        })
    )
)
const ConfigProductSetup = lazy(() =>
    import('@modules/config/pages/ProductSetup/ProductSetupList').then((m) => ({
        default: m.default,
    }))
)
const ConfigProductVersionList = lazy(() =>
    import('@modules/config/pages/ProductSetup/ProductVersionList').then(
        (m) => ({ default: m.default })
    )
)
const ConfigProductUINDetails = lazy(() =>
    import('@modules/config/pages/UINDetails/UINDetailsPage').then((m) => ({
        default: m.default,
    }))
)
const ConfigProductCodeMap = lazy(() =>
    import('@modules/config/pages/ProductCodeMap/ProductCodeMapPage').then(
        (m) => ({
            default: m.default,
        })
    )
)
const ConfigLobSetup = lazy(() =>
    import('@modules/config/pages/LobSetup/LobSetup').then((m) => ({
        default: m.default,
    }))
)
const ConfigBaseSetup = lazy(() =>
    import('@modules/config/pages/LobSetup/BaseSetup').then((m) => ({
        default: m.default,
    }))
)
const ConfigProductTesting = lazy(() =>
    import('@modules/config/pages/ProductTestingV1').then((m) => ({
        default: m.default,
    }))
)
const ConfigStpSetup = lazy(() =>
    import('@modules/config/pages/STPRules/StpSetup').then((m) => ({
        default: m.default,
    }))
)
const ConfigTransactionMaster = lazy(() =>
    import('@modules/config/pages/LobSetup/TransactionMaster').then((m) => ({
        default: m.TransactionMaster,
    }))
)
const ConfigLobMasters = lazy(() =>
    import('@modules/config/pages/LobSetup/LobMasters').then((m) => ({
        default: m.default,
    }))
)
const ConfigTermsAndConditions = lazy(() =>
    // import('@modules/config/pages/TermsAndConditionsList').then((m) => ({
    import('@modules/config/pages/TermsAndConditionsList/index.ts').then(
        (m) => ({
            default: m.TermsAndConditionsList,
        })
    )
)
const ConfigPartnerConfig = lazy(() =>
    import('@modules/config/pages/PartnerConfigList').then((m) => ({
        default: m.PartnerConfigList,
    }))
)
const ConfigPartnerAttributes = lazy(() =>
    import('@modules/config/pages/PartnerAttributePage').then((m) => ({
        default: m.PartnerAttributePage,
    }))
)
// STP Rules
const ConfigSTPRulesGroupsSets = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPRulesGroupsSets,
    }))
)
const ConfigSTPRuleDetail = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPRuleDetail,
    }))
)
const ConfigSTPMapping = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPMapping,
    }))
)
const ConfigSTPMappingDetail = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPMappingDetail,
    }))
)
const ConfigSTPMedicalGrid = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPMedicalGrid,
    }))
)
const ConfigSTPMedicalGridDetail = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPMedicalGridDetail,
    }))
)
const ConfigSTPSources = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPSources,
    }))
)
const ConfigSTPSubSource = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPSubSource,
    }))
)
const ConfigSTPTemplates = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPTemplates,
    }))
)
const ConfigSTPTemplateDetail = lazy(() =>
    import('@modules/config/pages/STPRules').then((m) => ({
        default: m.STPTemplateDetail,
    }))
)
// Workflow Setup
const WorkflowSetupList = lazy(() =>
    import('@modules/config/pages/WorkflowSetup').then((m) => ({
        default: m.WorkflowSetupList,
    }))
)
const WorkflowLobSetup = lazy(() =>
    import('@modules/config/pages/WorkflowSetup').then((m) => ({
        default: m.WorkflowLobSetup,
    }))
)
const WorkflowSetupDetail = lazy(() =>
    import('@modules/config/pages/WorkflowSetup').then((m) => ({
        default: m.WorkflowSetupDetail,
    }))
)
const WorkflowTransitions = lazy(() =>
    import('@modules/config/pages/WorkflowSetup').then((m) => ({
        default: m.WorkflowTransitions,
    }))
)
const ConfigUWRates = lazy(() =>
    import('@modules/config/pages/UWConfig').then((m) => ({
        default: m.UWRates,
    }))
)
const ConfigUWRateTable = lazy(() =>
    import('@modules/config/pages/UWConfig').then((m) => ({
        default: m.UWRateTable,
    }))
)
const ConfigUWRatesAccountVerification = lazy(() =>
    import('@modules/config/pages/UWConfig').then((m) => ({
        default: m.UWRatesAccountVerification,
    }))
)
const ConfigUWValidations = lazy(() =>
    import('@modules/config/pages/UWConfig').then((m) => ({
        default: m.UWValidations,
    }))
)
const CessionConfig = lazy(() =>
    import('@modules/reinsurance/pages/Masters/CessionConfig').then((m) => ({
        default: m.CessionConfig,
    }))
)
// Config Module - Admin - DB Export
const ConfigDBExport = lazy(() =>
    import('@modules/config/pages/ADMIN/DBEXPORT').then((m) => ({
        default: m.DBExportPage,
    }))
)
// Config Module - Keyword Sets
const ConfigKeywordSets = lazy(() =>
    import('@modules/config/pages/KeywordSet/KeywordSetPage').then((m) => ({
        default: m.KeywordSetPage,
    }))
)
// Config Module - Document Config
const ConfigDocConfig = lazy(() =>
    import('@modules/config/pages/DocConfig/DocConfigPage').then((m) => ({
        default: m.DocConfigPage,
    }))
)
// Config Module - Document Config Detail
const ConfigDocConfigDetail = lazy(() =>
    import('@modules/config/pages/DocConfig/DocConfigDetailPage').then((m) => ({
        default: m.DocConfigDetailPage,
    }))
)
// Config Module - Document Config Next Page
const ConfigDocConfigNext = lazy(() =>
    import('@modules/config/pages/DocConfig/DocConfigNextPage').then((m) => ({
        default: m.DocConfigNextPage,
    }))
)
// Config Module - Document Config Template Selection
const DocConfigTemplateSelectionPage = lazy(() =>
    import('@/modules/config/pages/DocConfig/components/TemplateSelectionPage').then(
        (m) => ({
            default: m.TemplateSelectionPage,
        })
    )
)
// Config Module - Document Config Template Editor
const DocConfigTemplateEditorPage = lazy(() =>
    import('@/modules/config/pages/DocConfig/components/TemplateEditorPage').then(
        (m) => ({
            default: m.TemplateEditorPage,
        })
    )
)
const DocConfigVariantColumnPage = lazy(() =>
    import('@/modules/config/pages/DocConfig/components/VariantColumnConfig').then(
        (m) => ({
            default: m.VariantColumnConfig,
        })
    )
)
// Config Module - API Config
const ConfigApiConfig = lazy(() =>
    import('@modules/config/pages/APIconfig/APIConfig').then((m) => ({
        default: m.APIConfig,
    }))
)
// Config Module - Add/Edit API (full-page form)
const ConfigAddApi = lazy(() =>
    import('@modules/config/pages/APIconfig/AddApiPage').then((m) => ({
        default: m.AddApiPage,
    }))
)
// Config Module - API Mapping
const ConfigApiMapping = lazy(() =>
    import('@modules/config/pages/APIconfig/ApiMappingView').then((m) => ({
        default: m.ApiMappingView,
    }))
)
// Config Module - Partner Mapping
const ConfigPartnerMapping = lazy(() =>
    import('@modules/config/pages/APIconfig/PartnerMappingView').then((m) => ({
        default: m.PartnerMappingView,
    }))
)
// Config Module - Generic Setup
const ProductGenericSetup = lazy(() =>
    import('@/modules/config/pages/ProductGenericSetup').then((m) => ({
        default: m.ProductGenericSetup,
    }))
)
// Config Module - Proposal Mapping
const ConfigProposalMapping = lazy(() =>
    import('@modules/config/pages/ProposalMapping').then((m) => ({
        default: m.ProposalMappingPage,
    }))
)

const ConfigRiskCoverageMapping = lazy(() =>
    import('@/modules/config/pages/ProductGenericSetup/tabs/RiskCoverageMapping').then(
        (m) => ({
            default: m.RiskCoverageTab,
        })
    )
)

// Settings page with theme switcher
const SettingsPage = lazy(() => import('@/pages/Settings'))

// ==============================================
// Placeholder Pages
// ==============================================

const CustomersPage: React.FC = () => (
    <div className="animate-fade-in">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2 font-display">
            Customers
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
            Customer database and management
        </p>
        <div className="mt-6 p-8 bg-slate-50 dark:bg-slate-800 rounded-2xl text-center text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            <p>Customer management features coming soon...</p>
        </div>
    </div>
)

const MessagesPage: React.FC = () => (
    <div className="animate-fade-in">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2 font-display">
            Messages
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
            Communication and notifications center
        </p>
        <div className="mt-6 p-8 bg-slate-50 dark:bg-slate-800 rounded-2xl text-center text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            <p>Messaging features coming soon...</p>
        </div>
    </div>
)

// Reinsurance placeholder for pages under development
const PLACEHOLDER_TITLE_KEYS: Record<string, string> = {
    'SI Inclusion': 'reinsurancePlaceholder.siInclusion',
    'RI Limit': 'reinsurancePlaceholder.riLimit',
    'RI Group History': 'reinsurancePlaceholder.riGroupHistory',
    'Treaty Capture': 'reinsurancePlaceholder.treatyCapture',
    'Treaty Approval': 'reinsurancePlaceholder.treatyApproval',
    'Treaty Details': 'reinsurancePlaceholder.treatyDetails',
    'Edit Treaty': 'reinsurancePlaceholder.editTreaty',
    'New Opening Balance': 'reinsurancePlaceholder.newOpeningBalance',
    'Opening Balance Details': 'reinsurancePlaceholder.openingBalanceDetails',
    'Edit Opening Balance': 'reinsurancePlaceholder.editOpeningBalance',
    'Program Capture': 'reinsurancePlaceholder.programCapture',
    'Program Approval': 'reinsurancePlaceholder.programApproval',
    'Program Details': 'reinsurancePlaceholder.programDetails',
    'Edit Program': 'reinsurancePlaceholder.editProgram',
    'New Facultative Placement':
        'reinsurancePlaceholder.newFacultativePlacement',
    'Facultative Details': 'reinsurancePlaceholder.facultativeDetails',
    'Edit Facultative': 'reinsurancePlaceholder.editFacultative',
    'New Retrocession': 'reinsurancePlaceholder.newRetrocession',
    'Retrocession Details': 'reinsurancePlaceholder.retrocessionDetails',
    'Edit Retrocession': 'reinsurancePlaceholder.editRetrocession',
    'New Proposal Override': 'reinsurancePlaceholder.newProposalOverride',
    'Proposal Override Details':
        'reinsurancePlaceholder.proposalOverrideDetails',
    'Edit Proposal Override': 'reinsurancePlaceholder.editProposalOverride',
    'Accumulated Proposal Override':
        'reinsurancePlaceholder.accumulatedProposalOverride',
    'New Alter Cession': 'reinsurancePlaceholder.newAlterCession',
    'Alter Cession Details': 'reinsurancePlaceholder.alterCessionDetails',
    'Edit Alter Cession': 'reinsurancePlaceholder.editAlterCession',
    'Accumulated Alter Cession':
        'reinsurancePlaceholder.accumulatedAlterCession',
    'New Catastrophic Event': 'reinsurancePlaceholder.newCatastrophicEvent',
    'Catastrophic Event Details':
        'reinsurancePlaceholder.catastrophicEventDetails',
    'Edit Catastrophic Event': 'reinsurancePlaceholder.editCatastrophicEvent',
    'Claim Details': 'reinsurancePlaceholder.claimDetails',
    'Edit Claim': 'reinsurancePlaceholder.editClaim',
    'New Risk XL Recovery': 'reinsurancePlaceholder.newRiskXlRecovery',
    'Risk XL Recovery Details': 'reinsurancePlaceholder.riskXlRecoveryDetails',
    'Edit Risk XL Recovery': 'reinsurancePlaceholder.editRiskXlRecovery',
    'Stop Loss Details': 'reinsurancePlaceholder.stopLossDetails',
    'Edit Stop Loss': 'reinsurancePlaceholder.editStopLoss',
    'New PLA': 'reinsurancePlaceholder.newPla',
    'PLA Details': 'reinsurancePlaceholder.plaDetails',
    'Edit PLA': 'reinsurancePlaceholder.editPla',
    'New CLA': 'reinsurancePlaceholder.newCla',
    'CLA Details': 'reinsurancePlaceholder.claDetails',
    'Edit CLA': 'reinsurancePlaceholder.editCla',
    'New Treaty Accounting': 'reinsurancePlaceholder.newTreatyAccounting',
    'Treaty Accounting Details':
        'reinsurancePlaceholder.treatyAccountingDetails',
    'New Settlement': 'reinsurancePlaceholder.newSettlement',
    'Settlement Details': 'reinsurancePlaceholder.settlementDetails',
    'Edit Settlement': 'reinsurancePlaceholder.editSettlement',
    'New GL Entry': 'reinsurancePlaceholder.newGlEntry',
    'GL Entry Details': 'reinsurancePlaceholder.glEntryDetails',
    'New Portfolio Transfer': 'reinsurancePlaceholder.newPortfolioTransfer',
    'Portfolio Transfer Details':
        'reinsurancePlaceholder.portfolioTransferDetails',
    'Edit Portfolio Transfer': 'reinsurancePlaceholder.editPortfolioTransfer',
    'New Statement of Account': 'reinsurancePlaceholder.newStatementOfAccount',
    'Statement of Account Details':
        'reinsurancePlaceholder.statementOfAccountDetails',
    'Edit Statement of Account':
        'reinsurancePlaceholder.editStatementOfAccount',
    'New Cash Call': 'reinsurancePlaceholder.newCashCall',
    'Cash Call Details': 'reinsurancePlaceholder.cashCallDetails',
    'Edit Cash Call': 'reinsurancePlaceholder.editCashCall',
    'New RI Receipt': 'reinsurancePlaceholder.newRiReceipt',
    'RI Receipt Details': 'reinsurancePlaceholder.riReceiptDetails',
    'Edit RI Receipt': 'reinsurancePlaceholder.editRiReceipt',
    'MDP Booking': 'reinsurancePlaceholder.mdpBooking',
    'Treaty Profit Commission': 'reinsurancePlaceholder.treatyProfitCommission',
    'Sliding Scale Commission': 'reinsurancePlaceholder.slidingScaleCommission',
    'Bordereaux Generation': 'reinsurancePlaceholder.bordereauxGeneration',
    'Application Guide': 'reinsurancePlaceholder.applicationGuide',
    'Functional Guide': 'reinsurancePlaceholder.functionalGuide',
    Documentation: 'reinsurancePlaceholder.documentation',
    'Database Schema': 'reinsurancePlaceholder.databaseSchema',
}

const ReinsurancePlaceholder: React.FC<{ title: string }> = ({ title }) => {
    const { t } = useTranslation()
    const titleKey = PLACEHOLDER_TITLE_KEYS[title]
    const translatedTitle = titleKey ? t(titleKey, title) : title

    return (
        <div className="animate-fade-in">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-linear-to-br from-cyan-500 to-cyan-600 flex items-center justify-center shadow-lg">
                    <svg
                        className="w-6 h-6 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                    </svg>
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-display">
                        {translatedTitle}
                    </h1>
                    <p className="text-sm text-cyan-600 dark:text-cyan-400 font-medium">
                        {t(
                            'reinsurancePlaceholder.moduleLabel',
                            'Reinsurance Module'
                        )}
                    </p>
                </div>
            </div>
            <div className="bg-linear-to-br from-cyan-50 to-slate-50 dark:from-cyan-900/20 dark:to-slate-800/50 rounded-2xl border border-cyan-200/50 dark:border-cyan-800/50 p-8">
                <div className="text-center max-w-md mx-auto">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-cyan-100 dark:bg-cyan-900/50 flex items-center justify-center">
                        <svg
                            className="w-10 h-10 text-cyan-500"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                        {t(
                            'reinsurancePlaceholder.underDevelopment',
                            'Under Development'
                        )}
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 mb-6">
                        {t(
                            'reinsurancePlaceholder.developmentMessage',
                            'This page is currently being developed as part of the Reinsurance Management System.'
                        )}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                        <span className="px-3 py-1 text-xs font-medium bg-cyan-100 dark:bg-cyan-900/50 text-cyan-700 dark:text-cyan-300 rounded-full">
                            {t('reinsurancePlaceholder.phase', 'Phase 3-9')}
                        </span>
                        <span className="px-3 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full">
                            {t(
                                'reinsurancePlaceholder.comingSoon',
                                'Coming Soon'
                            )}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    )
}

// ==============================================
// App Routes Component
// ==============================================

export default function AppRoutes() {
    return (
        <SessionValidityProvider>
            <Suspense fallback={<PageLoader />}>
                <Routes>
                    {/* Public Routes */}
                    <Route
                        path="/login"
                        element={
                            <PublicRoute>
                                <Login />
                            </PublicRoute>
                        }
                    />
                    {/* Module Portal - Full screen selection */}
                    <Route
                        path="/modules"
                        element={
                            <ProtectedRoute>
                                <Suspense fallback={<PageLoader />}>
                                    <ModulePortal />
                                </Suspense>
                            </ProtectedRoute>
                        }
                    />

                    {/* Root redirect - smart redirect based on module selection */}
                    <Route path="/" element={<SmartHomeRedirect />} />

                    {/* ============================================== */}
                    {/* PRODUCT MODULE ROUTES */}
                    {/* ============================================== */}
                    <Route
                        path="/product"
                        element={
                            <ProtectedRoute>
                                <Layout />
                            </ProtectedRoute>
                        }
                    >
                        <Route
                            index
                            element={
                                <Navigate to="/product/dashboard" replace />
                            }
                        />
                        <Route
                            path="dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <Dashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <LOBPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="quote/:lob/:sublob/:productId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <Quote />
                                </Suspense>
                            }
                        />
                        <Route
                            path="proposal/:lob/:sublob/:productId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <Proposal />
                                </Suspense>
                            }
                        />
                        <Route
                            path="applications"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <Applications />
                                </Suspense>
                            }
                        />
                        <Route
                            path="application/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ApplicationDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <NewBusinessWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="policies"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <Policies />
                                </Suspense>
                            }
                        />
                        <Route
                            path="policies/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <PolicyDetail />
                                </Suspense>
                            }
                        />
                        {/* Operations - Endorsements */}
                        <Route
                            path="operations/endorsements"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <Endorsements />
                                </Suspense>
                            }
                        />
                        <Route
                            path="operations/endorsements/initiate"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <InitiateEndorsement />
                                </Suspense>
                            }
                        />
                        <Route
                            path="operations/endorsements/initiate/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <InitiateEndorsement />
                                </Suspense>
                            }
                        />
                        <Route
                            path="operations/endorsements/:id/payment"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <EndorsementPaymentPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="operations/endorsements/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <EndorsementDetailView />
                                </Suspense>
                            }
                        />
                        <Route
                            path="operations/endorsement-workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <EndorsementWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="operations/endorsement-workspace/action/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <EndorsementDetailView />
                                </Suspense>
                            }
                        />
                        <Route path="customers" element={<CustomersPage />} />
                        <Route path="messages" element={<MessagesPage />} />
                        {/* GHI (Group Health Insurance) */}
                        <Route
                            path="ghi/workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/quotation/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIQuotationDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/uw/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIUWReview />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/group/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIGroupDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/member-upload/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIMemberUpload />
                                </Suspense>
                            }
                        />
                        {/* GHI - Endorsements */}
                        <Route
                            path="ghi/endorsements"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIEndorsementWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/endorsements/:groupId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIEndorsementWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/endorsement/new/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIEndorsementCreate />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/endorsement/:endorsementId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIEndorsementDetail />
                                </Suspense>
                            }
                        />
                        {/* GHI - Renewals */}
                        <Route
                            path="ghi/renewals"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RenewalDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/renewal/:policyId/compare"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RenewalComparison />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/renewal/:policyId/what-if"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <WhatIfModeler />
                                </Suspense>
                            }
                        />
                        {/* GHI - Employee Portal */}
                        <Route
                            path="ghi/employee/dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <EmployeeDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/health-card"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HealthCardPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/coverage"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <CoverageSummaryPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/hospitals"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HospitalSearchPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/documents"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <PolicyDocumentsPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/claims/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ClaimFilePage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/claims/:claimId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ClaimStatusPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/claims"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ClaimHistoryPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/dependents"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <DependentManagementPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/utilization"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SIUtilizationPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/employee/profile"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ProfilePage />
                                </Suspense>
                            }
                        />
                        {/* GHI - HR Portal */}
                        <Route
                            path="ghi/hr/dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HRDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/hr/members"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MemberCensusPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/hr/analytics/:groupId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HRAnalyticsDashboard />
                                </Suspense>
                            }
                        />
                        {/* GHI - Broker Portal */}
                        <Route
                            path="ghi/broker/dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <BrokerDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/broker/pipeline"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <BrokerPipeline />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ghi/broker/commissions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <CommissionTracker />
                                </Suspense>
                            }
                        />
                        {/* GHI - Policy Issuance */}
                        <Route
                            path="ghi/policy-issued/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <PolicyIssuedView />
                                </Suspense>
                            }
                        />
                        {/* Claims Adjudication */}
                        <Route
                            path="claims/workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIClaimsWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIClaimIntimate />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/:claimId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GHIClaimDetail />
                                </Suspense>
                            }
                        />
                        {/* GTL (Group Term Life) */}
                        <Route
                            path="gtl/workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/quotation/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLQuotationDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/uw/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLUWReview />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/group/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLGroupDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/member-upload/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLMemberUpload />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/policy/:policyId/detail"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLPolicyDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/policy-issued/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLPolicyIssuedView />
                                </Suspense>
                            }
                        />
                        {/* GTL - Endorsements */}
                        <Route
                            path="gtl/endorsements"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLEndorsementWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/endorsements/:groupId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLEndorsementWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/endorsement/new/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLEndorsementCreate />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/endorsement/:endorsementId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLEndorsementDetail />
                                </Suspense>
                            }
                        />
                        {/* GTL - Renewals */}
                        <Route
                            path="gtl/renewals"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLRenewalDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/renewal/:policyId/compare"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLRenewalComparison />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/renewal/:policyId/what-if"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLWhatIfModeler />
                                </Suspense>
                            }
                        />
                        {/* GTL - Employee Portal */}
                        <Route
                            path="gtl/employee/dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLEmployeeDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/employee/coverage"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLCoveragePage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/employee/nomination"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLNominationPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/employee/coi"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLCOIPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/employee/claims/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLClaimFilePage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/employee/claims/history"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLClaimHistoryPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/employee/claims/:claimId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLClaimStatusPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/employee/profile"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLProfilePage />
                                </Suspense>
                            }
                        />
                        {/* GTL - HR Portal */}
                        <Route
                            path="gtl/hr/dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLHRDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/hr/members"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLMemberCensusPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/hr/analytics"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLHRAnalyticsDashboard />
                                </Suspense>
                            }
                        />
                        {/* GTL - Broker Portal */}
                        <Route
                            path="gtl/broker/dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLBrokerDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/broker/pipeline"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLBrokerPipeline />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/broker/commissions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLCommissionTracker />
                                </Suspense>
                            }
                        />
                        {/* GTL - Claims */}
                        <Route
                            path="gtl/claims/workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLClaimsWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/claims/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLClaimIntimate />
                                </Suspense>
                            }
                        />
                        <Route
                            path="gtl/claims/:claimId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GTLClaimDetail />
                                </Suspense>
                            }
                        />
                        {/* Motor Insurance */}
                        <Route
                            path="motor/workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/quotation/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorQuotationDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/uw/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorUWReview />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/quote"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorQuoteWizard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/renew"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorRenewalWizard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/proposal"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorProposalWizard />
                                </Suspense>
                            }
                        />
                        {/* Motor - Customer Portal */}
                        <Route
                            path="motor/customer/dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorCustomerDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/customer/quote"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorCustomerQuote />
                                </Suspense>
                            }
                        />
                        {/* Motor - Policy Detail */}
                        <Route
                            path="motor/policy/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorPolicyDetail />
                                </Suspense>
                            }
                        />
                        {/* Motor - Claims */}
                        <Route
                            path="motor/claims"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorClaimsWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/claims/intimate"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorClaimIntimate />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/claims/:claimId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorClaimDetail />
                                </Suspense>
                            }
                        />
                        {/* Motor - Endorsements */}
                        <Route
                            path="motor/endorsements"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorEndorsementWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/endorsement/new/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorEndorsementCreate />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/endorsement/:endorsementId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorEndorsementDetail />
                                </Suspense>
                            }
                        />
                        {/* Motor - Customer Portal (new pages) */}
                        <Route
                            path="motor/customer/policy/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorCustomerPolicyView />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/customer/claims"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorClaimStatus />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/customer/documents"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorCustomerDocuments />
                                </Suspense>
                            }
                        />
                        <Route
                            path="motor/customer/endorse"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <MotorRequestEndorsement />
                                </Suspense>
                            }
                        />
                        {/* Health Insurance (Demo) */}
                        <Route
                            path="health-ins/workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HealthInsuranceWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="health-ins/policy/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HealthPolicyDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="health-ins/endorsements"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HealthEndorsementWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="health-ins/endorsement/new"
                            element={
                                <Navigate
                                    to="/product/health-ins/endorsements"
                                    replace
                                />
                            }
                        />
                        <Route
                            path="health-ins/endorsement/new/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HealthEndorsementCreate />
                                </Suspense>
                            }
                        />
                        <Route
                            path="health-ins/renewal/:policyId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HealthRenewalWizard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="health-ins/endorsement/:endorsementId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HealthEndorsementDetail />
                                </Suspense>
                            }
                        />
                        {/* Settings */}
                        <Route
                            path="settings"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SettingsPage />
                                </Suspense>
                            }
                        />
                    </Route>

                    {/* ============================================== */}
                    {/* BANKING MODULE ROUTES */}
                    {/* ============================================== */}
                    <Route
                        path="/banking"
                        element={
                            <ProtectedRoute>
                                <Layout />
                            </ProtectedRoute>
                        }
                    >
                        <Route
                            index
                            element={
                                <Navigate to="/banking/dashboard" replace />
                            }
                        />
                        <Route
                            path="dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <BankingDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="receipts"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <Receipts />
                                </Suspense>
                            }
                        />
                        <Route
                            path="receipts/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SaveReceipt />
                                </Suspense>
                            }
                        />
                        <Route
                            path="receipts/edit/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SaveReceipt />
                                </Suspense>
                            }
                        />
                        <Route
                            path="receipts/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ReceiptDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="cash-deposits"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <CashDeposits />
                                </Suspense>
                            }
                        />
                        <Route
                            path="cash-deposits/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SaveCashDeposit />
                                </Suspense>
                            }
                        />
                        <Route
                            path="cash-deposits/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <CashDepositDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="bank-guarantees"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <BankGuarantees />
                                </Suspense>
                            }
                        />
                        <Route
                            path="bank-guarantees/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SaveBankGuarantee />
                                </Suspense>
                            }
                        />
                        <Route
                            path="bank-guarantees/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <BankGuaranteeDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="credit-lines"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <CreditLines />
                                </Suspense>
                            }
                        />
                        <Route
                            path="credit-lines/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SaveCreditLine />
                                </Suspense>
                            }
                        />
                        <Route
                            path="credit-lines/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <CreditLineDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="bank-master"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <BankMasterPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="house-bank-master"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <HouseBankMasterPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="payouts"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <Payouts />
                                </Suspense>
                            }
                        />
                        <Route
                            path="payout-workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <PayoutWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="payouts/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <PayoutDetailView />
                                </Suspense>
                            }
                        />
                        <Route
                            path="payment-batch"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <PaymentBatch />
                                </Suspense>
                            }
                        />
                        <Route
                            path="payment-batch/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <PaymentBatchDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="refunds/new/:id?"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SaveRefund />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stamp-duty"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <StampDuty />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stamp-duty/new"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SaveStampDuty />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stamp-duty/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <StampDutyDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="ledger"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GeneralLedger />
                                </Suspense>
                            }
                        />
                        <Route
                            path="transactions/:accountCode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <AccountTransactions />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <AccountingListing />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <AccountingDetail />
                                </Suspense>
                            }
                        />
                        {/* Service Requests (Operations) */}
                        <Route
                            path="service-requests"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ServiceRequestWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="service-requests/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ServiceRequestDetailView />
                                </Suspense>
                            }
                        />
                        <Route
                            path="service-requests/action/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SaveServiceRequest />
                                </Suspense>
                            }
                        />
                        <Route
                            path="service-request-list"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ServiceRequestListing />
                                </Suspense>
                            }
                        />
                        <Route
                            path="service-request-list/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ServiceRequestDetailView />
                                </Suspense>
                            }
                        />
                        {/* Claims */}
                        <Route
                            path="claims-workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ClaimsWorkspace />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/intimate"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <IntimateNewClaim />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/enquiry"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ClaimsEnquiry />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/reports"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ClaimReports />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/:claimId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ClaimDetail />
                                </Suspense>
                            }
                        />
                        {/* Settings */}
                        <Route
                            path="settings"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SettingsPage />
                                </Suspense>
                            }
                        />
                    </Route>

                    {/* ============================================== */}
                    {/* KNOWLEDGEHUB MODULE ROUTES */}
                    {/* ============================================== */}
                    <Route
                        path="/knowledgehub"
                        element={
                            <ProtectedRoute>
                                <Layout />
                            </ProtectedRoute>
                        }
                    >
                        <Route
                            index
                            element={
                                <Navigate
                                    to="/knowledgehub/dashboard"
                                    replace
                                />
                            }
                        />
                        <Route
                            path="dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeHubDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="units"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeUnits />
                                </Suspense>
                            }
                        />
                        <Route
                            path="units/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeUnitDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="categories"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeCategories />
                                </Suspense>
                            }
                        />
                        <Route
                            path="upload"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <UploadContent />
                                </Suspense>
                            }
                        />
                        {/* Search */}
                        <Route
                            path="search"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeSearch />
                                </Suspense>
                            }
                        />
                        {/* Admin */}
                        <Route
                            path="admin"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeAdmin />
                                </Suspense>
                            }
                        />
                        {/* Analytics */}
                        <Route
                            path="analytics"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeAnalytics />
                                </Suspense>
                            }
                        />
                        {/* Chat */}
                        <Route
                            path="chat"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeChat />
                                </Suspense>
                            }
                        />
                        {/* Settings */}
                        <Route
                            path="settings"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SettingsPage />
                                </Suspense>
                            }
                        />
                        {/* Metrics */}
                        <Route
                            path="metrics"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeMetrics />
                                </Suspense>
                            }
                        />
                        {/* Processing Queue */}
                        <Route
                            path="processing"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeProcessing />
                                </Suspense>
                            }
                        />
                        {/* Transcriptions */}
                        <Route
                            path="transcriptions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeTranscriptions />
                                </Suspense>
                            }
                        />
                        {/* Content Studio */}
                        <Route
                            path="content-studio"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ContentStudio />
                                </Suspense>
                            }
                        />
                        {/* Workspace - Unified 3-panel experience */}
                        <Route
                            path="workspace"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeWorkspace />
                                </Suspense>
                            }
                        />
                        {/* Documentation */}
                        <Route
                            path="documentation"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <KnowledgeDocumentation />
                                </Suspense>
                            }
                        />
                        {/* Git Knowledge Checker */}
                        <Route
                            path="git-checker"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <GitKnowledgeChecker />
                                </Suspense>
                            }
                        />
                    </Route>

                    {/* ============================================== */}
                    {/* REINSURANCE MODULE ROUTES (Placeholder for now) */}
                    {/* ============================================== */}
                    <Route
                        path="/reinsurance"
                        element={
                            <ProtectedRoute>
                                <Layout />
                            </ProtectedRoute>
                        }
                    >
                        <Route
                            index
                            element={
                                <Navigate to="/reinsurance/dashboard" replace />
                            }
                        />
                        <Route
                            path="dashboard"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiDashboard />
                                </Suspense>
                            }
                        />
                        {/* Masters - Business Environment */}
                        <Route
                            path="masters/countries"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiCountries />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/currencies"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiCurrencies />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/rating-agencies"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiRatingAgencies />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/reinsurer-ratings"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiReinsurerRatings />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/brokers"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiBrokers />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/reinsurers"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiReinsurers />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/frn"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiFrn />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/periods"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiPeriods />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/pi-gnpi"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiPiGnpi />
                                </Suspense>
                            }
                        />
                        {/* Masters - Product Configuration */}
                        <Route
                            path="masters/products"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiProducts />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/si-inclusion"
                            element={
                                <ReinsurancePlaceholder title="SI Inclusion" />
                            }
                        />
                        <Route
                            path="masters/product-ri-group-mapping"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiProductCoverMapping />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/pml-config"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiPMLConfig />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/ri-groups"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiGroupsMaster />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/ri-limit"
                            element={
                                <ReinsurancePlaceholder title="RI Limit" />
                            }
                        />
                        <Route
                            path="masters/ri-group-history"
                            element={
                                <ReinsurancePlaceholder title="RI Group History" />
                            }
                        />
                        <Route
                            path="masters/grading"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiGrading />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/ri-coverage-group"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiCoverageGroup />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/ri-coverage-group/:code/mapping"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiCoverageGroupMapping />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/ri-product-config"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiProductConfig />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/ri-product-config/:code/cessions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ProductCessionListPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="masters/reinsurance-product"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiReinsuranceProduct />
                                </Suspense>
                            }
                        />
                        {/* Cession Config */}
                        <Route
                            path="cessionconfig/addcession"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiAddCessionPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="cessionconfig/:id/view"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiAddCessionPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="cessionconfig/:id/edit"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiAddCessionPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="cessionconfig/:id/attrmap"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiAttrMapPage />
                                </Suspense>
                            }
                        />
                        {/* Help & Documentation */}
                        <Route
                            path="help/guide"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiApplicationGuide />
                                </Suspense>
                            }
                        />
                        <Route
                            path="help/functional"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiFunctionalGuide />
                                </Suspense>
                            }
                        />
                        <Route
                            path="help/docs"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiDocumentation />
                                </Suspense>
                            }
                        />
                        <Route
                            path="help/api"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiApiReference />
                                </Suspense>
                            }
                        />
                        <Route
                            path="help/schema"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiDatabaseSchema />
                                </Suspense>
                            }
                        />
                        {/* Arrangements */}
                        <Route
                            path="treaties"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiTreaties />
                                </Suspense>
                            }
                        />
                        <Route
                            path="treaties/capture"
                            element={
                                <ReinsurancePlaceholder title="Treaty Capture" />
                            }
                        />
                        <Route
                            path="treaties/approval"
                            element={
                                <ReinsurancePlaceholder title="Treaty Approval" />
                            }
                        />
                        <Route
                            path="treaties/:id"
                            element={
                                <ReinsurancePlaceholder title="Treaty Details" />
                            }
                        />
                        <Route
                            path="treaties/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Treaty" />
                            }
                        />
                        <Route
                            path="treaties/opening-balance"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiTreatyOpeningBalances />
                                </Suspense>
                            }
                        />
                        <Route
                            path="treaties/opening-balance/new"
                            element={
                                <ReinsurancePlaceholder title="New Opening Balance" />
                            }
                        />
                        <Route
                            path="treaties/opening-balance/:id"
                            element={
                                <ReinsurancePlaceholder title="Opening Balance Details" />
                            }
                        />
                        <Route
                            path="treaties/opening-balance/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Opening Balance" />
                            }
                        />
                        <Route
                            path="programs"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiPrograms />
                                </Suspense>
                            }
                        />
                        <Route
                            path="programs/capture"
                            element={
                                <ReinsurancePlaceholder title="Program Capture" />
                            }
                        />
                        <Route
                            path="programs/approval"
                            element={
                                <ReinsurancePlaceholder title="Program Approval" />
                            }
                        />
                        <Route
                            path="programs/:id"
                            element={
                                <ReinsurancePlaceholder title="Program Details" />
                            }
                        />
                        <Route
                            path="programs/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Program" />
                            }
                        />
                        <Route
                            path="facultative"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiFacultativePlacements />
                                </Suspense>
                            }
                        />
                        <Route
                            path="facultative/new"
                            element={
                                <ReinsurancePlaceholder title="New Facultative Placement" />
                            }
                        />
                        <Route
                            path="facultative/:id"
                            element={
                                <ReinsurancePlaceholder title="Facultative Details" />
                            }
                        />
                        <Route
                            path="facultative/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Facultative" />
                            }
                        />
                        <Route
                            path="retrocessions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiRetrocessions />
                                </Suspense>
                            }
                        />
                        <Route
                            path="retrocessions/new"
                            element={
                                <ReinsurancePlaceholder title="New Retrocession" />
                            }
                        />
                        <Route
                            path="retrocessions/:id"
                            element={
                                <ReinsurancePlaceholder title="Retrocession Details" />
                            }
                        />
                        <Route
                            path="retrocessions/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Retrocession" />
                            }
                        />
                        {/* Underwriting */}
                        <Route
                            path="underwriting/proposal-override"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiProposalOverrides />
                                </Suspense>
                            }
                        />
                        <Route
                            path="underwriting/proposal-override/new"
                            element={
                                <ReinsurancePlaceholder title="New Proposal Override" />
                            }
                        />
                        <Route
                            path="underwriting/proposal-override/:id"
                            element={
                                <ReinsurancePlaceholder title="Proposal Override Details" />
                            }
                        />
                        <Route
                            path="underwriting/proposal-override/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Proposal Override" />
                            }
                        />
                        <Route
                            path="underwriting/accumulated-proposal-override"
                            element={
                                <ReinsurancePlaceholder title="Accumulated Proposal Override" />
                            }
                        />
                        <Route
                            path="underwriting/alter-cession"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiAlterCessions />
                                </Suspense>
                            }
                        />
                        <Route
                            path="underwriting/alter-cession/new"
                            element={
                                <ReinsurancePlaceholder title="New Alter Cession" />
                            }
                        />
                        <Route
                            path="underwriting/alter-cession/:id"
                            element={
                                <ReinsurancePlaceholder title="Alter Cession Details" />
                            }
                        />
                        <Route
                            path="underwriting/alter-cession/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Alter Cession" />
                            }
                        />
                        <Route
                            path="underwriting/accumulated-alter-cession"
                            element={
                                <ReinsurancePlaceholder title="Accumulated Alter Cession" />
                            }
                        />
                        {/* Claims */}
                        <Route
                            path="claims/catastrophic"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiCatastrophicClaims />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/catastrophic/new"
                            element={
                                <ReinsurancePlaceholder title="New Catastrophic Event" />
                            }
                        />
                        <Route
                            path="claims/catastrophic/:id"
                            element={
                                <ReinsurancePlaceholder title="Catastrophic Event Details" />
                            }
                        />
                        <Route
                            path="claims/catastrophic/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Catastrophic Event" />
                            }
                        />
                        <Route
                            path="claims/details"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiClaimDetails />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/:id"
                            element={
                                <ReinsurancePlaceholder title="Claim Details" />
                            }
                        />
                        <Route
                            path="claims/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Claim" />
                            }
                        />
                        <Route
                            path="claims/risk-xl-recovery"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiRiskXlRecovery />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/risk-xl-recovery/new"
                            element={
                                <ReinsurancePlaceholder title="New Risk XL Recovery" />
                            }
                        />
                        <Route
                            path="claims/risk-xl-recovery/:id"
                            element={
                                <ReinsurancePlaceholder title="Risk XL Recovery Details" />
                            }
                        />
                        <Route
                            path="claims/risk-xl-recovery/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Risk XL Recovery" />
                            }
                        />
                        <Route
                            path="claims/stop-loss-xl"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiStopLossXl />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/stop-loss-xl/:id"
                            element={
                                <ReinsurancePlaceholder title="Stop Loss Details" />
                            }
                        />
                        <Route
                            path="claims/stop-loss-xl/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Stop Loss" />
                            }
                        />
                        <Route
                            path="claims/pla"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiPla />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/pla/new"
                            element={<ReinsurancePlaceholder title="New PLA" />}
                        />
                        <Route
                            path="claims/pla/:id"
                            element={
                                <ReinsurancePlaceholder title="PLA Details" />
                            }
                        />
                        <Route
                            path="claims/pla/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit PLA" />
                            }
                        />
                        <Route
                            path="claims/cla"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiCla />
                                </Suspense>
                            }
                        />
                        <Route
                            path="claims/cla/new"
                            element={<ReinsurancePlaceholder title="New CLA" />}
                        />
                        <Route
                            path="claims/cla/:id"
                            element={
                                <ReinsurancePlaceholder title="CLA Details" />
                            }
                        />
                        <Route
                            path="claims/cla/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit CLA" />
                            }
                        />
                        {/* Accounting */}
                        <Route
                            path="accounting/treaty"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiTreatyAccounting />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting/treaty/new"
                            element={
                                <ReinsurancePlaceholder title="New Treaty Accounting" />
                            }
                        />
                        <Route
                            path="accounting/treaty/:id"
                            element={
                                <ReinsurancePlaceholder title="Treaty Accounting Details" />
                            }
                        />
                        <Route
                            path="accounting/settlements"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiSettlements />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting/settlements/new"
                            element={
                                <ReinsurancePlaceholder title="New Settlement" />
                            }
                        />
                        <Route
                            path="accounting/settlements/:id"
                            element={
                                <ReinsurancePlaceholder title="Settlement Details" />
                            }
                        />
                        <Route
                            path="accounting/settlements/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Settlement" />
                            }
                        />
                        <Route
                            path="accounting/gl-entries"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiGlEntries />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting/gl-entries/new"
                            element={
                                <ReinsurancePlaceholder title="New GL Entry" />
                            }
                        />
                        <Route
                            path="accounting/gl-entries/:id"
                            element={
                                <ReinsurancePlaceholder title="GL Entry Details" />
                            }
                        />
                        <Route
                            path="accounting/portfolio-transfers"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiPortfolioTransfers />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting/portfolio-transfers/new"
                            element={
                                <ReinsurancePlaceholder title="New Portfolio Transfer" />
                            }
                        />
                        <Route
                            path="accounting/portfolio-transfers/:id"
                            element={
                                <ReinsurancePlaceholder title="Portfolio Transfer Details" />
                            }
                        />
                        <Route
                            path="accounting/portfolio-transfers/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Portfolio Transfer" />
                            }
                        />
                        <Route
                            path="accounting/soa"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiStatementsOfAccount />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting/soa/new"
                            element={
                                <ReinsurancePlaceholder title="New Statement of Account" />
                            }
                        />
                        <Route
                            path="accounting/soa/:id"
                            element={
                                <ReinsurancePlaceholder title="Statement of Account Details" />
                            }
                        />
                        <Route
                            path="accounting/soa/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Statement of Account" />
                            }
                        />
                        <Route
                            path="accounting/cash-calls"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiCashCalls />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting/cash-calls/new"
                            element={
                                <ReinsurancePlaceholder title="New Cash Call" />
                            }
                        />
                        <Route
                            path="accounting/cash-calls/:id"
                            element={
                                <ReinsurancePlaceholder title="Cash Call Details" />
                            }
                        />
                        <Route
                            path="accounting/cash-calls/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit Cash Call" />
                            }
                        />
                        <Route
                            path="accounting/receipts"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiReceipts />
                                </Suspense>
                            }
                        />
                        <Route
                            path="accounting/receipts/new"
                            element={
                                <ReinsurancePlaceholder title="New RI Receipt" />
                            }
                        />
                        <Route
                            path="accounting/receipts/:id"
                            element={
                                <ReinsurancePlaceholder title="RI Receipt Details" />
                            }
                        />
                        <Route
                            path="accounting/receipts/:id/edit"
                            element={
                                <ReinsurancePlaceholder title="Edit RI Receipt" />
                            }
                        />
                        <Route
                            path="accounting/mdp-booking"
                            element={
                                <ReinsurancePlaceholder title="MDP Booking" />
                            }
                        />
                        <Route
                            path="accounting/profit-commission"
                            element={
                                <ReinsurancePlaceholder title="Treaty Profit Commission" />
                            }
                        />
                        <Route
                            path="accounting/sliding-scale"
                            element={
                                <ReinsurancePlaceholder title="Sliding Scale Commission" />
                            }
                        />
                        <Route
                            path="accounting/bordereaux"
                            element={
                                <ReinsurancePlaceholder title="Bordereaux Generation" />
                            }
                        />
                        {/* Performance */}
                        <Route
                            path="performance/exposure"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiExposureAnalysis />
                                </Suspense>
                            }
                        />
                        <Route
                            path="performance/treaty"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiTreatyPerformance />
                                </Suspense>
                            }
                        />
                        <Route
                            path="performance/non-proportional"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiNonProportionalPerformance />
                                </Suspense>
                            }
                        />
                        {/* Reports */}
                        <Route
                            path="reports/entity"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiEntityReports />
                                </Suspense>
                            }
                        />
                        <Route
                            path="reports/allocation-recovery"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiAllocationRecovery />
                                </Suspense>
                            }
                        />
                        <Route
                            path="reports/accounting"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiAccountingReports />
                                </Suspense>
                            }
                        />
                        <Route
                            path="reports/bordereaux"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiBordereauxReports />
                                </Suspense>
                            }
                        />
                        <Route
                            path="reports/gl"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiGlReports />
                                </Suspense>
                            }
                        />
                        <Route
                            path="reports/irda"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiIrdaReports />
                                </Suspense>
                            }
                        />
                        {/* Enquiry */}
                        <Route
                            path="enquiry/policy"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiPolicyEnquiry />
                                </Suspense>
                            }
                        />
                        <Route
                            path="enquiry/claims"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiClaimsEnquiry />
                                </Suspense>
                            }
                        />
                        <Route
                            path="enquiry/claims/:claimintimationid"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiClaimDetail />
                                </Suspense>
                            }
                        />
                        {/* Settings */}
                        <Route
                            path="settings/roles"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiRoleManagement />
                                </Suspense>
                            }
                        />
                        <Route
                            path="settings/menus"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <RiMenuManagement />
                                </Suspense>
                            }
                        />
                        {/* Help */}
                        <Route
                            path="help/guide"
                            element={
                                <ReinsurancePlaceholder title="Application Guide" />
                            }
                        />
                        <Route
                            path="help/functional"
                            element={
                                <ReinsurancePlaceholder title="Functional Guide" />
                            }
                        />
                        <Route
                            path="help/docs"
                            element={
                                <ReinsurancePlaceholder title="Documentation" />
                            }
                        />
                        <Route
                            path="help/schema"
                            element={
                                <ReinsurancePlaceholder title="Database Schema" />
                            }
                        />
                        {/* Settings */}
                        <Route
                            path="settings"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SettingsPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="cession-config"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <CessionConfig />
                                </Suspense>
                            }
                        />
                    </Route>

                    {/* ============================================== */}
                    {/* CONFIG MODULE ROUTES */}
                    {/* ============================================== */}
                    <Route
                        path="/config"
                        element={
                            <ProtectedRoute>
                                <Layout />
                            </ProtectedRoute>
                        }
                    >
                        <Route
                            index
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigProductList />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products/:id/base-setup"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigBaseSetup />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products/:id/base-setup/testing"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigProductTesting />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products/:id/transactions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTransactionMaster />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products/:id/versions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigProductVersionList />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products/:id/uin"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigProductUINDetails />
                                </Suspense>
                            }
                        />
                        <Route
                            path="products/:id/product-code-map"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigProductCodeMap />
                                </Suspense>
                            }
                        />
                        {/* Placeholder routes for future phases */}
                        <Route
                            path="engagements"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="coverages"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="rate-tables"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigRateTableList />
                                </Suspense>
                            }
                        />
                        <Route
                            path="formulas"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigFormulaList />
                                </Suspense>
                            }
                        />
                        <Route
                            path="functions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigFunctionsList />
                                </Suspense>
                            }
                        />
                        <Route
                            path="validation-rules"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigValidationRuleList />
                                </Suspense>
                            }
                        />
                        <Route
                            path="status-mapping"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <StatusMappingPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="execution-setup"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ExecutionSetupPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="execution-setup/batch-rules"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <BatchRulePage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="execution-setup/communication-rules"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <CommunicationRulePage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="generic-setup"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ProductGenericSetup />
                                </Suspense>
                            }
                        />
                        {/* for lob risk and coverage */}
                        <Route
                            path="risk-coverage"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigRiskCoverageMapping
                                        onSave={() => {}}
                                    />
                                </Suspense>
                            }
                        />
                        <Route
                            path="mapproposal"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigProposalMapping />
                                </Suspense>
                            }
                        />
                        <Route
                            path="suitability"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSuitabilityList />
                                </Suspense>
                            }
                        />
                        <Route
                            path="suitability/:methodId/grids"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSuitabilityGrids />
                                </Suspense>
                            }
                        />
                        <Route
                            path="suitability/:methodId/grids/:gridId/sets"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSuitabilitySets />
                                </Suspense>
                            }
                        />
                        <Route
                            path="suitability/:methodId/grids/:gridId/sets/:setId/keywords"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSuitabilityKeywords />
                                </Suspense>
                            }
                        />
                        <Route
                            path="terms-and-conditions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTermsAndConditions />
                                </Suspense>
                            }
                        />
                        <Route
                            path="partner-config"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigPartnerConfig />
                                </Suspense>
                            }
                        />
                        <Route
                            path="partner-config/:partnerId/attributes"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigPartnerAttributes />
                                </Suspense>
                            }
                        />
                        <Route
                            path="source"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSource />
                                </Suspense>
                            }
                        />
                        <Route
                            path="source/sub-sources/:sourceId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSubSource />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplate />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/:groupCode/:templateId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/product/:groupCode/:templateId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateProductDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/productconfig/:groupCode/:templateId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateProductConfigDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/proposal/:groupCode/:templateId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateProposalDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/proposal/:groupCode/:templateId/keywords/:keywordGroupId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateProposalKeywords />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/riders/:templateId/:productId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateRiderListing />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/rider-details/:templateId/:riderId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateRiderDetails />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/fund-listing/:templateId/:productId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateFundListing />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/fund-details/:templateId/:productId/:fundStrategyCode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateFundDetails />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/fund-more-details/:templateId/:productId/:fundStrategyCode/:fundCode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTemplateFundMoreDetails />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/:groupCode/:templateId/section/:sectionCode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSectionDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/:groupCode/:templateId/section/:sectionCode/variation"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigVariationPage />
                                </Suspense>
                            }
                        />
                        <Route
                            path="template/content/:templateId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigContentDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="testing"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="versions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDashboard />
                                </Suspense>
                            }
                        />
                        <Route
                            path="cache"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigCacheManagement />
                                </Suspense>
                            }
                        />
                        <Route
                            path="product-setup"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigProductSetup />
                                </Suspense>
                            }
                        />
                        <Route
                            path="keywords"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigNewKeywordListV1 />
                                </Suspense>
                            }
                        />
                        <Route
                            path="lob-setup"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigLobSetup />
                                </Suspense>
                            }
                        />
                        <Route
                            path="lob-setup/base-setup/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigBaseSetup />
                                </Suspense>
                            }
                        />
                        <Route
                            path="lob-setup/stp-setup/:id"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigStpSetup />
                                </Suspense>
                            }
                        />
                        <Route
                            path="lob-setup/base-setup/:id/transactions"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigTransactionMaster />
                                </Suspense>
                            }
                        />
                        <Route
                            path="lob-setup/masters"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigLobMasters />
                                </Suspense>
                            }
                        />
                        <Route
                            path="uw/rates"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigUWRates />
                                </Suspense>
                            }
                        />
                        <Route
                            path="uw/rate-table"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigUWRateTable />
                                </Suspense>
                            }
                        />
                        <Route
                            path="uw/rates-account-verification"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigUWRatesAccountVerification />
                                </Suspense>
                            }
                        />
                        <Route
                            path="uw/validations"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigUWValidations />
                                </Suspense>
                            }
                        />
                        {/* STP Rules */}
                        <Route
                            path="stp-rules/rules"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPRulesGroupsSets />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/rules/:lobCode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPRuleDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/mapping"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPMapping />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/mapping/:lobCode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPMappingDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/medical-grid"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPMedicalGrid />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/medical-grid/:lobCode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPMedicalGridDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/sources"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPSources />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/sources/sub-sources/:sourceId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPSubSource />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/templates"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPTemplates />
                                </Suspense>
                            }
                        />
                        <Route
                            path="stp-rules/templates/:lobCode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigSTPTemplateDetail />
                                </Suspense>
                            }
                        />
                        {/* Workflow Setup */}
                        <Route
                            path="workflow-setup"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <WorkflowSetupList />
                                </Suspense>
                            }
                        />
                        <Route
                            path="workflow-setup/:processtypecode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <WorkflowLobSetup />
                                </Suspense>
                            }
                        />
                        <Route
                            path="workflow-setup/:processtypecode/:lob/:sublob/:productid"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <WorkflowSetupDetail />
                                </Suspense>
                            }
                        />
                        <Route
                            path="workflow-setup/:processtypecode/:lob/:sublob/:productid/transitions/:statecode"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <WorkflowTransitions />
                                </Suspense>
                            }
                        />
                        {/* Settings */}
                        <Route
                            path="settings"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <SettingsPage />
                                </Suspense>
                            }
                        />
                        {/* Admin - DB Export */}
                        <Route
                            path="admin/db-export"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDBExport />
                                </Suspense>
                            }
                        />
                        {/* API Config */}
                        <Route
                            path="api-config"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigApiConfig />
                                </Suspense>
                            }
                        />
                        {/* Add/Edit API - Full Page */}
                        <Route
                            path="api-config/add"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigAddApi />
                                </Suspense>
                            }
                        />
                        {/* API Mapping */}
                        <Route
                            path="api-config/:apiName"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigApiMapping />
                                </Suspense>
                            }
                        />
                        {/* Partner Mapping */}
                        <Route
                            path="api-config/:apiName/partner-mapping"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigPartnerMapping />
                                </Suspense>
                            }
                        />
                        {/* Keyword Sets */}
                        <Route
                            path="keyword-sets"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigKeywordSets />
                                </Suspense>
                            }
                        />
                        {/* Document Config */}
                        <Route
                            path="doc-config"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDocConfig />
                                </Suspense>
                            }
                        />
                        {/* Document Config Detail */}
                        <Route
                            path="doc-config/:code"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDocConfigDetail />
                                </Suspense>
                            }
                        />
                        {/* Document Config Next Page */}
                        <Route
                            path="doc-config/:code/next"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <ConfigDocConfigNext />
                                </Suspense>
                            }
                        />
                        {/* Template Selection */}
                        <Route
                            path="doc-config/:code/templates"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <DocConfigTemplateSelectionPage />
                                </Suspense>
                            }
                        />
                        {/* Template Editor */}
                        <Route
                            path="doc-config/:code/editor/:sectionId"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <DocConfigTemplateEditorPage />
                                </Suspense>
                            }
                        />
                        {/* Variant Column Config */}
                        <Route
                            path="doc-config/:code/variants"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <DocConfigVariantColumnPage />
                                </Suspense>
                            }
                        />
                        {/* Accounting Setup */}
                        <Route
                            path="accounting-setup"
                            element={
                                <Suspense fallback={<PageLoader />}>
                                    <AccountingConfig />
                                </Suspense>
                            }
                        />
                    </Route>

                    {/* Catch all */}
                    <Route
                        path="*"
                        element={<Navigate to="/modules" replace />}
                    />
                </Routes>
            </Suspense>
        </SessionValidityProvider>
    )
}
