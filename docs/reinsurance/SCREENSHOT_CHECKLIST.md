# Screenshot Capture Checklist - Reinsurance Masters

**Date Created:** February 3, 2026
**Purpose:** Capture all screenshots for User Manual documentation

---

## 🎯 Quick Start

### Before You Begin

1. **Start the application:**

    ```bash
    npm run dev
    ```

2. **Login with appropriate credentials**

3. **Navigate to Reinsurance → Masters - Business**

4. **Use Windows Snipping Tool:**
    - Press `Win + Shift + S`
    - Select the area to capture
    - Save to: `src/modules/reinsurance/pages/Masters/screenshots/`

---

## 📸 Screenshot List (30 Total)

### 1. Navigation & Menu (1 screenshot)

- [ ] **01-masters-menu.png**
    - **Page:** Any master page
    - **What to capture:** Left sidebar showing "Masters - Business" expanded menu with all options
    - **Include:** Countries, Currencies, Reinsurers, Rating Agencies, Reinsurer Ratings, FRN, Brokers
    - **Status:** ✅ Already have this from your shared image!

---

### 2. Countries (1 screenshot)

- [ ] **02-countries-list.png**
    - **Navigate to:** Reinsurance → Masters - Business → Countries
    - **What to capture:** Full page with country cards grid
    - **Include:** Search bar, pagination controls, at least 6-9 country cards
    - **Sample data:** India, USA, UK, Germany, etc.

---

### 3. Currencies (3 screenshots)

- [ ] **03-currencies-list.png**
    - **Navigate to:** Reinsurance → Masters - Business → Currencies
    - **What to capture:** Currency cards grid
    - **Include:** Add Currency button, search bar, currency cards (USD, EUR, INR, GBP)

- [ ] **04-add-currency-modal.png**
    - **Action:** Click "+ Add Currency" button
    - **What to capture:** Add Currency modal dialog
    - **Include:** Currency Code field, Currency Name field, Save/Cancel buttons
    - **Note:** Don't fill any data, show empty form

- [ ] **05-edit-currency-modal.png** (Optional)
    - **Action:** Click Edit icon on any currency card
    - **What to capture:** Edit Currency modal with populated data
    - **Include:** Filled currency code and name

---

### 4. Reinsurers (4 screenshots)

- [ ] **06-reinsurers-list.png**
    - **Navigate to:** Reinsurance → Masters - Business → Reinsurers
    - **What to capture:** Full reinsurers table
    - **Include:** Table headers, at least 5-7 rows, status filters, search bar
    - **Columns visible:** Code, Name, Type, City, Country, Status, Actions

- [ ] **07-add-reinsurer-modal.png**
    - **Action:** Click "+ Add Reinsurer" button
    - **What to capture:** Add Reinsurer modal - Basic Information tab
    - **Include:** All form fields (Code, Name, Type dropdown, City, Country, Currency, Address, Status)
    - **Note:** Show empty form with all fields visible

- [ ] **08-reinsurer-view-details.png**
    - **Action:** Click "View" button on any reinsurer row
    - **What to capture:** View Reinsurer modal showing complete details
    - **Include:** All tabs (Basic Info, Bank Accounts, Contacts), filled data

- [ ] **09-reinsurer-bank-accounts-tab.png**
    - **Action:** In View/Edit Reinsurer modal, click "Bank Accounts" tab
    - **What to capture:** Bank accounts tab with list of bank accounts
    - **Include:** Add Bank Account button, bank accounts table/list
    - **Sample data:** Show 2-3 bank accounts if available

---

### 5. Rating Agencies (4 screenshots)

- [ ] **10-rating-agencies-list.png**
    - **Navigate to:** Reinsurance → Masters - Business → Rating Agencies
    - **What to capture:** Rating agencies table (collapsed view)
    - **Include:** Table headers, 3-5 agencies, expand arrows (▼)
    - **Columns:** Agency Code, Agency Name, Country, IRDAI Recognised

- [ ] **11-add-rating-agency-modal.png**
    - **Action:** Click "+ Add Agency" button
    - **What to capture:** Add Rating Agency modal
    - **Include:** Agency Code, Agency Name, Country dropdown, IRDAI Recognised checkbox

- [ ] **12-rating-agency-expanded-with-codes.png**
    - **Action:** Click expand arrow (▼) on any rating agency row
    - **What to capture:** Expanded view showing rating codes sub-table
    - **Include:** Rating codes list (AAA, AA+, AA, A+, BBB, etc.)
    - **Show:** At least 5-7 rating codes

- [ ] **13-add-rating-code-modal.png**
    - **Action:** In expanded rating agency, click "+ Add Rating Code"
    - **What to capture:** Add Rating Code modal
    - **Include:** Rating Code field, Description field, Rank/Order field

---

### 6. Reinsurer Ratings (3 screenshots)

- [ ] **14-reinsurer-ratings-list.png**
    - **Navigate to:** Reinsurance → Masters - Business → Reinsurer Ratings
    - **What to capture:** Reinsurer ratings history table
    - **Include:** Table with 5-7 rating records
    - **Columns:** Reinsurer Name, Rating Agency, Rating Code, Effective From, Effective To, Remarks

