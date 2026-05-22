# GTL (Group Term Life) Module

**ProductID:** 35003 | **LOB:** LIFE | **SubLOB:** GTL

> GTL is **fully self-contained** inside `src/modules/product/pages/GTL/`. All services, store, types, and constants live inside this folder using **relative imports only** — never `@/services/gtl`, `@/store/gtlStore`, etc.

## File Map

```
src/modules/product/pages/GTL/
│
├── GTLWorkspace.tsx              # Quotations + Policies tab listing
├── GTLQuotationDetail.tsx        # Read-only detail + workflow action bar
├── GTLUWReview.tsx               # Multi-plan UW review (overview + per-plan tabs)
├── GTLGroupDetail.tsx            # Redirect → wizard plansManager step
│
├── NewBusiness/                  # Quote Wizard (moved from NewBusiness/Quote/gtl/)
│   ├── GTLQuoteWizard.tsx        # Main wizard container
│   ├── config/gtlConfig.ts       # Step definitions
│   ├── steps/                    # ProposerStep, HistoryStep, PlansManagerStep, CoverageConfigStep, ReviewStep, ResultsStep
│   ├── steps/components/         # PlanCard, DemographyTable, PremiumResult, DesignationMappingTable, etc.
│   ├── hooks/                    # useGTLWizardFlow, useGTLSaveFlow, usePlansManager, useGTLWorkflow, etc.
│   ├── utils/                    # gtlPremiumAdapter, fclCalculator, coverageDetail, saCalculation
│   └── components/               # GTLSummaryBanner, PlanComparisonDrawer
│
├── BrokerPortal/
│   ├── GTLBrokerDashboard.tsx    # Broker portfolio overview
│   ├── GTLBrokerPipeline.tsx
│   ├── GTLCommissionTracker.tsx
│   ├── components/               # BrokerClientCard, BrokerPipelineFunnel, CommissionTable, RenewalAlertList
│   └── hooks/                    # useBrokerDashboard, useBrokerPipeline, useBrokerCommission
│
├── EmployeePortal/
│   ├── GTLEmployeeDashboard.tsx
│   ├── GTLCoveragePage.tsx
│   ├── GTLNominationPage.tsx
│   ├── GTLCOIPage.tsx
│   ├── GTLClaimFilePage.tsx
│   ├── GTLClaimStatusPage.tsx
│   ├── GTLClaimHistoryPage.tsx
│   ├── GTLProfilePage.tsx
│   ├── components/               # COIPreview, ClaimDocumentUpload, ClaimHistoryTable, NominationCard, etc.
│   └── hooks/                    # useCOIGeneration, useClaimFiling, useClaimStatus, useCoverageSummary, etc.
│
├── HRPortal/
│   ├── GTLHRDashboard.tsx
│   ├── GTLMemberCensusPage.tsx
│   ├── GTLHRAnalyticsDashboard.tsx
│   ├── components/
│   └── hooks/
│
├── ClaimsAnalytics/
│   ├── GTLClaimsWorkspace.tsx
│   ├── GTLClaimDetail.tsx
│   ├── GTLClaimIntimate.tsx
│   ├── components/               # ClaimsAnalyticsDashboard, ClaimsKPIRow, ActuarialMetricsPanel, etc.
│   ├── hooks/useGTLClaimsAnalytics.ts
│   ├── utils/chartUtils.ts
│   └── data/mockClaimsData.ts
│
├── Endorsements/
│   ├── GTLEndorsementWorkspace.tsx
│   ├── GTLEndorsementCreate.tsx
│   ├── GTLEndorsementDetail.tsx
│   ├── components/               # EndorsementTimeline, etc.
│   └── hooks/
│
├── Renewal/
│   ├── GTLRenewalDashboard.tsx
│   ├── GTLRenewalComparison.tsx
│   ├── GTLWhatIfModeler.tsx
│   ├── components/
│   └── hooks/
│
├── MemberDataUpload/
│   ├── GTLMemberUpload.tsx
│   ├── components/
│   └── hooks/
│
├── PolicyDetail/
│   ├── GTLPolicyDetail.tsx
│   ├── components/
│   ├── hooks/
│   └── data/
│
├── PolicyIssuance/
│   ├── GTLPolicyIssuedView.tsx
│   ├── components/
│   └── hooks/
│
├── DataQuality/
│   └── components/               # GTLDataQualityDashboard, GTLDataQualityPanel, etc.
│
├── components/                   # Shared GTL UI components
│   ├── UWReviewHeader.tsx
│   ├── UWEditDrawer.tsx
│   ├── UWOverviewTab.tsx
│   ├── UWPlansTab.tsx
│   ├── UWLimitsTab.tsx
│   ├── UWCoverPremiumTab.tsx
│   ├── UWPricingTab.tsx
│   ├── UWMembersSubTab.tsx
│   ├── UWActionBar.tsx
│   ├── GTLQuotationListing.tsx
│   ├── GTLPolicyListing.tsx
│   └── charts/
│
├── hooks/                        # Shared GTL hooks
│   ├── queries/useGTLQueries.ts  # All React Query hooks for GTL
│   ├── useGTLUWReviewPage.ts
│   ├── useGTLQuotationListing.ts
│   ├── useGTLPolicyListing.ts
│   ├── useGTLQuotationDetail.ts
│   ├── useGTLUWGroupData.ts
│   ├── useGTLUWStpRules.ts
│   ├── useGTLUWTimeline.ts
│   ├── useUWCoverageData.ts
│   ├── useUWCoversLimitsData.ts
│   ├── useUWFCLData.ts
│   ├── useUWMedicalEvidence.ts
│   ├── useUWOverviewData.ts
│   ├── useUWPricingData.ts
│   ├── useUWRateTableData.ts
│   └── useUWReviewState.ts
│
├── services/                     # All GTL services (26 files + demoData/)
│   ├── index.ts                  # Barrel export
│   ├── gtlQuotationService.ts
│   ├── gtlWorkflowService.ts
│   ├── gtlProposalService.ts
│   ├── gtlSmartMemberService.ts
│   ├── gtlSmartClaimsService.ts
│   ├── gtlClaimsAnalyticsService.ts
│   ├── gtlClaimsExperienceService.ts
│   ├── gtlEndorsementService.ts
│   ├── gtlEndorsementUploadService.ts
│   ├── gtlSmartEndorsementService.ts
│   ├── gtlRenewalService.ts
│   ├── gtlPolicyDocService.ts
│   ├── gtlDemographyService.ts
│   ├── gtlDynamicMemberTemplateService.ts
│   ├── gtlMemberValidationService.ts
│   ├── gtlPremiumCalculator.ts
│   ├── gtlPerMemberCalculator.ts
│   ├── gtlExperienceRatingService.ts
│   ├── gtlRateTableService.ts
│   ├── gtlRateSheetExcelService.ts
│   ├── gtlProposalPdfService.ts
│   ├── gtlDataQualityService.ts
│   ├── gtlMemberCountUtils.ts
│   ├── gtlServiceUtils.ts
│   ├── gtlExcelUtils.ts
│   └── demoData/                 # 8 demo data files (claimsExperience, endorsement, member, pricing, etc.)
│
├── store/
│   ├── gtlStore.ts               # Zustand store: activeQuotation, planVariants, comparison, role
│   └── gtlDemoStore.ts           # Demo mode toggle (persisted)
│
├── types/
│   ├── gtl.types.ts              # All GTL interfaces (I-prefixed)
│   └── gtlUW.types.ts            # UW review types
│
└── constants/
    ├── gtl.ts                    # Product config, age bands, workflow, plan limits, pricing constants
    ├── gtlClaims.ts              # Claims data keywords, column synonyms, value synonyms
    ├── gtlClaimsTooltips.ts      # Metric tooltips, risk summary computation
    └── gtlMembers.ts             # Member data constants
```

