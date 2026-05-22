# GHI (Group Health Insurance) Module

**LOB:** GHI | **SubLOB:** GMC | **ProductID:** read from `getGHIProductParams().productid` (sessionStorage `selectedConfig.productid`) — NOT hardcoded

> GHI is **fully self-contained** inside `src/modules/product/pages/GHI/`. All services, store, types, and constants live inside this folder using **relative imports only** — never `@/services/ghi`, `@/store/ghiStore`, etc.

## File Map

```
src/modules/product/pages/GHI/
├── GHIWorkspace.tsx              # Quotation listing (overridable)
├── GHIQuotationDetail.tsx        # Read-only detail + workflow actions (overridable)
├── GHIUWReview.tsx               # Multi-plan UW review (overridable)
├── GHIGroupDetail.tsx            # Redirect → wizard plansManager step (overridable)
│
├── NewBusiness/                  # Quote Wizard (moved from NewBusiness/Quote/ghi/)
│   ├── GHIQuoteWizard.tsx        # Main wizard container
│   ├── config/ghiConfig.ts
│   ├── steps/, hooks/, utils/, components/
│
├── services/                     # All GHI services (19 files + demoData/)
├── store/
│   ├── ghiStore.ts
│   └── ghiDemoStore.ts
├── types/
│   ├── ghi.types.ts
│   ├── ghiUW.types.ts
│   ├── ghiClaimsUpload.types.ts
│   ├── ghiEmployeePortal.types.ts
│   ├── ghiEndorsement.types.ts
│   └── ghiMemberUpload.types.ts
├── constants/
│   ├── ghi.ts
│   ├── ghiClaims.ts
│   └── ghiClaimsTooltips.ts
├── hooks/
│   ├── queries/useGHIQueries.ts
│   └── useGHI*.ts (shared hooks)
│
├── MemberDataUpload/
│   ├── GHIMemberUpload.tsx
│   ├── components/               # MemberUploadWizard, UploadStep, ColumnMappingStep, ValueMappingStep, MemberPreviewStep
│   └── hooks/                    # useMemberUpload, useColumnMapping, useValueMapping, useMemberTransform, useMemberMappingPersist
│
├── components/                   # ~22 shared components: listing, UW tabs/panels/drawers, Payment/Finalize, Claims
│   ├── charts/                   # DonutChart, HorizontalBarChart, VerticalBarChart
│   └── UWClaimsSubTab.tsx        # Merged claims tab (UWClaimsHistorySubTab/UWClaimsAnalyticsSubTab are DEPRECATED)
├── hooks/                        # useGHIQuotationListing, useGHIUWReviewPage, useGHIUWGroupData, useGHIUWStpRules, useGHIUWTimeline
├── utils/                        # chartUtils.ts and other GHI-level utilities
│
├── EmployeePortal/               # Employee self-service: profile, claims, dependents, coverage
├── Endorsements/                 # Endorsement CRUD, workspace, timeline
├── HRPortal/                     # HR dashboard, census, analytics
├── BrokerPortal/                 # Broker dashboard, pipeline, commissions
├── Renewal/                      # Renewal dashboard, what-if modeling
├── PolicyIssuance/               # Policy docs, COI, schedule preview
└── ClaimsAnalytics/              # Claims analytics dashboard + actuarial metrics
    ├── components/               # ClaimsAnalyticsDashboard, ClaimsKPIRow, ActuarialMetricsPanel, ...
    └── hooks/useClaimsAnalytics.ts
```

## Import Convention

All imports **inside** `pages/GHI/` must use **relative paths**, not `@/` aliases:

```ts
// Inside pages/GHI/ root files (depth 0):
import { useGHIStore } from './store/ghiStore'
import { ghiQuotationService } from './services/ghiQuotationService'
import type { IGHIFormData } from './types/ghi.types'
import { GHI_PLAN_LIMITS } from './constants/ghi'
import { useGHIQueries } from './hooks/queries/useGHIQueries'

// Inside pages/GHI/NewBusiness/steps/ (depth 2):
import { useGHIStore } from '../../store/ghiStore'
import { ghiWorkflowService } from '../../services/ghiWorkflowService'
import type { IGHIPlanVariant } from '../../types/ghiUW.types'

// Wizard files importing shared NewBusiness components:
import { SharedWizardNav } from '@modules/product/pages/NewBusiness/Quote/shared/components/SharedWizardNav'
```

Files **outside** `pages/GHI/` that need GHI code must use the full `@modules/` alias:

