# RI Groups & Product Mapping - Quick Reference Card

**🎯 Current Status:** 85% Complete | **⚠️ Priority:** Screenshots Needed

---

## ⚡ What You Need to Do Now

### 1️⃣ Capture 5 Screenshots (30 min) - CRITICAL

```
✅ Application running at http://localhost:3000
✅ Navigate to Reinsurance → Masters

Screenshots Needed:
📸 ri-groups-list.png         → RI Groups table page
📸 add-ri-group.png           → Add Group modal (click + Add Group)
📸 product-ri-mapping-list.png → Product mapping page
📸 select-coverage-group.png  → Coverage group modal (click Map on product)
📸 coverage-detail-mapping.png → Coverage detail modal (click Next)

Save to: src/modules/reinsurance/pages/Masters/screenshots/
```

### 2️⃣ Enhance Technical Docs (2 hours) - Optional

```
📝 Add component deep dive sections
📝 Add hook implementation details
📝 Add API documentation with examples
📝 Add code usage examples
```

### 3️⃣ Generate Final Documentation (10 min)

```bash
cd src/modules/reinsurance/pages/Masters
npm install
npm run convert:all
```

---

## 📂 What's Already Done ✅

| Component                   | Status |
| --------------------------- | ------ |
| ✅ Code Implementation      | 100%   |
| ✅ User Manual              | 100%   |
| ✅ Functional Specification | 100%   |
| ✅ Data Flow Diagrams       | 100%   |
| 🟡 Technical Documentation  | 60%    |
| ❌ Screenshots              | 0%     |
| ❌ Testing Documentation    | 0%     |

---

## 🎯 Key Features Documented

### RI Groups

- ✅ Proportional & Non-Proportional types
- ✅ LOB/Type/Status filtering
- ✅ Visual differentiation (icons, badges)
- ✅ CRUD operations
- ✅ Search with debouncing

### Product RI Group Mapping

- ✅ Two-step mapping process
- ✅ Unmapped coverage warnings
- ✅ Coverage group selection
- ✅ Individual coverage mapping
- ✅ Auto-detection of unmapped coverages

---

## 📖 Documentation Files

```
Masters/
├── USER_MANUAL.md
│   ├── Section 11: RI Groups (lines 539-599)
│   └── Section 13: Product RI Group Mapping (lines 643-697)
│
├── FUNCTIONAL_SPECIFICATION.md
│   ├── US-04: Configure Product RI Group Mapping
│   ├── US-06: Filter RI Groups by Type and LOB
│   └── DFD-02: Product RI Group Mapping Flow
│
├── TECHNICAL_DOCUMENTATION.md
│   ├── Directory structure (partial)
│   ├── Routing configuration
│   └── Type definitions reference
│
└── RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md ← Complete guide
```

---

## 🚀 Quick Start

**Option 1: Just Screenshots (Minimum Viable)**

1. Capture 5 screenshots (30 min)
2. Run `npm run convert:all`
3. ✅ Documentation complete!

**Option 2: Complete Documentation (Recommended)**

1. Capture 5 screenshots (30 min)
2. Add technical deep dives (2 hours)
3. Add testing documentation (1 hour)
4. Run `npm run convert:all`
5. ✅ Professional documentation package!

---

## 🎬 Screenshot Capture Cheatsheet

### 1. RI Groups List

**Path:** Reinsurance → Masters → RI Groups
**Show:** Table with mix of PROP/NONPROP, filters, icons, badges
**Size:** Full page

### 2. Add RI Group Modal

**Action:** Click "+ Add Group"
**Fill:** Sample data (Code, Name, LOB, Type)
**Show:** Form fields, dropdowns, buttons
**Size:** Modal dialog

### 3. Product Mapping List

**Path:** Reinsurance → Masters → Product RI Group Mapping
**Show:** Product list, Map buttons, ⚠️ warning icons
**Size:** Full table

### 4. Select Coverage Group

**Action:** Click "Map" on any product
**Show:** Coverage group dropdown, available groups
**Size:** Modal dialog

### 5. Coverage Detail Mapping

**Action:** Select group, click "Next"
**Show:** Coverage checkboxes, some selected, Save button
**Size:** Modal dialog

---

## 📁 File Locations

### Components

```
RiGroup/
├── RiGroups.tsx
├── Components/
│   ├── RiGroupEditModal.tsx
│   ├── RiGroupViewModal.tsx
│   └── RiGroupDeleteModal.tsx
└── hooks/
    └── useRiGroups.ts

ProductRiGroupMapping/
├── ProductRiGroupMapping.tsx
├── Components/
│   ├── RiCoverageGroupMappingModal.tsx
│   └── CoverageDetailMappingModal.tsx
└── hooks/
    └── useProductRiGroupMapping.ts
```

---

## ⚠️ Common Issues

### Issue: Screenshots show empty data

**Solution:** Ensure test data exists in database before capturing

### Issue: Modal doesn't open

**Solution:** Check console for API errors, verify API is running

### Issue: PDF generation fails

**Solution:**

```bash
cd src/modules/reinsurance/pages/Masters
rm -rf node_modules
npm install
npm run convert:html
npm run convert:pdf
```

---

## 📞 Need Help?

1. **Detailed Instructions:** See `RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md`
2. **Screenshot Guide:** See `SCREENSHOTS_GUIDE.md`
3. **General Documentation:** See `README.md`

---

**Last Updated:** February 8, 2026
**Version:** 1.0