## Import Convention (CRITICAL)

All imports within GTL files use **relative paths** — never `@/` aliases for GTL-internal modules:

```typescript
// In GTLWorkspace.tsx (root level)
import { gtlQuotationService } from './services/gtlQuotationService'
import { useGTLStore } from './store/gtlStore'
import { IGTLPlanVariant } from './types/gtl.types'
import { GTL_PRODUCT } from './constants/gtl'

// In EmployeePortal/GTLEmployeeDashboard.tsx (one level deep)
import { useGTLStore } from '../store/gtlStore'
import { IGTLMemberRecord } from '../types/gtl.types'

// In BrokerPortal/hooks/useBrokerDashboard.ts (two levels deep)
import { useGTLQueries } from '../../hooks/queries/useGTLQueries'
import { IGTLQuotationGroup } from '../../types/gtl.types'

// In NewBusiness/steps/components/ (three levels deep)
import { IGTLFormData } from '../../../types/gtl.types'

// For barrel index:
import { gtlQuotationService } from '../services/index' // or ../../services/index

// External routes importing GTL pages:
const GTLWorkspace = lazy(() =>
    import('@modules/product/pages/GTL/GTLWorkspace').then((m) => ({
        default: m.GTLWorkspace,
    }))
)
```

## Overridable Pages