```ts
// src/store/authStore.ts, src/pages/Settings/tabs/DemoTab.tsx, etc.
import { useGHIDemoStore } from '@modules/product/pages/GHI/store/ghiDemoStore'
import { useGHIStore } from '@modules/product/pages/GHI/store/ghiStore'
```

## Overridable Pages

These 4 GHI root pages are wrapped with `overridable()` — client apps can replace them via `override('GHIWorkspace', CustomComponent)`:

| Component            | Key                    | File                               |
| -------------------- | ---------------------- | ---------------------------------- |
| `GHIWorkspace`       | `'GHIWorkspace'`       | `pages/GHI/GHIWorkspace.tsx`       |
| `GHIQuotationDetail` | `'GHIQuotationDetail'` | `pages/GHI/GHIQuotationDetail.tsx` |
| `GHIUWReview`        | `'GHIUWReview'`        | `pages/GHI/GHIUWReview.tsx`        |
| `GHIGroupDetail`     | `'GHIGroupDetail'`     | `pages/GHI/GHIGroupDetail.tsx`     |

Pattern used (expression-body pages):

```tsx
import { overridable } from '@/lib/overridable'
export const GHIQuotationDetail = overridable('GHIQuotationDetail', () => (
    <ErrorBoundary label="GHI Quotation Detail">
        <GHIQuotationDetailContent />
    </ErrorBoundary>
))
```

Pattern used (block-body pages):

```tsx
import { overridable } from '@/lib/overridable'
export const GHIWorkspace = overridable('GHIWorkspace', () => {
    // ... hooks, state ...
    return <ErrorBoundary label="GHI Workspace">...</ErrorBoundary>
})
```

## Routes

| Route                            | Page                                             |
| -------------------------------- | ------------------------------------------------ |
| `/product/ghi/workspace`         | GHIWorkspace — quotation listing                 |
| `/product/ghi/quotation/:id`     | GHIQuotationDetail — read-only + workflow        |
| `/product/ghi/uw/:id`            | GHIUWReview — multi-plan UW review               |
| `/product/ghi/group/:id`         | GHIGroupDetail — redirect to wizard plansManager |
| `/product/quote/GHI/GMC?p=<enc>` | GHIQuoteWizard — new business wizard             |
| `/product/ghi/member-upload/:id` | GHIMemberUpload — smart member upload            |

## API Services

**Endpoints:** `API_ENDPOINTS.GHI.*` in `src/constants/api.ts` (~line 652). Also uses shared: `APPLICATIONS.SAVE_QUOTATION`, `APPLICATIONS.GET_QUOTATION_INFO`, `APPLICATIONS.GET_ALL_QUOTATIONS`, `APPLICATIONS.SAVE_WF_ACTION`, `CONFIG.RULES.EVALUATE_BI`.

**ghiQuotationService:** saveQuotationGroup | saveCustomerData | getQuotationGroup | saveQuotationAttribute | getQuotationAttribute | saveGHIQuotation | getGHIQuotationInfo | getAllGHIQuotations | validateAndCalculate | buildCalculationInputParams | cloneGHIQuotation | deactivateGHIQuotation | renameGHIQuotation | submitGHIPlan | parseGHIPremiumFromOutput | parseWorkflowFromQuotationInfo | parseSTPFromQuotationInfo

**ghiSmartMemberService:** getMemberDataKeywords | parseMemberExcelRaw | generateDynamicMemberTemplate | fuzzyMatchColumns | fuzzyMatchValues | autoDetectValueMappings | transformMemberData | validateTransformedMembers | generateDemographyFromMembers | getSampleValues

**ghiWorkflowService:** saveWorkflowAction | getAvailableActions | createPlanQuotation | savePlanAssignment | savePlanDefaultInputs | savePlanRateTable | getPlanRateTable | getPlanDefaultInputs | getPlanList | getPlanRateTableV2 | savePlanRateTableV2 | deletePlanRateTable | getEndorsementRate

**ghiProposalService:** createProposal | finalizeQuote | saveProposal | submitQuoteForSTP

**ghiDemographyService:** generateDemographyTemplate | parseDemographyExcel

## React Query

**Keys:** `ghiQueryKeys = { all, quotationGroup, quotationGroups, quotationAttribute, quotationInfo, allQuotations, planList }`
**Queries:** useGHIQuotationGroup | useGHIQuotationGroups | useGHIQuotationAttribute | useGHIQuotationInfo | useGHIAllQuotations | useGHIPlanList
**Mutations:** useCreateQuotationGroup | useSaveQuotationAttribute | useSaveGHIQuotation | useValidateAndCalculate | useCloneGHIQuotation | useDeactivateGHIQuotation | useRenameGHIQuotation | useSaveWorkflowAction

