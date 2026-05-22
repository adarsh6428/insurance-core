# Reinsurance Help & Documentation

Comprehensive help and documentation system for Reinsurance Masters module.

## 📁 Structure

```
src/modules/reinsurance/pages/Help/
├── components/
│   ├── Accordion.tsx              # Collapsible section component
│   ├── CodeBlock.tsx              # Syntax-highlighted code display
│   ├── DocumentationNav.tsx       # Side navigation component
│   ├── InfoBox.tsx                # Tips, warnings, notes component
│   └── index.ts
├── hooks/
│   └── useDocumentation.ts        # Documentation state management hook
├── types/
│   └── documentation.types.ts     # TypeScript type definitions
├── ApplicationGuide.tsx           # Overview and getting started
├── FunctionalGuide.tsx            # Feature-by-feature guides (7 Masters)
├── Documentation.tsx              # Technical & business documentation
├── ApiReference.tsx               # Complete API documentation
├── index.ts                       # Exports
└── README.md                      # This file
```

## 📄 Pages

### 1. **Application Guide** (`/reinsurance/help/guide`)
**Purpose:** Overview and getting started with Reinsurance Masters

**Sections:**
- Module Overview
  - Purpose and business objectives
  - Master data categories (Business Environment, Configuration)
- Key Concepts
  - Reinsurance overview
  - Proportional vs Non-Proportional reinsurance
  - Understanding cessions
- Getting Started
  - 7-step setup checklist
  - Configuration order
- Common Workflows
  - Onboarding a new reinsurer
  - Product coverage configuration
  - Regulatory compliance setup
- Glossary of Terms
  - 12 key reinsurance terms with definitions

**Target Audience:** All users (Business, Finance, Risk, Admin)

---

### 2. **Functional Guide** (`/reinsurance/help/functional`)
**Purpose:** Detailed step-by-step instructions for each Master

**Sections:**
1. **Countries Master**
   - Viewing countries
   - Features (search, pagination, refresh)
   - Read-only note

2. **Currencies Master**
   - Adding a new currency
   - Editing a currency
   - Deleting a currency
   - Deletion constraints

3. **Reinsurers Master**
   - Reinsurer types (IR, FRB, IIO, CBR, LLO, NLO)
   - Adding a new reinsurer
   - Managing bank accounts
   - Managing contacts
   - Filtering reinsurers

