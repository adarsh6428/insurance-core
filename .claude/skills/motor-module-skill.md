# Motor Insurance Module

**LOB:** MOTOR | **Nature:** Individual / Vehicle-centric (unlike group-based GHI/GTL)

> Motor is **fully self-contained** inside `src/modules/product/pages/Motor/`. All services, store, types, and constants use **relative imports only** — never `@/services/motor`, `@/store/motorStore`, etc.

---

## File Map

```
src/modules/product/pages/Motor/
│
├── MotorWorkspace.tsx              # Agent quotation listing (overridable)
├── MotorQuotationDetail.tsx        # Read-only detail + workflow action bar (overridable)
├── MotorUWReview.tsx               # UW review for non-STP cases (overridable)
│
├── NewBusiness/
│   ├── MotorQuoteWizard.tsx        # Main wizard shell (overridable)
│   ├── config/motorConfig.ts       # Agent (6-step) + Customer (4-step) step definitions
│   ├── hooks/
│   │   ├── useMotorWizardFlow.ts   # URL-based step nav + IMotorFormData state
│   │   └── useMotorPremium.ts      # Debounced (500ms) premium recalculation
│   ├── steps/
│   │   ├── VehicleStep.tsx         # Segment + coverage + RC lookup
│   │   ├── CustomiseStep.tsx       # IDV slider + NCB + add-ons + live premium
│   │   ├── PremiumResultStep.tsx   # Quote card + STP badge + share
│   │   ├── ProposalStep.tsx        # Proposer + nominee + docs (DynamicSectionRenderer)
│   │   ├── PaymentStep.tsx         # Payment
│   │   └── PolicyIssuedStep.tsx    # Success + COI/policy download
│   └── components/
│       ├── MotorSegmentPicker.tsx  # 5 visual cards (PC/TW/GCV/PCV/MISC)
│       ├── CoverageTypePicker.tsx  # 3 cards (COMP/TP/SAOD) filtered by segment
│       ├── VehicleSearchCard.tsx   # RC input → API lookup → auto-fill grid
│       ├── IDVSlider.tsx           # Range slider with recommended marker
│       ├── NCBSelector.tsx         # 6-button group + claim toggle
│       ├── AddOnGrid.tsx           # Responsive grid with AccordionItem for extras
│       ├── PremiumResultCard.tsx   # Hero premium + expandable breakdown + STP badge
│       └── QuoteShareDrawer.tsx    # SlidePanel: WhatsApp/Email share + copy link
│
├── Proposal/
│   ├── MotorProposalWizard.tsx        # Proposal wizard shell (overridable) — wrapped in ProductConfigProvider
│   ├── index.ts                       # Barrel export
│   ├── hooks/
│   │   └── useMotorProposalWizard.ts  # Step nav + form state (reads quotationId/proposalId/productId/lob/sublob from URL)
│   └── steps/
│       ├── MotorProposalDataStep.tsx  # Dynamic sections via DynamicSectionRenderer (calcstep='PROP')
│       ├── ProposalReviewStep.tsx     # Key-value display of flat proposalFormData
│       ├── ProposalPaymentStep.tsx    # Payment method selection (UPI/NetBanking/Card/Wallet)
│       └── ProposalPolicyIssuedStep.tsx # Policy issued success screen
│
├── CustomerPortal/
│   ├── MotorCustomerDashboard.tsx  # Hero CTA + RC quick-entry + My Policies (overridable)
│   └── MotorCustomerQuote.tsx      # Simplified 4-step customer wizard (overridable)
│
├── components/
│   ├── MotorQuotationListing.tsx   # Filterable table with segment chips + status badges
│   ├── MotorVehicleTag.tsx         # Reg No badge + segment label + make/model/year/fuel
│   └── MotorUWActionBar.tsx        # Role-aware workflow buttons + inline confirm prompt
│
├── hooks/queries/useMotorQueries.ts  # All React Query hooks
│
├── services/
│   ├── motorQuotationService.ts    # Quote CRUD, attributes, validate-calculate, clone
│   ├── motorProductService.ts      # Dynamic product data (segments, coverage, add-ons)
│   ├── motorVehicleService.ts      # RC lookup, Make/Model/Variant, IDV compute
│   └── motorWorkflowService.ts     # Workflow actions, proposal, policy, share token
│
├── store/motorStore.ts             # Zustand: activeQuotation, activeRole, workspaceFilters
├── types/motor.types.ts            # All interfaces (I-prefix) + type aliases
└── constants/motor.ts              # MOTOR_WIZARD_STEPS, STATUS_CODES, SEGMENT_CONFIG, etc.
```