These 10 GTL pages are wrapped with `overridable()` — client apps can replace them via `override('GTLWorkspace', CustomComponent)`:

| Component              | Key                      | File                                                |
| ---------------------- | ------------------------ | --------------------------------------------------- |
| `GTLWorkspace`         | `'GTLWorkspace'`         | `pages/GTL/GTLWorkspace.tsx`                        |
| `GTLQuotationDetail`   | `'GTLQuotationDetail'`   | `pages/GTL/GTLQuotationDetail.tsx`                  |
| `GTLUWReview`          | `'GTLUWReview'`          | `pages/GTL/GTLUWReview.tsx`                         |
| `GTLGroupDetail`       | `'GTLGroupDetail'`       | `pages/GTL/GTLGroupDetail.tsx`                      |
| `GTLBrokerDashboard`   | `'GTLBrokerDashboard'`   | `pages/GTL/BrokerPortal/GTLBrokerDashboard.tsx`     |
| `GTLEmployeeDashboard` | `'GTLEmployeeDashboard'` | `pages/GTL/EmployeePortal/GTLEmployeeDashboard.tsx` |
| `GTLHRDashboard`       | `'GTLHRDashboard'`       | `pages/GTL/HRPortal/GTLHRDashboard.tsx`             |
| `GTLQuoteWizard`       | `'GTLQuoteWizard'`       | `pages/GTL/NewBusiness/GTLQuoteWizard.tsx`          |
| `GTLPolicyDetail`      | `'GTLPolicyDetail'`      | `pages/GTL/PolicyDetail/GTLPolicyDetail.tsx`        |
| `GTLClaimsWorkspace`   | `'GTLClaimsWorkspace'`   | `pages/GTL/ClaimsAnalytics/GTLClaimsWorkspace.tsx`  |

All 10 use the block-body pattern:

```tsx
import { overridable } from '@/lib/overridable'
export const GTLWorkspace = overridable('GTLWorkspace', () => {
    // ... hooks, state ...
    return <ErrorBoundary label="GTL Workspace">...</ErrorBoundary>
})
```

## Routes

| Route                                     | Page                                      |
| ----------------------------------------- | ----------------------------------------- |
| `/product/gtl/workspace`                  | GTLWorkspace — quotation + policy listing |
| `/product/gtl/quotation/:id`              | GTLQuotationDetail                        |
| `/product/gtl/uw/:id`                     | GTLUWReview                               |
| `/product/gtl/group/:id`                  | GTLGroupDetail — redirect to wizard       |
| `/product/gtl/member-upload/:id`          | GTLMemberUpload                           |
| `/product/gtl/policy/:policyId/detail`    | GTLPolicyDetail                           |
| `/product/gtl/policy-issued/:policyId`    | GTLPolicyIssuedView                       |
| `/product/gtl/endorsements`               | GTLEndorsementWorkspace                   |
| `/product/gtl/endorsement/new/:policyId`  | GTLEndorsementCreate                      |
| `/product/gtl/endorsement/:endorsementId` | GTLEndorsementDetail                      |
| `/product/gtl/renewals`                   | GTLRenewalDashboard                       |
| `/product/gtl/renewal/:policyId/compare`  | GTLRenewalComparison                      |
| `/product/gtl/renewal/:policyId/what-if`  | GTLWhatIfModeler                          |
| `/product/gtl/employee/dashboard`         | GTLEmployeeDashboard                      |
| `/product/gtl/employee/coverage`          | GTLCoveragePage                           |
| `/product/gtl/employee/nomination`        | GTLNominationPage                         |
| `/product/gtl/employee/coi`               | GTLCOIPage                                |
| `/product/gtl/employee/claims/new`        | GTLClaimFilePage                          |
| `/product/gtl/employee/claims/history`    | GTLClaimHistoryPage                       |
| `/product/gtl/employee/claims/:claimId`   | GTLClaimStatusPage                        |
| `/product/gtl/employee/profile`           | GTLProfilePage                            |
| `/product/gtl/hr/dashboard`               | GTLHRDashboard                            |
| `/product/gtl/hr/members`                 | GTLMemberCensusPage                       |
| `/product/gtl/hr/analytics`               | GTLHRAnalyticsDashboard                   |
| `/product/gtl/broker/dashboard`           | GTLBrokerDashboard                        |
| `/product/gtl/broker/pipeline`            | GTLBrokerPipeline                         |
| `/product/gtl/broker/commissions`         | GTLCommissionTracker                      |
| `/product/gtl/claims/workspace`           | GTLClaimsWorkspace                        |
| `/product/gtl/claims/new`                 | GTLClaimIntimate                          |
| `/product/gtl/claims/:claimId`            | GTLClaimDetail                            |