**Location:** `pages/GHI/hooks/queries/useGHIQueries.ts`

## Key Types

See `pages/GHI/types/ghi.types.ts` and `ghiUW.types.ts` for full definitions. Key ones:

- `GHIFormData` — demography, coverageSections, members?, quotationgroupid?
- `DemographyRow` — fromAge, toAge, sumInsured, countOfMembers
- `MemberRecord` — employeeId, insuredName, insuredDOB, age, gender, insuredRelationship, sumInsured
- `GHIQuotationAttribute` — attributetype: GHIAttributeType, attributedata
- `GHIAttributeType` = DOCUMENTSECTION | RMDETAIL | IMDDETAIL | CLIENTDETAIL | PREVIOUSPOLICYSECTION | RISKPAGE | COVERSECTION | MULTIPLEBROKERSECTION | MASTERPOLICY | MEMBERDATA | WIZARDMETA
- `IGHIPlanVariant` — quotationid, planName, status (DRAFT→CONFIGURED→CALCULATED→SUBMITTED), premiumData?, stpResult, allowedActions?
- `IUWReviewState` — loadings, coverPremiums, coverRateGroups, premiumPipeline, methodPremiums, blending, limitOverrides, limits
- `PricingMethod` = PORTFOLIOMETHOD | BURN | FREQUENCY | PERLIFECOST (matches DB `calcmethod` directly)

## Store (useGHIStore)

```ts
{ activeQuotation, activeRole: 'AGENT'|'UW'|'BROKER', workspaceFilters,
  planVariants: IGHIPlanVariant[], activePlanId, comparisonPlanIds (max 4), isComparisonOpen, isEditingPlan }
// Methods: setActiveQuotation, setPlanVariants, addPlanVariant, updatePlanVariant, removePlanVariant, toggleComparisonPlan, reset
```

`useGHIDemoStore` — demo mode toggle. `getGHIDemoMode()` for non-React contexts.

**Location:** `pages/GHI/store/ghiStore.ts` and `ghiDemoStore.ts`
**Note:** GHI stores are NOT re-exported from `src/store/index.ts`. Import directly via `@modules/product/pages/GHI/store/ghiStore`.

## Wizard Flow

`Proposer → [History*] → PlansManager → Review → Payment → PolicyIssued` (\*History only for ROLLOVER/RENEWAL)

**PlansManager tabs:** Demography → Coverage → Members → Calculate
**Validation:** Proposer: form validation | PlansManager: demography required, members > 0, 1+ plan configured

## UW Review

**Tabs:** Group Detail (overview) + one tab per plan
**Group sub-tabs:** Group Info | Previous Policy | Claims | Data Quality (GroupSubTab type in ghiUW.types.ts)
**Per-plan sub-tabs:** Summary | Demography | Covers & Limits | Pricing | Endorsement Rates | STP Rules | Timeline | T&C
**Edit drawer types:** policyConfig | demography | proposer | rmImd | coverage
**Pricing flow:** Loadings → Cover rates (scalar/dimensional) → Method premiums → Blending → Final premium

## Workflow & STP

**Actions:** REFUW | APPR | REJT | REFSALE | PRCD
**Roles:** AGENT | UW | BROKER
**STP:** NEEW = pass | STPFAIL = needs UW review
**Plan status:** DRAFT → CONFIGURED → CALCULATED → SUBMITTED

## Patterns

```tsx
// Save coverage attributes
await saveQuotationAttribute(
    groupId,
    [
        {
            attributetype: 'COVERSECTION',
            quotationdata: JSON.stringify(coverageData),
        },
    ],
    'Y',
    quotationId
)

// Trigger calculation
const result = await validateAndCalculate(groupId, quotationId, overwriteValues)
const premium = parseGHIPremiumFromOutput(result.data.response)

// Workflow action
await saveWorkflowAction(
    'APPR',
    'UW',
    quotationRefNo,
    wfrequestid,
    'Approved after review'
)

// Plan clone
const newPlan = await cloneGHIQuotation({
    sourceQuotationId,
    quotationgroupid,
    planname: 'Option 2',
})
```

## Gotchas

