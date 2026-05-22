# Renewal Module — Comprehensive Plan

## Fire & Marine LOBs | Commercial Lines

---

## Executive Summary

The existing platform has **partial renewal infrastructure** (GHI-only, mock data) and a strong policy/claims foundation. Building a shared, LOB-agnostic Renewal Module requires changes at **3 layers**: Database, Backend APIs, and Frontend.

---

## CURRENT STATE ASSESSMENT

### What EXISTS

| Layer    | Component                                                  | Status                                |
| -------- | ---------------------------------------------------------- | ------------------------------------- |
| DB       | `polinfo` with `lob`, `maturitydate`, `policyenddate`      | Exists but `policyenddate` often NULL |
| DB       | `quotationdetail.quotetype = 'RENEWAL'`                    | Works for GHI only                    |
| DB       | `claimdetail` table with JSONB metadata                    | Exists, no aggregation                |
| DB       | Fire risk items (32 items: LOC, BUILD, CONT, MACH, STK...) | Fully configured                      |
| DB       | Fire products (CPIP, SFSP)                                 | Configured in productmaster           |
| DB       | Marine products (MOP, MSV, MSTOP)                          | Configured in productmaster           |
| DB       | Endorsement infrastructure                                 | Full workflow exists                  |
| Frontend | GHI Renewal (dashboard, comparison, what-if)               | Mock data only                        |
| Frontend | Claims Analytics engine (33 actuarial metrics)             | Fully functional                      |
| Frontend | Claims module (workspace, reserves, settlements)           | Functional                            |

### What's MISSING

| Layer    | Gap                                                   | Impact                                                           |
| -------- | ----------------------------------------------------- | ---------------------------------------------------------------- |
| DB       | **No `renewaltracking` table**                        | Can't track renewal lifecycle (offered/accepted/declined/lapsed) |
| DB       | **No `previouspolicyid` linkage in `polinfo`**        | Can't chain renewal histories                                    |
| DB       | **Marine risk items not defined** in `riskitemmaster` | No vessel/cargo/route risk structure                             |
| DB       | **No claims aggregation view/table**                  | Must compute from raw claims every time                          |
| DB       | **No renewal reminder/notice table**                  | No automated 30/60/90-day tracking                               |
| API      | **No `GetRenewalCandidates` endpoint**                | Frontend uses mock data                                          |
| API      | **No `GetClaimsAggregation` by risk item**            | No API for geographic/vessel aggregation                         |
| API      | **No `CreateRenewalFromPolicy` endpoint**             | Can't auto-populate renewal quotation from expiring policy       |
| API      | **No `GetPolicyRenewalHistory` endpoint**             | Can't show renewal chain                                         |
| Frontend | **No LOB-agnostic renewal architecture**              | GHI renewal is hardcoded                                         |
| Frontend | **No geographic heat map for Fire claims**            | Missing completely                                               |
| Frontend | **No vessel-wise claims dashboard for Marine**        | Missing completely                                               |
| Frontend | **No experience rating for non-GHI**                  | Only GHI has burn cost                                           |

---

## PHASE 0: DATABASE & API FOUNDATION

**Priority: CRITICAL — All other phases depend on this**

### 0A. Database Changes

#### New Table: `buyselltransaction.renewaltracking`

```sql
CREATE TABLE buyselltransaction.renewaltracking (
  renewalid          VARCHAR(50) PRIMARY KEY,
  sourcepolicyid     VARCHAR(50) NOT NULL,         -- expiring policy
  sourcepolicynumber VARCHAR(50),
  targetquotationid  VARCHAR(50),                   -- renewal quotation (once created)
  targetpolicyid     VARCHAR(50),                   -- new policy (once issued)
  lob                VARCHAR(20) NOT NULL,
  sublob             VARCHAR(20),
  productid          INTEGER,
  customerid         VARCHAR(50),
  customername       VARCHAR(200),

  -- Expiry tracking
  policyexpirydate   DATE NOT NULL,
  renewalduedate     DATE,                          -- when renewal process should start
  daystoexpiry       INTEGER GENERATED ALWAYS AS (policyexpirydate - CURRENT_DATE) STORED,

  -- Renewal lifecycle
  renewalstatus      VARCHAR(20) DEFAULT 'IDENTIFIED',
  -- IDENTIFIED -> NOTIFIED -> DATA_GATHERING -> QUOTED -> NEGOTIATION -> BOUND -> ISSUED -> DECLINED -> LAPSED

  -- Assignment & ownership
  assignedto         VARCHAR(50),                   -- handler/underwriter
  branchcode         VARCHAR(20),
  teamcode           VARCHAR(20),

  -- Financials (expiring terms)
  expiringpremium    NUMERIC(18,2),
  expiringsuminsured NUMERIC(18,2),
  proposedpremium    NUMERIC(18,2),
  proposedsi         NUMERIC(18,2),
  ratechange         NUMERIC(8,4),                  -- % change from expiring

  -- Risk metrics
  lossratio          NUMERIC(8,4),
  claimscount        INTEGER DEFAULT 0,
  incurredclaims     NUMERIC(18,2) DEFAULT 0,
  retentionrisk      VARCHAR(10),                   -- LOW / MEDIUM / HIGH
  priorityscore      INTEGER DEFAULT 0,             -- 0-100 computed score

  -- Metadata
  metadata           JSONB,                         -- LOB-specific data, notes, tags
  notificationlog    JSONB,                         -- array of {date, type, channel, status}

  -- Audit
  companycode        VARCHAR(20),
  addedby            VARCHAR(50),
  addedon            TIMESTAMP DEFAULT NOW(),
  updatedby          VARCHAR(50),
  updatedon          TIMESTAMP,
  isdeleted          BOOLEAN DEFAULT FALSE
);

-- Indexes for common queries
CREATE INDEX idx_renewal_expiry ON buyselltransaction.renewaltracking(policyexpirydate)
  WHERE isdeleted IS NOT TRUE;
CREATE INDEX idx_renewal_status ON buyselltransaction.renewaltracking(renewalstatus, lob)
  WHERE isdeleted IS NOT TRUE;
CREATE INDEX idx_renewal_assigned ON buyselltransaction.renewaltracking(assignedto)
  WHERE isdeleted IS NOT TRUE;
CREATE INDEX idx_renewal_lob ON buyselltransaction.renewaltracking(lob, sublob)
  WHERE isdeleted IS NOT TRUE;
```

