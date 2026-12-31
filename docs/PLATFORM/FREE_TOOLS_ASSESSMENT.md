# N3mak — Free tooling assessment and integration register

**Status:** assessment recorded; one security workflow proposed on an isolated branch. No production service was deployed and no paid plan was enabled.

## Source catalogue

- [ripienaar/free-for-dev](https://github.com/ripienaar/free-for-dev) is a curated catalogue of hosted developer services with free tiers. It is not an installable application and explicitly excludes self-hosted software from its scope.
- Open-source tools below were separately located on GitHub and assessed for fit with the current N3mak repository and runtime constraints.

## Existing controls found in N3mak_Bot

The repository already has:
- `.github/workflows/n3mak-bot-ci.yml`: Node.js test suite and JavaScript syntax checks.
- `.github/workflows/n3mak-gateway-checks.yml`: gateway tests, SARA LLM tests and Wrangler dry-run build.
- `.github/workflows/n3mak-platform-monitor.yml`: scheduled five-minute checks against the existing Render bot `/health` and `/status` endpoints.
- `bot/api/health.js`, `bot/api/ready.js` and associated tests.

This means a second uptime product such as Uptime Kuma should not be installed blindly. The immediate gaps are repository secret scanning, dependency vulnerability checks, and broader coverage of gateway/payment/webhook paths with clear alert routing.

## Candidate tools

| Tool | Purpose | Fit for N3mak | Decision |
|---|---|---|---|
| [Gitleaks](https://github.com/gitleaks/gitleaks) | Detect credentials accidentally committed to Git | High; protects bot tokens, API keys and payment secrets | Add as a GitHub Actions security gate; review findings before remediation |
| [Trivy](https://github.com/aquasecurity/trivy) | Scan dependencies, filesystems, containers and IaC | High after Docker/container build paths are standardized | Next phase; avoid duplicate scans until scope is defined |
| [Gatus](https://github.com/TwiN/gatus) | Configurable endpoint checks and status page | High for bot, gateway, webhook and business endpoints | Pilot only after endpoint URLs and expected responses are verified |
| [GlitchTip](https://github.com/GlitchTip/GlitchTip) | Self-hosted exception/error tracking with Sentry SDK compatibility | Medium; requires a persistent app/database deployment | Defer until a no-cost persistent host is confirmed |
| [Beszel](https://github.com/henrygd/beszel) | Lightweight host/container metrics | Medium; useful for a VPS/Docker host, not a managed Render service it cannot access | Do not deploy on the current managed runtime |
| [changedetection.io](https://github.com/dgtlmoon/changedetection.io) | Monitor changes on public pages and feeds | Medium; useful for opportunity and competitor intelligence | Separate product workflow, not a core reliability fix |
| [Renovate](https://github.com/renovatebot/renovate) | Automated dependency update PRs | High, but overlaps with GitHub Dependabot | Compare existing repo settings before enabling |

## Current branch changes

- `.github/workflows/n3mak-security-scan.yml`: Gitleaks secret scan and production npm audit on pull requests, pushes to main and manual dispatch.
- This is a proposed security gate only. It does not expose or rotate secrets, and it does not deploy the application.
- The npm audit job uses the lockfile and checks production dependencies for high/critical advisories.

## Next implementation order

1. Review the security workflow run and resolve any confirmed findings without printing secrets into logs.
2. Expand the existing heartbeat checks to include the active gateway and other verified endpoints; keep a single monitoring path rather than duplicate uptime tools.
3. Pilot Gatus only if the existing scheduled GitHub monitor cannot cover required assertions or alerting.
4. Add Trivy when container and infrastructure build artifacts are stable.
5. Consider GlitchTip only after confirming persistent storage and zero-cost hosting.

## Safety and cost rules

- No paid services, paid API plans, or credit-card trials.
- No production deploy from this branch.
- No copying external secrets into repository files or CI logs.
- Do not install host agents on managed platforms where host access is unavailable.
- Check project activity, license, deployment requirements, resource footprint and data handling before adding any service.
