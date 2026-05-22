# Deployment Guide

Manual deployment steps for building and uploading the latest builds of **InsuranceCoreApp** (core library) and **InsuranceClientApp** (KIWI client).

## Deploy Core (App Only — No Version Bump)

Use this when you just need to update the deployed core app without publishing a new npm package version.

```bash
cd InsuranceCoreApp

# 1. Pull latest code
git pull

# 2. Install dependencies, if needed
npm install

# 3. Build the app (Vite production build)
npm run build
# This outputs to dist/
# You take the contents of the dist folder & upload to our server

```

## Deploy Client App Manually

The client app imports `@nvest-solutions/insurance-core` from npm and adds client-specific overrides.

Skipping the npm publish package.

You should have the Workspace setup, make sure latest code & backup the server files

```bash
# 0. Make sure you are in the Insurance App Workspace setup folder. Which includes package.json, InsuranceCoreApp & InsuranceClientApp

# 1. Switch to the correct branch with latest code for the InsuranceClientApp
git checkout KIWI/develop

# this is for the core app
git checkout develop


# 2. Pull latest code
git pull

# 3. make a build for the core app package. Notice we are using the `build:lib` command, which produces different build than conventional one.
cd InsuranceCoreApp
npm run build:lib


# 4. move to the InsuranceClientApp
cd ..
cd InsuranceClientApp

# 5. Make build of the client app
npm run build

# 6. Verify the build
npm run preview
```

Once the build is verified, you can upload the build file on the linux server.

### Uploading the Dist folder (For the Client App)

1. Connect VPN & Connect Linux Server on FileZilla
2. Open folder `/home/ubuntu/ModuleFormFrontendUI/InsuranceClientApp` on the Server side. This folder is for the KIWI client
3. On the local side open the dist folder
4. Move the contents from local to clients

| App  | Server Path                                          |
| ---- | ---------------------------------------------------- |
| KIWI | /home/ubuntu/ModuleFormFrontendUI/InsuranceClientApp |
| Core | /home/ubuntu/ModuleFormFrontendUI/InsuranceCoreApp   |