#### Alter Table: `pastransaction.polinfo`

```sql
-- Add renewal chain columns
ALTER TABLE pastransaction.polinfo
  ADD COLUMN previouspolicyid VARCHAR(50),
  ADD COLUMN renewalcount INTEGER DEFAULT 0,
  ADD COLUMN originalinceptiondate DATE;

-- Backfill policyenddate from maturitydate where NULL
UPDATE pastransaction.polinfo
SET policyenddate = maturitydate
WHERE policyenddate IS NULL AND maturitydate IS NOT NULL;
```

#### New Table: `buyselltransaction.claimsaggregation`

```sql
CREATE TABLE buyselltransaction.claimsaggregation (
  aggregationid      VARCHAR(50) PRIMARY KEY,
  policyid           VARCHAR(50) NOT NULL,
  lob                VARCHAR(20) NOT NULL,
  sublob             VARCHAR(20),

  -- Aggregation dimensions
  riskitemcode       VARCHAR(20),                   -- FIRE: LOC, BUILD, STK | MARINE: VESSEL, CARGO
  riskitemname       VARCHAR(200),
  aggregationkey     VARCHAR(200),                  -- FIRE: state/city/pincode | MARINE: vessel name/IMO
  aggregationlevel   VARCHAR(20),                   -- STATE, CITY, PINCODE, VESSEL, ROUTE, CARGO_TYPE

  -- Claim metrics
  policyperiodstart  DATE,
  policyperiodend    DATE,
  totalclaims        INTEGER DEFAULT 0,
  paidclaims         INTEGER DEFAULT 0,
  outstandingclaims  INTEGER DEFAULT 0,
  deniedclaims       INTEGER DEFAULT 0,

  -- Financial metrics
  claimedamount      NUMERIC(18,2) DEFAULT 0,
  paidamount         NUMERIC(18,2) DEFAULT 0,
  outstandingamount  NUMERIC(18,2) DEFAULT 0,
  incurredamount     NUMERIC(18,2) DEFAULT 0,       -- paid + outstanding
  ibnramount         NUMERIC(18,2) DEFAULT 0,
  salvageamount      NUMERIC(18,2) DEFAULT 0,
  deductibleamount   NUMERIC(18,2) DEFAULT 0,

  -- Derived metrics
  premiumallocated   NUMERIC(18,2) DEFAULT 0,
  suminsured         NUMERIC(18,2) DEFAULT 0,
  lossratio          NUMERIC(8,4),
  frequency          NUMERIC(8,4),
  avgclaimsize       NUMERIC(18,2),
  largestclaim       NUMERIC(18,2),

  -- LOB-specific JSONB
  lobdetails         JSONB,
  -- FIRE: { zone, peril_breakdown, construction_type, occupancy, protection_class }
  -- MARINE: { vessel_type, flag, classification_society, route, cargo_type, voyage_type }

  -- Audit
  computedon         TIMESTAMP DEFAULT NOW(),
  companycode        VARCHAR(20),
  isdeleted          BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_claims_agg_policy ON buyselltransaction.claimsaggregation(policyid, lob);
CREATE INDEX idx_claims_agg_risk ON buyselltransaction.claimsaggregation(aggregationkey, lob);
```

#### Add Marine Risk Items to `productconfig.riskitemmaster`

```sql
-- Marine risk items (currently missing)
INSERT INTO productconfig.riskitemmaster (riskitemcode, riskitemname, lob, sublob, ...) VALUES
('VESSEL',    'Vessel / Hull',           'MARI', NULL, ...),
('CARGO',     'Cargo',                   'MARI', NULL, ...),
('FREIGHT',   'Freight',                 'MARI', NULL, ...),
('VOYAGE',    'Voyage',                  'MARI', NULL, ...),
('PORT',      'Port / Terminal',         'MARI', NULL, ...),
('ROUTE',     'Trade Route',             'MARI', NULL, ...),
('CONTAINER', 'Container',              'MARI', NULL, ...),
('WAREHOUSE', 'Warehouse / Godown',     'MARI', NULL, ...);
```

### 0B. Backend APIs Required