Route path constants: `PATHS.PRODUCT.GTL_WORKSPACE`, `GTL_QUOTATION_DETAIL`, etc. in `src/routes/paths.ts`.

## API Endpoints

`API_ENDPOINTS.GTL.*` in `src/constants/api.ts`. Same endpoints as GHI (shared BUYSELL/PRODUCTCONFIG infrastructure):

**Key endpoints:** SAVE_QUOTATION_GROUP, GET_QUOTATION_GROUP, SAVE_QUOTATION_ATTRIBUTE, GET_QUOTATION_ATTRIBUTE, VALIDATE_MEMBER_DATA, GET_MEMBER_QUOTATION, SAVE_QUOTATION_PLAN, GET_QUOTATION_PLAN_LIST, SAVE_PLAN_DEFAULT_INPUT, GET_PLAN_DEFAULT_INPUT, SAVE_PLAN_RATE_TABLE, GET_PLAN_RATE_TABLE, DELETE_PLAN_RATE_TABLE, GET_ENDORSEMENT_RATE, GET_ALL_PRODUCT_DATA

Also uses shared: `APPLICATIONS.SAVE_QUOTATION`, `APPLICATIONS.GET_QUOTATION_INFO`, `APPLICATIONS.SAVE_WF_ACTION`, `CONFIG.RULES.EVALUATE_BI`

## Services (in `./services/`)

| Service                           | Purpose                                                                  |
| --------------------------------- | ------------------------------------------------------------------------ |
| `gtlQuotationService`             | Group CRUD, attributes, quotation save/load, calculation, clone, parsers |
| `gtlWorkflowService`              | Workflow actions, plan CRUD, assignment, defaults, rate table            |
| `gtlProposalService`              | Proposal create, finalize, submit                                        |
| `gtlSmartMemberService`           | Smart upload: fuzzy column/value matching, transform, demography gen     |
| `gtlSmartClaimsService`           | Smart claims upload with fuzzy matching                                  |
| `gtlClaimsAnalyticsService`       | Claims analytics computation (mortality, experience rating)              |
| `gtlClaimsExperienceService`      | Claims experience rating service                                         |
| `gtlEndorsementService`           | Endorsement CRUD and workflow                                            |
| `gtlEndorsementUploadService`     | Endorsement Excel upload                                                 |
| `gtlSmartEndorsementService`      | Smart endorsement matching                                               |
| `gtlRenewalService`               | Renewal workflow                                                         |
| `gtlDemographyService`            | Demography Excel template & parse                                        |
| `gtlPremiumCalculator`            | Frontend premium calculation (per-mille, per-life, flat)                 |
| `gtlPerMemberCalculator`          | Per-member premium calculation                                           |
| `gtlExperienceRatingService`      | Experience rating (Bühlmann credibility)                                 |
| `gtlRateTableService`             | Rate table CRUD                                                          |
| `gtlMemberValidationService`      | Member data validation (FCL check, duplicates)                           |
| `gtlPolicyDocService`             | Policy document generation                                               |
| `gtlDataQualityService`           | Data quality scoring                                                     |
| `gtlProposalPdfService`           | Proposal PDF generation                                                  |
| `gtlDynamicMemberTemplateService` | Dynamic Excel template generation                                        |
| `gtlMemberCountUtils`             | Member count utilities                                                   |
| `gtlServiceUtils`                 | Shared service utilities                                                 |
| `gtlExcelUtils`                   | Excel helper utilities                                                   |
| `gtlRateSheetExcelService`        | Rate sheet Excel export                                                  |

