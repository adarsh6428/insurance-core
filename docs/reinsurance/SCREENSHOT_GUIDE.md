# Screenshot Capture Guide

## Overview

This guide explains how to capture screenshots for the Reinsurance Masters User Manual.

## Current Status

✅ **PDF Generated**: `output/pdf/USER_MANUAL.pdf` (402 KB)

✅ **Screenshots Captured**: 1 of 29

- ✅ `masters-menu.png` (22 KB) - Masters menu navigation

⏳ **Screenshots Pending**: 28 remaining

## Quick Start

### Option 1: Automated Capture (Recommended)

**Prerequisites:**

- Application running on `http://localhost:5173`
- Node.js and npm installed
- Logged into the application

**Steps:**

1. **Install Dependencies** (one-time):

    ```bash
    cd src/modules/reinsurance/pages/Masters
    npm install
    ```

2. **Start Your Application**:

    ```bash
    # In your project root
    npm run dev
    ```

3. **Run Screenshot Automation**:

    **Windows:**

    ```bash
    cd src/modules/reinsurance/pages/Masters
    capture-screenshots.bat
    ```

    **Linux/Mac:**

    ```bash
    cd src/modules/reinsurance/pages/Masters
    chmod +x capture-screenshots.sh
    ./capture-screenshots.sh
    ```

    **Or directly:**

    ```bash
    node capture-screenshots.js
    ```

4. **Follow Prompts**:
    - The browser will open automatically
    - Log in if not already logged in
    - Script will navigate and capture each page
    - Screenshots saved to `screenshots/` directory

5. **Regenerate PDF**:
    ```bash
    npm run convert:all
    ```

### Option 2: Manual Capture

If automation doesn't work or you prefer manual capture:

1. **Navigate to Each Page**:
    - Open the application
    - Navigate to Reinsurance → Masters
    - Open each master page listed below

2. **Capture Screenshots**:
    - **Windows**: `Win + Shift + S` (Snipping Tool)
    - **Mac**: `Cmd + Shift + 4`
    - **Linux**: `PrtScn` or Screenshot tool

3. **Save with Correct Filename**:
    - Save to: `src/modules/reinsurance/pages/Masters/screenshots/`
    - Use exact filenames from the list below

4. **Recommended Settings**:
    - Format: PNG
    - Resolution: 1920x1080 or higher
    - Include: Full page or main content area

---

## Required Screenshots

### Business Environment Masters

| #   | Filename                      | Description             | Navigate To                 |
| --- | ----------------------------- | ----------------------- | --------------------------- |
| ✅  | `masters-menu.png`            | Masters menu navigation | Reinsurance → Masters       |
| ⏳  | `countries-list.png`          | Countries master page   | Masters → Countries         |
| ⏳  | `currencies-list.png`         | Currencies grid view    | Masters → Currencies        |
| ⏳  | `add-currency.png`            | Add currency modal      | Click "Add Currency"        |
| ⏳  | `reinsurers-list.png`         | Reinsurers table        | Masters → Reinsurers        |
| ⏳  | `add-reinsurer.png`           | Add reinsurer form      | Click "Add Reinsurer"       |
| ⏳  | `reinsurer-bank-accounts.png` | Bank accounts tab       | View → Bank Accounts tab    |
| ⏳  | `rating-agencies-list.png`    | Rating agencies table   | Masters → Rating Agencies   |
| ⏳  | `add-rating-agency.png`       | Add agency modal        | Click "Add Agency"          |
| ⏳  | `rating-codes.png`            | Expanded rating codes   | Expand agency row           |
| ⏳  | `reinsurer-ratings-list.png`  | Ratings history         | Masters → Reinsurer Ratings |
| ⏳  | `add-reinsurer-rating.png`    | Add rating form         | Click "Add Rating"          |
| ⏳  | `frn-list.png`                | FRN master table        | Masters → FRN               |
| ⏳  | `brokers-list.png`            | Brokers table           | Masters → Brokers           |
| ⏳  | `add-broker.png`              | Add broker form         | Click "Add Broker"          |
| ⏳  | `broker-bank-accounts.png`    | Broker bank accounts    | Expand broker row           |

### Configuration Masters

| #   | Filename                      | Description           | Navigate To                  |
| --- | ----------------------------- | --------------------- | ---------------------------- |
| ⏳  | `accounting-years.png`        | Accounting years      | Masters → Accounting Years   |
| ⏳  | `pi-gnpi-list.png`            | PI/GNPI configuration | Masters → PI/GNPI            |
| ⏳  | `products-list.png`           | Products master       | Masters → Products           |
| ⏳  | `ri-groups-list.png`          | RI Groups table       | Masters → RI Groups          |
| ⏳  | `add-ri-group.png`            | Add RI group form     | Click "Add RI Group"         |
| ⏳  | `ri-coverage-group-list.png`  | Coverage groups       | Masters → RI Coverage Group  |
| ⏳  | `add-coverage-group.png`      | Add coverage group    | Click "Add Coverage Group"   |
| ⏳  | `coverage-mapping.png`        | Coverage mapping      | Click "Mapping" button       |
| ⏳  | `product-ri-mapping-list.png` | Product mapping       | Masters → Product RI Mapping |
| ⏳  | `select-coverage-group.png`   | Select coverage group | Click "Map" button           |
| ⏳  | `coverage-detail-mapping.png` | Detail mapping        | Click "Map" → "Next"         |
| ⏳  | `pml-config-list.png`         | PML configuration     | Masters → PML Config         |
| ⏳  | `add-pml-config.png`          | Add PML config        | Click "Add PML Config"       |