| #   | API Endpoint                     | Method | Purpose                                                                                      |
| --- | -------------------------------- | ------ | -------------------------------------------------------------------------------------------- |
| 1   | `PAS/GetRenewalCandidates`       | POST   | Get policies due for renewal with filters (LOB, daysToExpiry range, branch, handler, status) |
| 2   | `PAS/GetRenewalDashboardSummary` | POST   | Aggregate counts/premium by urgency bucket, LOB, branch                                      |
| 3   | `PAS/CreateRenewalTracking`      | POST   | Create renewal tracking record from expiring policy                                          |
| 4   | `PAS/UpdateRenewalTracking`      | POST   | Update renewal status, assignment, notes                                                     |
| 5   | `PAS/GetRenewalHistory`          | POST   | Get renewal chain for a policy (all prior renewals)                                          |
| 6   | `BUYSELL/CreateRenewalQuotation` | POST   | Clone expiring policy into new quotation with all attributes, risk items, coverage           |
| 7   | `CLAIM/GetClaimsAggregation`     | POST   | Aggregated claims by risk item dimension (location/vessel/cargo)                             |
| 8   | `CLAIM/GetClaimsExperience`      | POST   | Multi-year claims experience for burning cost calculation                                    |
| 9   | `PAS/GetPolicyRiskSchedule`      | POST   | Get risk item schedule (locations for Fire, vessels for Marine)                              |
| 10  | `PAS/BulkRenewalProcess`         | POST   | Batch process standard renewals (no changes)                                                 |
| 11  | `PAS/GetRenewalNotifications`    | POST   | Get pending renewal notifications/reminders                                                  |
| 12  | `PAS/SaveRenewalNotification`    | POST   | Record that a renewal notice was sent                                                        |

---

## PHASE 1: SHARED RENEWAL CORE + FIRE/MARINE DASHBOARDS

### 1.1 Architecture — LOB Adapter Pattern

```
src/modules/product/pages/Renewal/              <-- NEW shared renewal module
  types/
    renewal.types.ts                        # IRenewalCandidate, IRenewalTracking, IRenewalFilter
    renewalClaims.types.ts                  # IClaimsAggregation, IRiskItemClaims
    lobAdapters.types.ts                    # ILobRenewalAdapter interface
  adapters/
    fireLobAdapter.ts                       # Fire-specific: locations, perils, COPE, zones
    marineLobAdapter.ts                     # Marine-specific: vessels, routes, cargo, voyages
    ghiLobAdapter.ts                        # GHI adapter (migrate existing)
  services/
    renewalService.ts                       # Core renewal API calls (LOB-agnostic)
    renewalClaimsService.ts                 # Claims aggregation by risk item
    renewalPricingService.ts                # Experience rating, burning cost
  hooks/
    useRenewalDashboard.ts                  # Dashboard data, filters, buckets
    useRenewalCandidates.ts                 # React Query for candidates
    useRenewalWorkflow.ts                   # Status transitions, assignment
    useClaimsAggregation.ts                 # Claims by risk item
    useExperienceRating.ts                  # Burning cost calculation
    useRenewalComparison.ts                 # Expiring vs proposed
  pages/
    RenewalDashboard.tsx                    # Main dashboard (LOB-aware)
    RenewalDetail.tsx                       # Single renewal deep-dive
    RenewalPricing.tsx                      # Technical pricing workbench
    RenewalComparison.tsx                   # Side-by-side comparison
  components/
    RenewalKPIRow.tsx                       # Summary KPIs (premium at risk, retention rate, avg LR)
    RenewalPolicyCard.tsx                   # Policy card in listing
    RenewalFilters.tsx                      # LOB, branch, handler, status, date range
    RenewalTimeline.tsx                     # Renewal lifecycle timeline
    RenewalAssignment.tsx                   # Assign to handler/UW
    RenewalStatusBadge.tsx                  # Color-coded status chip
    RenewalPriorityBadge.tsx                # Priority score visualization
    ExpiringVsProposedTable.tsx             # Comparison table
    RenewalCalendarView.tsx                 # Calendar heatmap of expiries

    claims/                                 # Claims aggregation components
      ClaimsAggregationPanel.tsx            # LOB-aware panel (dispatches to correct viz)
      FireGeographyMap.tsx                  # Heat map by state -> city -> pincode
      FirePerilBreakdown.tsx                # Claims by peril type (fire, flood, earthquake...)
      FireOccupancyAnalysis.tsx             # Claims by occupancy class
      MarineVesselDashboard.tsx             # Per-vessel claim history
      MarineRouteClaims.tsx                 # Route-wise claim mapping
      MarineCargoAnalysis.tsx               # Cargo type claim breakdown
      ClaimsExperienceChart.tsx             # Multi-year loss ratio trend

    pricing/                                # Technical pricing components
      BurningCostCalculator.tsx             # Experience rating panel
      ExposureRatingPanel.tsx               # Rate per mille / per voyage
      RateAdequacyGauge.tsx                 # Technical vs expiring rate visual
      WhatIfModeler.tsx                     # SI / deductible / coverage change scenarios
      BenchmarkComparison.tsx               # Portfolio avg vs market rates
```

### 1.2 LOB Adapter Interface

