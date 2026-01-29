# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-01-28

### Added
- Initial release of Azure Bicep Generator
- Microsoft Entra ID authentication with MSAL PKCE flow
- Resource Group and Resource selection UI
- Azure Resource Graph integration for discovery
- ARM template export with batching support (>200 resources)
- Bicep CLI integration for decompilation
- Modular Bicep generation (12 categories)
- RBAC role assignments export
- Policy assignments export
- Resource locks export
- Diagnostic settings export
- Azure OpenAI gap-fixer integration
- Real-time preview with tabbed interface
- ZIP download functionality
- Session management
- Docker and docker-compose support
- Comprehensive documentation (README, QUICK_START, DEVELOPMENT, DEPLOYMENT)
- Unit tests for core services
- GitHub Actions CI workflow
- Contributing guidelines

### Features
- Support for 100+ Azure resource types
- Automatic resource categorization
- Parameters file generation (JSON and .bicepparam)
- Deployment README generation
- Error handling and diagnostics panel
- Rate limiting and security headers
- Structured logging with Pino
- CORS configuration
- Input validation with Zod

### Security
- JWT token validation with JWKS
- On-Behalf-Of (OBO) flow for Azure API access
- User-level permissions (no elevation)
- No secrets in logs
- Session expiration

### Documentation
- User guide (README.md)
- Quick start guide (5 minutes)
- Development guide with architecture
- Deployment guide for multiple platforms
- API reference documentation
- Contributing guidelines

## [Unreleased]

### Planned
- Redis session storage for production scale
- Additional resource type support
- Custom module templates
- Export to Terraform
- Bulk resource group processing
- Resource dependency visualization
- Cost estimation
- Deployment simulation
- History and versioning
- Team collaboration features

---

## Version History

- **1.0.0** (2026-01-28) - Initial release

[1.0.0]: https://github.com/yourusername/azure-bicep-generator/releases/tag/v1.0.0
