# Build and Deployment Guide

This guide covers building, testing, and publishing the @elemetry/context package to npm.

## Prerequisites

- Node.js 18.x or higher
- npm 8.x or higher
- An npm account with publishing rights to the `@elemetry` scope

## Development Setup

### 1. Install Dependencies

```bash
npm install
```

This installs all development dependencies including:
- TypeScript
- tsup (bundler)
- Vitest (testing)
- ESLint (linting)
- Prettier (formatting)

### 2. Development Mode

Run the build in watch mode for active development:

```bash
npm run dev
```

This watches for file changes and rebuilds automatically.

## Building

### Production Build

To create a production build:

```bash
npm run build
```

This command:
- Cleans the `dist/` directory
- Compiles TypeScript to JavaScript
- Generates both CommonJS (`dist/index.js`) and ESM (`dist/index.mjs`) formats
- Creates TypeScript declaration files (`dist/index.d.ts`)

### Build Output

The build creates the following files in `dist/`:

```
dist/
├── index.js        # CommonJS bundle
├── index.mjs       # ES Module bundle
└── index.d.ts      # TypeScript declarations
```

## Testing

### Run Tests

```bash
npm test
```

This runs tests in watch mode using Vitest.

### Run Tests Once

```bash
npm test -- --run
```

### Generate Coverage Report

```bash
npm run test:coverage
```

Coverage reports are generated in the `coverage/` directory.

### Testing Best Practices

- Write tests for all exported APIs
- Test edge cases and error conditions
- Maintain test coverage above 80%
- Run tests before publishing

## Quality Checks

### Type Checking

Verify TypeScript types without emitting files:

```bash
npm run typecheck
```

### Linting

Check for code quality issues:

```bash
npm run lint
```

Auto-fix linting issues:

```bash
npm run lint:fix
```

### Code Formatting

Check code formatting:

```bash
npm run format:check
```

Format all source files:

```bash
npm run format
```

### Pre-Publish Checklist

Run all quality checks before publishing:

```bash
npm run typecheck
npm run lint
npm run format:check
npm test -- --run
npm run build
```

## Publishing to npm

### First-Time Setup