```typescript
// src/modules/product/pages/Renewal/types/lobAdapters.types.ts

export interface ILobRenewalAdapter {
    lobCode: string

    // Risk Item Configuration
    getRiskItemColumns(): IRiskItemColumn[] // Table columns for risk schedule
    getRiskAggregationLevels(): IAggregationLevel[] // e.g., STATE->CITY->PINCODE for Fire
    getClaimsAggregationDimensions(): string[] // What to aggregate by

    // Claims Visualization
    getClaimsVizComponent(): React.ComponentType // LOB-specific claims viz
    getPerilTypes(): IPerilType[] // Fire: fire/flood/earthquake  Marine: total loss/partial/GA

    // Pricing
    getRatingFactors(): IRatingFactor[] // Fire: occupancy, construction, protection  Marine: vessel age, route, cargo
    getExposureRatingMethod(): string // 'RATE_PER_MILLE' | 'RATE_PER_VOYAGE' | 'PER_MEMBER'

    // Risk Assessment
    getAccumulationDimension(): string // Fire: geography  Marine: vessel  GHI: age band
    getRiskScoringRules(): IRiskScoringRule[] // LOB-specific risk scoring

    // Data Mapping
    mapPolicyToRenewal(policy: IPolicyInfo): IRenewalCandidate
    mapClaimsToAggregation(claims: IClaim[]): IClaimsAggregation[]
}
```

### 1.3 Dashboard Features (All Roles)

**Renewal Dashboard** — LOB-agnostic with LOB tabs:

| Feature              | Description                                                                                 | Roles   |
| -------------------- | ------------------------------------------------------------------------------------------- | ------- |
| **LOB Tabs**         | Fire / Marine / GHI / All — filter by LOB                                                   | All     |
| **Urgency Buckets**  | Overdue / Due 30d / Due 60d / Due 90d / Due 120d+                                           | All     |
| **KPI Row**          | Total policies, Premium at risk, Avg loss ratio, Retention rate (prior year), Overdue count | All     |
| **Calendar Heatmap** | Month-by-month expiry density                                                               | UW, Ops |
| **Policy Cards**     | Expiring policy summary with loss ratio badge, priority score, handler                      | All     |
| **Quick Filters**    | LOB, SubLOB, branch, handler, premium range, LR range, status                               | All     |
| **Bulk Actions**     | Select multiple -> assign, notify, auto-renew (standard terms)                              | Ops     |
| **Export**           | Excel export of renewal pipeline                                                            | All     |

### 1.4 Routes

```
/product/renewal/dashboard                          # Main renewal dashboard (LOB tabs)
/product/renewal/:renewalId                         # Renewal detail (single policy)
/product/renewal/:renewalId/pricing                 # Technical pricing workbench
/product/renewal/:renewalId/comparison              # Expiring vs proposed
/product/renewal/:renewalId/claims                  # Claims deep-dive for this risk
/product/renewal/pipeline                           # Sales pipeline view
/product/renewal/bulk                               # Bulk processing
```

### 1.5 Permissions

```typescript
PERMISSIONS.RENEWAL = {
    MODULE: 'renewal',
    DASHBOARD: 'renewalDashboard',
    DETAIL: 'renewalDetail',
    PRICING: 'renewalPricing',
    COMPARISON: 'renewalComparison',
    CLAIMS_ANALYSIS: 'renewalClaimsAnalysis',
    PIPELINE: 'renewalPipeline',
    BULK_PROCESS: 'renewalBulkProcess',
    ASSIGN: 'renewalAssign',
    APPROVE: 'renewalApprove',
    CREATE_QUOTE: 'renewalCreateQuote',
    SEND_NOTICE: 'renewalSendNotice',

    FIRE: {
        GEOGRAPHY_MAP: 'renewalFireGeographyMap',
        ACCUMULATION: 'renewalFireAccumulation',
    },
    MARINE: {
        VESSEL_DASHBOARD: 'renewalMarineVessel',
        ROUTE_ANALYSIS: 'renewalMarineRoute',
    },
}
```

---

## PHASE 2: CLAIMS AGGREGATION ENGINE

**The analytical heart of the renewal module**

### 2.1 Fire — Claims by Geography

**Aggregation Hierarchy:** Country -> State -> City -> Pincode -> Location (risk item)

| Component                | Visualization                                       | Data                                                                                                  |
| ------------------------ | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **State-Level Heat Map** | Choropleth map (India states) colored by loss ratio | Claims count, incurred amount, LR per state                                                           |
| **City Drill-Down**      | Sortable table when clicking a state                | Claims by city, avg claim size, frequency                                                             |
| **Pincode Hot Spots**    | Red/amber/green pins on map                         | Top 10 pincode clusters by claims                                                                     |
| **Location Schedule**    | Table of all insured locations                      | SI, premium allocated, claims count, LR per location                                                  |
| **Peril Breakdown**      | Stacked bar chart                                   | Fire, Lightning, Explosion, Storm, Flood, Earthquake, Riot, Terrorism, STFI, other                    |
| **COPE Analysis**        | 4-panel grid                                        | Construction type vs claims, Occupancy vs claims, Protection class vs claims, Exposure area vs claims |
| **Accumulation View**    | Zonal map overlay                                   | PML corridors, earthquake zones (I-V), flood zones, aggregate exposure per zone                       |
| **Large Loss Mapping**   | Geo-pinned markers for claims > threshold           | Location, amount, cause, date for each large claim                                                    |
| **Year-on-Year Trend**   | Multi-line chart by geography                       | 3-5 year LR trend per state/city                                                                      |

**Fire-Specific Metrics:**