---

## Screenshot Best Practices

### Composition

- **Include full context**: Show page header, breadcrumbs, navigation
- **Center the content**: Main content should be centered
- **Remove clutter**: Close unnecessary browser tabs/toolbars
- **Use consistent zoom**: 100% browser zoom recommended

### For List/Table Pages

- Show at least 3-5 rows of data
- Include pagination controls at bottom
- Show search/filter controls at top
- Include any action buttons

### For Modal/Form Pages

- Show complete form with all fields
- Include modal header and footer
- Show validation hints if available
- Capture in "Add" mode (empty form) unless specified

### Quality

- **Resolution**: Minimum 1920x1080
- **Format**: PNG (lossless)
- **File size**: Typically 20-200 KB per screenshot
- **No compression**: Use maximum quality PNG

---

## Automation Script Configuration

Edit `capture-screenshots.js` if needed:

```javascript
const CONFIG = {
    baseUrl: 'http://localhost:5173', // Change if using different port
    viewport: { width: 1920, height: 1080 },
    delay: 2000, // Increase if pages load slowly

    credentials: {
        username: '', // Add for auto-login
        password: '',
    },
}
```

### Customizing Selectors

If automation can't find buttons/elements, update selectors:

```javascript
{
  name: 'add-currency.png',
  clickSelector: 'button:has-text("Add Currency")', // Change this
  waitForSelector: '[role="dialog"]' // Or this
}
```

Common selectors:

- `button:has-text("Add")` - Button with text "Add"
- `[aria-label="Edit"]` - Element with aria-label
- `.class-name` - Element with CSS class
- `#id-name` - Element with ID

---

## Troubleshooting

### Automation Script Issues

**Issue**: Script can't find elements

- **Solution**: Update selectors in `capture-screenshots.js`
- Check element inspect in browser DevTools

**Issue**: Pages load too slowly

- **Solution**: Increase `CONFIG.delay` to 3000 or 5000

**Issue**: Login required

- **Solution**: Add credentials to `CONFIG.credentials` or login manually before running

### Manual Capture Issues

**Issue**: Screenshot shows scroll bars

- **Solution**: Use browser zoom out (Ctrl+- / Cmd+-) to fit content

**Issue**: Modal is cut off

- **Solution**: Scroll to center the modal before capturing

**Issue**: Wrong image format

- **Solution**: Ensure saving as PNG, not JPG/WebP/SVG

---

## After Capturing Screenshots

### 1. Verify Screenshots

```bash
cd src/modules/reinsurance/pages/Masters/screenshots
ls -lh *.png
```

All PNG files should be > 10 KB (real screenshots, not placeholders)

### 2. Regenerate Documentation

```bash
cd src/modules/reinsurance/pages/Masters
npm run convert:all
```

This will:

1. Convert Markdown → HTML (with screenshots)
2. Convert HTML → PDF (with embedded images)

### 3. Review PDF

Open: `output/pdf/USER_MANUAL.pdf`

Check:

- All screenshots appear correctly
- Images are clear and readable
- No broken image links
- Proper formatting

### 4. Distribute

Share the PDF:

- Email to stakeholders
- Upload to documentation portal
- Include in release package

---

## Files Created

```
src/modules/reinsurance/pages/Masters/
├── screenshots/                    # Screenshot images
│   ├── masters-menu.png           # ✅ Captured
│   ├── countries-list.png         # ⏳ Pending
│   └── ... (28 more)
├── capture-screenshots.js         # Automation script
├── capture-screenshots.bat        # Windows launcher
├── capture-screenshots.sh         # Linux/Mac launcher
├── create-placeholder-images.cjs  # Placeholder generator
├── USER_MANUAL.md                 # Source documentation
├── output/
│   ├── html/
│   │   └── USER_MANUAL.html      # HTML version
│   └── pdf/
│       └── USER_MANUAL.pdf       # Final PDF (402 KB)
└── SCREENSHOT_GUIDE.md            # This file
```

---

## Quick Commands Reference

```bash
# Install dependencies (one-time)
npm install

# Capture screenshots automatically
node capture-screenshots.js

# Capture screenshots (Windows)
capture-screenshots.bat

# Generate HTML from Markdown
npm run convert:html

# Generate PDF from HTML
npm run convert:pdf

# Do both (HTML + PDF)
npm run convert:all

# Check screenshot files
ls -lh screenshots/*.png
```

---

## Support

If you encounter issues:

1. **Check prerequisites**: Node.js, npm, application running
2. **Review error messages**: Look for specific errors in console
3. **Try manual capture**: Fallback to manual screenshots
4. **Update selectors**: Modify `capture-screenshots.js` if UI changed
5. **Check file permissions**: Ensure write access to screenshots directory

---

**Last Updated**: February 5, 2026
**Status**: 1 of 29 screenshots captured
**Next**: Capture remaining 28 screenshots using automation or manually
