# Reinsurance Masters - Functional Specification

**Document Version:** 1.0
**Last Updated:** February 3, 2026
**Module:** Reinsurance - Business Masters
**System:** Insurance Core Application

---

## Table of Contents

1. [Document Overview](#document-overview)
2. [Business Context](#business-context)
3. [Functional Requirements](#functional-requirements)
4. [Master Data Entities](#master-data-entities)
5. [Business Rules](#business-rules)
6. [User Stories](#user-stories)
7. [Data Flow Diagrams](#data-flow-diagrams)
8. [Integration Points](#integration-points)
9. [Security & Access Control](#security--access-control)
10. [Validation Rules](#validation-rules)
11. [Reporting Requirements](#reporting-requirements)
12. [Future Enhancements](#future-enhancements)

---

## Document Overview

### Purpose

This document defines the functional specifications for the Reinsurance Masters module, which serves as the foundational master data management system for all reinsurance operations within the Insurance Core Application.

### Scope

The Reinsurance Masters module covers:

- Business environment master data (Countries, Currencies, Reinsurers, Rating Agencies, Brokers, FRN)
- Configuration master data (Products, RI Groups, Coverage Groups, Mappings, PML, PI/GNPI)
- Master data CRUD operations and relationship management
- Data validation and business rule enforcement

### Out of Scope

- Treaty management (covered in separate Treaty Management module)
- Claims processing
- Premium calculations
- Commission processing
- Reporting and analytics (covered in separate Reporting module)

### Audience

- Business Analysts
- Product Owners
- Reinsurance Managers
- System Architects
- Developers
- QA Engineers

---

## Business Context

### Industry Background

**Reinsurance** is insurance that an insurance company purchases from another insurance company to insulate itself from the risk of a major claims event. The reinsurance master data forms the foundation for all treaty management, premium calculations, and claims processing.

### Business Objectives

1. **Centralized Master Data:** Single source of truth for all reinsurance-related master data
2. **Data Integrity:** Ensure accuracy and consistency of master data across all reinsurance operations
3. **Regulatory Compliance:** Maintain reinsurer ratings and regulatory information as per IRDAI guidelines
4. **Operational Efficiency:** Streamline master data management with user-friendly interfaces
5. **Auditability:** Track all changes to master data for audit and compliance purposes

### Key Stakeholders

| Role                     | Responsibilities                                                             |
| ------------------------ | ---------------------------------------------------------------------------- |
| **Reinsurance Manager**  | Configure RI groups, product mappings, review reinsurer ratings              |
| **Finance Controller**   | Manage bank accounts, PI/GNPI configuration, PML settings                    |
| **Risk Manager**         | Monitor reinsurer ratings, configure PML percentages, assess risk exposure   |
| **System Administrator** | Maintain countries, currencies, accounting years, user access                |
| **Compliance Officer**   | Ensure regulatory compliance, maintain FRN records, verify IRDAI recognition |

---

## Functional Requirements

### FR-01: Countries Master

**Description:** Maintain a master list of countries for reinsurer locations, broker offices, and international operations.

**Requirements:**

- Display all countries with code, name, short name, and currency code
- Search countries by code or name
- Pagination support with configurable page sizes (25, 50, 100, 200)
- Refresh data functionality
- Read-only display (managed by system administrator)

**Business Value:** Standardized country codes for consistent data entry and reporting

---

### FR-02: Currencies Master

**Description:** Manage currency master data for multi-currency reinsurance transactions.

**Requirements:**

- CRUD operations for currencies (Create, Read, Update, Delete)
- Mandatory fields: Currency Code (ISO 3-letter), Currency Name
- Unique currency codes
- Prevent deletion of currencies in use
- Search and pagination

**Business Value:** Support for international reinsurance treaties in multiple currencies

---

### FR-03: Reinsurers Master

**Description:** Comprehensive reinsurer information management including contact details and banking information.

**Requirements:**

**Basic Information:**

- Reinsurer Code (unique identifier)
- Reinsurer Name (full legal name)
- Reinsurer Type (IR, FRB, IIO, CBR, LLO, NLO)
- City and Country
- Default Currency
- Address
- Status (Active/Inactive)

**Reinsurer Types:**

- **IR:** Indian Reinsurer
- **FRB:** Foreign Reinsurance Branch
- **IIO:** International Insurance Organisation
- **CBR:** Cross Border Reinsurer
- **LLO:** Lloyd's of London
- **NLO:** Non-Lloyd's Reinsurer

**Sub-entities:**

- **Bank Accounts:** Multiple bank accounts per reinsurer for settlements
    - Bank Name, Account Number, IFSC Code, Swift Code, Branch, Account Type, Currency
- **Contacts:** Key contact persons
    - Name, Designation, Email, Phone, Mobile, Primary Contact flag

**Operations:**

- Full CRUD for reinsurers
- Manage multiple bank accounts per reinsurer
- Manage multiple contacts per reinsurer
- Filter by status, type, country
- Search by code or name

**Business Value:** Centralized reinsurer information for treaty management and settlement processing

---

### FR-04: Rating Agencies Master

**Description:** Maintain rating agencies and their rating scales for reinsurer creditworthiness assessment.

**Requirements:**

**Agency Information:**

- Agency Code (unique)
- Agency Name (e.g., S&P Global, Moody's)
- Country
- IRDAI Recognised (Yes/No)

**Rating Codes:**

- Each agency has its own rating scale
- Rating Code (e.g., AAA, AA+, BB-, Aaa, Baa3)
- Description
- Rank/Order (for sorting, 1 = highest rating)

**Operations:**

- CRUD operations for agencies
- CRUD operations for rating codes within each agency
- Expandable rows to view rating codes
- Filter by IRDAI recognition

**Business Value:** Track reinsurer creditworthiness as per regulatory requirements; support security deposit calculations based on ratings

---

### FR-05: Reinsurer Ratings Master

**Description:** Historical and current credit ratings assigned to reinsurers by various rating agencies.

**Requirements:**

**Rating Record:**

- Reinsurer (dropdown, required)
- Rating Agency (dropdown, required)
- Rating Code (dropdown, dynamically loaded based on agency)
- Effective From Date (required)
- Effective To Date (optional, blank for current rating)
- Remarks

**Cascading Logic:**

- Rating Code dropdown populates based on selected Rating Agency
- User must select Rating Agency before Rating Code

**Operations:**

- Add new rating records
- Edit existing ratings (update effective dates, remarks)
- Delete ratings (if not referenced in treaties)
- Filter by reinsurer
- Search by reinsurer name or agency

**Business Value:** Track reinsurer creditworthiness over time; support treaty decision-making based on credit ratings

---

### FR-06: FRN (Filing Reference Number) Master

**Description:** Manage filing reference numbers for regulatory submissions and compliance tracking.

**Requirements:**

**FRN Record:**

- FRN Code (unique)
- FRN Name/Description
- Status (Active/Inactive)

**Filing Details (Sub-records):**

- Filing Date
- Filing Type
- Reference Number
- Remarks

**Operations:**

- CRUD for FRN records
- CRUD for filing details
- Expandable rows to view filing details
- Search and filter

**Business Value:** Track regulatory filings and compliance submissions

---

### FR-07: Brokers Master

**Description:** Maintain broker master data including contact information and bank accounts for commission settlements.

**Requirements:**

**Broker Information:**

- Broker Code (unique)
- Broker Name (full legal name)
- Broker Type (Direct Broker, Reinsurance Broker)
- License Number
- Status (Active/Inactive)
- Address, Email, Phone

**Sub-entities:**

- **Bank Accounts:** Multiple bank accounts for commission settlements
- **Contacts:** Key contact persons

**Operations:**

- Full CRUD for brokers
- Manage bank accounts and contacts
- Expandable rows to view sub-records
- Filter by status and type
- Search by code or name

**Business Value:** Centralized broker information for treaty placement and commission processing

---

### FR-08: Accounting Years Master

**Description:** Financial and calendar years for reinsurance accounting periods.

**Requirements:**

**Year Information:**

- Year number
- Lock status (locked years prevent transactions)
- Current year indicator
- Default year indicator

**Display:**

- Compact elegant card/list display
- Lock icon for locked years
- Badge for current and default years
- Search and pagination

**Business Value:** Define accounting periods for treaty processing and financial reporting

---

### FR-09: PI/GNPI Configuration

**Description:** Premium Income and Gross Net Premium Income configuration for treaty calculations and planning.

**Requirements:**

**Data Fields:**

- Line of Business
- Product
- Premium Income amount (in ₹ Crores/Lakhs)
- GNPI amount
- Accounting Year

**Features:**

- Filter by accounting year
- Search by product or LOB
- Display in Indian currency format (₹ Crores/Lakhs)
- Client-side pagination

**Business Value:** Support treaty structuring and capacity planning based on historical premium income

---

### FR-10: Products Master

**Description:** Products available for reinsurance coverage.

**Requirements:**

**Product Information:**

- Product Code
- Product Name
- Short Form
- Line of Business (Fire, Marine, Motor, Engineering, etc.)
- Status (Active/Inactive)

**Operations:**

- View products in table format
- Filter by status and LOB
- Search by code or name
- Read-only (products managed in Product Master module)

**Business Value:** Link reinsurance treaties to specific insurance products

---

### FR-11: RI Groups Master

**Description:** Reinsurance Groups for both Proportional and Non-Proportional treaties.

**Requirements:**

**RI Group Types:**

1. **Proportional:** Quota Share, Surplus treaties
2. **Non-Proportional:** Excess of Loss, Catastrophe treaties

**RI Group Information:**

- Code (unique)
- Name
- Line of Business
- Type (Proportional/Non-Proportional)
- Effective From Date
- Effective To Date (optional)
- Status (Active/Inactive)
- Description

**Features:**

- Filter by LOB, Type, Status
- Visual indicators for type (icon and badge)
- Multiple routes support (ri-groups, proportional-groups, non-proportional-groups)
- Search and pagination

**Business Value:** Organize treaties by type and line of business for structured reinsurance management

---

### FR-12: RI Coverage Group Master

**Description:** Coverage groups that contain multiple product coverages for reinsurance mapping.

**Requirements:**

**Coverage Group:**

- Code (unique, auto-generated or manual)
- Coverage Group Name
- Line of Business

**Product Coverage Mapping:**

- Map product coverages to coverage groups
- Select multiple coverages from products
- Save mapping for treaty application

**Operations:**

- CRUD for coverage groups
- Mapping modal to assign product coverages
- Edit/Delete/Map actions per row

**Business Value:** Group related coverages together for efficient treaty mapping and processing

---

### FR-13: Product RI Group Mapping

**Description:** Map products to RI Coverage Groups and define coverage-level inclusions/exclusions.

**Requirements:**

**Mapping Process:**

**Step 1: Select RI Coverage Group**

- User clicks "Map" on a product
- Modal opens with RI Coverage Group dropdown
- Filter coverage groups by product's LOB
- Select coverage group

**Step 2: Map Individual Coverages**

- Display list of coverages in selected coverage group
- Checkboxes to include/exclude product coverages
- Save mapping

**Features:**

- Two-level modal system (group selection → coverage detail)
- Unmapped coverages warning
    - Display coverages not included in any RI group
    - Recommendation to create additional groups if needed
- View mapped groups section
    - Display selected RI Coverage Groups
    - Expandable list of coverages in each group
    - Edit/Delete mappings

**Business Value:** Define which product coverages are included in which reinsurance treaties

---

### FR-14: PML (Probable Maximum Loss) Configuration

**Description:** Configure PML percentages by product for risk assessment and treaty structuring.

**Requirements:**

**PML Record:**

- Product Code & Name
- Line of Business (auto-populated)
- Section/Sub-line
- **PML Percentage** (0-100%)
- Financial Year
- Effective From Date
- Effective To Date (optional)

**Color-Coded Risk Levels:**

- 🟢 **Green (< 60%):** Low Risk
- 🟠 **Amber (60% - 80%):** Medium Risk
- 🔴 **Red (≥ 80%):** High Risk

**Operations:**

- CRUD for PML configurations
- Filter by product, financial year, risk level
- Search across all fields
- Visual risk indicators in table

**Business Value:** Assess maximum loss exposure by product; support treaty structuring and capacity decisions

---

## Master Data Entities

### Entity Relationship Diagram

```
┌─────────────┐
│  Countries  │
└──────┬──────┘
       │
       │ (1:N)
       │
┌──────▼──────────┐         ┌───────────────┐
│   Reinsurers    │◄────────┤ Reinsurer     │
│                 │  (1:N)  │ Ratings       │
├─────────────────┤         └───────┬───────┘
│ - Code          │                 │
│ - Name          │                 │ (N:1)
│ - Type          │                 │
│ - Country       │         ┌───────▼───────┐
│ - Currency      │         │ Rating        │
└────┬────────────┘         │ Agencies      │
     │                      ├───────────────┤
     │ (1:N)                │ - Code        │
     │                      │ - Name        │
┌────▼────────────┐         │ - Country     │
│ Bank Accounts   │         └───────┬───────┘
└─────────────────┘                 │
                                    │ (1:N)
┌─────────────┐                     │
│  Contacts   │             ┌───────▼───────┐
└─────────────┘             │ Rating Codes  │
                            └───────────────┘

┌─────────────┐
│  Products   │
└──────┬──────┘
       │
       │ (1:N)
       │
┌──────▼──────────────┐
│ Product RI Group    │
│ Mapping             │
└──────┬──────────────┘
       │
       │ (N:1)
       │
┌──────▼──────────────┐         ┌───────────────┐
│ RI Coverage Groups  │◄────────┤ RI Groups     │
└──────┬──────────────┘  (N:N)  └───────────────┘
       │
       │ (1:N)
       │
┌──────▼──────────────┐
│ Coverage Detail     │
│ Mapping             │
└─────────────────────┘

┌─────────────┐
│  Brokers    │
├─────────────┤
│ - Code      │
│ - Name      │
│ - Type      │
│ - License   │
└──────┬──────┘
       │
       │ (1:N)
       │
┌──────▼──────────────┐
│ Bank Accounts       │
│ Contacts            │
└─────────────────────┘

┌─────────────────┐
│  PML Config     │
├─────────────────┤
│ - Product       │
│ - LOB           │
│ - Section       │
│ - PML %         │
│ - Financial Yr  │
│ - Effective     │
│   Period        │
└─────────────────┘
```

---

## Business Rules

### BR-01: Reinsurer Type and Category Rules

**Rule:** For reinsurer type "Indian Partner", the category should automatically be set to "Domestic".

**Rationale:** Indian partners are domestic reinsurers by definition.

**Implementation:** When user selects reinsurer type as "Indian Partner" or "IR", automatically set category to "Domestic" and disable category field.

---

### BR-02: Currency Deletion Constraint

**Rule:** A currency cannot be deleted if it is referenced in any reinsurer, broker, or bank account record.

**Rationale:** Prevent data integrity issues.

**Implementation:** Check foreign key references before allowing deletion; display error message listing dependencies.

---

### BR-03: Rating Code Cascading

**Rule:** Rating codes are specific to rating agencies. Users must select Rating Agency before selecting Rating Code.

**Rationale:** Each agency has its own rating scale (e.g., S&P uses AAA, Moody's uses Aaa).

**Implementation:** Rating Code dropdown is disabled until Rating Agency is selected; dynamically populate codes based on agency.

---

### BR-04: PML Percentage Validation

**Rule:** PML percentage must be between 0 and 100.

**Rationale:** Percentage cannot exceed 100% or be negative.

**Implementation:** Client-side and server-side validation; display error if out of range.

---

### BR-05: Effective Date Validation

**Rule:** Effective To date must be greater than or equal to Effective From date.

**Rationale:** End date cannot be before start date.

**Implementation:** Validate on form submission; display error message.

---

### BR-06: Unmapped Coverage Warning

**Rule:** Display warning if product has coverages not mapped to any RI Coverage Group.

**Rationale:** Ensure all coverages are accounted for in reinsurance treaties.

**Implementation:** After mapping, check for unmapped coverages; display warning modal with list of unmapped items.

---

### BR-07: Unique Codes

**Rule:** All master codes (Reinsurer Code, Broker Code, Product Code, etc.) must be unique across the system.

**Rationale:** Codes are primary identifiers for data integrity.

**Implementation:** Database unique constraint; display error on duplicate entry.

---

### BR-08: IRDAI Recognition for Security Deposit

**Rule:** Security deposit calculation uses different formulas based on whether the rating agency is IRDAI recognised.

**Rationale:** Regulatory requirement as per IRDAI guidelines.

**Implementation:** Store "IRDAI Recognised" flag on Rating Agency; use in treaty calculations.

---

### BR-09: Bank Account Currency Matching

**Rule:** Bank account currency should typically match the reinsurer's default currency unless there's a specific business reason.

**Rationale:** Simplify settlement processing.

**Implementation:** Display warning (not error) if currencies differ; allow override.

---

### BR-10: Primary Contact Enforcement

**Rule:** Each reinsurer/broker must have at least one primary contact.

**Rationale:** Ensure there's always a default contact for communications.

**Implementation:** If user unchecks "Is Primary" on the only primary contact, display error; require at least one primary.

---

## User Stories

### US-01: Add New Reinsurer

**As a** Reinsurance Manager
**I want to** add a new reinsurer to the system
**So that** I can create treaties with this reinsurer

**Acceptance Criteria:**

- User can navigate to Reinsurers master
- User can click "Add Reinsurer" button
- Form opens with all required fields
- User fills in reinsurer details (code, name, type, country, currency)
- System validates unique code
- User can save the reinsurer
- Reinsurer appears in the list with Active status
- Success message is displayed

---

### US-02: Manage Reinsurer Bank Accounts

**As a** Finance Controller
**I want to** add multiple bank accounts for a reinsurer
**So that** settlements can be processed to the correct account

**Acceptance Criteria:**

- User can view a reinsurer record
- User can navigate to Bank Accounts tab
- User can add multiple bank accounts
- Each account has bank name, account number, IFSC, Swift code, branch, currency
- User can edit and delete bank accounts
- User can mark one account as default for settlements

---

### US-03: Track Reinsurer Credit Ratings

**As a** Risk Manager
**I want to** view and update reinsurer credit ratings
**So that** I can assess the creditworthiness of reinsurers

**Acceptance Criteria:**

- User can navigate to Reinsurer Ratings master
- User can add new rating records
- User selects reinsurer, rating agency, and rating code
- Rating codes are filtered based on selected agency
- User can enter effective dates
- Historical ratings are preserved
- User can filter ratings by reinsurer
- Current rating is easily identifiable (no effective to date)

---

### US-04: Configure Product RI Group Mapping

**As a** Reinsurance Manager
**I want to** map product coverages to RI Coverage Groups
**So that** treaties can be applied to the correct coverages

**Acceptance Criteria:**

- User can navigate to Product RI Group Mapping
- User can click "Map" on a product
- User selects RI Coverage Group
- User sees list of coverages in the group
- User can select/deselect individual coverages
- System warns if coverages are unmapped
- Mapping is saved and displayed
- User can edit or delete mappings

---

### US-05: Set PML Percentages with Risk Indicators

**As a** Risk Manager
**I want to** configure PML percentages by product with visual risk indicators
**So that** I can quickly identify high-risk products

**Acceptance Criteria:**

- User can navigate to PML Configuration
- User can add PML records by product
- User enters PML percentage (0-100)
- System displays color-coded risk level:
    - Green for < 60%
    - Amber for 60-80%
    - Red for ≥ 80%
- User can filter by risk level
- User can view historical PML configurations by financial year

---

### US-06: Filter RI Groups by Type and LOB

**As a** Reinsurance Manager
**I want to** filter RI Groups by type (Proportional/Non-Proportional) and Line of Business
**So that** I can quickly find relevant groups for treaty setup

**Acceptance Criteria:**

- User can navigate to RI Groups
- User can filter by:
    - Line of Business (dropdown)
    - Type (Proportional/Non-Proportional/All)
    - Status (Active/Inactive/All)
- Filters apply immediately
- User can clear filters to view all groups
- Groups display with type icon and badge
- Search works in combination with filters

---

## Data Flow Diagrams

### DFD-01: Add Reinsurer Flow

```
┌──────────┐
│   User   │
└────┬─────┘
     │
     │ 1. Click "Add Reinsurer"
     │
┌────▼─────────────┐
│  Reinsurers      │
│  Page Component  │
└────┬─────────────┘
     │
     │ 2. Open modal
     │
┌────▼─────────────────┐
│  ReinsurerEditModal  │
└────┬─────────────────┘
     │
     │ 3. Fill form & submit
     │
┌────▼─────────────┐
│  useReinsurers   │
│  Hook            │
└────┬─────────────┘
     │
     │ 4. Call addReinsurer()
     │
┌────▼─────────────┐
│  reinsurerService│
└────┬─────────────┘
     │
     │ 5. POST /reinsurance/reinsurers
     │
┌────▼─────────────┐
│  Backend API     │
└────┬─────────────┘
     │
     │ 6. Validate & Save to DB
     │
┌────▼─────────────┐
│  Database        │
└────┬─────────────┘
     │
     │ 7. Return success
     │
┌────▼─────────────┐
│  React Query     │
│  Cache           │
└────┬─────────────┘
     │
     │ 8. Invalidate cache & refetch
     │
┌────▼─────────────┐
│  Reinsurers      │
│  Page (updated)  │
└────┬─────────────┘
     │
     │ 9. Display success message
     │
┌────▼─────┐
│   User   │
└──────────┘
```

---

### DFD-02: Product RI Group Mapping Flow

```
┌──────────┐
│   User   │
└────┬─────┘
     │
     │ 1. Click "Map" on product row
     │
┌────▼──────────────────────┐
│  ProductRiGroupMapping    │
│  Page Component           │
└────┬──────────────────────┘
     │
     │ 2. Open RiCoverageGroupMappingModal
     │
┌────▼────────────────────────────┐
│  RiCoverageGroupMappingModal    │
└────┬────────────────────────────┘
     │
     │ 3. Select RI Coverage Group
     │
     │ 4. Open CoverageDetailMappingModal
     │
┌────▼────────────────────────────┐
│  CoverageDetailMappingModal     │
└────┬────────────────────────────┘
     │
     │ 5. Select coverages to include
     │
     │ 6. Submit mapping
     │
┌────▼────────────────────────────┐
│  useProductRiGroupMapping Hook  │
└────┬────────────────────────────┘
     │
     │ 7. Call saveMapping()
     │
┌────▼────────────────────────────┐
│  productRiGroupMappingService   │
└────┬────────────────────────────┘
     │
     │ 8. POST /reinsurance/product-ri-mapping
     │
┌────▼─────────────┐
│  Backend API     │
└────┬─────────────┘
     │
     │ 9. Save mapping to DB
     │
┌────▼─────────────┐
│  Database        │
└────┬─────────────┘
     │
     │ 10. Return saved mapping
     │
┌────▼─────────────┐
│  React Query     │
│  Cache           │
└────┬─────────────┘
     │
     │ 11. Update cache & display
     │
┌────▼──────────────────────┐
│  ProductRiGroupMapping    │
│  Page (updated)           │
└────┬──────────────────────┘
     │
     │ 12. Check for unmapped coverages
     │
     │ 13. Display warning if any
     │
┌────▼─────┐
│   User   │
└──────────┘
```

---

## Integration Points

### INT-01: Authentication Module

**Integration:** All master pages use `useAuthStore` for authentication and environment selection.

**Data Flow:**

- Auth token included in all API requests
- RegCode header and companycode added by API client interceptor
- Environment selection determines base API URL

---

### INT-02: Product Master Module

**Integration:** Products master is read-only; data sourced from Product Master module.

**Data Flow:**

- Product RI Group Mapping reads product data
- PML Configuration references products
- RI Coverage Group mapping uses product coverages

---

### INT-03: Treaty Management Module

**Integration:** Masters provide reference data for treaty creation and processing.

**Data Flow:**

- Treaties reference Reinsurers, Brokers, RI Groups
- Treaty calculations use PML percentages, PI/GNPI data
- Security deposit calculations use Reinsurer Ratings

---

### INT-04: Settlement Module

**Integration:** Bank account information used for settlement processing.

**Data Flow:**

- Settlement processing reads reinsurer/broker bank accounts
- Multi-currency settlements use currency master data
- Payment instructions generated with bank details

---

### INT-05: Reporting Module

**Integration:** Master data used in all reinsurance reports.

**Data Flow:**

- Reports filter by reinsurer, broker, product, LOB
- Treaty reports show reinsurer ratings
- Financial reports use accounting year data

---

## Security & Access Control

### Template-Based Access Control

The system uses template-based access control defined in `src/constants/permissions.ts`.

### Permission Mapping

| Master             | Permission Key                                       | Access Level               |
| ------------------ | ---------------------------------------------------- | -------------------------- |
| Countries          | `PERMISSIONS.REINSURANCE.MASTERS.COUNTRIES`          | View                       |
| Currencies         | `PERMISSIONS.REINSURANCE.MASTERS.CURRENCIES`         | View, Create, Edit, Delete |
| Reinsurers         | `PERMISSIONS.REINSURANCE.MASTERS.REINSURERS`         | View, Create, Edit, Delete |
| Rating Agencies    | `PERMISSIONS.REINSURANCE.MASTERS.RATING_AGENCIES`    | View, Create, Edit, Delete |
| Reinsurer Ratings  | `PERMISSIONS.REINSURANCE.MASTERS.REINSURER_RATINGS`  | View, Create, Edit, Delete |
| FRN                | `PERMISSIONS.REINSURANCE.MASTERS.FRN`                | View, Create, Edit, Delete |
| Brokers            | `PERMISSIONS.REINSURANCE.MASTERS.BROKERS`            | View, Create, Edit, Delete |
| Accounting Years   | `PERMISSIONS.REINSURANCE.MASTERS.ACCOUNTING_YEARS`   | View                       |
| PI/GNPI            | `PERMISSIONS.REINSURANCE.MASTERS.PI_GNPI`            | View, Create, Edit         |
| Products           | `PERMISSIONS.REINSURANCE.MASTERS.PRODUCTS`           | View                       |
| RI Groups          | `PERMISSIONS.REINSURANCE.MASTERS.RI_GROUPS`          | View, Create, Edit, Delete |
| RI Coverage Group  | `PERMISSIONS.REINSURANCE.MASTERS.RI_COVERAGE_GROUP`  | View, Create, Edit, Delete |
| Product RI Mapping | `PERMISSIONS.REINSURANCE.MASTERS.PRODUCT_RI_MAPPING` | View, Create, Edit, Delete |
| PML Config         | `PERMISSIONS.REINSURANCE.MASTERS.PML_CONFIG`         | View, Create, Edit, Delete |

### Access Control Implementation

**Route Level:**

```typescript
<ProtectedRoute permission={PERMISSIONS.REINSURANCE.MASTERS.REINSURERS}>
  <Reinsurers />
</ProtectedRoute>
```

**Component Level:**

```typescript
const canEdit = usePermission(PERMISSIONS.REINSURANCE.MASTERS.REINSURERS.EDIT);

{canEdit && <Button onClick={handleEdit}>Edit</Button>}
```

**Conditional Rendering:**

```typescript
<AccessControl accessId={PERMISSIONS.REINSURANCE.MASTERS.REINSURERS.DELETE}>
  <DeleteButton onClick={handleDelete} />
</AccessControl>
```

---

## Validation Rules

### VR-01: Required Fields

All master forms enforce required field validation:

**Reinsurers:**

- Reinsurer Code (required)
- Reinsurer Name (required)
- Reinsurer Type (required)
- Country (required)

**Currencies:**

- Currency Code (required, 3 characters)
- Currency Name (required)

**Rating Agencies:**

- Agency Code (required)
- Agency Name (required)
- Country (required)

**PML Configuration:**

- Product (required)
- PML Percentage (required, 0-100)
- Financial Year (required)
- Effective From (required)

---

### VR-02: Format Validation

**Currency Code:** Exactly 3 uppercase letters (ISO 4217)

**Reinsurer Code:** Alphanumeric, max 20 characters, no spaces

**Email:** Valid email format (RFC 5322)

**Phone Numbers:** Numeric, 10-15 digits

**PML Percentage:** Numeric, 0-100 range, max 2 decimal places

**Dates:** Valid date format (YYYY-MM-DD or locale format)

---

### VR-03: Uniqueness Constraints

**Unique Fields:**

- Reinsurer Code
- Broker Code
- Currency Code
- Rating Agency Code
- FRN Code
- RI Group Code
- RI Coverage Group Code

**Implementation:** Database unique constraint + client-side validation with error message

---

### VR-04: Cross-Field Validation

**Effective Dates:**

- Effective To ≥ Effective From

**Bank Account Currency:**

- Warning if bank account currency ≠ reinsurer default currency (allow override)

**Primary Contact:**

- At least one contact must be marked as primary

---

## Reporting Requirements

### RP-01: Master Data Reports

**Reinsurer List Report:**

- All reinsurers with details
- Filter by type, country, status
- Export to Excel/PDF

**Reinsurer Ratings Report:**

- Historical ratings by reinsurer
- Filter by rating agency, date range
- Compare ratings across agencies

**Product RI Group Mapping Report:**

- Products and their mapped RI groups
- Coverage inclusion/exclusion details
- Unmapped coverages summary

**PML Configuration Report:**

- PML percentages by product
- Color-coded risk levels
- Filter by financial year, LOB, risk level

**Broker Commission Setup Report:**

- Brokers with bank account details
- Filter by status
- Export for finance team

---

### RP-02: Audit Trail Reports

**Master Data Change Log:**

- All changes to master data
- User, timestamp, old value, new value
- Filter by master type, date range, user

**Deletion Log:**

- Deleted records with reason
- User who deleted, timestamp
- Ability to restore (if soft delete)

---

## Future Enhancements

### FE-01: Bulk Import/Export

**Description:** Allow bulk import of master data from Excel/CSV files.

**Business Value:** Faster initial data setup; easier migration from legacy systems.

**Technical Approach:** Excel upload with validation, error reporting, preview before commit.

---

### FE-02: Reinsurer Rating Alerts

**Description:** Automatic alerts when reinsurer rating downgrades occur.

**Business Value:** Proactive risk management; early warning for potential issues.

**Technical Approach:** Notification service integrated with ratings master; configurable alert rules.

---

### FE-03: Data Quality Dashboard

**Description:** Dashboard showing data completeness and quality metrics.

**Business Value:** Ensure high-quality master data; identify missing or inconsistent data.

**Metrics:**

- Percentage of reinsurers with bank accounts
- Percentage of reinsurers with current ratings
- Unmapped coverages count
- Duplicate detection

---

### FE-04: Advanced Search and Filters

**Description:** Global search across all masters; saved filter presets.

**Business Value:** Faster data discovery; consistent filtering for regular tasks.

**Features:**

- Cross-master search
- Save filter presets
- Recent searches
- Smart suggestions

---

### FE-05: Data Archival

**Description:** Archive old/inactive master data to improve performance.

**Business Value:** Faster queries; cleaner UI; retain historical data for compliance.

**Technical Approach:** Soft delete with archive flag; archive viewer for historical data.

---

### FE-06: Workflow Approval for Master Data Changes

**Description:** Require approval for critical master data changes (e.g., reinsurer deletion, PML percentage changes).

**Business Value:** Additional control layer; prevent accidental changes.

**Technical Approach:** Workflow engine; approval queue; change preview before approval.

---

### FE-07: Integration with External Rating Agencies

**Description:** Automatic import of rating updates from rating agency APIs.

**Business Value:** Real-time rating updates; reduced manual effort.

**Technical Approach:** API integration with S&P, Moody's, Fitch; scheduled jobs to fetch updates.

---

### FE-08: Machine Learning for PML Prediction

**Description:** Use historical data to predict PML percentages for new products.

**Business Value:** Data-driven PML configuration; reduce guesswork.

**Technical Approach:** ML model trained on historical PML and claims data; suggestions for new products.

---

**End of Functional Specification**

_For user guide, refer to USER_MANUAL.md_
_For technical details, refer to TECHNICAL_DOCUMENTATION.md_