4. **Rating Agencies Master**
   - Adding a rating agency
   - Managing rating codes
   - Common rating scales (S&P, Moody's)
   - IRDAI recognition

5. **Reinsurer Ratings Master**
   - Adding a rating record
   - Cascading dropdowns
   - Viewing rating history
   - Filtering ratings

6. **FRN (Filing Reference Number) Master**
   - Adding an FRN
   - Managing filing details
   - Regulatory compliance

7. **Brokers Master**
   - Adding a new broker
   - Managing broker bank accounts
   - Managing broker contacts
   - Filtering brokers

**Target Audience:** End users, Reinsurance Managers, Finance Controllers

---

### 3. **Documentation** (`/reinsurance/help/docs`)
**Purpose:** Technical and business documentation reference

**Sections:**
- Architecture Overview
  - Component-Service-Hook pattern
  - Technology stack (React 18, TypeScript, TanStack Query, Zustand, etc.)
- API Endpoints
  - Base URL configuration
  - Master data endpoints (Countries, Currencies, Reinsurers, etc.)
  - Request/response examples
- Data Model
  - Entity relationships diagram
  - Type definitions (IReinsurer, IBankAccount, IContact, etc.)
- Business Rules
  - BR-01: Currency deletion constraint
  - BR-02: Rating code cascading
  - BR-03: Unique codes
  - BR-04: IRDAI recognition for security deposit
  - BR-05: Primary contact enforcement
- Security & Access Control
  - Template-based access control
  - Permission constants
  - Usage patterns (Route, Component, Hook)
- Integration Points
  - Authentication module
  - Product Master module
  - Treaty Management module
  - Settlement module
  - Reporting module
- Performance Optimization
  - Code splitting
  - Memoization
  - Query optimization
  - Debouncing
- Code Patterns
  - Custom hook pattern
  - Service layer pattern
  - Component pattern

**Target Audience:** Developers, Technical Architects, System Administrators

---

### 4. **API Reference** (`/reinsurance/help/api`)
**Purpose:** Complete API documentation with all endpoints

**Sections:**
- Authentication
  - Bearer token authentication
  - Obtaining access token
  - Token refresh
  - Token security best practices
- Base URL & Environments
  - Development: `http://localhost:5000/api`
  - Staging: `https://staging-api.example.com/api`
  - Production: `https://api.example.com/api`
  - Dynamic base URL configuration
- Request Format
  - Required headers (Authorization, RegCode, Content-Type)
  - Request body format
  - Query parameters (status, reinsurerType, search, page, limit, sortBy, sortOrder)
  - Automatic field injection
- Response Format
  - Success response (200 OK, 201 Created)
  - List response with pagination
  - Delete response (200 OK, 204 No Content)
  - HTTP status codes (200, 201, 204, 400, 401, 403, 404, 409, 422, 500)
- Error Codes
  - Error response format
  - Error codes reference:
    - VALIDATION_ERROR
    - UNAUTHORIZED
    - FORBIDDEN
    - NOT_FOUND
    - DUPLICATE_KEY
    - FOREIGN_KEY_CONSTRAINT
    - BUSINESS_RULE_VIOLATION
    - INTERNAL_ERROR
  - Error handling best practices
- Master Data Endpoints
  - **Countries** (1 endpoint)
  - **Currencies** (4 endpoints: GET, POST, PUT, DELETE)
  - **Reinsurers** (13 endpoints: CRUD + bank accounts + contacts)
  - **Rating Agencies** (8 endpoints: CRUD + rating codes)
  - **Reinsurer Ratings** (4 endpoints: CRUD)
  - **FRN** (8 endpoints: CRUD + filing details)
  - **Brokers** (9 endpoints: CRUD + bank accounts + contacts)

**Target Audience:** Developers, API Consumers, Integration Teams

---

## 🎨 Shared Components

### Accordion
**Purpose:** Collapsible sections for organized documentation

**Props:**
- `title`: Section title
- `isOpen`: Open/closed state
- `onToggle`: Toggle handler
- `children`: Section content
- `icon`: Optional icon component
- `level`: Nesting level (1, 2, 3)

**Usage:**
```tsx
<Accordion
  title="Section Title"
  isOpen={expandedSections.has('section-id')}
  onToggle={() => toggleSection('section-id')}
  icon={Icon}
>
  {/* Content */}
</Accordion>
```

---

### CodeBlock
**Purpose:** Display code with syntax highlighting and copy functionality

**Props:**
- `code`: Code string to display
- `language`: Programming language (typescript, json, http, etc.)
- `title`: Optional title for the code block

**Usage:**
```tsx
<CodeBlock
  title="Example Code"
  code={`const example = "code";`}
  language="typescript"
/>
```

---

### InfoBox
**Purpose:** Display tips, warnings, and notes

**Props:**
- `type`: 'info' | 'tip' | 'warning' | 'note'
- `title`: Optional custom title
- `children`: Content

**Usage:**
```tsx
<InfoBox type="tip" title="Best Practice">
  Always add at least one bank account when creating a reinsurer.
</InfoBox>
```

---

### DocumentationNav
**Purpose:** Side navigation for documentation pages

**Props:**
- `sections`: Array of nav sections
- `activeSection`: Currently active section ID
- `onSectionClick`: Section click handler

**Usage:**
```tsx
<DocumentationNav
  sections={sections}
  activeSection={activeSection}
  onSectionClick={setActiveSection}
/>
```

---

## 🔧 Custom Hook

### useDocumentation
**Purpose:** Manage documentation state (search, expanded sections)

**Returns:**
- `searchQuery`: Current search query
- `setSearchQuery`: Update search query
- `expandedSections`: Set of expanded section IDs
- `toggleSection`: Toggle section open/closed
- `expandAll`: Expand all sections
- `collapseAll`: Collapse all sections
- `activeSection`: Currently active section
- `setActiveSection`: Set active section
- `searchResults`: Filtered search results
- `isSearching`: Search loading state

**Usage:**
```tsx
const {
  expandedSections,
  toggleSection,
  expandAll,
  collapseAll
} = useDocumentation()
```

---

## 🎯 Features

### 1. **Expandable Sections**
All help pages use collapsible accordions for better navigation

### 2. **Search Functionality**
(Ready for implementation in future iterations)

### 3. **Syntax Highlighting**
Code blocks with copy-to-clipboard functionality

### 4. **Responsive Design**
Mobile-friendly layout with adaptive components

### 5. **Dark Mode Support**
Full dark mode support using Tailwind dark: variants

### 6. **Navigation**
Intuitive navigation between sections with smooth scrolling

### 7. **Visual Indicators**
Color-coded badges, icons, and status indicators

---

## 🚀 Next Steps

To integrate these help pages into the application:

### 1. Update Routing Configuration
Add routes to `src/modules/reinsurance/routes.tsx`:

```typescript
import { lazy } from 'react'

const ApplicationGuide = lazy(() => import('./pages/Help/ApplicationGuide'))
const FunctionalGuide = lazy(() => import('./pages/Help/FunctionalGuide'))
const Documentation = lazy(() => import('./pages/Help/Documentation'))
const ApiReference = lazy(() => import('./pages/Help/ApiReference'))

// In routes array:
{
  path: 'help',
  children: [
    { path: 'guide', element: <ApplicationGuide /> },
    { path: 'functional', element: <FunctionalGuide /> },
    { path: 'docs', element: <Documentation /> },
    { path: 'api', element: <ApiReference /> }
  ]
}
```

### 2. Update Navigation
The navigation is already configured in `src/config/navigation/reinsurance.ts`:
- Application Guide: `/reinsurance/help/guide`
- Functional Guide: `/reinsurance/help/functional`
- Documentation: `/reinsurance/help/docs`
- API Reference: `/reinsurance/help/api`

### 3. Add Permissions (Optional)
If you want to restrict access to help pages:

```typescript
// src/constants/permissions.ts
export const PERMISSIONS = {
  REINSURANCE: {
    HELP: {
      VIEW: 'REINS_HELP_VIEW',
    }
  }
}
```

---

## 📊 Coverage

### Masters Documented:
✅ Countries
✅ Currencies
✅ Reinsurers
✅ Rating Agencies
✅ Reinsurer Ratings
✅ FRN (Filing Reference Number)
✅ Brokers

### Documentation Types:
✅ Overview & Concepts
✅ Step-by-step Guides
✅ Technical Architecture
✅ API Reference
✅ Business Rules
✅ Data Model
✅ Error Handling
✅ Security & Access Control

---

## 💡 Tips for Maintaining Documentation

1. **Keep it Updated:** Update documentation when features change
2. **Screenshots:** Add screenshots to the Functional Guide for better clarity
3. **Examples:** Provide real-world examples and use cases
4. **Search:** Implement full-text search for easier navigation (future enhancement)
5. **Feedback:** Collect user feedback to improve documentation quality
6. **Video Tutorials:** Consider adding video links for complex workflows
7. **Versioning:** Maintain documentation versions alongside code versions

---

## 🎓 Best Practices

1. **Write for the Audience:** Different pages target different user groups
2. **Be Concise:** Use clear, concise language
3. **Visual Aids:** Use icons, color coding, and formatting for clarity
4. **Structure:** Organize content logically with clear headings
5. **Examples:** Always provide examples for technical content
6. **Consistency:** Maintain consistent terminology and formatting

---

## 📝 Future Enhancements

- [ ] Add full-text search across all documentation
- [ ] Implement breadcrumb navigation
- [ ] Add "Was this helpful?" feedback mechanism
- [ ] Create video tutorials for complex workflows
- [ ] Add interactive code examples (CodeSandbox integration)
- [ ] Implement documentation versioning
- [ ] Add print-friendly CSS
- [ ] Create downloadable PDF versions
- [ ] Add multi-language support
- [ ] Implement documentation analytics

---

**Created:** February 7, 2026
**Last Updated:** February 7, 2026
**Version:** 1.0.0
