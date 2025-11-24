# SGHSM - Simple GitHub Secret Manager

A desktop application built with Quasar Framework and Electron for managing GitHub repository secrets and environment secrets through an intuitive graphical interface.

## Overview

SGHSM (Simple GitHub Secret Manager) is an Electron-based desktop application that provides a user-friendly way to manage GitHub Actions secrets. It supports both repository-level secrets and environment-specific secrets, allowing you to view, create, update, and delete secrets without using the GitHub web interface or command-line tools.

## Features

- **Repository Secrets Management**: View and manage secrets at the repository level
- **Environment Secrets**: Support for managing secrets across different GitHub environments
- **Batch Operations**: Make multiple changes and save them all at once
- **Search & Filter**: Quickly find secrets by name or filter by environment
- **Secure Encryption**: Uses libsodium for client-side encryption before sending secrets to GitHub
- **Local Settings Storage**: GitHub credentials are stored locally in the application
- **Modern UI**: Built with Quasar Framework for a responsive and intuitive interface

## How It Works

### Architecture

The application is built using:
- **Vue 3** - Frontend framework
- **Quasar Framework** - UI component library and build system
- **Electron** - Desktop application wrapper
- **Axios** - HTTP client for GitHub API requests
- **libsodium-wrappers** - Cryptographic library for secret encryption

### Application Structure

```
src/
├── pages/
│   ├── IndexPage.vue      # Main page with tab navigation
│   ├── SecretsPage.vue     # Main secrets management interface
│   └── SettingsPage.vue       # GitHub configuration settings
├── services/
│   └── github-api.js          # GitHub API service with encryption
├── layouts/
│   └── MainLayout.vue         # Application layout with header
└── router/
    └── routes.js              # Vue Router configuration
```

### Core Functionality

#### 1. Settings Configuration

The **Settings Page** allows you to configure:
- **GitHub API Token**: A personal access token with `repo` scope
- **Repository Owner**: GitHub username or organization name
- **Repository Name**: The name of the repository

These settings are stored in the browser's `localStorage` and persist between sessions.

#### 2. Secrets Management

The **Secrets Page** provides the main interface for managing secrets:

**Viewing Secrets:**
- Click "Refresh" to fetch all secrets from the repository and all environments
- Secrets are displayed in a sortable table with columns: ID, Name, Environment, and Value
- Secret values are masked for security (displayed as `••••••••••••••••`)
- The table shows both repository-level secrets (with empty environment) and environment-specific secrets

**Searching and Filtering:**
- Use the search box to filter secrets by name
- Use the environment dropdown to filter by specific environment
- Filters can be combined for precise results

**Adding Secrets:**
- Click "Add Secret" to open a dialog
- Enter the secret name, value, and optionally select an environment
- The secret is added to the pending changes list (not saved to GitHub yet)

**Editing Secrets:**
- Click the edit icon on any secret row
- Enter the new secret value in the password field
- Click the checkmark to save the change to pending changes
- Click the X to cancel editing

**Deleting Secrets:**
- Click the delete icon on any secret row
- Confirm the deletion in the dialog
- The deletion is added to pending changes

**Saving Changes:**
- All changes (create, update, delete) are batched in a pending changes list
- Click "Save Changes" to review all pending changes
- Confirm to save all changes to GitHub at once
- The application will:
  1. Fetch the appropriate public key (repository or environment-specific)
  2. Encrypt each secret value using libsodium
  3. Send the encrypted secret to GitHub via the API
  4. Refresh the secrets list to show the updated state

### Security & Encryption

**How Secret Encryption Works:**

1. **Public Key Retrieval**: When creating or updating a secret, the app fetches the repository's or environment's public key from GitHub API
2. **Client-Side Encryption**: The secret value is encrypted using `libsodium`'s `crypto_box_seal` function with the public key
3. **Secure Transmission**: Only the encrypted value is sent to GitHub API
4. **GitHub Decryption**: GitHub decrypts the secret using its private key and stores it securely

This ensures that secret values are never transmitted in plain text and are encrypted before leaving your machine.

### GitHub API Integration

The `github-api.js` service handles all GitHub API interactions:

**Repository Secrets:**
- `GET /repos/{owner}/{repo}/actions/secrets` - List all repository secrets
- `GET /repos/{owner}/{repo}/actions/secrets/public-key` - Get repository public key
- `PUT /repos/{owner}/{repo}/actions/secrets/{name}` - Create/update secret
- `DELETE /repos/{owner}/{repo}/actions/secrets/{name}` - Delete secret

