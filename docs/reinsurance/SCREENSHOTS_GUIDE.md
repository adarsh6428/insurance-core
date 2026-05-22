# Screenshots Guide - Reinsurance Masters

This guide explains how to capture and add screenshots to the User Manual.

---

## Option 1: Automated Screenshots with Playwright (Recommended)

### Setup Playwright

1. **Install Playwright:**

```bash
npm install -D @playwright/test
npx playwright install
```

2. **Create Playwright Config:**
   Create `playwright.config.ts` in the project root:

```typescript
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
    testDir: './tests/screenshots',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'html',
    use: {
        baseURL: 'http://localhost:5173', // Your dev server
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
    ],
    webServer: {
        command: 'npm run dev',
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env.CI,
    },
})
```

3. **Create Screenshot Script:**
   Create `tests/screenshots/reinsurance-masters.spec.ts`:

```typescript
import { test, expect } from '@playwright/test'

test.describe('Reinsurance Masters Screenshots', () => {
    test.beforeEach(async ({ page }) => {
        // Login to the application
        await page.goto('/login')
        await page.fill('input[name="username"]', 'your-username')
        await page.fill('input[name="password"]', 'your-password')
        await page.click('button[type="submit"]')
        await page.waitForURL('/dashboard')
    })

    test('01 - Masters Menu', async ({ page }) => {
        await page.goto('/reinsurance/masters/countries')

        // Wait for menu to be visible
        await page.waitForSelector('text=Masters - Business')

        // Take screenshot
        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/masters-menu.png',
            fullPage: false,
        })
    })

    test('02 - Countries List', async ({ page }) => {
        await page.goto('/reinsurance/masters/countries')
        await page.waitForSelector('.countries-grid')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/countries-list.png',
            fullPage: true,
        })
    })

    test('03 - Currencies List', async ({ page }) => {
        await page.goto('/reinsurance/masters/currencies')
        await page.waitForSelector('.currencies-grid')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/currencies-list.png',
        })
    })

    test('04 - Add Currency Dialog', async ({ page }) => {
        await page.goto('/reinsurance/masters/currencies')
        await page.click('button:has-text("Add Currency")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/add-currency.png',
        })
    })

    test('05 - Reinsurers List', async ({ page }) => {
        await page.goto('/reinsurance/masters/reinsurers')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/reinsurers-list.png',
            fullPage: true,
        })
    })

    test('06 - Add Reinsurer Form', async ({ page }) => {
        await page.goto('/reinsurance/masters/reinsurers')
        await page.click('button:has-text("Add Reinsurer")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/add-reinsurer.png',
            fullPage: true,
        })
    })

    test('07 - Reinsurer Bank Accounts', async ({ page }) => {
        await page.goto('/reinsurance/masters/reinsurers')

        // Click on first reinsurer to view details
        await page.click('table tbody tr:first-child button:has-text("View")')
        await page.waitForSelector('role=dialog')

        // Navigate to Bank Accounts tab
        await page.click('button:has-text("Bank Accounts")')
        await page.waitForTimeout(500)

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/reinsurer-bank-accounts.png',
        })
    })

    test('08 - Rating Agencies', async ({ page }) => {
        await page.goto('/reinsurance/masters/rating-agencies')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/rating-agencies-list.png',
        })
    })

    test('09 - Add Rating Agency', async ({ page }) => {
        await page.goto('/reinsurance/masters/rating-agencies')
        await page.click('button:has-text("Add Agency")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/add-rating-agency.png',
        })
    })

    test('10 - Rating Codes', async ({ page }) => {
        await page.goto('/reinsurance/masters/rating-agencies')

        // Expand first agency to show rating codes
        await page.click(
            'table tbody tr:first-child button[aria-label="Expand"]'
        )
        await page.waitForTimeout(500)

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/rating-codes.png',
        })
    })

    test('11 - Reinsurer Ratings List', async ({ page }) => {
        await page.goto('/reinsurance/masters/reinsurer-ratings')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/reinsurer-ratings-list.png',
        })
    })

    test('12 - Add Reinsurer Rating', async ({ page }) => {
        await page.goto('/reinsurance/masters/reinsurer-ratings')
        await page.click('button:has-text("Add Rating")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/add-reinsurer-rating.png',
        })
    })

    test('13 - FRN List', async ({ page }) => {
        await page.goto('/reinsurance/masters/frn')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/frn-list.png',
        })
    })

    test('14 - Brokers List', async ({ page }) => {
        await page.goto('/reinsurance/masters/brokers')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/brokers-list.png',
        })
    })

    test('15 - Add Broker', async ({ page }) => {
        await page.goto('/reinsurance/masters/brokers')
        await page.click('button:has-text("Add Broker")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/add-broker.png',
        })
    })

    test('16 - Broker Bank Accounts', async ({ page }) => {
        await page.goto('/reinsurance/masters/brokers')

        // Expand first broker
        await page.click(
            'table tbody tr:first-child button[aria-label="Expand"]'
        )
        await page.waitForTimeout(500)

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/broker-bank-accounts.png',
        })
    })

    test('17 - Accounting Years', async ({ page }) => {
        await page.goto('/reinsurance/masters/accounting-year')
        await page.waitForSelector('.accounting-years-grid')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/accounting-years.png',
        })
    })

    test('18 - PI GNPI', async ({ page }) => {
        await page.goto('/reinsurance/masters/pi-gnpi')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/pi-gnpi-list.png',
        })
    })

    test('19 - Products', async ({ page }) => {
        await page.goto('/reinsurance/masters/products')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/products-list.png',
        })
    })

    test('20 - RI Groups', async ({ page }) => {
        await page.goto('/reinsurance/masters/ri-groups')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/ri-groups-list.png',
        })
    })

    test('21 - Add RI Group', async ({ page }) => {
        await page.goto('/reinsurance/masters/ri-groups')
        await page.click('button:has-text("Add RI Group")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/add-ri-group.png',
        })
    })

    test('22 - RI Coverage Group', async ({ page }) => {
        await page.goto('/reinsurance/masters/ri-coverage-group')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/ri-coverage-group-list.png',
        })
    })

    test('23 - Add Coverage Group', async ({ page }) => {
        await page.goto('/reinsurance/masters/ri-coverage-group')
        await page.click('button:has-text("Add Coverage Group")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/add-coverage-group.png',
        })
    })

    test('24 - Coverage Mapping', async ({ page }) => {
        await page.goto('/reinsurance/masters/ri-coverage-group')

        // Click mapping button on first row
        await page.click(
            'table tbody tr:first-child button:has-text("Mapping")'
        )
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/coverage-mapping.png',
        })
    })

    test('25 - Product RI Mapping', async ({ page }) => {
        await page.goto('/reinsurance/masters/product-ri-group-mapping')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/product-ri-mapping-list.png',
        })
    })

    test('26 - Select Coverage Group', async ({ page }) => {
        await page.goto('/reinsurance/masters/product-ri-group-mapping')

        // Click Map button on first product
        await page.click('table tbody tr:first-child button:has-text("Map")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/select-coverage-group.png',
        })
    })

    test('27 - Coverage Detail Mapping', async ({ page }) => {
        await page.goto('/reinsurance/masters/product-ri-group-mapping')

        // Click Map and proceed to coverage detail
        await page.click('table tbody tr:first-child button:has-text("Map")')
        await page.waitForSelector('role=dialog')

        // Select a coverage group
        await page.selectOption('select[name="riCoverageGroup"]', { index: 0 })
        await page.click('button:has-text("Next")')
        await page.waitForTimeout(500)

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/coverage-detail-mapping.png',
        })
    })

    test('28 - PML Configuration', async ({ page }) => {
        await page.goto('/reinsurance/masters/pml-config')
        await page.waitForSelector('table')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/pml-config-list.png',
        })
    })

    test('29 - Add PML Config', async ({ page }) => {
        await page.goto('/reinsurance/masters/pml-config')
        await page.click('button:has-text("Add PML Config")')
        await page.waitForSelector('role=dialog')

        await page.screenshot({
            path: 'src/modules/reinsurance/pages/Masters/screenshots/add-pml-config.png',
        })
    })
})
```