- [ ] **15-add-reinsurer-rating-modal.png**
    - **Action:** Click "+ Add Rating" button
    - **What to capture:** Add Reinsurer Rating modal
    - **Include:** Reinsurer dropdown, Rating Agency dropdown, Rating Code dropdown (disabled initially), Date fields
    - **Note:** Show empty form

- [ ] **16-add-rating-cascading-dropdown.png**
    - **Action:** In Add Rating modal, select a Rating Agency
    - **What to capture:** Show Rating Code dropdown now populated
    - **Include:** Reinsurer selected, Agency selected, Rating Code dropdown now active with options
    - **Purpose:** Show cascading dropdown behavior

---

### 7. FRN (2 screenshots)

- [ ] **17-frn-list.png**
    - **Navigate to:** Reinsurance → Masters - Business → FRN
    - **What to capture:** FRN master table (collapsed view)
    - **Include:** Table headers, 3-5 FRN records, expand arrows
    - **Columns:** FRN Code, FRN Name, Status

- [ ] **18-frn-expanded-with-details.png**
    - **Action:** Click expand arrow on any FRN row
    - **What to capture:** Expanded view with filing details
    - **Include:** Filing details sub-table with 2-3 filing records

---

### 8. Brokers (4 screenshots)

- [ ] **19-brokers-list.png**
    - **Navigate to:** Reinsurance → Masters - Business → Brokers
    - **What to capture:** Brokers table (collapsed view)
    - **Include:** 5-7 broker records
    - **Columns:** Broker Code, Broker Name, Broker Type, License Number, Status

- [ ] **20-add-broker-modal.png**
    - **Action:** Click "+ Add Broker" button
    - **What to capture:** Add Broker modal
    - **Include:** All form fields (Code, Name, Type, License Number, Status, Address, Email, Phone)

- [ ] **21-broker-expanded-bank-accounts.png**
    - **Action:** Click expand arrow on broker row
    - **What to capture:** Expanded view showing bank accounts section
    - **Include:** Bank accounts list with 1-2 accounts

- [ ] **22-broker-contacts-tab.png**
    - **Action:** In expanded broker view, show contacts section
    - **What to capture:** Contacts list with 1-2 contact persons
    - **Include:** Contact name, designation, email, phone

---

### 9. Accounting Years (1 screenshot)

- [ ] **23-accounting-years-list.png**
    - **Navigate to:** Reinsurance → Masters - Config → Accounting Years
    - **What to capture:** Accounting years display
    - **Include:** Year cards/list with lock icons (🔒), current year badge, default year badge
    - **Show:** At least 3-4 years

---

### 10. PI/GNPI (1 screenshot)

- [ ] **24-pi-gnpi-list.png**
    - **Navigate to:** Reinsurance → Masters - Config → PI/GNPI
    - **What to capture:** PI/GNPI table with year filter
    - **Include:** Year dropdown filter, table with LOB, Product, Premium Income, GNPI columns
    - **Show:** 5-7 records

---

### 11. Products (1 screenshot)

- [ ] **25-products-list.png**
    - **Navigate to:** Reinsurance → Masters - Config → Products
    - **What to capture:** Products table
    - **Include:** Status filter, LOB filter, search bar
    - **Columns:** Product Code, Product Name, Short Form, LOB, Status
    - **Show:** At least 8-10 products

---

### 12. RI Groups (2 screenshots)

- [ ] **26-ri-groups-list.png**
    - **Navigate to:** Reinsurance → Masters - Config → RI Groups
    - **What to capture:** RI Groups table with filters
    - **Include:** LOB filter, Type filter (Proportional/Non-Proportional), Status filter
    - **Show:** Mix of Proportional (📊) and Non-Proportional (📈) groups
    - **Columns:** Code, Name (with icon), LOB, Type badge, Effective Period, Status

- [ ] **27-add-ri-group-modal.png**
    - **Action:** Click "+ Add RI Group" button
    - **What to capture:** Add RI Group modal
    - **Include:** Code, Name, LOB dropdown, Type dropdown, Effective From/To dates, Status, Description

---

### 13. RI Coverage Group (3 screenshots)

- [ ] **28-ri-coverage-group-list.png**
    - **Navigate to:** Reinsurance → Masters - Config → RI Coverage Group
    - **What to capture:** Coverage groups table
    - **Include:** Table with 3-5 coverage groups
    - **Columns:** Code, Name, LOB, Actions (Edit, Delete, Mapping button)

- [ ] **29-add-coverage-group-modal.png**
    - **Action:** Click "+ Add Coverage Group" button
    - **What to capture:** Add Coverage Group modal
    - **Include:** Code field, Coverage Group Name field, LOB dropdown

- [ ] **30-coverage-mapping-modal.png**
    - **Action:** Click "Mapping" button on any coverage group
    - **What to capture:** Product Coverage Mapping modal
    - **Include:** Product selection, coverage checkboxes, Save Mapping button
    - **Show:** List of products with their coverages