---

## Motor Products (DB-Confirmed, DEV environment)

> **IDs are environment-specific — NEVER hardcode.** Always fetch via `useProductsList({ lob: 'MOTO' })`.

| productid | productname | sublob      |
| --------- | ----------- | ----------- |
| 27014     | MISC        | MISC        |
| 27015     | PCV         | PCV         |
| 27016     | GCV         | GCV         |
| 27017     | Two Wheeler | TWOWHEELER  |
| 27018     | Private Car | FOURWHEELER |

All 5 products:

- `lob: 'MOTO'`, `prodtype: 'PRODUCT'`
- Have **POLICYTYPE keyword** (List, mandatory): values `PACKAGE / BUNDLED / LIABILITY / SAOD`. DB may return duplicates — deduplicate by `keywordvalue`.
- `keywordsection` is empty for 27014–27017; only 27018 has `POLICYBASICINFO` — but `fetchProductConfig` returns all `productkeywordvalue` regardless of section, so this doesn't matter.
- **43–71 coverageMap entries** per product: `OPT_INPUT` = optional add-ons, `SYS_MAND` = mandatory (2–3 each).
- **No COVERSECTION keywords** — GHI's `_FLAG` pattern does NOT apply.
- Add-on toggle keyword: enabling add-on `DEPCVR` → submit keyword `DEPCVR_FLAG = 'Y'`.

---

## Import Convention (CRITICAL)

All Motor files use **relative paths** — never `@/` aliases for Motor-internal modules:

```typescript
// In MotorWorkspace.tsx (root level)
import { motorQuotationService } from './services/motorQuotationService'
import { useMotorStore } from './store/motorStore'
import { MOTOR_WIZARD_STEPS } from './constants/motor'

// In NewBusiness/steps/VehicleStep.tsx (one level deep)
import { useMotorStore } from '../../store/motorStore'
import { MOTOR_SEGMENT_CODES } from '../../constants/motor'

// In NewBusiness/components/IDVSlider.tsx (one level deep)
import type { IMotorIDVConfig } from '../../types/motor.types'

// External routes importing Motor pages:
const MotorWorkspace = lazy(() =>
    import('@modules/product/pages/Motor/MotorWorkspace').then((m) => ({
        default: m.MotorWorkspace,
    }))
)
```

---

## Overridable Pages

All 6 wrapped with `overridable()` — client apps can replace via `override('MotorWorkspace', CustomComponent)`:

```tsx
import { overridable } from '@/lib/overridable'
export const MotorWorkspace = overridable('MotorWorkspace', () => {
    return <ErrorBoundary label="Motor Workspace">...</ErrorBoundary>
})
```

| Component                | Key                        |
| ------------------------ | -------------------------- |
| `MotorWorkspace`         | `'MotorWorkspace'`         |
| `MotorQuotationDetail`   | `'MotorQuotationDetail'`   |
| `MotorUWReview`          | `'MotorUWReview'`          |
| `MotorQuoteWizard`       | `'MotorQuoteWizard'`       |
| `MotorProposalWizard`    | `'MotorProposalWizard'`    |
| `MotorCustomerDashboard` | `'MotorCustomerDashboard'` |
| `MotorCustomerQuote`     | `'MotorCustomerQuote'`     |

---

## Routes & Path Constants

Path constants in `src/routes/paths.ts` under `PATHS.PRODUCT.*`:

| Constant                   | Path                                 | Page                   |
| -------------------------- | ------------------------------------ | ---------------------- |
| `MOTOR_WORKSPACE`          | `/product/motor/workspace`           | MotorWorkspace         |
| `MOTOR_QUOTATION_DETAIL`   | `/product/motor/quotation/:id`       | MotorQuotationDetail   |
| `MOTOR_UW_REVIEW`          | `/product/motor/uw/:id`              | MotorUWReview          |
| `MOTOR_QUOTE_WIZARD`       | `/product/motor/quote`               | MotorQuoteWizard       |
| `MOTOR_PROPOSAL_WIZARD`    | `/product/motor/proposal`            | MotorProposalWizard    |
| `MOTOR_CUSTOMER_DASHBOARD` | `/product/motor/customer/dashboard`  | MotorCustomerDashboard |
| `MOTOR_CUSTOMER_QUOTE`     | `/product/motor/customer/quote`      | MotorCustomerQuote     |
| `MOTOR_CUSTOMER_POLICY`    | `/product/motor/customer/policy/:id` | Customer policy view   |

**Always use `PATHS.PRODUCT.MOTOR_*` — never hardcode paths.**