- Loss ratio by location
- Frequency per INR 1 crore SI (per location)
- Average claim size by peril type
- PML (Probable Maximum Loss) vs actual
- Catastrophe event correlation
- Protection class effectiveness (claims before/after fire protection upgrades)
- Construction type risk scoring (RCC vs Steel Frame vs Kutcha)
- Occupancy risk heat map (Manufacturing > Warehouse > Retail > Office)

### 2.2 Marine — Claims by Vessel / Cargo / Route

**Aggregation Hierarchy:** Fleet -> Vessel -> Voyage -> Cargo Type -> Route

| Component                  | Visualization                               | Data                                                                          |
| -------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------- |
| **Vessel Dashboard**       | Card per vessel with KPIs                   | Age, class, flag, GRT, claims count, LR, last survey date                     |
| **Vessel Claims Timeline** | Horizontal timeline per vessel              | Claim events plotted over policy periods                                      |
| **Route Map**              | World map with trade routes colored by risk | Claims frequency per route, piracy corridor overlay, war zone overlay         |
| **Cargo Type Breakdown**   | Donut chart + table                         | Claims by cargo category (break-bulk, container, bulk, liquid, project cargo) |
| **Port Incident Analysis** | Table of ports with claim counts            | Loading/discharge port, delay claims, damage frequency                        |
| **Voyage vs Open Cover**   | Comparative bar chart                       | LR comparison for specific voyage vs open cover policies                      |
| **Seasonal Pattern**       | Calendar heat map                           | Monthly claims density (monsoon, typhoon, winter storm patterns)              |
| **Total Loss Analysis**    | Dedicated panel                             | Total loss vs partial loss vs general average vs salvage distribution         |
| **Vessel Age Correlation** | Scatter plot                                | Vessel age vs claim frequency/severity                                        |
| **Classification Society** | Table                                       | Claims rate by classification society (Lloyd's, DNV, BV, etc.)                |

**Marine-Specific Metrics:**

- Loss ratio by vessel
- Claim frequency per voyage
- Average claim per shipment value
- Salvage recovery ratio
- General average frequency
- Total loss ratio (total loss claims / total SI)
- Packaging failure rate
- Transhipment risk premium
- War/piracy zone exposure percentage
- Vessel age-adjusted loss cost

### 2.3 Shared Claims Experience Panel (Both LOBs)

| Metric                  | Calculation                                         | Purpose                           |
| ----------------------- | --------------------------------------------------- | --------------------------------- |
| **Burning Cost**        | (Paid + OS + IBNR) / Earned Premium, 3-5 year trend | Core experience rating            |
| **Incurred Loss Ratio** | Incurred Claims / Earned Premium                    | Overall performance               |
| **Claim Frequency**     | # Claims / # Risk Items (or # Vessels)              | Risk frequency                    |
| **Average Claim Size**  | Total Incurred / # Claims                           | Severity measure                  |
| **Large Loss Load**     | Claims > threshold / Total Claims                   | Large loss impact                 |
| **IBNR Estimate**       | Chain Ladder or BF method                           | Reserving                         |
| **Ultimate Loss Ratio** | (Paid + OS + IBNR) / Earned Premium                 | True cost measure                 |
| **Development Factor**  | Current vs Ultimate by accident year                | Tail factor                       |
| **Credibility Weight**  | Z-score based on volume                             | How much to weight own experience |
| **Inflation Factor**    | Claims inflation trend                              | Future cost projection            |

---

## PHASE 3: UNDERWRITER WORKBENCH

**Deep technical tools for the UW**

### 3.1 Screens

#### 3.1.1 Risk Assessment Dashboard

For each renewal, the UW sees:

**Fire:**

- Schedule of insured properties (locations, buildings, contents, stock, machinery)
- Valuation adequacy check (is SI keeping up with inflation? Average clause warning)
- COPE score per location (Construction, Occupancy, Protection, Exposure)
- Natural catastrophe exposure (earthquake zone, flood zone, cyclone zone mapping)
- Fire protection assessment (sprinklers, fire alarm, fire extinguishers, hydrants)
- Changes since last renewal (new locations, SI increases, occupancy changes)
- Accumulation check (total exposure in any single geography exceeding threshold)
- Survey report summary & recommendations

**Marine:**

- Fleet schedule (all vessels with age, class, flag, GRT/DWT, ISM compliance)
- Open cover declaration tracking (estimated vs actual declarations, shortfall/excess)
- Route risk assessment (war zones, piracy areas, sanctions, seasonal hazards)
- Vessel condition status (class status, survey dates, outstanding conditions)
- Cargo concentration (% of SI in single cargo type or single vessel)
- Warehouse/storage exposure
- Inland transit component
- Port risk concentration

#### 3.1.2 Technical Pricing Workbench

| Section                   | Fire                                                           | Marine                                   |
| ------------------------- | -------------------------------------------------------------- | ---------------------------------------- |
| **Experience Rating**     | Burning cost by location + overall                             | Burning cost by vessel + cargo type      |
| **Exposure Rating**       | Rate per mille by occupancy x construction x protection        | Rate per voyage x cargo x route          |
| **Large Loss Adjustment** | Eliminate/cap individual loss > threshold, add large loss load | Same + total loss/GA loading             |
| **Inflation Adjustment**  | Building cost index, stock value index                         | Vessel value index, cargo price index    |
| **Rate Adequacy**         | Technical rate vs expiring rate vs market rate                 | Same                                     |
| **Cat Loading**           | Earthquake/flood/storm loading by zone                         | War/piracy/weather loading by route      |
| **Deductible Credit**     | Impact of deductible change on rate                            | Same                                     |
| **What-If Scenarios**     | Change SI, deductible, coverage, location, occupancy           | Change vessel, route, cargo, voyage type |
| **Final Premium**         | Technical premium + loadings + discounts = recommended premium | Same                                     |

#### 3.1.3 Terms & Conditions Review

| Feature                  | Description                                                                                                                      |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Coverage Matrix**      | Side-by-side: expiring coverage vs proposed, with add/remove toggles                                                             |
| **Deductible Schedule**  | Deductible per peril (Fire) / per claim type (Marine) with recommendations                                                       |
| **Warranty Tracker**     | List of warranties with compliance status (complied/pending/breached)                                                            |
| **Sub-Limit Review**     | All sub-limits with utilization (how much was claimed vs limit)                                                                  |
| **Exclusion Review**     | Active exclusions with recommendation to add/remove                                                                              |
| **Endorsement History**  | All mid-term changes during current policy period                                                                                |
| **Conditions Precedent** | Outstanding conditions with deadline tracking                                                                                    |
| **Special Clauses**      | Fire: 72-hour clause, reinstatement value, declaration policy. Marine: Institute clauses (ICC A/B/C), war clause, strikes clause |

#### 3.1.4 Authority & Referral

| Rule                   | Trigger                           | Action                             |
| ---------------------- | --------------------------------- | ---------------------------------- |
| **Rate below floor**   | Proposed rate < technical minimum | Auto-refer to senior UW            |
| **Loss ratio > 100%**  | Burning cost exceeds premium      | Flag for review, mandatory loading |
| **SI increase > 25%**  | Large exposure jump               | Referral for accumulation check    |
| **New peril addition** | Adding earthquake/terrorism cover | Refer for cat exposure check       |
| **Large risk**         | SI > authority limit              | Escalate to branch/HO              |
| **Reinsurance**        | Risk exceeds retention            | Auto-trigger facultative placement |
| **Multiple years**     | Multi-year deal request           | Senior UW approval required        |

---

## PHASE 4: SALES & PIPELINE MANAGEMENT

**Revenue-focused features for RM/agents/brokers**

### 4.1 Screens

#### 4.1.1 Pipeline Dashboard (Sales Role)

| Feature                   | Description                                                                       |
| ------------------------- | --------------------------------------------------------------------------------- |
| **Pipeline Funnel**       | Visual funnel: Identified -> Notified -> Quoted -> Negotiating -> Bound -> Issued |
| **Revenue at Risk**       | Total premium by pipeline stage                                                   |
| **Retention Forecast**    | AI-based prediction: likely to renew vs at risk vs likely to lapse                |
| **Handler Leaderboard**   | Renewal count, premium retained, avg rate change by handler                       |
| **Commission Projection** | Expected commission on renewal portfolio                                          |
| **Activity Log**          | Client meetings, calls, emails logged per renewal                                 |
| **Competition Tracker**   | Where competitor quotes are known, track competing offers                         |

#### 4.1.2 Client 360 View (per renewal)

| Section                         | Data                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| **Relationship Summary**        | All policies with this client across LOBs (Fire + Marine + others)                               |
| **Premium History**             | 5-year premium trend (total across all policies)                                                 |
| **Claims History**              | Aggregate claims across all policies                                                             |
| **Engagement Score**            | Based on response time, meeting frequency, complaint history                                     |
| **Cross-Sell Opportunities**    | Products the client doesn't have but should (e.g., Fire client without Consequential Loss cover) |
| **Volume Discount Eligibility** | Multi-policy / fleet discount calculation                                                        |
| **Loyalty Tier**                | Based on relationship duration, premium volume, claims behavior                                  |

#### 4.1.3 Quotation Presentation Tools

| Feature                 | Description                                                    |
| ----------------------- | -------------------------------------------------------------- |
| **Multi-Option Quote**  | Generate 2-3 renewal options (current terms, enhanced, budget) |
| **Premium Walkthrough** | Factor-by-factor explanation of rate change                    |
| **Comparison Table**    | Expiring vs each proposed option                               |
| **Coverage Summary**    | One-page benefits summary per option                           |
| **PDF/PPT Export**      | Presentation-ready renewal proposal                            |
| **Email Template**      | Pre-filled renewal notice email with client details            |

#### 4.1.4 Negotiation Tracker

| Feature                    | Description                                                     |
| -------------------------- | --------------------------------------------------------------- |
| **Offer History**          | All quotes sent with client response                            |
| **Counter-Offer Log**      | Client's counter-proposals with margin analysis                 |
| **Discount Authorization** | Request additional discount with business case                  |
| **Final Terms Sheet**      | Agreed terms document for UW sign-off                           |
| **Win/Loss Analysis**      | If lost — capture reason (price, coverage, service, competitor) |

---

## PHASE 5: OPERATIONS & WORKFLOW

**Process efficiency and compliance**

### 5.1 Workflow Engine

```
Renewal Lifecycle:
IDENTIFIED -> NOTIFIED -> DATA_GATHERING -> QUOTED -> NEGOTIATION -> BOUND -> ISSUED
                  \ DECLINED (client declines)
                  \ LAPSED (no response past expiry)
                  \ NOT_TAKEN_UP (internal decision not to offer)

Auto-Transitions:
- IDENTIFIED -> auto-notify at 90 days before expiry
- NOTIFIED -> auto-escalate if no response in 15 days
- Past expiry date + no action -> auto-LAPSED
```

### 5.2 Operations Screens

#### 5.2.1 Bulk Renewal Processing

| Feature                    | Description                                                                    |
| -------------------------- | ------------------------------------------------------------------------------ |
| **Standard Renewal Batch** | Select policies with LR < threshold -> auto-renew at current terms + inflation |
| **Rate Revision Batch**    | Apply rate change across portfolio segment (e.g., all SFSP in flood zone)      |
| **Document Generation**    | Bulk generate renewal notices, premium debit notes                             |
| **Assignment Rules**       | Auto-assign renewals based on handler's portfolio, LOB expertise, workload     |
| **Escalation Dashboard**   | Overdue renewals, unassigned renewals, pending approvals                       |

#### 5.2.2 Document & Compliance

| Feature                  | Description                                                             |
| ------------------------ | ----------------------------------------------------------------------- |
| **Renewal Notice**       | Auto-generated 90/60/30 day renewal reminder to client                  |
| **Premium Comparison**   | Formal document showing expiring vs renewal premium with justification  |
| **Endorsement Schedule** | All mid-term changes consolidated                                       |
| **Risk Survey Tracker**  | Outstanding survey requirements                                         |
| **Regulatory Checks**    | IRDAI compliance for Fire/Marine (tariff verification where applicable) |
| **Sanctions Screening**  | Client/vessel/route sanctions check                                     |
| **KYC Status**           | KYC validity and renewal requirement                                    |
| **Reinsurance Check**    | Treaty capacity and terms verification                                  |

#### 5.2.3 Premium & Payment

| Feature                    | Description                                     |
| -------------------------- | ----------------------------------------------- |
| **Installment Schedule**   | Generate premium installment plan for renewal   |
| **Pro-Rata Calculation**   | Adjustments for early/late renewal              |
| **Refund Processing**      | If terms change mid-negotiation                 |
| **Receipt Tracking**       | Link renewal to payment receipt                 |
| **Debit Note Generation**  | Formal debit note for renewal premium           |
| **Commission Calculation** | Auto-compute agent/broker commission on renewal |

---

## PHASE 6: ANALYTICS & INTELLIGENCE

**Strategic portfolio management**

### 6.1 Portfolio Analytics

| Dashboard                 | Metrics                                                        | Visualization       |
| ------------------------- | -------------------------------------------------------------- | ------------------- |
| **Retention Analysis**    | Retention rate by LOB, branch, handler, premium band           | Trend line + target |
| **Rate Movement**         | Avg rate change at renewal (hardening/softening)               | Time series by LOB  |
| **Portfolio Composition** | SI distribution by geography (Fire) / vessel type (Marine)     | Treemap             |
| **Loss Ratio Trend**      | 5-year LR by LOB, sub-LOB, product                             | Area chart          |
| **Concentration Risk**    | Top 10 risks by SI, top 10 by claims, geographic concentration | Risk heat map       |
| **Premium Leakage**       | Premium lost to lapses, cancellations, rate reductions         | Waterfall chart     |
| **Renewal Quality Score** | Rate adequacy x retention x payment speed composite            | Scorecard           |

### 6.2 Predictive Features (Future-Phase)

| Feature                   | Model                    | Input                                                                                |
| ------------------------- | ------------------------ | ------------------------------------------------------------------------------------ |
| **Lapse Prediction**      | Logistic regression / ML | Claims history, rate change, broker relationship, payment history, market conditions |
| **Optimal Rate**          | Elasticity model         | Price sensitivity vs retention probability                                           |
| **Claims Forecast**       | ARIMA + CL               | Historical claims pattern, exposure growth                                           |
| **Cat Impact Projection** | Scenario model           | Earthquake/flood scenario x portfolio exposure                                       |

---

## PHASE 7: REINSURANCE INTEGRATION

**Connecting to the existing reinsurance module**

| Feature                             | Description                                                           |
| ----------------------------------- | --------------------------------------------------------------------- |
| **Treaty Capacity Check**           | Before binding renewal, verify treaty capacity for the risk           |
| **Facultative Alert**               | Auto-flag when risk exceeds treaty retention                          |
| **Reinsurer Approval**              | For risks needing reinsurer-specific approval (e.g., war zone Marine) |
| **Reinsurance Recovery Projection** | At renewal, show estimated reinsurance recovery on claims             |
| **Treaty Renewal Alignment**        | Flag when policy renewal date aligns with treaty renewal              |
| **Cession Computation**             | Auto-compute cession based on treaty terms                            |

---

## IMPLEMENTATION TIMELINE

| Phase       | Scope            | Key Deliverables                                                                                                            |
| ----------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Phase 0** | DB + APIs        | `renewaltracking` table, `polinfo` alterations, Marine risk items, `claimsaggregation` table, 12 new API endpoints          |
| **Phase 1** | Core + Dashboard | Shared renewal architecture, LOB adapters, renewal dashboard, policy listing, urgency buckets, KPIs, calendar view, filters |
| **Phase 2** | Claims Engine    | Fire geography map, peril breakdown, COPE analysis, Marine vessel dashboard, route map, cargo analysis, burning cost panel  |
| **Phase 3** | UW Workbench     | Risk assessment, technical pricing, T&C review, authority/referral, what-if modeler                                         |
| **Phase 4** | Sales Pipeline   | Pipeline funnel, client 360, multi-option quotes, negotiation tracker, PDF export                                           |
| **Phase 5** | Operations       | Workflow engine, bulk processing, document generation, compliance checks, premium/payment                                   |
| **Phase 6** | Analytics        | Portfolio dashboards, retention analysis, concentration risk, predictive models                                             |
| **Phase 7** | Reinsurance      | Treaty capacity, fac alerts, cession computation                                                                            |

---

## ROLE MATRIX — Who Needs What

| Feature                         |   UW    | Sales/RM | Operations | Manager | Broker |
| ------------------------------- | :-----: | :------: | :--------: | :-----: | :----: |
| Renewal Dashboard               |    R    |    R     |    R/W     |    R    |   R    |
| Claims Aggregation (geo/vessel) |   R/W   |    R     |     R      |    R    |   R    |
| Technical Pricing               |   R/W   |    R     |     -      |    R    |   -    |
| Experience Rating               |   R/W   |    R     |     -      |    R    |   R    |
| What-If Modeler                 |   R/W   |    R     |     -      |    R    |   R    |
| Rate Approval                   | APPROVE | REQUEST  |     -      | APPROVE |   -    |
| Pipeline Management             |    -    |   R/W    |     R      |    R    |   R    |
| Client 360                      |    R    |   R/W    |     R      |    R    |  R/W   |
| Quotation Presentation          |    R    |   R/W    |     -      |    -    |  R/W   |
| Bulk Processing                 |    -    |    -     |    R/W     | APPROVE |   -    |
| Document Generation             |    -    |    R     |    R/W     |    -    |   R    |
| Assignment                      |    -    |    -     |    R/W     |   R/W   |   -    |
| Workflow Actions                |   R/W   |   R/W    |    R/W     |   R/W   |  R/W   |
| Portfolio Analytics             |    R    |    R     |     R      |   R/W   |   -    |
| Reinsurance Check               |    R    |    -     |     R      |    R    |   -    |

R = Read, W = Write, APPROVE = Approval authority, REQUEST = Can request

---

## KEY ARCHITECTURAL DECISIONS

1. **Shared Core, LOB Plugins** — One `Renewal/` module under `product/pages/` with `ILobRenewalAdapter` interface. Each LOB implements its adapter. New LOBs (ENGR, MOTO) plug in later.

2. **Claims Aggregation is Pre-Computed** — The `claimsaggregation` table is materialized (computed by backend batch or on-demand API), not computed on the frontend. Frontend displays pre-aggregated data with drill-down.

3. **Reuse GHI Patterns** — The claims analytics engine (33 actuarial metrics, risk scoring) built for GHI is extracted to shared and reused with LOB-specific extensions.

4. **Workflow is Configurable** — Renewal workflow steps are configured in `commonconfig` (like endorsements), not hardcoded. Different LOBs can have different step counts.

5. **Policy Linkage is Bidirectional** — `previouspolicyid` on `polinfo` + `sourcepolicyid`/`targetpolicyid` on `renewaltracking` enables both forward and backward chain traversal.

---

## Fire Sub-LOBs Covered

- SFSP (Standard Fire & Special Perils)
- IAR (Industrial All Risks)
- Property All Risks
- Consequential Loss / Loss of Profit

## Marine Sub-LOBs Covered

- MOP (Marine Open Policy / Cargo Transit)
- MSV (Marine Specific Voyage)
- MSTOP (Marine Sales Turnover Policy)
- Hull & Machinery
- Marine Liability
- Inland Transit

## Database Reference

### Existing Tables Used

- `pastransaction.polinfo` — Core policy table (LOB, sublob, maturitydate, policyenddate, policystatus)
- `buyselltransaction.quotationdetail` — Quotations (quotetype='RENEWAL')
- `buyselltransaction.claimdetail` — Claims (policyno, claimtype, claimstatus, metadata JSONB)
- `buyselltransaction.endorsementrequest` — Endorsements
- `pastransaction.polcoverage` — Coverage details (claimdetails JSONB)
- `pastransaction.polpremium` — Premium schedules
- `productconfig.riskitemmaster` — Risk item definitions (32 for Fire, 0 for Marine currently)
- `productconfig.productmaster` — Product definitions (CPIP, SFSP, MOP, MSV, MSTOP)
- `commonconfig.lobsublobmaster` — LOB/SubLOB master

### New Tables Required

- `buyselltransaction.renewaltracking` — Renewal lifecycle tracking
- `buyselltransaction.claimsaggregation` — Pre-computed claims aggregation by risk item

### Columns to Add

- `pastransaction.polinfo.previouspolicyid` — Renewal chain linkage
- `pastransaction.polinfo.renewalcount` — Number of renewals
- `pastransaction.polinfo.originalinceptiondate` — Original policy inception

### Data to Insert

- Marine risk items in `productconfig.riskitemmaster` (VESSEL, CARGO, FREIGHT, VOYAGE, PORT, ROUTE, CONTAINER, WAREHOUSE)