---

### 14. Product RI Group Mapping (3 screenshots)

- [ ] **31-product-ri-mapping-list.png**
    - **Navigate to:** Reinsurance → Masters - Config → Product RI Group Mapping
    - **What to capture:** Products table with Map buttons
    - **Include:** Table showing products with Map action button
    - **Columns:** Product Code, Product Name, LOB, Action (Map button)

- [ ] **32-select-coverage-group-modal.png**
    - **Action:** Click "Map" button on any product
    - **What to capture:** RI Coverage Group Mapping modal - Step 1
    - **Include:** RI Coverage Group dropdown, product details at top, Next/Save buttons

- [ ] **33-coverage-detail-mapping-modal.png**
    - **Action:** After selecting RI Coverage Group, click Next
    - **What to capture:** Coverage Detail Mapping modal - Step 2
    - **Include:** List of coverages with checkboxes, selected groups section, unmapped coverages warning (if any)
    - **Show:** Multiple coverage groups if mapped, checkboxes for individual coverages

---

### 15. PML Configuration (2 screenshots)

- [ ] **34-pml-config-list.png**
    - **Navigate to:** Reinsurance → Masters - Config → PML Configuration
    - **What to capture:** PML configuration table
    - **Include:** Table with color-coded PML percentages
    - **Show:** Mix of Green (< 60%), Amber (60-80%), Red (≥ 80%) percentages
    - **Columns:** Product Code & Name, LOB, Section, PML %, Financial Year, Effective Period

- [ ] **35-add-pml-config-modal.png**
    - **Action:** Click "+ Add PML Config" button
    - **What to capture:** Add PML Configuration modal
    - **Include:** Product dropdown, LOB (auto-filled), Section field, PML % field, Financial Year dropdown, Effective dates

---

## 📋 Screenshot Guidelines

### Quality Standards

- **Resolution:** 1920x1080 or higher
- **Format:** PNG (lossless)
- **Browser Zoom:** 100%
- **File Size:** Optimize if > 500KB

### Composition Tips

1. **Crop appropriately:**
    - For modals: Include modal + slight background
    - For tables: Include header + 5-10 rows + pagination
    - For full pages: Include sidebar + main content area

2. **Consistent UI state:**
    - Use same theme (light/dark) for all screenshots
    - Clear browser cache between captures if needed
    - Use sample data consistently

3. **Hide sensitive data:**
    - Use dummy/test data only
    - Blur any real company information
    - Use generic reinsurer names

4. **Highlight key elements** (optional):
    - Add arrows or boxes for important features
    - Use red box to highlight new buttons or features

---

## 🚀 Recommended Capture Sequence

1. **Start with navigation** (Screenshot 01)
2. **Capture all list views first** (02, 03, 06, 10, 14, 17, 19, 23-26, 28, 31, 34)
3. **Then capture Add modals** (04, 07, 11, 15, 20, 27, 29, 32, 35)
4. **Finally capture complex interactions** (08, 09, 12-13, 16, 18, 21-22, 30, 33)

---

## ✅ Progress Tracking

**Total Screenshots:** 35
**Completed:** 0
**Remaining:** 35

### By Category:

- [ ] Navigation (1/1)
- [ ] Countries (1/1)
- [ ] Currencies (3/3)
- [ ] Reinsurers (4/4)
- [ ] Rating Agencies (4/4)
- [ ] Reinsurer Ratings (3/3)
- [ ] FRN (2/2)
- [ ] Brokers (4/4)
- [ ] Accounting Years (1/1)
- [ ] PI/GNPI (1/1)
- [ ] Products (1/1)
- [ ] RI Groups (2/2)
- [ ] RI Coverage Group (3/3)
- [ ] Product RI Group Mapping (3/3)
- [ ] PML Configuration (2/2)

---

## 🔧 Tools

### Capture Tools

- **Windows Snipping Tool:** `Win + Shift + S`
- **Snagit:** For annotations
- **ShareX:** For automated capture with hotkeys

### Optimization Tools

- **TinyPNG:** https://tinypng.com/
- **ImageOptim:** https://imageoptim.com/
- **Squoosh:** https://squoosh.app/

---

## 📝 Notes

- Save screenshots in `screenshots/` folder as you capture them
- Use the exact filenames listed above
- Test by viewing USER_MANUAL.md in VS Code preview to see if images load
- Re-capture if screenshot quality is poor or contains errors

---

## 🎉 After Completion

Once all screenshots are captured:

1. **Verify all images load in USER_MANUAL.md:**

    ```bash
    # Open in VS Code and preview
    code USER_MANUAL.md
    ```

2. **Generate HTML and PDF:**

    ```bash
    cd src/modules/reinsurance/pages/Masters
    npm install
    npm run convert:all
    ```

3. **Review the generated PDF:**
    - Check all images display correctly
    - Verify page breaks are clean
    - Ensure text is readable

4. **Commit to Git:**
    ```bash
    git add screenshots/
    git commit -m "docs: add screenshots for reinsurance masters user manual"
    ```

---

**Good luck! 📸**
