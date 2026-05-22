# Reinsurance Masters - User Manual

**Version:** 1.0
**Last Updated:** February 3, 2026
**Module:** Reinsurance - Business Masters

---

## Table of Contents

1. [Introduction](#introduction)
2. [Accessing the Masters Module](#accessing-the-masters-module)
3. [Business Environment Masters](#business-environment-masters)
    - [Countries](#1-countries)
    - [Currencies](#2-currencies)
    - [Reinsurers](#3-reinsurers)
    - [Rating Agencies](#4-rating-agencies)
    - [Reinsurer Ratings](#5-reinsurer-ratings)
    - [FRN (Filing Reference Number)](#6-frn-filing-reference-number)
    - [Brokers](#7-brokers)
4. [Configuration Masters](#configuration-masters)
    - [Accounting Years](#8-accounting-years)
    - [PI/GNPI](#9-pignpi)
    - [Products](#10-products)
    - [RI Groups](#11-ri-groups)
    - [RI Coverage Group](#12-ri-coverage-group)
    - [Product RI Group Mapping](#13-product-ri-group-mapping)
    - [PML Configuration](#14-pml-configuration)
5. [Common Features](#common-features)
6. [Troubleshooting](#troubleshooting)

---

## Introduction

The **Reinsurance Masters** module is the foundation of the reinsurance management system. It provides centralized master data management for all reinsurance operations including reinsurer information, rating agencies, product configurations, and group mappings.

### Purpose

- Maintain master data for reinsurance operations
- Configure product and coverage mappings
- Manage reinsurer and broker information
- Set up rating agencies and track reinsurer ratings
- Configure financial parameters like PML and PI/GNPI

### User Roles

This module is typically accessed by:

- System Administrators
- Reinsurance Managers
- Finance Controllers
- Risk Managers

---

## Accessing the Masters Module

### Navigation Path

1. Log in to the Insurance Core Application
2. Navigate to **Reinsurance** module from the main menu
3. Click on **Masters - Business** in the sidebar
4. Select the desired master from the submenu

![Masters Menu](screenshots/masters-menu.png)
_Figure 1: Reinsurance Masters Menu Structure_

---

## Business Environment Masters

### 1. Countries

**Purpose:** Maintain the list of countries for reinsurer locations, broker offices, and treaty operations.

#### Viewing Countries

1. Navigate to **Masters → Countries**
2. The page displays countries in a card-based grid layout
3. Each card shows:
    - Country Code (e.g., IN, US, GB)
    - Country Name (e.g., India, United States)
    - Currency Code

![Countries List](screenshots/countries-list.png)
_Figure 2: Countries Master List_

#### Features

- **Search:** Type in the search box to filter countries by code or name
- **Pagination:** Navigate through pages using controls at the bottom
    - Options: 25, 50, 100, 200 items per page
- **Refresh:** Click the refresh button to reload the latest data
- **Responsive:** Layout adapts to screen size (1 column mobile, 2 tablet, 3 desktop)

#### How to Search Countries

1. Type country code, name, or short name in the search field
2. Results filter automatically as you type
3. Clear the search to view all countries

---

### 2. Currencies

**Purpose:** Manage currency master data for international reinsurance transactions.

#### Viewing Currencies

1. Navigate to **Masters → Currencies**
2. Currencies are displayed in card format
3. Each card shows:
    - Currency Code (e.g., USD, EUR, INR)
    - Currency Name

![Currencies List](screenshots/currencies-list.png)
_Figure 3: Currencies Master List_

#### Adding a New Currency

1. Click **+ Add Currency** button
2. Fill in the currency form:
    - **Currency Code:** 3-letter ISO code (required)
    - **Currency Name:** Full currency name (required)
3. Click **Save**

![Add Currency](screenshots/add-currency.png)
_Figure 4: Add Currency Dialog_

#### Editing a Currency

1. Click the **Edit** icon on the currency card
2. Modify the required fields
3. Click **Save** to update

#### Deleting a Currency

1. Click the **Delete** icon on the currency card
2. Confirm the deletion when prompted
3. ⚠️ **Warning:** You cannot delete currencies that are in use

---

### 3. Reinsurers

**Purpose:** Maintain comprehensive reinsurer master data including contact information, bank accounts, and ratings.

#### Viewing Reinsurers

1. Navigate to **Masters → Reinsurers**
2. The table displays:
    - Reinsurer Code
    - Reinsurer Name
    - Reinsurer Type
    - City
    - Country
    - Status (Active/Inactive)

![Reinsurers List](screenshots/reinsurers-list.png)
_Figure 5: Reinsurers Master Table_

#### Reinsurer Types

| Code    | Type                                 | Description                                     |
| ------- | ------------------------------------ | ----------------------------------------------- |
| **IR**  | Indian Reinsurer                     | Domestic reinsurers registered in India         |
| **FRB** | Foreign Reinsurance Branch           | Foreign reinsurers with Indian branch           |
| **IIO** | International Insurance Organisation | Global insurance organizations                  |
| **CBR** | Cross Border Reinsurer               | International reinsurers operating cross-border |
| **LLO** | Lloyd's of London                    | Lloyd's of London syndicates                    |
| **NLO** | Non-Lloyd's Reinsurer                | International reinsurers excluding Lloyd's      |

#### Adding a New Reinsurer

1. Click **+ Add Reinsurer** button
2. Fill in the **Basic Information** tab:
    - **Reinsurer Code:** Unique identifier (auto-generated or manual)
    - **Reinsurer Name:** Full legal name (required)
    - **Reinsurer Type:** Select from dropdown (required)
    - **City:** City of headquarters
    - **Country:** Select from dropdown (required)
    - **Currency:** Default currency for transactions
    - **Address:** Complete address
    - **Status:** Active/Inactive
3. Click **Save** or proceed to add additional details

![Add Reinsurer](screenshots/add-reinsurer.png)
_Figure 6: Add Reinsurer Form - Basic Information_

#### Managing Bank Accounts

Each reinsurer can have multiple bank accounts for settlements.

**To Add a Bank Account:**

1. Open the reinsurer record (View or Edit mode)
2. Navigate to **Bank Accounts** tab
3. Click **+ Add Bank Account**
4. Fill in the bank details:
    - **Bank Name:** Name of the bank
    - **Account Number:** Bank account number
    - **IFSC Code:** Bank identifier code
    - **Swift Code:** International bank code
    - **Branch:** Branch name
    - **Account Type:** Savings/Current
    - **Currency:** Account currency
5. Click **Save**

![Bank Accounts](screenshots/reinsurer-bank-accounts.png)
_Figure 7: Reinsurer Bank Accounts Management_

#### Managing Contacts

Track key contacts for each reinsurer.

**To Add a Contact:**

1. Open the reinsurer record
2. Navigate to **Contacts** tab
3. Click **+ Add Contact**
4. Fill in contact details:
    - **Name:** Contact person name
    - **Designation:** Job title
    - **Email:** Email address
    - **Phone:** Contact number
    - **Mobile:** Mobile number
    - **Is Primary:** Mark as primary contact
5. Click **Save**

#### Filtering Reinsurers

- **By Status:** Use the status filter dropdown to view Active/Inactive/All
- **By Type:** Filter by reinsurer type
- **Search:** Type in search box to find by code or name

---

### 4. Rating Agencies

**Purpose:** Manage credit rating agencies and their rating codes for reinsurer creditworthiness assessment.

#### Viewing Rating Agencies

1. Navigate to **Masters → Rating Agencies**
2. The table displays:
    - Agency Code
    - Agency Name
    - Country
    - IRDAI Recognised (Yes/No)
    - Expandable arrow to view rating codes

![Rating Agencies](screenshots/rating-agencies-list.png)
_Figure 8: Rating Agencies Master Table_

#### Adding a Rating Agency

1. Click **+ Add Agency** button
2. Fill in agency details:
    - **Agency Code:** Unique code (e.g., SNPGLOBAL, MOODY)
    - **Agency Name:** Full name (e.g., S&P Global Ratings)
    - **Country:** Agency headquarters country
    - **IRDAI Recognised:** Yes/No
3. Click **Save**

![Add Rating Agency](screenshots/add-rating-agency.png)
_Figure 9: Add Rating Agency Form_

#### Managing Rating Codes

Each rating agency has its own rating scale (e.g., AAA, AA+, BBB-).

**To Add Rating Codes:**

1. Click the **expand arrow (▼)** next to the rating agency
2. The expandable panel shows existing rating codes
3. Click **+ Add Rating Code**
4. Fill in rating code details:
    - **Rating Code:** Code as per agency scale (e.g., AAA, AA+)
    - **Description:** Full description of the rating
    - **Rank/Order:** Numerical ranking for sorting (1 = highest)
5. Click **Save**

![Rating Codes](screenshots/rating-codes.png)
_Figure 10: Rating Codes Sub-Table_

#### Expanding/Collapsing Agency Details

- Click the **▼** arrow to expand and view rating codes
- Click the **▲** arrow to collapse the details

---

### 5. Reinsurer Ratings

**Purpose:** Track historical and current credit ratings assigned to reinsurers by various rating agencies.

#### Viewing Reinsurer Ratings

1. Navigate to **Masters → Reinsurer Ratings**
2. The table displays rating history:
    - Reinsurer Name
    - Rating Agency
    - Rating Code
    - Effective From Date
    - Effective To Date
    - Remarks

![Reinsurer Ratings](screenshots/reinsurer-ratings-list.png)
_Figure 11: Reinsurer Ratings History_

#### Adding a Rating Record

1. Click **+ Add Rating** button
2. Fill in the rating form:
    - **Reinsurer:** Select from dropdown (required)
    - **Rating Agency:** Select agency (required)
    - **Rating Code:** Auto-populated based on selected agency
    - **Effective From:** Start date of rating (required)
    - **Effective To:** End date (optional, leave blank for current)
    - **Remarks:** Additional notes
3. Click **Save**

![Add Reinsurer Rating](screenshots/add-reinsurer-rating.png)
_Figure 12: Add Reinsurer Rating Form_

#### Cascading Dropdowns

⚠️ **Important:** The Rating Code dropdown dynamically loads based on the selected Rating Agency. Always select the Rating Agency first.

**Steps:**

1. Select **Rating Agency** → Rating codes for that agency load
2. Select **Rating Code** from the filtered list
3. Enter effective dates

#### Filtering Ratings

- **By Reinsurer:** Use the reinsurer filter to view ratings for a specific reinsurer
- **Search:** Search by reinsurer name or agency

---

### 6. FRN (Filing Reference Number)

**Purpose:** Manage filing reference numbers for regulatory submissions and compliance tracking.

#### Viewing FRN Records

1. Navigate to **Masters → FRN**
2. The table displays:
    - FRN Code
    - FRN Name
    - Status
    - Expandable arrow for filing details

![FRN List](screenshots/frn-list.png)
_Figure 13: FRN Master Table_

#### Adding an FRN

1. Click **+ Add FRN** button
2. Fill in FRN details:
    - **FRN Code:** Unique code
    - **FRN Name:** Description
    - **Status:** Active/Inactive
3. Click **Save**

#### Managing Filing Details

Each FRN can have multiple filing detail records.

**To Add Filing Details:**

1. Click the **expand arrow (▼)** next to the FRN
2. View existing filing details in the panel
3. Click **+ Add Filing Detail**
4. Fill in filing information:
    - **Filing Date:** Date of submission
    - **Filing Type:** Type of filing
    - **Reference Number:** Official reference
    - **Remarks:** Additional notes
5. Click **Save**

---

### 7. Brokers

**Purpose:** Maintain broker master data including contact details and bank accounts for commission settlements.

#### Viewing Brokers

1. Navigate to **Masters → Brokers**
2. The table displays:
    - Broker Code
    - Broker Name
    - Broker Type
    - License Number
    - Status
    - Expandable arrow for bank accounts and contacts

![Brokers List](screenshots/brokers-list.png)
_Figure 14: Brokers Master Table_

#### Adding a New Broker

1. Click **+ Add Broker** button
2. Fill in broker information:
    - **Broker Code:** Unique identifier
    - **Broker Name:** Full legal name (required)
    - **Broker Type:** Direct Broker/Reinsurance Broker
    - **License Number:** Regulatory license number
    - **Status:** Active/Inactive
    - **Address:** Office address
    - **Email:** Primary email
    - **Phone:** Contact number
3. Click **Save**

![Add Broker](screenshots/add-broker.png)
_Figure 15: Add Broker Form_

#### Managing Broker Bank Accounts

**To Add Bank Account:**

1. Click the **expand arrow (▼)** next to the broker
2. Navigate to **Bank Accounts** section
3. Click **+ Add Bank Account**
4. Fill in account details (similar to reinsurer bank accounts)
5. Click **Save**

![Broker Bank Accounts](screenshots/broker-bank-accounts.png)
_Figure 16: Broker Bank Accounts_

#### Managing Broker Contacts

**To Add Contact:**

1. Expand the broker row
2. Navigate to **Contacts** section
3. Click **+ Add Contact**
4. Fill in contact person details
5. Click **Save**

#### Filtering Brokers

- **By Status:** Active/Inactive/All
- **By Type:** Filter by broker type
- **Search:** Search by code or name

---

## Configuration Masters

### 8. Accounting Years

**Purpose:** Manage financial and calendar years for reinsurance accounting periods.

#### Viewing Accounting Years

1. Navigate to **Masters → Accounting Years**
2. The display shows:
    - Year information
    - Lock status (🔒 if locked)
    - Current year indicator
    - Default year indicator

![Accounting Years](screenshots/accounting-years.png)
_Figure 17: Accounting Years Display_

#### Year Indicators

- **🔒 Lock Icon:** Year is locked for transactions
- **Current Year Badge:** Currently active accounting year
- **Default Year Badge:** Default year for new entries

#### Features

- **Search:** Filter years by year number
- **Pagination:** Navigate through historical years
- **Refresh:** Reload year data

---

### 9. PI/GNPI

**Purpose:** Configure Premium Income and Gross Net Premium Income for treaty calculations and reinsurance planning.

#### Viewing PI/GNPI Records

1. Navigate to **Masters → PI/GNPI**
2. Filter by accounting year using the dropdown
3. The table displays:
    - Line of Business
    - Product
    - Premium Income (in ₹ Crores/Lakhs)
    - GNPI Amount
    - Accounting Year

![PI GNPI](screenshots/pi-gnpi-list.png)
_Figure 18: PI/GNPI Configuration_

#### Features

- **Filter by Year:** Select accounting year from dropdown
- **Search:** Search by product or LOB
- **Currency Format:** Amounts displayed in Indian format (₹ Crores/Lakhs)
- **Pagination:** Client-side pagination for better performance

---

### 10. Products

**Purpose:** View and manage products available for reinsurance coverage.

#### Viewing Products

1. Navigate to **Masters → Products**
2. The table displays:
    - Product Code
    - Product Name
    - Short Form
    - Line of Business
    - Status

![Products](screenshots/products-list.png)
_Figure 19: Products Master Table_

#### Filtering Products

- **By Status:** All/Active/Inactive
- **By LOB:** Filter by line of business
- **Search:** Search by code or name

#### Product Details

Each product shows:

- **Code:** Unique product identifier
- **Name:** Full product name
- **Short Form:** Abbreviated name
- **LOB:** Business line (Fire, Marine, Motor, etc.)
- **Status:** Active/Inactive badge

---

### 11. RI Groups

**Purpose:** Manage Reinsurance Groups for both Proportional and Non-Proportional treaties.

#### Types of RI Groups

1. **Proportional RI Groups:** Quota Share, Surplus treaties
2. **Non-Proportional RI Groups:** Excess of Loss, Catastrophe treaties

#### Viewing RI Groups

1. Navigate to **Masters → RI Groups**
2. Use filters to narrow down:
    - **Line of Business:** Select specific LOB
    - **Type:** Proportional/Non-Proportional
    - **Status:** Active/Inactive

![RI Groups](screenshots/ri-groups-list.png)
_Figure 20: RI Groups Table with Filters_

#### Table Columns

- **Code:** RI Group code
- **Name:** Group name with type icon
    - 📊 Proportional
    - 📈 Non-Proportional
- **LOB:** Line of business
- **Type:** Badge showing P (Proportional) or NP (Non-Proportional)
- **Effective Period:** Start and end dates
- **Status:** Active/Inactive badge

#### Adding an RI Group

1. Click **+ Add RI Group** button
2. Fill in group details:
    - **Code:** Unique identifier
    - **Name:** Group name (required)
    - **Line of Business:** Select LOB (required)
    - **Type:** Proportional/Non-Proportional (required)
    - **Effective From:** Start date (required)
    - **Effective To:** End date (optional)
    - **Status:** Active/Inactive
    - **Description:** Additional notes
3. Click **Save**

![Add RI Group](screenshots/add-ri-group.png)
_Figure 21: Add RI Group Form_

#### Editing an RI Group

1. Click the **Edit** icon on the row
2. Modify the required fields
3. Click **Save**

#### Deleting an RI Group

1. Click the **Delete** icon
2. Confirm deletion
3. ⚠️ **Warning:** Cannot delete groups that are mapped to products

---

### 12. RI Coverage Group

**Purpose:** Create coverage groups that contain multiple product coverages for reinsurance mapping.

#### Viewing RI Coverage Groups

1. Navigate to **Masters → RI Coverage Group**
2. The table displays:
    - Coverage Group Code
    - Coverage Group Name
    - Line of Business
    - Actions (Edit, Delete, Mapping)

![RI Coverage Group](screenshots/ri-coverage-group-list.png)
_Figure 22: RI Coverage Groups_

#### Adding a Coverage Group

1. Click **+ Add Coverage Group** button
2. Fill in the form:
    - **Code:** Auto-generated or manual
    - **Coverage Group Name:** Descriptive name (required)
    - **Line of Business:** Select LOB (required)
3. Click **Save**

![Add Coverage Group](screenshots/add-coverage-group.png)
_Figure 23: Add Coverage Group Form_

#### Managing Product Coverage Mapping

After creating a coverage group, map product coverages to it:

1. Click the **Mapping** button on the coverage group row
2. The **Product Coverage Mapping** modal opens
3. Select products and their specific coverages to include
4. Click **Save Mapping**

![Coverage Mapping](screenshots/coverage-mapping.png)
_Figure 24: Product Coverage Mapping Modal_

---

### 13. Product RI Group Mapping

**Purpose:** Map products to RI Coverage Groups and define coverage-level mappings for treaty processing.

#### Accessing Product Mapping

1. Navigate to **Masters → Product RI Group Mapping**
2. The table shows all products:
    - Product Code
    - Product Name
    - Line of Business
    - Action button (Map)

![Product Mapping](screenshots/product-ri-mapping-list.png)
_Figure 25: Product RI Group Mapping Table_

#### Mapping Process

**Step 1: Select RI Coverage Group**

1. Click **Map** button on the product row
2. The **RI Coverage Group Mapping** modal opens
3. Select the RI Coverage Group from dropdown
4. Click **Next** or **Save**

![Select Coverage Group](screenshots/select-coverage-group.png)
_Figure 26: Select RI Coverage Group_

**Step 2: Map Individual Coverages**

1. The **Coverage Detail Mapping** modal opens
2. You'll see:
    - List of coverages in the selected RI Coverage Group
    - Checkboxes to select which product coverages to map
3. Select the coverages to include
4. Click **Save Mapping**

![Coverage Detail Mapping](screenshots/coverage-detail-mapping.png)
_Figure 27: Coverage Detail Mapping_

#### Unmapped Coverages Warning

⚠️ If there are product coverages not included in any RI group, a warning is displayed:

- "The following coverages are not mapped to any RI Coverage Group"
- List of unmapped coverages
- Recommendation to create additional coverage groups if needed

#### Viewing Mapped Groups

After mapping, you can see:

- **Selected Groups Section:** Shows which RI Coverage Groups are mapped
- **Coverage Display:** Expandable list of coverages in each group
- **Edit/Delete:** Modify or remove mappings

---

### 14. PML Configuration

**Purpose:** Configure Probable Maximum Loss (PML) percentages by product for risk assessment and treaty structuring.

#### Viewing PML Configuration

1. Navigate to **Masters → PML Configuration**
2. The table displays:
    - Product Code & Name
    - Line of Business
    - Section
    - **PML Percentage** (color-coded)
    - Financial Year
    - Effective Period

![PML Config](screenshots/pml-config-list.png)
_Figure 28: PML Configuration Table_

#### PML Percentage Color Coding

The system uses visual indicators for risk levels:

| Color    | Range     | Risk Level  |
| -------- | --------- | ----------- |
| 🟢 Green | < 60%     | Low Risk    |
| 🟠 Amber | 60% - 80% | Medium Risk |
| 🔴 Red   | ≥ 80%     | High Risk   |

#### Adding PML Configuration

1. Click **+ Add PML Config** button
2. Fill in the form:
    - **Product:** Select product (required)
    - **Line of Business:** Auto-populated from product
    - **Section:** Product section/sub-line
    - **PML Percentage:** Enter percentage (required)
    - **Financial Year:** Select year (required)
    - **Effective From:** Start date (required)
    - **Effective To:** End date (optional)
3. Click **Save**

![Add PML Config](screenshots/add-pml-config.png)
_Figure 29: Add PML Configuration Form_

#### Editing PML Configuration

1. Click the **Edit** icon on the row
2. Modify the PML percentage or dates
3. Click **Save**

⚠️ **Best Practice:** Keep historical PML records by creating new records with new effective dates rather than editing existing ones.

#### Filtering PML Configuration

- **By Product:** Filter by product code or name
- **By Financial Year:** View configurations for specific year
- **By Risk Level:** Filter by color-coded risk levels
- **Search:** Search across all fields

---

## Common Features

All master pages share these standard features:

### Search Functionality

1. **Global Search:** Type in the search box at the top
2. **Auto-filter:** Results update as you type
3. **Clear Search:** Click × to clear and show all records

### Pagination

- **Items Per Page:** Select 25, 50, 100, or 200 records per page
- **Navigation:** Use Previous/Next or page numbers
- **Page Info:** Shows "Page X of Y" and total records

### Refresh Data

- Click the **🔄 Refresh** button to reload the latest data from the server
- Useful after making changes in another session

### Sorting

- Click column headers to sort (where available)
- Click again to reverse sort order
- Sort indicator (↑↓) shows current sort column

### Status Filters

Most masters have status filtering:

- **All:** Show all records
- **Active:** Show only active records
- **Inactive:** Show only inactive records

### Expandable Rows

Some masters (Brokers, Rating Agencies, FRN) have expandable rows:

- Click **▼** to expand and view sub-records
- Click **▲** to collapse

### Action Buttons

Standard actions across all masters:

- **➕ Add:** Create new record
- **✏️ Edit:** Modify existing record
- **🗑️ Delete:** Remove record (with confirmation)
- **👁️ View:** View record in read-only mode
- **🔗 Map:** Open mapping modal (for mapping masters)

### Responsive Design

All pages adapt to screen size:

- **Desktop:** Full table/grid layout
- **Tablet:** Adjusted columns/cards
- **Mobile:** Single column, stacked layout

---

## Troubleshooting

### Common Issues and Solutions

#### Issue: "Cannot delete this record"

**Cause:** Record is referenced in other tables (foreign key constraint)

**Solution:**

1. Check where the record is used (treaties, mappings, etc.)
2. Remove those references first
3. Then delete the master record

---

#### Issue: Rating codes not loading in Reinsurer Ratings

**Cause:** Rating Agency not selected first

**Solution:**

1. Always select Rating Agency first
2. Wait for rating codes to load
3. Then select the appropriate rating code

---

#### Issue: Search not working

**Cause:** Client-side vs. server-side search confusion

**Solution:**

1. For large datasets, search works only on current page
2. Increase items per page to 200 to search more records
3. Or use filters in combination with search

---

#### Issue: Cannot add duplicate code

**Cause:** Code already exists in the system

**Solution:**

1. Check if the record already exists using search
2. Edit the existing record instead
3. Use a different unique code

---

#### Issue: Unmapped coverages warning in Product RI Group Mapping

**Cause:** Product has coverages not included in any RI Coverage Group

**Solution:**

1. Review the list of unmapped coverages
2. Create additional RI Coverage Groups if needed
3. Map the unmapped coverages to appropriate groups
4. Or confirm that certain coverages should remain unmapped (excluded from reinsurance)

---

#### Issue: PML percentage not showing color

**Cause:** Invalid percentage value entered

**Solution:**

1. Ensure PML percentage is a number between 0 and 100
2. Save the record
3. Refresh the page to see color coding

---

### Getting Help

If you encounter issues not covered in this manual:

1. **Contact System Administrator:** Your organization's admin team
2. **Technical Support:** Email support@nvest-solutions.com
3. **Training Resources:** Access video tutorials in the help section

---

## Appendix

### Keyboard Shortcuts

| Shortcut | Action               |
| -------- | -------------------- |
| Ctrl + F | Focus on search box  |
| Escape   | Close modal/dialog   |
| Enter    | Submit form          |
| Tab      | Navigate form fields |

### Best Practices

1. **Always verify data before deleting** - Deletions may impact multiple areas
2. **Use meaningful codes** - Codes should be intuitive and follow naming conventions
3. **Keep master data clean** - Deactivate instead of delete when possible
4. **Regular audits** - Review master data quarterly for accuracy
5. **Document changes** - Use remarks fields to track why changes were made

### Data Validation Rules

- **Codes:** Alphanumeric, no special characters, max 20 characters
- **Names:** Max 200 characters
- **Dates:** Must be valid dates; Effective To must be after Effective From
- **Percentages:** 0-100 range for PML
- **Status:** Always set appropriate status (Active/Inactive)

---

**End of User Manual**

_For technical documentation, refer to TECHNICAL_DOCUMENTATION.md_
_For functional specifications, refer to FUNCTIONAL_SPECIFICATION.md_