```typescript
// Navigate to wizard:
navigate(`${PATHS.PRODUCT.MOTOR_QUOTE_WIZARD}?step=vehicle`)
// Navigate to detail:
navigate(PATHS.PRODUCT.MOTOR_QUOTATION_DETAIL.replace(':id', quotationId))
// Navigate to workspace:
navigate(PATHS.PRODUCT.MOTOR_WORKSPACE)
```

---

## API Endpoints

### Motor-specific (`API_ENDPOINTS.MOTOR.*`)

```typescript
MOTOR.SAVE_QUOTATION_GROUP // BUYSELL/SaveQuotationGroup
MOTOR.GET_QUOTATION_GROUP // BUYSELL/getquotationgroup
MOTOR.SAVE_QUOTATION_ATTRIBUTE // BUYSELL/SaveQuotationAttribute
MOTOR.GET_QUOTATION_ATTRIBUTE // BUYSELL/GetQuotationAttribute
MOTOR.VALIDATE_AND_CALCULATE // PRODUCTCONFIG/ValidateAndCalculate
MOTOR.VEHICLE_LOOKUP // BUYSELL/GetVehicleByRegistration
MOTOR.COMPUTE_IDV // BUYSELL/ComputeVehicleIDV
MOTOR.GENERATE_SHARE_TOKEN // BUYSELL/GenerateQuoteShareToken
MOTOR.GET_POLICY_DOCUMENT // buyselltransaction/api/GetPolicyDocument
```

> **Removed:** `GET_ALL_PRODUCT_DATA`, `GET_MAKE_MODELS`, `GET_VARIANTS` — these were non-standard. Product config now uses `fetchProductConfig`. Vehicle master uses `GET_FIELD_VALUE_CODE_MASTERS`.

### Shared endpoints used by Motor

- `API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS` — MOTVEHICLEMASTER (Make/Model/Variant tree)
- `API_ENDPOINTS.APPLICATIONS.*` — GET_ALL_QUOTATIONS, GET_QUOTATION_INFO, SAVE_QUOTATION, SAVE_WF_ACTION, SAVE_PROPOSAL, ISSUE_POLICY

### Vehicle Master fetch

```typescript
// fieldvaluecode: 'MOTVEHICLEMASTER'
apiClient.post(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, {
    fieldvaluecode: [{ fieldvaluecode: 'MOTVEHICLEMASTER' }],
    param: { SUBLOB: sublob, COMPANYCODE: companycode, VEHICLECODE: '' },
    lob,
    sublob,
    prodtype: 'PRODUCT',
    companycode,
})
// Response path: result.data.response.fieldvaluecoderesponse[0].validoptions[]
// Each row: { makecode, make, modelcode, modelname, vehiclecode, variant, fueltype, seatcapacity }
// buildMakeModelTree() groups rows into IMakeModel[] hierarchy
```

---

## Constants (`./constants/motor.ts`)

```typescript
MOTOR_WIZARD_STEPS = {
    VEHICLE,
    CUSTOMISE,
    PREMIUM_RESULT,
    PROPOSAL,
    PAYMENT,
    POLICY_ISSUED,
}
MOTOR_CUSTOMER_STEPS = { VEHICLE, CUSTOMISE, YOUR_DETAILS, PAY_AND_GET }

MOTOR_SEGMENT_CODES = { PRIVATE_CAR: 'PC', TWO_WHEELER: 'TW', GCV, PCV, MISC }
// NOTE: MOTOR_SEGMENT_CODES / MOTOR_SEGMENT_CONFIG are used by workspace filters only.
// MotorSegmentPicker itself is now DYNAMIC — segments come from useProductsList({ lob: 'MOTO' }).

MOTOR_COVERAGE_TYPES = {
    PACKAGE: 'PACKAGE', // Package Policy (was wrongly 'COMP')
    BUNDLED: 'BUNDLED', // Bundled Policy
    LIABILITY: 'LIABILITY', // Third Party Only (was wrongly 'TP')
    STANDALONE_OD: 'SAOD', // Stand Alone OD
}
// Values confirmed from DB productkeywordvalue (POLICYTYPE keyword).
// CoverageTypePicker options are DYNAMIC from fetchProductConfig POLICYTYPE keyword —
// never hardcode options. DB may have duplicates — deduplicate by keywordvalue.

MOTOR_ATTRIBUTE_TYPES = {
    VEHICLE_DATA: 'VEHICLEDATA',
    COVERAGE_CONFIG: 'COVERAGECONFIG',
    PROPOSER_DETAIL: 'RMDETAIL',
    NOMINEE: 'NOMINEEDETAIL',
    DOCUMENTS: 'DOCUMENTSECTION',
    PREMIUM_RESULT: 'PREMIUMRESULT',
    PAYMENT_INFO: 'PAYMENTINFO',
}

MOTOR_WORKFLOW_ACTIONS = {
    REFER_UW: 'REFUW',
    APPROVE: 'APPR',
    REJECT: 'REJT',
    PROCEED: 'PRCD',
    RETURN: 'RETN',
}

MOTOR_STATUS_CODES = {
    DRAFT: 'DRFT',
    QUOTED: 'QUOT',
    REFERRED_UW: 'REFUW',
    APPROVED: 'APPR',
    REJECTED: 'REJT',
    ISSUED: 'ISSD',
    CANCELLED: 'CANC',
}
MOTOR_TERMINAL_STATUSES = ['ISSD', 'REJT', 'CANC'] // Use this constant — never hardcode

MOTOR_NCB_RATES = [0, 20, 25, 35, 45, 50] // % buttons for NCBSelector
MOTOR_SEGMENT_CONFIG[segment] = { label, icon, color } // Use .label, never duplicate

MOTOR_PREMIUM_DEBOUNCE_MS = 500 // Debounce for premium recalculation
MOTOR_QUOTE_SHARE_EXPIRY_HOURS = 48
```