## React Query (in `hooks/queries/useGTLQueries.ts`)

**Keys:** `gtlQueryKeys = { all, quotationGroup, quotationGroups, quotationAttribute, quotationInfo, allQuotations, planList }`

**Queries:** useGTLQuotationGroup | useGTLQuotationGroups | useGTLQuotationAttribute | useGTLQuotationInfo | useGTLAllQuotations | useGTLPlanList

**Mutations:** useCreateGTLQuotationGroup | useSaveGTLQuotationAttribute | useSaveGTLQuotation | useValidateAndCalculate | useCloneGTLQuotation | useDeactivateGTLQuotation | useRenameGTLQuotation | useSaveWorkflowAction

## Key Types (`./types/gtl.types.ts`)

All interfaces use the `I` prefix:

- `IGTLFormData` — demography, coverageSections, members?, quotationgroupid?
- `IGTLDemographyRow` — fromAge, toAge, sumInsured, countOfMembers, occupationClass
- `IGTLMemberRecord` — employeeId, insuredName, insuredDOB, age, gender, designation, sumAssured
- `IGTLNomineeDetails` — nomineeName, relationship, share, DOB
- `IGTLQuotationGroup` — quotationGroupId, proposerName, totalLives, totalSA, freeCoverLimit, occupationClassMix
- `IGTLWorkflowAction` — action, role, refNo, wfRequestId, remarks
- `IGTLWorkflowState` — status, allowedActions, wfHistory
- `IGTLRiderConfig` — riderCode, riderName, isSelected, saType, saValue, rateKeyword
- `IGTLPlanRateTableEntry` — category, basisOfRating, rateValue (JSONB), effectiveDate
- `IGTLClaim` — claimId, employeeId, beneficiary, sumAssured, status, intimationDate
- `IGTLEndorsement` — endorsementId, type, status, memberChanges, premiumAdjustment
- `IGTLDesignationMapping` — designation, occupationClass, saMultiplier
- `IGTLFCLResult` — fcl, exceedsFCL, freeCoverLimitApplied
- `IGTLClaimsExperienceData` — years of experience, analytics
- `IGTLBuhlmannResult` — credibility factor, experience premium

**Plan status:** `GTLPlanStatus` = DRAFT | CONFIGURED | CALCULATED | SUBMITTED

**Type aliases (no I prefix):** `GTLMemberGender`, `GTLOccupationClass`, `GTLPlanRateCategory`, `GTLPlanBasisOfRating`, `GTLPlanRateUnit`, `GTLSTPResult`, `GTLAttributeType`, `GTLEndorsementType`, `GTLRiderRateLookupType`

## Store (`./store/gtlStore.ts`)

```ts
useGTLStore: {
  activeQuotation: IGTLQuotationGroup | null,
  activeRole: 'AGENT' | 'UW' | 'BROKER',
  workspaceFilters: { status, dateRange, search },
  planVariants: IGTLPlanVariant[],
  activePlanId: string | null,
  comparisonPlanIds: string[], // max 4
  isComparisonOpen: boolean,
  isEditingPlan: boolean,
  // Methods: setActiveQuotation, setPlanVariants, addPlanVariant, updatePlanVariant, removePlanVariant, toggleComparisonPlan, reset
}
```

`useGTLDemoStore` — demo mode toggle. `getGTLDemoMode()` for non-React contexts.

## Wizard Flow

`Proposer → [History*] → PlansManager → Review → Payment → PolicyIssued`
(\*History only for ROLLOVER/RENEWAL)

**PlansManager tabs:** Demography → Coverage → Members → Calculate

Key hooks: `useGTLWizardFlow` (step navigation), `useGTLSaveFlow` (attribute save), `usePlansManager` (plan management), `useGTLPremiumCalc` (calculation)

## UW Review

**Tabs:** Group Detail (overview) + one tab per plan

**Group sub-tabs:** Group Info | Previous Policy | Claims | Data Quality | FCL

