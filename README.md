# @nvest-solutions/insurance-core

Core components, modules, and utilities for Nvest Insurance Applications.

## Local Development Setup

### 1. Clone both repos into the same folder

```bash
mkdir MyWorkspace && cd MyWorkspace
git clone https://github.com/nvest-solutions/InsuranceCoreApp.git
git clone https://github.com/nvest-solutions/InsuranceClientApp.git
```

### 2. Set up npm workspace

```bash
cp InsuranceCoreApp/workspace.package.json package.json
```

### 3. Configure GitHub Packages (for dependencies)

Create a GitHub token with `read:packages` scope and set it:

```bash
# Windows PowerShell
$env:GITHUB_TOKEN = "ghp_your_token"

# Linux/Mac
export GITHUB_TOKEN="ghp_your_token"
```

### 4. Install dependencies and build core

```bash
npm install
npm run build:core
```

### 5. Start development

```bash
npm run dev:client    # Client app at http://localhost:5101
npm run dev:core      # Core standalone at http://localhost:5173
```

## Workspace Scripts

| Script | Description |
|--------|-------------|
| `npm run dev:client` | Run client app with hot reload |
| `npm run dev:core` | Run core standalone |
| `npm run build:core` | Build core library |
| `npm run build:client` | Build client for production |
| `npm run build` | Build both (core first) |

## Publishing to GitHub Packages

```bash
cd InsuranceCoreApp

# Update version
npm version patch  # or minor/major

# Build and publish
npm run build:lib
npm publish
```

## Client Branches

Each client has their own branch in InsuranceClientApp:

| Branch | Client |
|--------|--------|
| `develop` | Base template |
| `KIWI/develop` | KIWI Insurance |

## Component Override System

Client apps can override core components using the registry:

```typescript
// In client's src/overrides.tsx
import { override } from '@nvest-solutions/insurance-core/lib/overridable';
import { MyCustomComponent } from './components/MyCustomComponent';

override('ComponentName', MyCustomComponent);
```