---

## Services

| Service                 | Purpose                                                                                                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `motorQuotationService` | saveQuotationGroup, getQuotationGroup, saveQuotationAttribute, getQuotationAttribute, validateAndCalculate, getAllQuotations, getQuotationInfo, cloneQuotation, deactivateQuotation |
| `motorProductService`   | `getMotorProductData(productId, lob, sublob)` → calls `fetchProductConfig(productId, lob, sublob, 'ISSU', 'NBQUOTE')` — returns `ProductConfig`                                     |
| `motorVehicleService`   | `lookupVehicleByRC`, `getMakeModels(lob, sublob)` → MOTVEHICLEMASTER, `computeIDV` (**`getVariants` removed**)                                                                      |
| `motorWorkflowService`  | saveWorkflowAction, createProposal, finalizePolicy, generateShareToken                                                                                                              |

### Product Data Pattern

```typescript
// motorProductService wraps fetchProductConfig
// Returns ProductConfig with:
//   productConfig.keywordValues['POLICYTYPE'][] → coverage type options (deduplicate by keywordvalue)
//   productConfig.coverageMap.filter(c => c.coverageflag === 'OPT_INPUT') → optional add-ons
//   productConfig.coverageMap.filter(c => c.coverageflag === 'SYS_MAND') → mandatory coverages (2-3)
// Motor products have NO COVERSECTION keywords — the GHI _FLAG pattern does NOT apply
```

---

## React Query (`hooks/queries/useMotorQueries.ts`)

**Keys:** `motorQueryKeys = { all, productData(productId, lob, sublob), allQuotations, quotationGroup, quotationAttribute, quotationInfo, makeModels(key) }`

> Query keys include ALL params used by the queryFn — this prevents cache collisions.

**Queries (with stale times):**

- `useMotorProductData(productId, lob, sublob)` — 30 min; key = `[productId, lob, sublob]`; enabled when all three are truthy
- `useAllMotorQuotations(filters)` — 30 sec (near-realtime workspace)
- `useMotorQuotationGroup(groupId)` — 10 min
- `useMotorQuotationInfo(quotationId)` — 10 min
- `useMotorAttribute(quotationId, attributeType)` — 10 min
- `useMotorMakeModels(lob, sublob, enabled?)` — 30 min; key = `\`${lob}_${sublob}\``; lazy (enabled only when accordion open)

**Mutations:** `useCreateMotorQuotationGroup` | `useSaveMotorQuotationAttribute` | `useMotorValidateAndCalculate` | `useCloneMotorQuotation` | `useDeactivateMotorQuotation` | `useSaveMotorWorkflowAction`

---

## Key Types (`./types/motor.types.ts`)

**Type aliases (no I prefix):** `MotorSegment`, `MotorCoverageType`, `MotorAttributeType`, `MotorWorkflowAction`, `MotorRole` (`'AGENT' | 'UW' | 'CUSTOMER'`), `MotorSTPResult` (`'STP' | 'NSTP' | 'PENDING'`), `MotorFuelType`

**Core interfaces:**