**Per-plan sub-tabs:** Summary | Demography | Covers & Limits | Pricing | Endorsement Rates | STP Rules | Member Validation | Timeline | T&C

**Edit drawer types:** policyConfig | demography | proposer | rmImd | coverage

**GTL-specific pricing:** Rate per mille display | Total SA / FCL tracking | Occupation class risk assessment | Mortality-based pricing methods

## Permissions (`PERMISSIONS.GTL.*`)

```ts
PERMISSIONS.GTL.WORKSPACE | QUOTATION | UW_REVIEW
PERMISSIONS.GTL.ENDORSEMENTS.{ LIST, CREATE, APPROVE, PROCESS }
PERMISSIONS.GTL.RENEWALS.{ DASHBOARD, COMPARE, WHATIF }
PERMISSIONS.GTL.EMPLOYEE_PORTAL.{ DASHBOARD, COVERAGE, CLAIMS, NOMINATION, COI }
PERMISSIONS.GTL.HR_PORTAL.{ DASHBOARD, ANALYTICS, MEMBERS, ENDORSEMENTS }
PERMISSIONS.GTL.BROKER_PORTAL.{ DASHBOARD, PIPELINE, COMMISSIONS }
PERMISSIONS.GTL.POLICY_ISSUANCE | PROPOSAL_PDF
```

## SQL Scripts

Located in `sql/gtl-setup-*.sql` (run via `sql/gtl-setup-00-RUN-ALL.sql`):

- `01` — transaction permissions & coverage
- `02` — keywords shared
- `03` — keywords: previouspolicy/riskpage
- `04` — keywords: memberdata/coversection
- `05` — keyword values
- `06` — calculation formulas
- `07` — verify setup
- `99` — ROLLBACK

Sample data: `scripts/GTL_Sample_Members.xlsx`, `scripts/GTL_Sample_Claims.xlsx`

## Gotchas

- **Relative imports CRITICAL:** Every GTL file uses relative paths. Never use `@/services/gtl`, `@/store/gtlStore`, `@/constants/gtl` etc. These paths don't exist.
- **GTL vs GHI:** GTL uses mortality tables and per-mille/per-life/flat rating. GHI uses frequency/severity/portfolio methods. Different actuarial models.
- **SA Types:** GTL supports multiple SA types: FLAT (fixed amount), GRADE (multiple of salary), REDUCING (mortgage-style). Designation mapping defines grade multipliers.
- **FCL (Free Cover Limit):** Members below FCL don't need medical evidence. `IGTLFCLResult.exceedsFCL` triggers medical evidence flag.
- **Occupation classes:** CLASS0-CLASS5 affect mortality rate loading. CLASS0 = lowest risk.
- **Riders:** GTL supports ADB (Accidental Death Benefit), PTD (Permanent Total Disability), CI (Critical Illness) riders. Each rider has its own rate table.
- **Experience rating:** Bühlmann credibility model combines experience data with market rates using credibility factor (Z = n/(n+K)).
- **Member validation:** Duplicate EMPID, DOB mismatch, age outside limits → blocking. SA within FCL, count variance → warnings only.
- **Demo mode:** `getGTLDemoMode()` used in service hooks for mock data. Sub-page portals (Employee, HR, Broker, Renewal, Endorsements) use mock data — real APIs not yet implemented.
- **Product path aliases:** External code uses `@modules/product/pages/GTL/...`, not `@/modules/...`.
- **StpRules component:** Imported from `@modules/product/components/StpRules/StpRules` (not `@/components/`).
- **ApplicationTimeline:** Imported from `@modules/product/components/ApplicationTimeline/ApplicationTimeline`.
- **ErrorBoundary:** All GTL page-level route components wrap their return in `<ErrorBoundary label="GTL ...">`. Import from `@/components/ui/ErrorBoundary`.
- **i18n keys:** All translation keys start with `gtl.` (e.g., `gtl.workspace.title`). Navigation keys are under `product.nav.gtl*`.
- **Attribute save:** `isreplace='Y'` replaces section, `'N'` merges.
- **No tax calc on UI:** Premium taxes come from API response — never computed frontend.
- **Interface naming:** All TypeScript interfaces use `I` prefix (e.g., `IGTLFormData`, `IGTLDemographyRow`). Type aliases (unions/literals) don't use `I` prefix.
