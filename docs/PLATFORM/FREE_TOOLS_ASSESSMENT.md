# N3mak — Free tooling assessment and integration register

**Status:** assessment recorded; security scanning and dependency auditing integrated into the existing CI workflow on an isolated branch. No production service was deployed and no paid plan was enabled.

## Source catalogue

- [ripienaar/free-for-dev](https://github.com/ripienaar/free-for-dev) is a curated catalogue of hosted developer services with free tiers. It is not an installable application and explicitly excludes self-hosted software from its scope.
- Open-source tools below were separately located on GitHub and assessed for fit with the current N3mak repository and runtime constraints.

## Existing controls found in N3mak_Bot

The repository already has:
- `.github/workflows/n3mak-bot-ci.yml`: Node.js test suite and JavaScript syntax checks.
- `.github/workflows/n3mak-gateway-checks.yml`: gateway tests, SARA LLM tests and Wrangler dry-run build.
- `.github/workflows/n3mak-platform-monitor.yml`: scheduled five-minute checks against the existing Render bot `/health` and `/status` endpoints.
- `bot/api/health.js`, `bot/api/ready.js` and associated tests.

The repository therefore already has a basic heartbeat. The immediate gap was that CI did not scan Git history for accidentally committed secrets or audit production npm dependencies. These checks are now added to the existing CI workflow rather than creating a parallel workflow.

## Candidate tools

| Tool | Purpose | Fit for N3mak | Decision |
|---|---|---|---|
| [Gitleaks](https://github.com/gitleaks/gitleaks) | Detect credentials accidentally committed to Git | High; protects bot tokens, API keys and payment secrets | Integrated into the existing GitHub Actions CI workflow |
| [Trivy](https://github.com/aquasecurity/trivy) | Scan dependencies, filesystems, containers and IaC | High after Docker/container build paths are standardized | Next phase; avoid duplicate scans until scope is defined |
| [Gatus](https://github.com/TwiN/gatus) | Configurable endpoint checks and status page | High for bot, gateway, webhook and business endpoints | Pilot only after endpoint URLs and expected responses are verified |
| [GlitchTip](https://github.com/GlitchTip/GlitchTip) | Self-hosted exception/error tracking with Sentry SDK compatibility | Medium; requires a persistent app/database deployment | Defer until a no-cost persistent host is confirmed |
| [Beszel](https://github.com/henrygd/beszel) | Lightweight host/container metrics | Medium; useful for a VPS/Docker host, not a managed Render service it cannot access | Do not deploy on the current managed runtime |
| [changedetection.io](https://github.com/dgtlmoon/changedetection.io) | Monitor changes on public pages and feeds | Medium; useful for opportunity and competitor intelligence | Separate product workflow, not a core reliability fix |
| [Renovate](https://github.com/renovatebot/renovate) | Automated dependency update PRs | High, but overlaps with GitHub Dependabot | Compare existing repo settings before enabling |

## Current branch changes

- `.github/workflows/n3mak-bot-ci.yml`: Gitleaks secret scan, production npm audit, lockfile-based `npm ci`, unit tests and JavaScript syntax validation.
- `bot/package-lock.json` remains the dependency source of truth; CI no longer uses a floating `npm install`.
- Secret scanning and dependency auditing run before the test suite. Findings must be reviewed and remediated; the workflow does not print, rotate or change credentials.
- No production deployment is part of this CI workflow.

## Next implementation order

1. Review the CI run for Gitleaks findings and production dependency advisories.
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
