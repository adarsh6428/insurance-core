# RI Group & Product RI Group Mapping - Complete Documentation Guide

**Last Updated:** February 8, 2026
**Status:** 🟡 In Progress (85% Complete)

---

## 📋 Table of Contents

1. [Current Status](#current-status)
2. [What's Completed](#whats-completed)
3. [What's Remaining](#whats-remaining)
4. [Step-by-Step Completion Guide](#step-by-step-completion-guide)
5. [Screenshot Capture Guide](#screenshot-capture-guide)
6. [Technical Documentation Enhancement](#technical-documentation-enhancement)
7. [Testing & Validation](#testing--validation)

---

## 🎯 Current Status

### Overall Progress: 85%

| Component           | Status      | Completion |
| ------------------- | ----------- | ---------- |
| **Implementation**  | ✅ Complete | 100%       |
| **User Manual**     | ✅ Complete | 100%       |
| **Functional Spec** | ✅ Complete | 100%       |
| **Technical Docs**  | 🟡 Partial  | 60%        |
| **Screenshots**     | ❌ Missing  | 0%         |
| **Testing Docs**    | ❌ Missing  | 0%         |

---

## ✅ What's Completed

### 1. Implementation ✅

Both features are fully implemented and functional:

#### RI Groups (src/modules/reinsurance/pages/Masters/RiGroup/)

- ✅ Main page: `RiGroups.tsx`
- ✅ Hook: `useRiGroups.ts`
- ✅ Components:
    - `RiGroupEditModal.tsx` - Add/Edit functionality
    - `RiGroupViewModal.tsx` - View details
    - `RiGroupDeleteModal.tsx` - Delete confirmation
- ✅ Features:
    - Combined view for Proportional & Non-Proportional groups
    - Type filtering (PROP/NONPROP)
    - LOB filtering with dynamic dropdown
    - Status filtering (Active/Inactive)
    - Search functionality
    - Pagination
    - CRUD operations

#### Product RI Group Mapping (src/modules/reinsurance/pages/Masters/ProductRiGroupMapping/)

- ✅ Main page: `ProductRiGroupMapping.tsx`
- ✅ Hook: `useProductRiGroupMapping.ts`
- ✅ Components:
    - `RiCoverageGroupMappingModal.tsx` - Select coverage group
    - `CoverageDetailMappingModal.tsx` - Map individual coverages
- ✅ Features:
    - Product listing with mapping action
    - Unmapped coverage warnings (⚠️ icon)
    - Two-step mapping process
    - Coverage group selection
    - Individual coverage mapping
    - Warning display for unmapped coverages

### 2. User Manual ✅

Location: `USER_MANUAL.md` (lines 539-697)

#### Section 11: RI Groups (lines 539-599)

- ✅ Purpose and types explained
- ✅ Viewing instructions
- ✅ Table columns description
- ✅ Adding an RI Group
- ✅ Editing and deleting
- ✅ Filter options documented
- ✅ Type badges explained
- ✅ Icons: 📊 Proportional, 📈 Non-Proportional

#### Section 13: Product RI Group Mapping (lines 643-697)

- ✅ Purpose explained
- ✅ Accessing the feature
- ✅ Two-step mapping process:
    - Step 1: Select RI Coverage Group
    - Step 2: Map individual coverages
- ✅ Unmapped coverage warnings
- ✅ Viewing mapped groups

**Screenshot References in Manual:**

- Line 556: `![RI Groups](screenshots/ri-groups-list.png)` - Figure 20
- Line 584: `![Add RI Group](screenshots/add-ri-group.png)` - Figure 21
- Line 656: `![Product Mapping](screenshots/product-ri-mapping-list.png)` - Figure 25
- Line 668: `![Select Coverage Group](screenshots/select-coverage-group.png)` - Figure 26
- Line 680: `![Coverage Detail Mapping](screenshots/coverage-detail-mapping.png)` - Figure 27

### 3. Functional Specification ✅

Location: `FUNCTIONAL_SPECIFICATION.md`

#### User Stories (lines 700-755)

- ✅ **US-04:** Configure Product RI Group Mapping (lines 701-716)
    - Acceptance criteria defined
    - Mapping workflow documented
    - Warning system described
- ✅ **US-06:** Filter RI Groups by Type and LOB (lines 738-754)
    - Filter options specified
    - Type badges and icons defined
    - Combined search functionality

#### Data Flow Diagram (lines 827-899)

- ✅ **DFD-02:** Product RI Group Mapping Flow
    - 13-step process documented
    - Component interactions mapped
    - API calls specified
    - React Query cache flow shown

### 4. Technical Documentation (Partial) 🟡

Location: `TECHNICAL_DOCUMENTATION.md`

#### Completed Sections:

- ✅ Directory structure (lines 134-141, 152-163)
- ✅ Routing configuration (lines 587-592)
- ✅ Type definitions reference (line 907-912)

#### Partial Coverage:

- 🟡 Component architecture patterns (general, not specific)
- 🟡 Hook patterns (general, not specific)
- 🟡 API integration (endpoints listed, no examples)

---

## ❌ What's Remaining

### 1. Screenshots ❌ CRITICAL

**Status:** Placeholder SVG files exist, but no actual screenshots

**Files Needed:**

```
screenshots/
├── ri-groups-list.png          ❌ (placeholder exists: 26-ri-groups-list.svg)
├── add-ri-group.png            ❌ (placeholder exists: 27-add-ri-group-modal.svg)
├── product-ri-mapping-list.png ❌ (placeholder exists: 31-product-ri-mapping-list.svg)
├── select-coverage-group.png   ❌ (no placeholder)
└── coverage-detail-mapping.png ❌ (no placeholder)
```

**Why Critical:**

- User manual references these 5 screenshots
- PDF generation will show broken images
- Visual documentation is incomplete

### 2. Detailed Technical Documentation ❌

**Missing Sections:**

#### A. Component Deep Dive

```markdown
### RI Groups Component Architecture

**File:** src/modules/reinsurance/pages/Masters/RiGroup/RiGroups.tsx

**Purpose:** [Needs documentation]
**Dependencies:** [Needs documentation]
**Props:** [Needs documentation]
**State Management:** [Needs documentation]
**Performance Optimizations:** [Needs documentation]
```

#### B. Hook Implementation Details

```markdown
### useRiGroups Hook

**File:** src/modules/reinsurance/pages/Masters/RiGroup/hooks/useRiGroups.ts

**Purpose:** [Needs documentation]
**State Variables:** [Needs documentation]
**Functions:** [Needs documentation]
**API Calls:** [Needs documentation]
**Return Values:** [Needs documentation]
```

#### C. Code Examples

- ❌ No code snippets showing usage
- ❌ No integration examples
- ❌ No customization examples

### 3. Testing Documentation ❌

**Missing:**

- ❌ Unit test specifications
- ❌ Integration test scenarios
- ❌ E2E test cases
- ❌ Test data requirements
- ❌ Mock data examples

### 4. API Documentation Details ❌

**Current Status:** Only endpoint URLs listed

**Need to Add:**

- ❌ Request/Response examples
- ❌ Error handling scenarios
- ❌ Validation rules
- ❌ Status codes
- ❌ Mock responses for testing

---

## 📝 Step-by-Step Completion Guide

### Phase 1: Capture Screenshots (Priority: CRITICAL)

**Estimated Time:** 30-45 minutes

#### Prerequisites

1. ✅ Application running on `http://localhost:3000`
2. ✅ Login credentials ready
3. ✅ Test data available in database
4. ✅ Snipping Tool or screenshot software ready

#### Step 1.1: Capture RI Groups List

**File:** `screenshots/ri-groups-list.png`

**Instructions:**

1. Navigate to: **Reinsurance → Masters → RI Groups**
2. Ensure the page shows:
    - ✅ At least 5-6 RI groups (mix of Proportional and Non-Proportional)
    - ✅ Type badges visible (blue for PROP, purple for NONPROP)
    - ✅ Icons visible (📊 Layers, 📈 TrendingUp)
    - ✅ Filters showing (LOB, Type, Status)
    - ✅ Search bar visible
    - ✅ Action buttons visible
3. Open Snipping Tool (Win + Shift + S)
4. Capture the entire page area
5. Save as: `screenshots/ri-groups-list.png`
6. **Quality Check:**
    - Resolution: Minimum 1920x1080
    - Format: PNG
    - File size: < 500KB
    - Text is clear and readable

#### Step 1.2: Capture Add RI Group Modal

**File:** `screenshots/add-ri-group.png`

**Instructions:**

1. On RI Groups page, click **+ Add Group** button
2. Fill in the form with sample data:
    - Code: AUTO_PROP_001
    - Name: Motor Proportional Group
    - LOB: Motor
    - Type: Proportional
    - Status: Active
3. Ensure all fields are visible
4. Capture the modal dialog
5. Save as: `screenshots/add-ri-group.png`
6. **Don't submit** - click Cancel after screenshot

#### Step 1.3: Capture Product RI Mapping List

**File:** `screenshots/product-ri-mapping-list.png`

**Instructions:**

1. Navigate to: **Reinsurance → Masters → Product RI Group Mapping**
2. Ensure the page shows:
    - ✅ Product list with codes and names
    - ✅ LOB column visible
    - ✅ Status badges visible
    - ✅ **Map** buttons visible
    - ✅ ⚠️ Warning icons on products with unmapped coverages
    - ✅ Hover tooltip showing "Has unmapped coverages"
3. Capture the entire table
4. Save as: `screenshots/product-ri-mapping-list.png`

#### Step 1.4: Capture Select Coverage Group Modal

**File:** `screenshots/select-coverage-group.png`

**Instructions:**

1. On Product RI Mapping page, click **Map** on any product
2. The "RI Coverage Group Mapping" modal opens
3. Ensure visible:
    - ✅ Product name at top
    - ✅ Coverage group dropdown
    - ✅ List of available coverage groups (if any exist)
    - ✅ Action buttons
4. Capture the modal
5. Save as: `screenshots/select-coverage-group.png`

#### Step 1.5: Capture Coverage Detail Mapping

**File:** `screenshots/coverage-detail-mapping.png`

**Instructions:**

1. In the Coverage Group modal, select a coverage group
2. Click **Next** or **Map Coverages**
3. The "Coverage Detail Mapping" modal opens
4. Ensure visible:
    - ✅ Coverage group name
    - ✅ List of coverages with checkboxes
    - ✅ Some coverages selected
    - ✅ Warning section (if unmapped coverages exist)
    - ✅ Save/Cancel buttons
5. Capture the modal
6. Save as: `screenshots/coverage-detail-mapping.png`

#### Step 1.6: Verify Screenshots

Run this command to check:

```bash
cd src/modules/reinsurance/pages/Masters/screenshots
ls -lh *.png | grep -E "(ri-groups|add-ri-group|product-ri|select-coverage|coverage-detail)"
```

**Expected Output:**

```
-rw-r--r-- 1 user user 250K Feb 08 15:30 ri-groups-list.png
-rw-r--r-- 1 user user 180K Feb 08 15:32 add-ri-group.png
-rw-r--r-- 1 user user 220K Feb 08 15:35 product-ri-mapping-list.png
-rw-r--r-- 1 user user 150K Feb 08 15:37 select-coverage-group.png
-rw-r--r-- 1 user user 190K Feb 08 15:39 coverage-detail-mapping.png
```

---

### Phase 2: Enhance Technical Documentation

**Estimated Time:** 2-3 hours

#### Step 2.1: Add Component Deep Dive Section

**File to Edit:** `TECHNICAL_DOCUMENTATION.md`

**Insert After:** Line 300 (or appropriate location in Component Architecture section)

**Content to Add:**

```````markdown
### RI Groups Component

**Location:** `src/modules/reinsurance/pages/Masters/RiGroup/RiGroups.tsx`

**Purpose:** Unified interface for managing both Proportional and Non-Proportional RI Groups.

#### Component Structure

\`\`\`typescript
export function RiGroups() {
const { t } = useTranslation()
const {
data, // Paginated RI Groups data
isLoading, // Loading state
filters, // LOB, Type, Status filters
modals, // View, Edit, Delete modal states
handlers, // CRUD operation handlers
} = useRiGroups()

// ... component implementation
}
\`\`\`

#### Key Features

1. **Dual Group Type Support**
    - Proportional (PROP): Quota Share, Surplus
    - Non-Proportional (NONPROP): Excess of Loss, Catastrophe

2. **Visual Differentiation**
    - Proportional: 📊 Blue badge, Layers icon
    - Non-Proportional: 📈 Purple badge, TrendingUp icon

3. **Advanced Filtering**
    - Line of Business (dynamic from API)
    - Group Type (PROP/NONPROP)
    - Status (Active/Inactive)
    - Combined with search

4. **CRUD Operations**
    - Create: RiGroupEditModal (new)
    - Read: Table view + RiGroupViewModal
    - Update: RiGroupEditModal (edit mode)
    - Delete: RiGroupDeleteModal (with confirmation)

#### Data Flow

\`\`\`
User Action → useRiGroups Hook → riGroupService → API
↓
React Query Cache
↓
Component Re-render
\`\`\`

#### Performance Optimizations

1. **Debounced Search:** 300ms delay to reduce API calls
2. **Client-side Filtering:** LOB, Type, Status filters applied locally
3. **Memoized Columns:** useMemo prevents unnecessary re-renders
4. **Memoized Filter Groups:** Filter options cached

#### Code Example

\`\`\`typescript
// Using RiGroups component
import { RiGroups } from '@/modules/reinsurance/pages/Masters/RiGroup'

function MastersLayout() {
return (
<Routes>
<Route path="ri-groups" element={<RiGroups />} />
<Route path="proportional-groups" element={<RiGroups />} />
<Route path="non-proportional-groups" element={<RiGroups />} />
</Routes>
)
}
\`\`\`

---

### Product RI Group Mapping Component

**Location:** `src/modules/reinsurance/pages/Masters/ProductRiGroupMapping/ProductRiGroupMapping.tsx`

**Purpose:** Map product coverages to RI Coverage Groups for treaty processing.

#### Component Structure

\`\`\`typescript
export function ProductRiGroupMapping() {
const {
data, // Product list
productsWithUnmappedCoverages, // Set of product codes with warnings
selectedProduct, // Currently selected product
isMappingModalOpen, // Main modal state
isCoverageDetailModalOpen, // Nested modal state
coverageGroupList, // Available coverage groups
existingMappings, // Current mappings
handlers, // Action handlers
} = useProductRiGroupMapping()

// ... component implementation
}
\`\`\`

#### Key Features

1. **Two-Step Mapping Process**
    - **Step 1:** Select RI Coverage Group (RiCoverageGroupMappingModal)
    - **Step 2:** Select individual coverages (CoverageDetailMappingModal)

2. **Unmapped Coverage Detection**
    - Automatic detection of coverages not in any group
    - ⚠️ Warning icon display on product row
    - Tooltip showing "Has unmapped coverages"
    - Detailed warning in mapping modal

3. **Visual Indicators**
    - 📦 Package icon for products
    - 💼 Briefcase icon for LOB
    - ⚠️ Alert triangle for unmapped coverages

4. **Smart Mapping**
    - Shows existing mappings
    - Prevents duplicate mappings
    - Validates coverage selection
    - Auto-refresh after save

#### Data Flow

\`\`\`

1. User clicks "Map" on product
   ↓
2. RiCoverageGroupMappingModal opens
   ↓
3. Fetch coverage groups for product LOB
   ↓
4. User selects coverage group
   ↓
5. CoverageDetailMappingModal opens
   ↓
6. Fetch coverages in selected group
   ↓
7. User selects/deselects coverages
   ↓
8. Save mapping via API
   ↓
9. Update React Query cache
   ↓
10. Close modals & show success
    ↓
11. Check for unmapped coverages
    ↓
12. Display warning if any remain
    \`\`\`

#### API Endpoints Used

| Endpoint                                    | Method | Purpose                  |
| ------------------------------------------- | ------ | ------------------------ |
| `/product/getallproducts`                   | GET    | Fetch product list       |
| `/reinsurance/coverage-groups`              | GET    | Fetch coverage groups    |
| `/reinsurance/coverage-mappings/:productId` | GET    | Fetch existing mappings  |
| `/reinsurance/coverages/:groupCode`         | GET    | Fetch coverages in group |
| `/reinsurance/product-ri-mapping`           | POST   | Save mappings            |

#### Code Example

\`\`\`typescript
// Product RI Group Mapping workflow
const handleMapping = (product: RiProduct) => {
setSelectedProduct(product)
setIsMappingModalOpen(true)
}

const handleCoverageGroupSelect = async (groupCode: string) => {
// Fetch coverages for the selected group
const coverages = await fetchCoveragesForGroup(groupCode)
setCoveragesForGroup(coverages)
setIsCoverageDetailModalOpen(true)
}

const handleSaveMappings = async (selectedCoverages: string[]) => {
await productRiCoverageGroupService.saveMapping({
productCode: selectedProduct.productCode,
coverageGroupCode: selectedCoverageGroup.code,
coverages: selectedCoverages,
})

// Refresh and check for unmapped
await loadMappings()
await checkUnmappedCoverages()
}
\`\`\`
\`\`\`

#### Step 2.2: Add Hook Documentation

**Content to Add:**

``````markdown
### useRiGroups Hook

**Location:** `src/modules/reinsurance/pages/Masters/RiGroup/hooks/useRiGroups.ts`

**Purpose:** Centralized state management and business logic for RI Groups CRUD operations.

#### State Management

\`\`\`typescript
interface UseRiGroupsReturn {
// Data & Loading
data: PaginatedResponse<RIGroup>
isLoading: boolean

// Search & Pagination
searchTerm: string
setSearchTerm: (term: string) => void
page: number
setPage: (page: number) => void
pageSize: number
setPageSize: (size: number) => void

// Filters
typeFilter: string // 'PROP' | 'NONPROP' | ''
setTypeFilter: (type: string) => void
lobFilter: string
setLobFilter: (lob: string) => void
statusFilter: string // 'active' | 'inactive' | ''
setStatusFilter: (status: string) => void

// Filter Options
lobList: LOBItem[]
isLoadingLob: boolean

// Modal States
selectedGroup: RIGroup | null
isEditModalOpen: boolean
setIsEditModalOpen: (open: boolean) => void
isViewModalOpen: boolean
setIsViewModalOpen: (open: boolean) => void
isDeleteModalOpen: boolean
setIsDeleteModalOpen: (open: boolean) => void

// Form State
formData: RiGroupFormData
formErrors: Record<string, string>
isSaving: boolean

// Handlers
handleAdd: () => void
handleEdit: (group: RIGroup) => void
handleView: (group: RIGroup) => void
handleDeleteClick: (group: RIGroup) => void
handleUpdateField: (field: string, value: any) => void
handleSave: () => Promise<void>
handleDeleteConfirm: () => Promise<void>
loadData: () => Promise<void>
}
\`\`\`

#### Key Functions

**1. loadData()**

- Fetches RI Groups from API
- Applies client-side filters (type, LOB, status)
- Updates pagination metadata
- Handles loading and error states

**2. handleSave()**

- Validates form data
- Calls riGroupService.create() or riGroupService.update()
- Shows success/error notifications
- Refreshes data on success

**3. handleDeleteConfirm()**

- Calls riGroupService.delete()
- Handles foreign key constraint errors
- Shows appropriate error messages
- Refreshes list on success

#### Debouncing

Search uses 300ms debounce to prevent excessive API calls:

\`\`\`typescript
const debouncedSearchTerm = useDebouncedValue(searchTerm, 300)

useEffect(() => {
loadData()
}, [page, pageSize, debouncedSearchTerm, typeFilter, lobFilter, statusFilter])
\`\`\`

---

### useProductRiGroupMapping Hook

**Location:** `src/modules/reinsurance/pages/Masters/ProductRiGroupMapping/hooks/useProductRiGroupMapping.ts`

**Purpose:** Manage product listing, coverage group mapping, and unmapped coverage detection.

#### State Management

\`\`\`typescript
interface UseProductRiGroupMappingReturn {
// Product Listing
data: { data: RiProduct[]; total: number }
isLoading: boolean
searchTerm: string
setSearchTerm: (term: string) => void
page: number
setPage: (page: number) => void
pageSize: number
setPageSize: (size: number) => void

// Unmapped Coverage Tracking
productsWithUnmappedCoverages: Set<string>

// Main Modal (Coverage Group Selection)
selectedProduct: RiProduct | null
isMappingModalOpen: boolean
handleMapping: (product: RiProduct) => void
handleMappingModalClose: () => void

// Nested Modal (Coverage Detail)
selectedCoverageGroup: { code: string; name: string } | null
isCoverageDetailModalOpen: boolean
handleCoverageGroupMappingClick: (group: { code: string; name: string }) => void
handleCoverageDetailClose: () => void
handleCoverageDetailSuccess: () => void

// Data for Modals
coverageGroupList: Array<{ code: string; name: string; lob: string }>
isLoadingMappings: boolean
coveragesForGroup: RICoverageGroupMappingItem[]
isLoadingCoverages: boolean
existingMappings: ProductRiCoverageGroupMappingItem[]

// Actions
saveMappings: (coverages: string[]) => Promise<void>
loadData: () => Promise<void>
}
\`\`\`

#### Key Functions

**1. checkUnmappedCoverages()**

- Fetches product coverages from API
- Fetches existing RI group mappings
- Compares to find unmapped coverages
- Updates productsWithUnmappedCoverages Set

**2. loadCoverageGroups()**

- Fetches coverage groups filtered by product LOB
- Populates dropdown in mapping modal

**3. loadCoveragesForGroup()**

- Fetches all coverages in selected RI Coverage Group
- Shows checkboxes for individual coverage selection

**4. saveMappings()**

- Validates coverage selection
- Calls productRiCoverageGroupService.saveMapping()
- Refreshes mappings and checks for unmapped
- Shows success notification
  \`\`\`

#### Step 2.3: Add API Documentation

**Content to Add:**

`````markdown
## API Integration - RI Groups & Product Mapping

### RI Groups Endpoints

#### 1. List RI Groups

\`\`\`http
GET /reinsurance/ri-groups?page=1&pageSize=10&searchTerm=motor
\`\`\`

**Response:**
\`\`\`json
{
"data": [
{
"id": "1",
"groupCode": "MOTOR_PROP_01",
"groupName": "Motor Proportional Group",
"groupType": "PROP",
"lob": "MOTOR",
"sublob": "PRIVATE_CAR",
"description": "Proportional reinsurance for motor products",
"effectiveFrom": "2026-01-01",
"effectiveTo": null,
"isActive": true
}
],
"total": 45,
"page": 1,
"pageSize": 10,
"totalPages": 5
}
\`\`\`

#### 2. Create RI Group

\`\`\`http
POST /reinsurance/ri-groups
Content-Type: application/json

{
"groupCode": "FIRE_NP_01",
"groupName": "Fire Non-Proportional Group",
"groupType": "NONPROP",
"lob": "FIRE",
"sublob": "INDUSTRIAL",
"description": "Excess of Loss for fire industrial",
"effectiveFrom": "2026-01-01",
"isActive": true
}
\`\`\`

**Response:**
\`\`\`json
{
"success": true,
"message": "RI Group created successfully",
"data": { /_ created group _/ }
}
\`\`\`

#### 3. Update RI Group

\`\`\`http
PUT /reinsurance/ri-groups/:id
\`\`\`

#### 4. Delete RI Group

\`\`\`http
DELETE /reinsurance/ri-groups/:id
\`\`\`

**Error Response (Foreign Key Constraint):**
\`\`\`json
{
"success": false,
"error": "Cannot delete RI Group because it is mapped to products",
"code": "FK_CONSTRAINT_VIOLATION"
}
\`\`\`

---

### Product RI Group Mapping Endpoints

#### 1. Get Coverage Groups

\`\`\`http
GET /reinsurance/coverage-groups?lob=MOTOR
\`\`\`

**Response:**
\`\`\`json
{
"data": [
{
"code": "MOTOR_CG_01",
"name": "Motor Comprehensive Coverage Group",
"lob": "MOTOR"
}
]
}
\`\`\`

#### 2. Get Coverages in Group

\`\`\`http
GET /reinsurance/coverages/:groupCode
\`\`\`

**Response:**
\`\`\`json
{
"data": [
{
"coverageCode": "OWN_DAMAGE",
"coverageName": "Own Damage",
"isSelected": false
},
{
"coverageCode": "THEFT",
"coverageName": "Theft Coverage",
"isSelected": true
}
]
}
\`\`\`

#### 3. Get Existing Mappings

\`\`\`http
GET /reinsurance/coverage-mappings/:productId
\`\`\`

**Response:**
\`\`\`json
{
"data": [
{
"productCode": "100001",
"coverageGroupCode": "MOTOR_CG_01",
"coverageGroupName": "Motor Comprehensive",
"coverages": ["OWN_DAMAGE", "THEFT", "THIRD_PARTY"]
}
]
}
\`\`\`

#### 4. Save Mapping

\`\`\`http
POST /reinsurance/product-ri-mapping
Content-Type: application/json

{
"productCode": "100001",
"coverageGroupCode": "MOTOR_CG_01",
"coverages": ["OWN_DAMAGE", "THEFT", "THIRD_PARTY"]
}
\`\`\`

**Response:**
\`\`\`json
{
"success": true,
"message": "Product coverage mapping saved successfully"
}
\`\`\`
\`\`\`

---

### Phase 3: Add Testing Documentation

**Estimated Time:** 1-2 hours

#### Step 3.1: Create Test Specification Document

**File to Create:** `RI_GROUP_TESTING_GUIDE.md`

**Content:**

````markdown
# RI Group & Product Mapping - Testing Guide

## Unit Tests

### useRiGroups Hook Tests

**File:** `src/modules/reinsurance/pages/Masters/RiGroup/hooks/__tests__/useRiGroups.test.ts`

#### Test Cases

1. **Should fetch RI Groups on mount**
    - Mock riGroupService.list()
    - Verify data is set correctly
    - Verify isLoading transitions

2. **Should apply filters correctly**
    - Set typeFilter to 'PROP'
    - Verify only proportional groups displayed
    - Set lobFilter to 'MOTOR'
    - Verify only motor groups displayed

3. **Should debounce search**
    - Type in searchTerm
    - Verify API not called immediately
    - Wait 300ms
    - Verify API called once

4. **Should handle add operation**
    - Call handleAdd()
    - Verify modal opens
    - Verify form is reset

5. **Should validate form on save**
    - Submit empty form
    - Verify validation errors
    - Fill required fields
    - Verify errors cleared

6. **Should save new RI Group**
    - Mock riGroupService.create()
    - Fill valid form data
    - Call handleSave()
    - Verify API called with correct data
    - Verify success notification
    - Verify data refreshed

7. **Should handle delete**
    - Mock riGroupService.delete()
    - Call handleDeleteConfirm()
    - Verify API called
    - Verify data refreshed

8. **Should handle delete error (FK constraint)**
    - Mock riGroupService.delete() to throw FK error
    - Call handleDeleteConfirm()
    - Verify error message shown

---

## Integration Tests

### RI Groups Page Integration

**Test Scenario 1: Complete CRUD Workflow**

1. Navigate to RI Groups page
2. Verify table loads with data
3. Click "Add Group"
4. Fill form:
    - Code: TEST_PROP_01
    - Name: Test Proportional Group
    - LOB: MOTOR
    - Type: PROP
5. Click Save
6. Verify group appears in table
7. Click Edit on new group
8. Change name to "Updated Test Group"
9. Click Save
10. Verify name updated in table
11. Click Delete
12. Confirm deletion
13. Verify group removed from table

**Test Scenario 2: Filter and Search**

1. Navigate to RI Groups page
2. Set Type filter to "Proportional"
3. Verify only PROP groups shown
4. Set LOB filter to "MOTOR"
5. Verify only MOTOR groups shown
6. Type "Comprehensive" in search
7. Verify filtered results
8. Clear all filters
9. Verify all groups shown

---

## E2E Tests (Playwright)

**File:** `tests/e2e/ri-groups.spec.ts`

\`\`\`typescript
import { test, expect } from '@playwright/test'

test.describe('RI Groups', () => {
test.beforeEach(async ({ page }) => {
await page.goto('/reinsurance/masters/ri-groups')
})

test('should display RI Groups list', async ({ page }) => {
await expect(page.getByRole('heading', { name: 'RI Groups' })).toBeVisible()
await expect(page.getByRole('table')).toBeVisible()
})

test('should add new RI Group', async ({ page }) => {
await page.getByRole('button', { name: 'Add Group' }).click()
await page.getByLabel('Group Code').fill('TEST_PROP_001')
await page.getByLabel('Group Name').fill('Test Proportional Group')
await page.getByLabel('Type').selectOption('PROP')
await page.getByLabel('LOB').selectOption('MOTOR')
await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText('RI Group created successfully')).toBeVisible()

})

test('should filter by type', async ({ page }) => {
await page.getByLabel('Type').selectOption('PROP')
const rows = await page.getByRole('row').all()

    for (const row of rows) {
      const typeCell = row.getByText(/Proportional/)
      await expect(typeCell).toBeVisible()
    }

})
})
\`\`\`

---

## Test Data

### Sample RI Groups

\`\`\`json
[
{
"groupCode": "MOTOR_PROP_01",
"groupName": "Motor Proportional Group",
"groupType": "PROP",
"lob": "MOTOR",
"isActive": true
},
{
"groupCode": "FIRE_NP_01",
"groupName": "Fire Excess of Loss",
"groupType": "NONPROP",
"lob": "FIRE",
"isActive": true
}
]
\`\`\`

### Sample Products for Mapping

\`\`\`json
[
{
"productCode": "100001",
"productName": "Motor Comprehensive",
"lob": "MOTOR",
"coverages": ["OWN_DAMAGE", "THEFT", "THIRD_PARTY"]
},
{
"productCode": "100002",
"productName": "Fire Industrial",
"lob": "FIRE",
"coverages": ["BUILDING", "CONTENTS", "STOCK"]
}
]
\`\`\`
\`\`\`

---

### Phase 4: Generate HTML and PDF

**Estimated Time:** 10 minutes

After completing all documentation:

```bash
cd src/modules/reinsurance/pages/Masters

# Install dependencies (if not already done)
npm install

# Generate HTML
npm run convert:html

# Generate PDF
npm run convert:pdf

# Or do both
npm run convert:all
```
````
`````
``````
```````

`````

```

```

```

```

````

**Verify Output:**

```bash
ls -lh output/html/*.html
ls -lh output/pdf/*.pdf
```

---

## 🎯 Quick Completion Checklist

Use this checklist to track your progress:

### Screenshots (Critical - Do First!)

- [ ] `ri-groups-list.png` - RI Groups table with filters
- [ ] `add-ri-group.png` - Add/Edit RI Group modal
- [ ] `product-ri-mapping-list.png` - Product mapping list with warnings
- [ ] `select-coverage-group.png` - Coverage group selection modal
- [ ] `coverage-detail-mapping.png` - Individual coverage mapping modal

### Technical Documentation

- [ ] Add RI Groups component deep dive
- [ ] Add Product RI Group Mapping component deep dive
- [ ] Add useRiGroups hook documentation
- [ ] Add useProductRiGroupMapping hook documentation
- [ ] Add API endpoint documentation with examples
- [ ] Add code usage examples
- [ ] Add performance optimization notes

### Testing Documentation

- [ ] Create unit test specifications
- [ ] Create integration test scenarios
- [ ] Create E2E test cases
- [ ] Add test data samples
- [ ] Add mock data examples

### Final Steps

- [ ] Generate HTML documentation
- [ ] Generate PDF documentation
- [ ] Verify all images display correctly
- [ ] Review and proofread all documentation
- [ ] Share documentation package with team

---

## 📞 Support & Questions

If you encounter issues while completing this guide:

1. **Missing Screenshots:** Ensure the application is running and you have test data
2. **Documentation Formatting:** Use the provided templates exactly as shown
3. **PDF Generation Issues:** Run `npm install` in the Masters directory first

**Contact:** Nvest Solutions Documentation Team

---

**Last Updated:** February 8, 2026
**Version:** 1.0
**Maintained By:** Nvest Solutions
````
`````