4. **Run Screenshot Tests:**

```bash
# Make sure dev server is running
npm run dev

# In a new terminal, run Playwright tests
npx playwright test tests/screenshots/reinsurance-masters.spec.ts
```

5. **Screenshots will be saved to:**
   `src/modules/reinsurance/pages/Masters/screenshots/`

---

## Option 2: Manual Screenshots

### Using Windows Snipping Tool

1. **Launch the Application:**
    - Run `npm run dev`
    - Navigate to each master page

2. **Capture Screenshots:**
    - Press `Win + Shift + S` to open Snipping Tool
    - Select the area to capture
    - Save to: `src/modules/reinsurance/pages/Masters/screenshots/`

3. **Screenshot Naming Convention:**
    - Use descriptive names matching the manual references
    - Examples:
        - `masters-menu.png`
        - `countries-list.png`
        - `add-reinsurer.png`
        - `reinsurer-bank-accounts.png`

### Required Screenshots (30 Total)

#### Navigation & Overview

1. `masters-menu.png` - Masters menu structure

#### Countries

2. `countries-list.png` - Countries master list

#### Currencies

3. `currencies-list.png` - Currencies grid
4. `add-currency.png` - Add currency modal

#### Reinsurers

5. `reinsurers-list.png` - Reinsurers table
6. `add-reinsurer.png` - Add reinsurer form
7. `reinsurer-bank-accounts.png` - Bank accounts tab

