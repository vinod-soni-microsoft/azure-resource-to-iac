# Contributing to Azure Bicep Generator

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing.

## Code of Conduct

Be respectful, inclusive, and professional in all interactions.

## How Can I Contribute?

### Reporting Bugs

- Use the GitHub issue tracker
- Check if the bug has already been reported
- Use the bug report template
- Include detailed steps to reproduce
- Provide logs and environment information

### Suggesting Features

- Use the feature request template
- Explain the use case and benefits
- Consider backward compatibility
- Be open to discussion and alternatives

### Pull Requests

1. **Fork the repository**
2. **Create a feature branch** from `develop`
   ```bash
   git checkout -b feature/my-feature
   ```
3. **Make your changes**
   - Follow the coding standards
   - Add tests for new functionality
   - Update documentation
   - Keep commits focused and atomic
4. **Test your changes**
   ```bash
   npm run lint
   npm run test
   npm run build
   ```
5. **Commit with clear messages**
   ```
   feat: add support for custom module categories
   fix: resolve bicep decompilation timeout issue
   docs: update deployment guide for AKS
   ```
6. **Push to your fork**
7. **Create a Pull Request** to `develop` branch
   - Reference related issues
   - Describe changes and rationale
   - Include screenshots if UI changes
   - Ensure CI passes

## Development Setup

See [DEVELOPMENT.md](DEVELOPMENT.md) for detailed setup instructions.

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/azure-bicep-generator.git
cd azure-bicep-generator

# Add upstream remote
git remote add upstream https://github.com/ORIGINAL/azure-bicep-generator.git

# Install dependencies
npm install

# Start development
npm run dev
```

## Coding Standards

### TypeScript

- Use TypeScript strict mode
- Define interfaces for all data structures
- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Prefer `const` over `let`, avoid `var`

### React

- Use functional components with hooks
- Keep components small and focused
- Use TypeScript for props
- Follow Chakra UI patterns
- Implement proper error boundaries

### Testing

- Write unit tests for services and utilities
- Test edge cases and error scenarios
- Use descriptive test names
- Aim for >80% code coverage
- Mock external dependencies

### Git Commits

Follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

## Project Structure

- `/api` - Backend Express API
- `/web` - React frontend
- `/api/src/services` - Business logic
- `/api/src/routes` - API endpoints
- `/web/src/components` - React components
- `/web/src/pages` - Page components

## Testing

```bash
# Run all tests
npm test

# Run API tests
npm test -w api

# Run Web tests
npm test -w web

# Watch mode
npm run test:watch -w api
```

## Documentation

- Update README.md for user-facing changes
- Update DEVELOPMENT.md for technical changes
- Add JSDoc comments for public APIs
- Include code examples where helpful

## Review Process

1. Automated CI checks must pass
2. At least one maintainer review required
3. Address review comments
4. Squash commits if requested
5. Merge to `develop` branch

## Release Process

1. Features merged to `develop`
2. Release branch created from `develop`
3. Version bumped in package.json
4. CHANGELOG updated
5. Release branch merged to `main`
6. Tagged with version number
7. Deployed to production

## Getting Help

- Join discussions in GitHub Discussions
- Ask questions in issues with `question` label
- Check existing documentation
- Reach out to maintainers

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

Thank you for contributing! 🎉