- `IMotorFormData` — **productId?, lob?, sublob?** (source of truth for selected product), vehicleData, coverageType, idvConfig, ncbConfig, selectedAddOns, premiumBreakdown, proposerData, nomineeData, quotationGroupId?, quotationId?
- `IVehicleMasterRow` — `{ makecode, make, modelcode, modelname, vehiclecode, variant, fueltype, seatcapacity }` — raw row from MOTVEHICLEMASTER API
- `IMotorVehicleData` — registrationNumber, segment, make, model, variant, year, fuelType, seatingCapacity, isRenewal, idvMin/Max/Recommended, previousInsurerName, previousPolicyExpiry, previousClaimMade
- `IMotorIDVConfig` — selectedIDV, minIDV, maxIDV, recommendedIDV
- `IMotorNCBConfig` — ncbRate, hasClaimedLastYear
- `IMotorPremiumBreakdown` — odPremium, tpPremium, addOnPremiums[], ncbDiscount, netPremium, gst, totalPremium, stpResult, stpFailureReason?, quotationId?
- `IMotorProposerData` — proposerName, dob, pan, mobile, email, address, city, state, pincode
- `IMotorNomineeData` — nomineeName, relationship, dob, sharePercentage
- `IMotorQuotationRef` — quotationId, quotationGroupId, referenceNumber, proposerName, vehicleRegistration, vehicleMakeModel, segment, coverageType, totalPremium, status, stpResult
- `IMotorWorkspaceFilters` — segment, status, search, dateFrom, dateTo
- `IMotorProductData` — productId, productCode, segments[], coverageOptions[], addOns[], proposerSections[]
- `IMotorAddOn` / `IMotorAddOnConfig` — addOnCode, addOnName, description, premiumImpact, isSelected, isRecommended
- `IVehicleLookupResult` — found, registrationNumber, segment, make, model, variant, year, fuelType, idvRange?
- `IMotorWorkflowState` — status, allowedActions, wfHistory[]
- `IMotorQuoteShareToken` — token, expiresAt, shareUrl

---

## Store (`./store/motorStore.ts`)

```typescript
useMotorStore: {
    activeQuotation: IMotorQuotationRef | null,
    activeRole: MotorRole,  // 'AGENT' | 'UW' | 'CUSTOMER'
    workspaceFilters: IMotorWorkspaceFilters,
    // Methods: setActiveQuotation, setActiveRole, setWorkspaceFilters(partial), reset
}
```

**Selector pattern** (use to avoid unnecessary re-renders):

```typescript
// CORRECT — subscribes only to the slice:
const workspaceFilters = useMotorStore((s) => s.workspaceFilters)
// WRONG — re-renders on any store change:
const { workspaceFilters } = useMotorStore()
```

**Reset on new quote:** `useMotorStore.getState().reset()` before navigating to wizard.

**Customer role:** Set `useMotorStore.getState().setActiveRole('CUSTOMER')` on customer route entry.

---

## Wizard Flow

### Agent (3-step Quote Wizard via `?step=` URL param):

`vehicle → customise → review`

On Review → "Continue to Proposal" calls `SaveProposal` API (`stagecode: 'FINALIZEQUOTE'`) and navigates to `MotorProposalWizard`.

### Motor Proposal Wizard (separate route `/product/motor/proposal?quotationId=...&proposalId=...&productId=...&lob=...&sublob=...`):

`proposal → review → payment → policyissued`

- Wrapped in `ProductConfigProvider`. On mount calls `loadConfig(productId, lob, sublob, undefined, undefined, CALC_STEPS.PROPOSAL, { quotationid })` from `@/constants/api`.
- `MotorProposalDataStep` renders ALL sections from `getAllSections()` (filtered to `getSectionFields(s).length > 0`) via `DynamicSectionRenderer`.
- Form state is flat `proposalFormData: Record<string, unknown>` (keyword→value map).
- `useMotorProposalWizard` reads `productId`, `lob`, `sublob` from URL search params.

### Customer (4 steps):

`vehicle → customise → yourDetails → payAndGet`

**`useMotorWizardFlow`** manages:

- URL-based step navigation via `useSearchParams` (`?step=vehicle`)
- `IMotorFormData` state with typed updaters:
    - `updateProduct(productId, lob, sublob)` — sets product identity, **resets coverageType + vehicleData** (selecting a new product clears prior selections)
    - `updateVehicleData`, `updateCoverageType`, `updateIDVConfig`, `updateNCBConfig`, `toggleAddOn`, `updateProposerData`, `updateNomineeData`, `setPremiumBreakdown`, `setSelectedAddOns`, `updateSelectedPackage`
- `canGoNext` validation per step:
    - VEHICLE: `productId && registrationNumber && coverageType` (no longer checks `vehicleData.segment`)
    - CUSTOMISE: `selectedIDV > 0`
- `goNext`, `goPrev`, `goToStep`, `isFirstStep`, `isLastStep`, `stepIndex`, `totalSteps`

