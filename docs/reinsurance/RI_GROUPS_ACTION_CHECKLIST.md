# RI Groups & Product Mapping - Action Checklist

**Goal:** Complete documentation for RI Groups and Product RI Group Mapping features

**Estimated Time:** 30 minutes (minimum) to 4 hours (complete)

---

## 🚨 CRITICAL PATH (Do This First!)

### ☐ Screenshot #1: RI Groups List (5 min)

1. [ ] Start application: `npm run dev`
2. [ ] Login to application
3. [ ] Navigate: Reinsurance → Masters → RI Groups
4. [ ] Verify page shows:
    - [ ] Table with RI Groups
    - [ ] Mix of Proportional (blue) and Non-Proportional (purple) groups
    - [ ] Filter dropdowns (LOB, Type, Status)
    - [ ] Search bar
    - [ ]   - Add Group button
5. [ ] Open Snipping Tool (Win + Shift + S)
6. [ ] Capture full page
7. [ ] Save as: `src/modules/reinsurance/pages/Masters/screenshots/ri-groups-list.png`
8. [ ] Verify file saved and readable

---

### ☐ Screenshot #2: Add RI Group Modal (5 min)

1. [ ] On RI Groups page, click **+ Add Group**
2. [ ] Fill sample data:
    ```
    Code: MOTOR_TEST_01
    Name: Motor Test Proportional Group
    LOB: Motor (or whatever is available)
    Type: Proportional
    Status: Active
    Description: Test group for documentation
    ```