#### Rating Agencies

8. `rating-agencies-list.png` - Rating agencies table
9. `add-rating-agency.png` - Add agency modal
10. `rating-codes.png` - Expanded rating codes

#### Reinsurer Ratings

11. `reinsurer-ratings-list.png` - Ratings history table
12. `add-reinsurer-rating.png` - Add rating modal

#### FRN

13. `frn-list.png` - FRN master table

#### Brokers

14. `brokers-list.png` - Brokers table
15. `add-broker.png` - Add broker modal
16. `broker-bank-accounts.png` - Expanded bank accounts

#### Accounting Years

17. `accounting-years.png` - Accounting years display

#### PI/GNPI

18. `pi-gnpi-list.png` - PI/GNPI configuration table

#### Products

19. `products-list.png` - Products master table

#### RI Groups

20. `ri-groups-list.png` - RI groups table with filters
21. `add-ri-group.png` - Add RI group modal

#### RI Coverage Group

22. `ri-coverage-group-list.png` - Coverage groups table
23. `add-coverage-group.png` - Add coverage group modal
24. `coverage-mapping.png` - Product coverage mapping modal

#### Product RI Group Mapping

25. `product-ri-mapping-list.png` - Product mapping table
26. `select-coverage-group.png` - Select RI coverage group modal
27. `coverage-detail-mapping.png` - Coverage detail mapping modal

#### PML Configuration

28. `pml-config-list.png` - PML configuration table
29. `add-pml-config.png` - Add PML config modal

---

## Option 3: Use Existing Screenshots

If you already have screenshots in `C:\Users\ASUS\Desktop\`, you can copy them:

```bash
# Create screenshots directory
mkdir -p src/modules/reinsurance/pages/Masters/screenshots

# Copy screenshots (adjust paths as needed)
cp "C:\Users\ASUS\Desktop\Screenshot 2026-02-03 203423.png" src/modules/reinsurance/pages/Masters/screenshots/masters-menu.png
```

---

## Screenshot Guidelines

### Image Quality

- **Resolution:** Minimum 1920x1080 for desktop views
- **Format:** PNG (lossless, better for UI screenshots)
- **File Size:** Optimize images (use tools like TinyPNG if > 500KB)

### Composition

- **Crop tightly:** Remove unnecessary browser chrome or OS elements
- **Highlight key areas:** Use annotations (arrows, boxes) sparingly
- **Consistent theme:** All screenshots should use the same theme (light/dark)
- **Hide sensitive data:** Blur or mask any real company data

### Consistency

- **Same zoom level:** Use 100% browser zoom
- **Same viewport:** Use 1920x1080 window size
- **Same state:** Ensure consistent UI state (e.g., same sample data)

---

## Updating the User Manual

Once screenshots are captured, they'll automatically appear in the USER_MANUAL.md document at the references:

```markdown
![Countries List](screenshots/countries-list.png)
_Figure 2: Countries Master List_
```

No changes needed to the markdown - just ensure screenshot filenames match!

---

## Additional Tools

### Screenshot Annotation Tools

- **Windows:** Paint 3D, Snagit
- **Online:** Photopea, Pixlr
- **VS Code Extension:** Polacode (for code snippets)

### Image Optimization

- **TinyPNG:** https://tinypng.com/
- **ImageOptim:** https://imageoptim.com/
- **CLI:** `npm install -g imagemin-cli`

---

## Checklist

- [ ] Create `screenshots` directory
- [ ] Set up Playwright (if using automated approach)
- [ ] Capture all 29 required screenshots
- [ ] Rename files to match manual references
- [ ] Optimize image sizes
- [ ] Verify screenshots display correctly in USER_MANUAL.md
- [ ] Update screenshots when UI changes
- [ ] Add annotations if needed
- [ ] Version control screenshots with git

---

**Good luck with your documentation! 📸**