**`useMotorPremium`** manages:

- 500ms debounced premium recalculation (spinner only shows after debounce fires, not immediately on input)
- Cleanup on unmount via `useEffect`
- `recalculate(quotationId, formData)` → calls `validateAndCalculate` → updates `premiumBreakdown`
- Returns `{ premiumBreakdown, isCalculating, hasError, recalculate }`

---

## UX Components — Key Design Rules

### `MotorSegmentPicker`

- **DYNAMIC** — loads products via `useProductsList({ lob: 'MOTO' })`. Shows skeleton (4 pulse cards) while loading.
- Props: `selectedProductId: number | null`, `onChange: (productId, lob, sublob) => void`
- Display label: `product.sublobname ?? product.productname`
- Icon selection via `getSegmentIcon(sublob, className)` returning JSX — **not a React.FC** (avoids new function refs per render)
- Two-Wheeler uses custom inline SVG (Lucide has no Bike icon)
- `MOTOR_SEGMENT_CODES` / `MOTOR_SEGMENT_CONFIG` still exist in constants — used by workspace filter dropdowns only

### `CoverageTypePicker`

- **DYNAMIC** — `options: IMotorCoverageOption[]` is **required** (no default fallback). Derive from `productConfig.keywordValues['POLICYTYPE']` in the parent wizard.
- Shows skeleton (3 pulse cards) when `isLoading && !options.length`
- Icon via `getCoverageIcon(code, className)` returning JSX — not a React.FC
- Coverage codes: `PACKAGE` / `BUNDLED` → ShieldCheck; `LIABILITY` → Shield; `SAOD` → ShieldOff

### `VehicleSearchCard`

- Props: `vehicleData`, **`lob: string`**, **`sublob: string`**, `onVehicleFound`
- RC `onChange` calls `onVehicleFound({ registrationNumber: val })` on every keystroke — keeps `formData.vehicleData.registrationNumber` in sync so `canGoNext` works without waiting for full lookup
- State: `hasLookupSucceeded: boolean` (not the full `lookupResult` object)
- Auto-fill populates parent state via `onVehicleFound` callback
- Manual entry uses `AccordionItem` from `@/components/ui/Accordion` — cascading selects: Make → Model → Variant → Year input → Confirm button
- `useMotorMakeModels(lob, sublob, enabled)` — enabled only when accordion is open AND lob+sublob are set (lazy fetch). Resets cascade on make/model change.
- If lob/sublob not yet set (no product selected), accordion shows amber nudge instead of dropdowns
- `computeIDV` failure on confirm → still calls `onVehicleFound` without IDV fields (graceful fallback)

### `IDVSlider` / `NCBSelector`

- Use `Tooltip` from `@/components/ui/Tooltip` — never inline hover tooltips
- IDV: `recommendedPercent` calculated as `((recommendedIDV - minIDV) / range) * 100`

### `AddOnGrid`

- Always shows first 6; extras revealed via `AccordionItem` from `@/components/ui/Accordion`
- `isSelected` derived from `selectedAddOns.includes(addOn.addOnCode)`

### `QuoteShareDrawer`

- Uses `SlidePanel` from `@/components/ui/SlidePanel` — never a custom drawer
- Token resets when `quotationId` changes (separate `useEffect([quotationId])`)

### `PremiumResultCard`

- Local `const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)` alias for brevity
- STP badge: `stpResult === 'STP'` → green ShieldCheck; else → amber Clock

---

## Currency Formatting (CRITICAL)

**Never define local `formatCurrency` functions.** Use the shared utility:

```typescript
import { formatCurrencyByCode } from '@/constants/currency'

// For many calls in one file, use a local alias:
const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

// INR default is 2 decimal places — always pass 0 explicitly for motor:
formatCurrencyByCode(amount, 'INR', true, 0) // → ₹12,450
```

---

## Permissions (`PERMISSIONS.MOTOR.*`)

```typescript
PERMISSIONS.MOTOR.MODULE // 'motor'
PERMISSIONS.MOTOR.WORKSPACE // 'motorWorkspace'
PERMISSIONS.MOTOR.QUOTATION // 'motorQuotation'
PERMISSIONS.MOTOR.UW_REVIEW // 'motorUwReview'
PERMISSIONS.MOTOR.CUSTOMER_PORTAL // 'motorCustomerPortal'
```

---

## Gotchas