3. [ ] Verify all fields visible in modal
4. [ ] Capture modal window
5. [ ] Save as: `screenshots/add-ri-group.png`
6. [ ] Click **Cancel** (don't save)

---

### ☐ Screenshot #3: Product RI Mapping List (5 min)

1. [ ] Navigate: Reinsurance → Masters → Product RI Group Mapping
2. [ ] Verify page shows:
    - [ ] Product list in table
    - [ ] Product codes and names
    - [ ] LOB column
    - [ ] Status badges
    - [ ] **Map** buttons
    - [ ] ⚠️ Warning icons (if any products have unmapped coverages)
3. [ ] Hover over warning icon to see tooltip
4. [ ] Capture full table
5. [ ] Save as: `screenshots/product-ri-mapping-list.png`

---

### ☐ Screenshot #4: Select Coverage Group (5 min)

1. [ ] On Product RI Mapping page, click **Map** on any product
2. [ ] Modal opens: "RI Coverage Group Mapping"
3. [ ] Verify visible:
    - [ ] Product name at top
    - [ ] Coverage group dropdown
    - [ ] List of available coverage groups (if any)
    - [ ] Buttons (Next, Cancel)
4. [ ] Capture modal
5. [ ] Save as: `screenshots/select-coverage-group.png`
6. [ ] **Don't close modal yet!**

---

### ☐ Screenshot #5: Coverage Detail Mapping (5 min)

1. [ ] In the modal, select any coverage group from dropdown
2. [ ] Click **Next** or **Map Coverages**
3. [ ] Second modal opens: "Coverage Detail Mapping"
4. [ ] Verify visible:
    - [ ] Coverage group name
    - [ ] List of coverages with checkboxes
    - [ ] Some checkboxes checked
    - [ ] Warning section (if unmapped coverages exist)
    - [ ] Save button
5. [ ] Capture modal
6. [ ] Save as: `screenshots/coverage-detail-mapping.png`
7. [ ] Click **Cancel** to close

---

### ☐ Verify All Screenshots (2 min)

```bash
cd src/modules/reinsurance/pages/Masters/screenshots
ls -lh *.png | grep -E "(ri-groups|add-ri-group|product-ri|select-coverage|coverage-detail)"
```

Expected 5 files:

- [ ] ri-groups-list.png (200-300 KB)
- [ ] add-ri-group.png (150-200 KB)
- [ ] product-ri-mapping-list.png (200-300 KB)
- [ ] select-coverage-group.png (100-200 KB)
- [ ] coverage-detail-mapping.png (150-250 KB)

---

## ✅ MINIMUM VIABLE DOCUMENTATION

You can stop here if you just need working documentation!

### ☐ Generate Documentation (3 min)

```bash
cd src/modules/reinsurance/pages/Masters
npm install  # if not already done
npm run convert:all
```

### ☐ Verify Output (1 min)

- [ ] Check `output/html/USER_MANUAL.html` in browser
- [ ] Scroll to RI Groups section (Section 11)
- [ ] Scroll to Product RI Group Mapping (Section 13)
- [ ] Verify all 5 screenshots display correctly
- [ ] Check `output/pdf/USER_MANUAL.pdf`
- [ ] Verify screenshots in PDF

**✅ DONE! You now have complete user documentation.**

---

## 🔧 OPTIONAL ENHANCEMENTS

Only do these if you need comprehensive technical documentation.

### ☐ Technical Documentation - Component Deep Dive (1 hour)

**File to edit:** `TECHNICAL_DOCUMENTATION.md`

1. [ ] Open the file in VS Code
2. [ ] Find the "Component Architecture" section (around line 300)
3. [ ] Copy the template from `RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md` (Step 2.1)
4. [ ] Add RI Groups component section
5. [ ] Add Product RI Group Mapping component section
6. [ ] Save file

---

### ☐ Technical Documentation - Hook Details (1 hour)

1. [ ] In `TECHNICAL_DOCUMENTATION.md`
2. [ ] Find the "Hooks and Services" section
3. [ ] Copy the template from `RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md` (Step 2.2)
4. [ ] Add useRiGroups hook section
5. [ ] Add useProductRiGroupMapping hook section
6. [ ] Save file

---

### ☐ Technical Documentation - API Endpoints (30 min)

1. [ ] In `TECHNICAL_DOCUMENTATION.md`
2. [ ] Find the "API Integration" section
3. [ ] Copy the template from `RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md` (Step 2.3)
4. [ ] Add RI Groups endpoints
5. [ ] Add Product Mapping endpoints
6. [ ] Add request/response examples
7. [ ] Save file

---

### ☐ Create Testing Documentation (1-2 hours)

**File to create:** `RI_GROUP_TESTING_GUIDE.md`

1. [ ] Copy the template from `RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md` (Step 3.1)
2. [ ] Add unit test specifications
3. [ ] Add integration test scenarios
4. [ ] Add E2E test cases with Playwright
5. [ ] Add test data samples
6. [ ] Save file

---

### ☐ Regenerate Documentation (3 min)

After adding enhancements:

```bash
cd src/modules/reinsurance/pages/Masters
npm run convert:all
```

---

## 📊 Progress Tracker

Mark your overall completion:

- [ ] **Phase 1:** Screenshots (CRITICAL) - 30 min
- [ ] **Phase 2:** Generate docs (MINIMUM VIABLE) - 3 min
- [ ] **Phase 3:** Technical deep dive (OPTIONAL) - 2-3 hours
- [ ] **Phase 4:** Testing docs (OPTIONAL) - 1-2 hours
- [ ] **Phase 5:** Final regeneration (IF Phase 3/4 done) - 3 min

---

## 🎯 Quick Verification

Before considering the task complete, verify:

- [ ] All 5 screenshots exist in `screenshots/` folder
- [ ] Screenshots are PNG format, readable, good quality
- [ ] `USER_MANUAL.html` displays all screenshots
- [ ] `USER_MANUAL.pdf` displays all screenshots
- [ ] No broken image links in documentation
- [ ] PDF is print-ready and looks professional

---

## 🚀 What You'll Have

### After Minimum Viable (Screenshots + Generate):

✅ Complete user documentation with screenshots
✅ HTML version for web viewing
✅ PDF version for printing and distribution
✅ All RI Groups features documented
✅ All Product Mapping features documented

### After Full Completion (with Enhancements):

✅ Everything above, plus:
✅ Detailed technical documentation
✅ Component architecture documentation
✅ Hook implementation documentation
✅ API endpoint documentation with examples
✅ Complete testing guide
✅ Professional documentation package for developers

---

## ❓ Troubleshooting

### Issue: Can't see test data

**Solution:** Import sample data or create test records manually

### Issue: Modal doesn't open

**Solution:** Check browser console, verify API is running

### Issue: Screenshots too large

**Solution:** Compress with tools like TinyPNG or adjust window size before capturing

### Issue: PDF generation fails

**Solution:**

```bash
cd src/modules/reinsurance/pages/Masters
rm -rf node_modules package-lock.json
npm install
npm run convert:html
npm run convert:pdf
```

### Issue: Images not showing in PDF

**Solution:** Ensure screenshots are saved as `.png` (not `.svg`) and paths match exactly

---

## 📞 Need Help?

**For detailed instructions on any step:**
📖 See `RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md`

**For quick reference:**
📋 See `QUICK_REFERENCE_RI_GROUPS.md`

**For screenshot details:**
📸 See `SCREENSHOTS_GUIDE.md`

---

**Good luck! Start with the screenshots - they're the most important part! 🎯**

---

**Last Updated:** February 8, 2026
**Version:** 1.0
