# Reinsurance Masters - Documentation Suite

Complete documentation package for the Reinsurance Masters module including User Manual, Technical Documentation, and Functional Specification in multiple formats (Markdown, HTML, PDF).

---

## 🎯 **NEW: RI Groups & Product Mapping Guide**

**⚠️ IMPORTANT:** Working on RI Groups or Product RI Group Mapping documentation?

👉 **Start Here:** [RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md](./RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md)

Quick reference: [QUICK_REFERENCE_RI_GROUPS.md](./QUICK_REFERENCE_RI_GROUPS.md)

**Current Status:** 85% complete - **5 screenshots needed** to finalize documentation.

---

## 📚 Documentation Files

### Markdown (Source)

1. **USER_MANUAL.md** - End-user guide with step-by-step instructions
2. **TECHNICAL_DOCUMENTATION.md** - Developer and technical reference
3. **FUNCTIONAL_SPECIFICATION.md** - Business requirements and functional specs
4. **SCREENSHOTS_GUIDE.md** - Guide for capturing and adding screenshots
5. **RI_GROUP_AND_PRODUCT_MAPPING_GUIDE.md** - Complete guide for RI Groups & Product Mapping
6. **QUICK_REFERENCE_RI_GROUPS.md** - Quick reference card for RI Groups documentation

### Generated Formats

- **HTML** - Styled HTML with modern design (output/html/)
- **PDF** - Print-ready PDFs with proper formatting (output/pdf/)

---

## 🚀 Quick Start

### Option 1: View Markdown Files

Simply open the `.md` files in VS Code or any markdown viewer.

### Option 2: Generate HTML and PDF

#### Step 1: Install Dependencies

```bash
cd src/modules/reinsurance/pages/Masters
npm install
```

This will install:
- `marked` - Markdown to HTML converter
- `puppeteer` - HTML to PDF converter (includes Chromium browser)

#### Step 2: Convert to HTML

```bash
npm run convert:html
```

This generates styled HTML files in `output/html/`:
- USER_MANUAL.html
- TECHNICAL_DOCUMENTATION.html
- FUNCTIONAL_SPECIFICATION.html

#### Step 3: Convert to PDF

```bash
npm run convert:pdf
```

This generates PDF files in `output/pdf/`:
- USER_MANUAL.pdf
- TECHNICAL_DOCUMENTATION.pdf
- FUNCTIONAL_SPECIFICATION.pdf

#### Step 4: Convert Everything

```bash
npm run convert:all
```

Generates both HTML and PDF in one command.

---

## 📖 Documentation Overview

### 1. User Manual

**Audience:** Reinsurance Managers, Finance Controllers, Risk Managers, End Users

**Contents:**
- Introduction to Reinsurance Masters
- Accessing the module
- Detailed guides for each master:
  - Countries
  - Currencies
  - Reinsurers (with bank accounts and contacts)
  - Rating Agencies and Rating Codes
  - Reinsurer Ratings
  - FRN (Filing Reference Number)
  - Brokers
  - Accounting Years
  - PI/GNPI
  - Products
  - RI Groups
  - RI Coverage Groups
  - Product RI Group Mapping
  - PML Configuration
- Common features (search, pagination, filters)
- Troubleshooting guide

**Format:** Step-by-step instructions with screenshots

---

### 2. Technical Documentation

**Audience:** Developers, Technical Architects, DevOps Engineers

**Contents:**
- Architecture overview
- Directory structure
- Technology stack (React, TypeScript, TanStack Query, Zustand)
- Component architecture patterns
- State management (server state, client state, UI state)
- API integration and service layer
- Routing configuration
- Shared components library
- Custom hooks and services
- Type definitions
- Performance optimizations
- Error handling strategies
- Internationalization (i18n)
- Build and deployment
- Testing strategy
- Code standards and conventions

**Format:** Technical reference with code examples

---

### 3. Functional Specification

**Audience:** Business Analysts, Product Owners, QA Engineers, Project Managers

**Contents:**
- Document overview
- Business context and objectives
- Functional requirements for all 14 masters
- Master data entities and relationships
- Business rules (BR-01 to BR-10)
- User stories with acceptance criteria
- Data flow diagrams
- Integration points with other modules
- Security and access control (template-based permissions)
- Validation rules
- Reporting requirements
- Future enhancements roadmap

**Format:** Business requirements with diagrams

---

### 4. Screenshots Guide

**Audience:** Documentation Maintainers, Technical Writers

**Contents:**
- Three options for capturing screenshots:
  1. Automated with Playwright
  2. Manual with Snipping Tool
  3. Using existing screenshots
- Screenshot naming conventions
- Image quality guidelines
- Playwright test script for automated capture
- List of all 29 required screenshots

**Format:** Step-by-step guide with scripts

---

## 📁 Directory Structure

```
src/modules/reinsurance/pages/Masters/
│
├── README.md                          # This file
├── USER_MANUAL.md                     # User manual (source)
├── TECHNICAL_DOCUMENTATION.md         # Technical docs (source)
├── FUNCTIONAL_SPECIFICATION.md        # Functional specs (source)
├── SCREENSHOTS_GUIDE.md               # Screenshot capture guide
│
├── convert-docs.js                    # MD → HTML converter
├── convert-to-pdf.js                  # HTML → PDF converter
├── package.json                       # NPM dependencies
│
├── screenshots/                       # Screenshots directory
│   ├── masters-menu.png
│   ├── countries-list.png
│   ├── add-reinsurer.png
│   └── ... (29 total screenshots)
│
└── output/                            # Generated files
    ├── html/
    │   ├── USER_MANUAL.html
    │   ├── TECHNICAL_DOCUMENTATION.html
    │   └── FUNCTIONAL_SPECIFICATION.html
    └── pdf/
        ├── USER_MANUAL.pdf
        ├── TECHNICAL_DOCUMENTATION.pdf
        └── FUNCTIONAL_SPECIFICATION.pdf
```