1. **Create npm Account**: Sign up at [npmjs.com](https://www.npmjs.com/)

2. **Login to npm**:
   ```bash
   npm login
   ```

3. **Verify Login**:
   ```bash
   npm whoami
   ```

4. **Check Scope Access**: Ensure you have publishing rights to the `@elemetry` scope

### Version Bumping

Update the version in `package.json` following [Semantic Versioning](https://semver.org/):

- **Patch** (bug fixes): `0.1.0` → `0.1.1`
  ```bash
  npm version patch
  ```

- **Minor** (new features, backward compatible): `0.1.0` → `0.2.0`
  ```bash
  npm version minor
  ```

- **Major** (breaking changes): `0.1.0` → `1.0.0`
  ```bash
  npm version major
  ```

The `npm version` command:
- Updates version in `package.json`
- Creates a git commit
- Creates a git tag

### Pre-Publish Validation

The package is configured to automatically run `npm run build` before publishing via the `prepublishOnly` script. This ensures you never publish unbuild code.

Manual validation:

```bash
# Dry run to see what would be published
npm publish --dry-run

# Check which files will be included
npm pack --dry-run
```

### Publishing Process

#### 1. Run Quality Checks

```bash
npm run typecheck && npm run lint && npm test -- --run
```

#### 2. Update Version

```bash
npm version patch  # or minor/major
```

#### 3. Publish to npm

For public packages:

```bash
npm publish --access public
```

For scoped packages (first time):

```bash
npm publish --access public
```

For subsequent publishes:

```bash
npm publish
```

#### 4. Push to Git

```bash
git push && git push --tags
```

### Git Tagging and Version Management

The `npm version` command automatically creates git tags, but you can also manage tags manually for more control over your versioning workflow.

#### Understanding Version Tags

When you run `npm version`, it creates a git tag with a `v` prefix:
- `npm version 0.1.0` → creates tag `v0.1.0`
- `npm version patch` → creates tag based on current version (e.g., `v0.1.1`)

#### Manual Tag Creation

If you update `package.json` manually instead of using `npm version`, create and push tags manually:

```bash
# Create an annotated tag (recommended)
git tag -a v0.1.0 -m "Release version 0.1.0"

# Or create a lightweight tag
git tag v0.1.0

# Push the tag to remote
git push origin v0.1.0

# Push all tags
git push --tags
```

#### Best Practices for Git Tags

1. **Use Annotated Tags**: Annotated tags include metadata (author, date, message)
   ```bash
   git tag -a v1.0.0 -m "Release 1.0.0: Initial stable release"
   ```

2. **Follow Semantic Versioning**: Always prefix with `v` (e.g., `v1.2.3`)

3. **Tag After Testing**: Only create tags after all quality checks pass

4. **Push Tags Separately**: Push commits and tags in separate commands for clarity
   ```bash
   git push origin main
   git push origin v1.0.0
   ```

#### Viewing and Managing Tags

```bash
# List all tags
git tag

# List tags with pattern matching
git tag -l "v1.*"

# View tag details
git show v1.0.0

# Delete a local tag
git tag -d v1.0.0

# Delete a remote tag
git push origin --delete v1.0.0
```

#### Complete Workflow with Git Tags

Here's the recommended workflow for publishing with proper git tagging:

```bash
# 1. Ensure working directory is clean
git status

# 2. Run all quality checks
npm run typecheck && npm run lint && npm test -- --run

# 3. Build the package
npm run build

# 4. Commit any pending changes
git add .
git commit -m "Prepare for release v0.1.0"

# 5. Update version and create tag automatically
npm version patch -m "Release v%s"
# This updates package.json, commits, and creates tag

# 6. Push changes and tags
git push origin main
git push origin --tags

# 7. Publish to npm
npm publish --access public

# 8. Verify the release
npm view @elemetry/context
git tag --list
```

#### Alternative: Manual Version with Tag

If you prefer manual version updates:

```bash
# 1. Manually update version in package.json

# 2. Commit the version change
git add package.json
git commit -m "Bump version to 0.1.0"

# 3. Create annotated tag
git tag -a v0.1.0 -m "Release version 0.1.0"

# 4. Push commit and tag
git push origin main
git push origin v0.1.0

# 5. Publish to npm
npm publish --access public
```

#### Triggering CI/CD with Tags

If using the GitHub Actions workflow (see Continuous Integration section), pushing a version tag automatically triggers the publish workflow:

```bash
# This will trigger automated publishing
git push origin v1.0.0
```

The workflow is configured to run on tags matching the pattern `v*`:

```yaml
on:
  push:
    tags:
      - 'v*'
```

### Publishing Beta/Pre-Release Versions

For testing before a stable release:

```bash
# Update version to pre-release
npm version prerelease --preid=beta
# Example: 0.1.0 → 0.1.1-beta.0

# Publish with beta tag
npm publish --tag beta
```

Users can install beta versions with:

```bash
npm install @elemetry/context@beta
```

### Verify Published Package

After publishing:

1. **Check npm Registry**:
   ```bash
   npm view @elemetry/context
   ```

2. **Test Installation**:
   ```bash
   # In a different directory
   mkdir test-install && cd test-install
   npm init -y
   npm install @elemetry/context
   ```

3. **Verify Package Contents**:
   ```bash
   npm pack @elemetry/context
   tar -xzf elemetry-context-*.tgz
   ls -la package/
   ```

## Troubleshooting

### Build Fails

- **Check TypeScript errors**: `npm run typecheck`
- **Verify dependencies**: Delete `node_modules` and run `npm install`
- **Check tsup config**: Ensure `tsup` is properly configured

### Tests Fail

- **Update snapshots**: `npm test -- -u`
- **Check test environment**: Ensure jsdom is properly configured for web components
- **Verify imports**: Check that all test dependencies are installed

### Publish Fails

- **Authentication**: Run `npm login` again
- **Scope access**: Verify you have permission for the `@elemetry` scope
- **Version conflict**: Ensure the version doesn't already exist on npm
- **Package name**: Check that the package name in `package.json` is correct

### Common Errors

#### "You do not have permission to publish"

```bash
# Verify you're logged in
npm whoami

# Check package name and scope
npm view @elemetry/context
```

#### "Version already published"

```bash
# Bump the version
npm version patch

# Try publishing again
npm publish
```

#### "Package name too similar to existing package"

The package name may conflict with an existing package. Choose a different name or contact npm support.

## Continuous Integration

### GitHub Actions Example

Create `.github/workflows/publish.yml`:

```yaml
name: Publish to npm

on:
  push:
    tags:
      - 'v*'

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          registry-url: 'https://registry.npmjs.org'
      
      - run: npm ci
      
      - run: npm run typecheck
      
      - run: npm run lint
      
      - run: npm test -- --run
      
      - run: npm run build
      
      - run: npm publish --access public
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### Setting up npm Token

1. Generate an npm token: [npmjs.com/settings/tokens](https://www.npmjs.com/settings/tokens)
2. Add it to GitHub Secrets as `NPM_TOKEN`
3. Push a version tag to trigger the workflow

## Package Configuration

### Files Included in Package

The `files` field in `package.json` controls what's published:

```json
{
  "files": [
    "dist"
  ]
}
```

These files are always included:
- `package.json`
- `README.md`
- `LICENSE`
- `CHANGELOG.md` (if present)

### Entry Points

The package supports multiple module formats:

```json
{
  "main": "dist/index.js",      // CommonJS entry
  "module": "dist/index.mjs",    // ESM entry
  "types": "dist/index.d.ts",    // TypeScript definitions
  "exports": {
    ".": {
      "import": "./dist/index.mjs",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  }
}
```

## Maintenance

### Regular Updates

- Update dependencies: `npm update`
- Check for outdated packages: `npm outdated`
- Update major versions: `npm install <package>@latest`

### Security Audits

```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities automatically
npm audit fix
```

### Deprecating Versions

If you need to deprecate a published version:

```bash
npm deprecate @elemetry/context@0.1.0 "Version 0.1.0 has critical bugs, please upgrade"
```

### Unpublishing

⚠️ **Warning**: Unpublishing is only allowed within 72 hours of publishing.

```bash
npm unpublish @elemetry/context@0.1.0
```

## Resources

- [npm CLI Documentation](https://docs.npmjs.com/cli/)
- [Semantic Versioning](https://semver.org/)
- [tsup Documentation](https://tsup.egoist.dev/)
- [Vitest Documentation](https://vitest.dev/)
- [npm Publishing Guide](https://docs.npmjs.com/packages-and-modules/contributing-packages-to-the-registry)