**Environment Secrets:**
- `GET /repos/{owner}/{repo}/environments` - List all environments
- `GET /repos/{owner}/{repo}/environments/{env}/secrets` - List environment secrets
- `GET /repos/{owner}/{repo}/environments/{env}/secrets/public-key` - Get environment public key
- `PUT /repos/{owner}/{repo}/environments/{env}/secrets/{name}` - Create/update environment secret
- `DELETE /repos/{owner}/{repo}/environments/{env}/secrets/{name}` - Delete environment secret

### Data Flow

1. **Initialization**: App loads settings from localStorage on startup
2. **Refresh Secrets**: 
   - Fetches repository secrets
   - Fetches list of environments
   - For each environment, fetches its secrets
   - Combines all secrets into a single list for display
3. **User Actions**: 
   - Changes are tracked in a `pendingChanges` array
   - Each change has a type: `create`, `update`, or `delete`
4. **Save Process**:
   - For each pending change:
     - Fetch the appropriate public key
     - Encrypt the secret value (if create/update)
     - Call the appropriate GitHub API endpoint
   - Clear pending changes on success
   - Refresh the secrets list

### Error Handling

- API errors are caught and displayed as user-friendly notifications
- Invalid settings trigger warnings before operations
- Network errors are handled gracefully with retry suggestions
- Validation ensures required fields are filled before saving

## Installation

### Prerequisites

- Node.js (v20 or higher recommended)
- npm or yarn package manager

### Install Dependencies

```bash
npm install
# or
yarn install
```

## Development

### Start the app in development mode

```bash
npm run dev:electron
# or
npx quasar dev -m electron -- --no-sandbox --disable-setuid-sandbox
```

This will:
- Start the Electron app with hot-reload enabled
- Open the application window automatically
- Enable developer tools for debugging

### Lint the files

```bash
npm run lint
# or
yarn lint
```

## Building for Production

### Build for Linux

```bash
quasar build -m electron --target linux
```

### Build for Windows

```bash
quasar build -m electron --target win
```

### Build for macOS

```bash
quasar build -m electron --target mac
```

The built application will be available in the `dist/electron` directory.

## Configuration

### GitHub Personal Access Token

To use this application, you need a GitHub Personal Access Token with the following scopes:
- `repo` - Full control of private repositories (required for managing secrets)

To create a token:
1. Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Click "Generate new token (classic)"
3. Select the `repo` scope
4. Copy the token and paste it into the Settings page in the app

### Application Settings

Settings are stored in the browser's `localStorage` and include:
- GitHub API Token
- Repository Owner (username or organization)
- Repository Name

These settings persist between application sessions.

## Usage Tips

1. **First Time Setup**: 
   - Open the Settings tab
   - Enter your GitHub token, repository owner, and repository name
   - Save the settings

2. **Viewing Secrets**:
   - Go to the Secrets tab
   - Click "Refresh" to load all secrets from GitHub
   - Use search and filters to find specific secrets

3. **Making Changes**:
   - Make all your changes (add, edit, delete)
   - Review the pending changes count
   - Click "Save Changes" when ready
   - Confirm the save operation

4. **Batch Operations**:
   - You can make multiple changes before saving
   - All changes are saved in a single batch operation
   - This reduces API calls and ensures consistency

## Technical Details

### Dependencies

**Production:**
- `vue` (3.5.20) - Frontend framework
- `quasar` (^2.16.0) - UI framework
- `axios` (^1.2.1) - HTTP client
- `libsodium-wrappers` (^0.7.15) - Cryptography library
- `vue-router` (^4.0.0) - Routing

**Development:**
- `electron` (^39.2.3) - Desktop framework
- `@quasar/app-vite` (^2.1.0) - Build tooling
- `eslint` (^9.14.0) - Linting

### Browser Support

This is an Electron application, so it runs as a desktop app and doesn't require browser support. The Electron version used is 39.2.3.

## Troubleshooting

**"Please configure GitHub settings first"**
- Make sure you've entered your GitHub token, owner, and repo in the Settings tab
- Verify your token has the `repo` scope

**"Failed to fetch secrets"**
- Check your internet connection
- Verify your GitHub token is valid and not expired
- Ensure you have access to the repository
- Check that the repository owner and name are correct

**"Failed to get public key"**
- This usually indicates a permissions issue
- Verify your token has `repo` scope
- Check that you have write access to the repository

**Secrets not appearing**
- Click "Refresh" to reload secrets from GitHub
- Check if secrets exist in the GitHub repository settings
- Verify you're looking at the correct environment filter

## License

See the LICENSE file for details.

## Author

THL Desenvolvimento LTDA <thldesenvolvimentoltda@gmail.com>