---

## 🎨 HTML Features

The generated HTML files include:

- **Modern Design:** Clean, professional layout with gradient headers
- **Responsive:** Works on desktop, tablet, and mobile
- **Print-Friendly:** Optimized for printing to PDF
- **Syntax Highlighting:** Color-coded code blocks
- **Styled Tables:** Professional table formatting with alternating rows
- **Typography:** Easy-to-read fonts with proper spacing
- **Navigation:** Linked table of contents
- **Badges:** Color-coded status badges
- **Dark Mode Ready:** CSS variables for easy theming

---

## 📄 PDF Features

The generated PDFs include:

- **Professional Layout:** A4 format with proper margins
- **Headers/Footers:** Page numbers and document info
- **Print Background:** Preserves colors and styling
- **Table of Contents:** Clickable internal links
- **Page Breaks:** Smart page breaks for readability
- **High Quality:** Vector graphics and crisp text

---

## 🖼️ Adding Screenshots

See `SCREENSHOTS_GUIDE.md` for detailed instructions on:

1. **Automated Approach:** Using Playwright to capture all 29 screenshots automatically
2. **Manual Approach:** Using Windows Snipping Tool
3. **Using Existing:** Copying screenshots from your Desktop

All screenshots should be saved to the `screenshots/` directory with filenames matching the references in the USER_MANUAL.md:

```markdown
![Countries List](screenshots/countries-list.png)
```

---

## 🔧 Troubleshooting

### Issue: "marked" or "puppeteer" not found

**Solution:**
```bash
cd src/modules/reinsurance/pages/Masters
npm install
```

---

### Issue: PDF conversion fails

**Solution:**

1. Ensure HTML files exist:
   ```bash
   npm run convert:html
   ```

2. Then run PDF conversion:
   ```bash
   npm run convert:pdf
   ```

---

### Issue: Puppeteer fails to launch browser

**Solution:**

Windows:
```bash
npm install puppeteer --unsafe-perm=true
```

Linux:
```bash
sudo apt-get install -y libgbm-dev
npm install puppeteer
```

---

### Issue: Images not showing in PDF

**Solution:**

Images are referenced as relative paths. Ensure:
1. Screenshots exist in `screenshots/` directory
2. Filenames match the references in markdown
3. Run HTML conversion first, then PDF

---

## 📋 Checklist

Before distributing documentation:

- [ ] All markdown files are up to date
- [ ] All 29 screenshots are captured and added
- [ ] HTML conversion runs successfully
- [ ] PDF conversion runs successfully
- [ ] PDFs are reviewed for formatting issues
- [ ] Links work in HTML version
- [ ] Images display correctly in all formats
- [ ] Version numbers are updated
- [ ] Date stamps are current
- [ ] No sensitive data in screenshots

---

## 🔄 Updating Documentation

When the UI or functionality changes:

1. **Update Markdown:**
   - Edit the relevant `.md` file
   - Update screenshots if UI changed

2. **Regenerate HTML/PDF:**
   ```bash
   npm run convert:all
   ```

3. **Review Changes:**
   - Open HTML files in browser
   - Check PDFs for formatting
   - Verify all links and images work

4. **Commit to Git:**
   ```bash
   git add .
   git commit -m "docs: update reinsurance masters documentation"
   ```

---

## 🚢 Distribution

### For End Users
- Share `USER_MANUAL.pdf` or `USER_MANUAL.html`
- Include `screenshots/` folder if sharing HTML

### For Developers
- Share `TECHNICAL_DOCUMENTATION.pdf` or `TECHNICAL_DOCUMENTATION.html`
- Include source code reference

### For Stakeholders
- Share `FUNCTIONAL_SPECIFICATION.pdf` or `FUNCTIONAL_SPECIFICATION.html`

### Complete Package
- Zip the entire `output/` directory with all HTML and PDF files
- Include screenshots for HTML version

---

## 📦 Package for Distribution

```bash
# Create distribution package
cd src/modules/reinsurance/pages/Masters
zip -r reinsurance-masters-docs.zip output/ screenshots/ *.md
```

---

## 🛠️ Alternative Tools

If you prefer different tools for PDF generation:

### wkhtmltopdf (Lightweight)
```bash
# Install wkhtmltopdf from https://wkhtmltopdf.org/
wkhtmltopdf output/html/USER_MANUAL.html output/pdf/USER_MANUAL.pdf
```

### Pandoc (Universal Converter)
```bash
# Install Pandoc from https://pandoc.org/
pandoc USER_MANUAL.md -o output/pdf/USER_MANUAL.pdf --pdf-engine=wkhtmltopdf
```

### Prince (Professional)
```bash
# Install Prince from https://www.princexml.com/
prince output/html/USER_MANUAL.html -o output/pdf/USER_MANUAL.pdf
```

---

## 📞 Support

For questions or issues with documentation:

- **Technical Issues:** Contact dev team or open GitHub issue
- **Content Updates:** Contact documentation maintainer
- **Screenshots:** Refer to `SCREENSHOTS_GUIDE.md`

---

## 📝 License

This documentation is part of the Insurance Core Application and is proprietary to Nvest Solutions.

**Copyright © 2026 Nvest Solutions. All rights reserved.**

---

## 📚 Additional Resources

- **Project Wiki:** [Link to project wiki]
- **API Documentation:** [Link to API docs]
- **Training Videos:** [Link to training resources]
- **Support Portal:** support@nvest-solutions.com

---

**Last Updated:** February 3, 2026
**Version:** 1.0
**Maintained By:** Nvest Solutions Documentation Team