- **Relative imports CRITICAL:** Every Motor file uses relative paths. `@/services/motor` doesn't exist.
- **`MOTOR_TERMINAL_STATUSES`:** Always import from constants — never hardcode `['ISSD', 'REJT', 'CANC']`.
- **STP from API:** `validateAndCalculate` response determines STP. UI never computes it. `stpResult: 'STP' | 'NSTP' | 'PENDING'`
- **No tax calc on UI:** All premium components (odPremium, tpPremium, gst, totalPremium) come from API response.
- **Dynamic everything — no hardcoded product IDs:** Motor products are environment-specific. Always fetch from `useProductsList({ lob: 'MOTO' })`. Never hardcode productIds (e.g., 27014–27018 are DEV values only).
- **`productId` is source of truth:** `formData.productId` (not `vehicleData.segment`) identifies the selected product. `canGoNext` on VEHICLE step checks `productId`.
- **`updateProduct` resets downstream:** Calling `updateProduct(id, lob, sublob)` clears `coverageType` and `vehicleData`. This is intentional — selecting a different product invalidates prior selections.
- **Coverage options deduplication:** `productConfig.keywordValues['POLICYTYPE']` may have duplicate `keywordvalue` entries in DB. Always deduplicate before rendering `CoverageTypePicker`.
- **Motor has NO COVERSECTION:** GHI's `_FLAG` keywords in COVERSECTION do NOT exist in Motor. Add-ons come from `coverageMap.filter(c => c.coverageflag === 'OPT_INPUT')`.
- **Icon helpers return JSX, not React.FC:** `getSegmentIcon(sublob, className)` and `getCoverageIcon(code, className)` return `React.ReactElement`. Do NOT return `({ className }) => <Icon />` (creates new function refs on every render).
- **Query keys include ALL params:** `motorQueryKeys.productData(productId, lob, sublob)` — include every param used by the queryFn to prevent cache collisions.
- **Vehicle master via COMMON endpoint:** `getMakeModels(lob, sublob)` uses `API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS` with `fieldvaluecode: 'MOTVEHICLEMASTER'`. Response at `result.data.response.fieldvaluecoderesponse[0].validoptions[]`. `buildMakeModelTree()` groups flat rows into IMakeModel[] tree.
- **Debounce spinner:** `setIsCalculating(true)` is INSIDE the setTimeout callback in `useMotorPremium` — never before it. (Avoids flickering on every keystroke.)
- **No AbortController:** Motor doesn't use AbortController for premium requests — the signal is not wired to the API call.
- **Zustand selectors:** Always use selector form `useMotorStore((s) => s.workspaceFilters)` in listing components to prevent re-renders on unrelated state changes.
- **`isreplace` on attribute save:** Pass `'Y'` to replace a section entirely, `'N'` to merge.
- **Step URL param:** Wizard uses `?step=vehicle` (not `/step/vehicle`). `useSearchParams` is the source of truth for current step. Survives browser back/forward.
- **Customer flow reuses agent step components** — same `VehicleStep`, `CustomiseStep`, etc., with `activeRole: 'CUSTOMER'` set in store.
- **Two-Wheeler SVG:** Lucide has no Bike icon. `MotorSegmentPicker` uses a custom inline SVG for `TW`. Do not add a Lucide import for "Bike".
- **Quote share token resets:** `QuoteShareDrawer` resets `token` to `null` whenever `quotationId` changes, ensuring fresh fetch on next open.
- **ErrorBoundary:** All Motor page-level components wrap return in `<ErrorBoundary label="Motor ...">`. Import from `@/components/ui/ErrorBoundary`.
- **i18n keys:** All translation keys start with `motor.` (e.g., `motor.workspace.title`, `motor.vehicle.selectSegment`, `motor.premium.total`).
- **`overridable()` pattern:** Use block-body arrow function (not inline arrow) so hooks can be placed before the return.
- **Phase status:** As of 2026-03-07 — Phases 1–6 fully implemented.
    - Phase 4: ProposalStep (document upload), PaymentStep (UPI/NetBanking/Card/Wallet), PolicyIssuedStep (PDF download via `API_ENDPOINTS.MOTOR.GET_POLICY_DOCUMENT`) — complete.
    - Phase 5: MotorUWReview — 5 tabs (Overview, Coverage, Pricing, Documents, Timeline). Hook at `./hooks/useMotorUWReviewPage`. UW override inputs + recalculate via `useMotorValidateAndCalculate`.
    - Phase 6: MotorCustomerQuote — 4-step wizard (Vehicle → Choose Plan → CustomerDetailsStep → PaymentStep). Inline `CustomerDetailsStep` (4 fields). Uses direct `goToStep` calls with `CUSTOMER_STEP_ORDER`.
    - **Dynamic data (2026-03-07):** Segment picker, coverage types, and add-ons are now fully dynamic from API. No hardcoded product data anywhere.