- **Attribute save:** `isreplace='Y'` replaces section, `'N'` merges — use 'Y' for coverage
- **sanitizeCoveragePayload()** strips `DISPLAY_*` keys, converts `LIM_*_LIMITTYPE` arrays → comma strings
- **Coverage flags:** Enable via `{COVERCODE}_FLAG: 'Y'`, all keywords UPPERCASE
- **Plan limits:** Max 10 plans (`GHI_PLAN_LIMITS.MAX_PLANS`), max 4 comparison (`MAX_COMPARE`)
- **NSTP triggers:** Family defs PARENTSONLY/RETIRED/CONTRACTUAL/CUSTOM + location F/G → non-STP
- **Member validation:** Soft (DEVIATION*IN_TOTALCOUNT, VARIANCE*\_) = warnings. Hard (DUB\_\_, MISMATCH\_\*) = blocking
- **Attributes stored as** `quotationdata: JSON.stringify(data)` — always parse on read
- **`quotationId` in attribute queries** — required for plan-level attributes (RISKPAGE, COVERSECTION) in multi-plan
- **UW Pricing is metadata-driven:** Rows from `productconfig.calculationformula.metadata` (jsonb). Key fields: `uwCategory`, `uwLabel`, `uwRateKeywords`, `calcmethod`, `uwDimPremKeyword`, `isoverwrite`, `uwIsFinalPremium`, `uwDiscountInput`
- **No tax calc on UI:** GST/tax from API response (`TAX_AMOUNT`, `TOTAL_PREM_BEFORE_TAX`, `PREMIUM_WITH_TAX`) — never computed frontend
- **Interface naming:** All 22 previously-unnamed interfaces in `ghi.types.ts` were renamed with `I` prefix (e.g., `DemographyRow` → `IDemographyRow`, `GHIFormData` → `IGHIFormData`, `MemberRecord` → `IMemberRecord`, etc.). All 49 importing files were updated accordingly.
- **ErrorBoundary:** `src/components/ui/ErrorBoundary.tsx` wraps all GHI page-level components (GHIWorkspace, GHIGroupDetail, GHIUWReview, GHIQuotationDetail, HRDashboard, BrokerDashboard, EmployeeDashboard, ClaimsAnalyticsDashboard). Import from `@/components/ui/ErrorBoundary` (not the barrel export).
- **Skeleton screens:** `GHIListingSkeleton` inline in `GHIQuotationListing.tsx` replaces spinner on load. `MemberCensusSkeleton` inline in `MemberCensusPage.tsx` replaces spinner. Both use `animate-pulse` + `aria-busy`.
- **Endorsement rate `ratevalue`** is JSONB string (not number), shape varies by `basisofrating`. Use `IPlanRateTableEntry` type (was `PlanRateTableEntry`)
- **Excel services** use dynamic `import('exceljs')` for bundle splitting
- **Wizard step numbering** is dynamic — History step conditionally inserts
- **Response format varies:** V2 `{ quotationgrouplist: [...] }` vs legacy — query hooks normalize both
- **Demo mode:** `getGHIDemoMode()` only used in `useUWReviewState.ts` for formula detail fallback. Sub-page hooks (EmployeePortal, HRPortal, BrokerPortal, Renewal, Endorsements) always use mock data — real APIs don't exist yet
- **i18n in services:** Services use `i18next.t()` directly (not `useTranslation` hook). Components/hooks use `useTranslation` from `@/i18n`
- **Shared charts:** DonutChart, HorizontalBarChart, VerticalBarChart live at `GHI/components/charts/`. ClaimsAnalytics has re-exports for backward compat
- **Self-containment:** GHI stores are NOT in `src/store/index.ts`. Wizard moved from `NewBusiness/Quote/ghi/` → `pages/GHI/NewBusiness/`. All `@/services/ghi`, `@/store/ghiStore`, `@/types/ghi*`, `@/constants/ghi*`, `@/hooks/queries/useGHIQueries` aliases are gone — use relative imports inside GHI, `@modules/product/pages/GHI/...` from outside.
- **No PRODUCT_ID constant:** `GHI_PRODUCT.PRODUCT_ID` has been removed (PR #189 follow-up). Always read productId from: (a) URL via `useQuoteRouteParams()` in wizard, (b) `getGHIProductParams().productid` from sessionStorage in services, (c) `groupData?.productid` from `useGHIUWGroupData` in UW review. Navigation flows (`GHIGroupDetail`, `useGHIQuotationListing`) set `selectedConfig.productid` before calling `navigateSecure`.
- **`useUWReviewState` signature:** `useUWReviewState(quotationId, quotationgroupid?, productId=0)` — productId comes from `useGHIUWGroupData` in `useGHIUWReviewPage`. Guards against loading formula metadata with productId=0.
- **MemberUploadDrawer:** No longer wraps content in its own `ProductConfigProvider` — uses parent wizard context. `useMemberUpload` has `if (config) return` guard to skip redundant loadConfig when running inside wizard.

## Claims Analytics & Actuarial Metrics

### Claims Constants (`pages/GHI/constants/ghiClaims.ts`)

- `CLAIMS_DATA_KEYWORDS` — 44 keywords (33 original + 11 new: CLAIMYEAR, ADMISSIONTYPE, PREAUTHNO, DISEASECATEGORY, NETWORKFLAG, TPANAME, PROVIDERCODE, DEATHFLAG, CHRONICFLAG, SURGICALFLAG, RTAFLAG)
- `CLAIMS_COLUMN_SYNONYMS` — fuzzy match insurer column headers to standard keywords (~50+ synonyms per category)
- `CLAIMS_VALUE_SYNONYMS` — map insurer values to standard (e.g., 'in progress' → 'INPROCESS', 'y' → 'Y')
- `CLAIMS_NUMERIC_KEYWORDS` — keywords parsed as numbers during transform

### Actuarial Metrics (`ghiClaimsAnalyticsService.ts`)

- `computeClaimsAnalytics()` — **overloaded**: pass `ITransformedClaimsRecord[]` for legacy `IClaimsAnalytics`, or `IClaimsAnalyticsInput` for full `IClaimsAnalyticsResult`
- `IClaimsAnalyticsResult` = `{ base, actuarial, severityDistribution, repeatClaimants, costControl, monthlyTrend, riskIndicators, financials, largeClaims }`
- `IActuarialMetrics` — 33 fields mapping 1:1 to PREVIOUSPOLICYSECTION/CLAIMSHISTORY form fields
- `mapActuarialToFormFields(metrics)` — converts `IActuarialMetrics` → `Record<string, string>` for form auto-population
- **Status classification:** PAID = PAID|SETTLED|APPROVED, OS = OUTSTANDING|SUBMITTED|UNDER_REVIEW|INPROCESS|PARTIALLY_APPROVED, CLOSED = PAID+DENIED+REJECTED
- **Edge cases:** Division by zero guarded, missing columns → 0 counts, no dates → monthsCovered=1, null premium → LR=null

### Auto-Population Flow

1. **Sales Journey (HistoryStep):** `useClaimsAutoPopulate` hook reads PREMIUMATINCEPTION/LIVESATINCEPTION from formData → computes metrics → writes to form fields
2. **UW Review:** `UWClaimsHistorySubTab` loads PREVIOUSPOLICYSECTION for premium/lives → computes → saves with `isreplace='N'` (merge)
3. **Dashboard:** `useClaimsAnalytics` hook loads CLAIMSDATA + PREVIOUSPOLICYSECTION → computes full `IClaimsAnalyticsResult`

### Dashboard Components (`ClaimsAnalytics/components/`)

- `ClaimsAnalyticsDashboard` — full standalone dashboard (redesigned: Risk Summary + 4 grouped sections with sticky nav)
- `ClaimsRiskSummary` — Risk level banner (LOW/MODERATE/HIGH) with key metrics, status dots, and concerns
- `ClaimsKPIRow` — 4 hero KPI cards (Total Lives, Claims Filed, PMPM, CCI) with left accent borders and MetricWithTooltip
- `ClaimsQuickStats` — compact secondary metrics row (Avg Claim, ICR, Cashless %, Avg LOS, SI Util, Frequency)
- `ClaimsSectionNav` — sticky pill-based section navigator with IntersectionObserver scroll tracking (4 sections: Overview, Risk & Medical, Financial, Detailed Data)
- `MetricWithTooltip` — reusable wrapper: label + info icon with tooltip from `METRIC_TOOLTIPS`
- `ActuarialMetricsPanel` — Accordion with LR, IBNR, splits table, flags, manual fields (all with tooltips)
- `TrendLineChart` — Recharts LineChart, dual Y-axis (count + amount)
- `SeverityDistributionChart` — 6-bracket bar chart
- `CostControlPanel` — CCI/PMPM/admission rate + repeat claimants

### Claims Tooltips & Risk Summary (`pages/GHI/constants/ghiClaimsTooltips.ts`)

- `METRIC_TOOLTIPS` — Record<string, string> with 40+ plain-English metric explanations
- `IRiskSummary` — type for risk level (LOW/MODERATE/HIGH), color, score, keyMetrics, concerns
- `computeRiskSummary(result)` — pure function: scores risk from LR, ICR, frequency, pre-existing, large claims, death claims, denial rate