- **Package Picker:** `MotorPackagePicker` at `NewBusiness/components/`. `MOTOR_PACKAGE_PRESETS` in `motorConfig.ts`. `MotorPackageId = 'BASIC' | 'RECOMMENDED' | 'PREMIUM'` in `motor.types.ts`. `updateSelectedPackage` + `setSelectedAddOns` in `useMotorWizardFlow`. `isTP` check uses `MOTOR_COVERAGE_TYPES.LIABILITY` (not old `THIRD_PARTY`).
- **Customer wizard navigation:** Uses `CUSTOMER_STEP_ORDER` array with direct `goToStep` calls (NOT `goNext`/`goPrev` which are bound to agent 6-step order).

---

## Endorsements Module

**Location:** `src/modules/product/pages/Motor/Endorsements/`

### File structure

```
Endorsements/
├── constants/endorsement.constants.ts    ← SINGLE source of truth for type labels, icons, field labels
├── schemas/endorsement.schema.ts         ← Zod schemas for all 13 types + getSchemaForType/getDefaultsForType
├── MotorEndorsementCreate.tsx            ← 3-step wizard (overridable)
├── MotorEndorsementDetail.tsx            ← Detail + timeline tabs (overridable)
├── MotorEndorsementWorkspace.tsx         ← Workspace listing
├── hooks/useMotorEndorsement.ts          ← All business logic, state, demo data, premium calc
└── components/
    ├── EndorsementFormStep.tsx            ← Split layout: current values left, form right
    ├── EndorsementCurrentValues.tsx       ← Left panel: displays current policy values per type
    ├── EndorsementPremiumImpactPanel.tsx  ← Premium impact result display
    ├── EndorsementPreviewPanel.tsx        ← Before/after summary (step 3 + detail view sidebar)
    ├── EndorsementTypeSelector.tsx        ← Type grid from ENDORSEMENT_TYPE_CONFIG
    ├── EndorsementInfoSection.tsx         ← Changes table + premium impact in detail
    ├── EndorsementRow.tsx                 ← Table row in workspace
    ├── EndorsementStatusBadge.tsx         ← Status chip
    ├── EndorsementTimeline.tsx            ← Timeline in detail view
    └── forms/                            ← 11 type-specific RHF form components
        ├── AddressChangeForm.tsx
        ├── NameChangeForm.tsx
        ├── NomineeChangeForm.tsx
        ├── IDVRevisionForm.tsx
        ├── NCBCorrectionForm.tsx
        ├── AddOnChangeForm.tsx           ← Uses useController directly (no RHFMultiToggle exists)
        ├── HypothecationForm.tsx          ← mode: 'ADD' | 'CHANGE' | 'REMOVE' prop
        ├── CoverTypeChangeForm.tsx
        ├── VehicleDetailsForm.tsx
        ├── CNGKitForm.tsx
        └── GVWRevisionForm.tsx
```

### Key patterns

**`ENDORSEMENT_TYPE_CONFIG`** — import this instead of any local `ENDORSEMENT_TYPE_LABELS` map. Contains label, description, Icon, hasPremiumImpact, group for all 13 types. All 6 files that previously had duplicated label maps now use this.

**`getSchemaForType(type)` + `getDefaultsForType(type)`** — registry functions in `schemas/endorsement.schema.ts`. Used by `EndorsementFormStep` to create the correct `useForm` instance dynamically.

**`EndorsementFormStep`** — creates `useForm<FieldValues>` via `zodResolver(getSchemaForType(type))`. Uses `key={selectedType}` in the wizard parent to force remount (fresh form) when type changes. Calls `onFormChange(isValid, getValues)` to notify parent of step 2 validity.

**`useRef` not `useState` for `getValues`** — `step2ValuesRef.current = getValues` in `MotorEndorsementCreate`. Storing a function in `useState` calls it as a lazy initializer. Always use `useRef`.

**`calculateEndorsementPremium(type, values)`** — pure async function (1500ms simulated). Types: `ADDRESS_CHANGE`, `NAME_CHANGE`, `NOMINEE_CHANGE`, `VEHICLE_DETAILS` → always `{ additionalPremium: 0, refundPremium: 0 }`. All others have real formulas based on `DEMO_ENDORSEMENT_POLICY` constants.

**`AddOnChangeForm`** — the only form component that uses `useController` directly (no `RHFMultiToggle` wrapper exists). Renders toggle card grid. Comment in file explains why.

**Demo data** — `DEMO_ENDORSEMENT_POLICY` (single policy fixture in constants) + 28 `DEMO_ENDORSEMENTS` entries covering all 13 types in various statuses.
