# FreeLLMAPI pilot — N3mak

Status: isolated evaluation only. Not approved for production/customer traffic.

## Decision

FreeLLMAPI is a self-hosted OpenAI-compatible router. N3mak already has a provider abstraction in `bot/src/llm.js` and can point that client at an OpenAI-compatible `/v1` endpoint using existing environment variables. Do not add a second Telegram bot, database, or gateway.

The upstream project's own disclaimer says it is for personal experimentation and learning, not production, and that free-tier providers have no SLA. Do not route N3mak customers, payment flows, customer support, confidential business data, credentials, or personal data through this pilot.

## Compatibility with the current N3mak bot

The existing client reads:

- `OPENAI_BASE_URL`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`

For an isolated staging instance only, set:

- `OPENAI_BASE_URL=https://<your-private-freellmapi-host>/v1`
- `OPENAI_API_KEY=<unified-key-created-in-FreeLLMAPI>`
- `OPENAI_MODEL=auto`
- `N3MAK_FREE_AI_ENABLED=false`
- `N3MAK_CF_DEMO_ENABLED=false`

The last two flags are important because the existing client gives those routes priority over `OPENAI_BASE_URL`. Never commit keys or place them in a GitHub URL, issue, log, or chat.

Do not use `localhost` as the bot's base URL when the bot runs on Render/Railway: localhost would refer to the bot container, not a separate FreeLLMAPI machine. A remote endpoint must use HTTPS, authentication, and a private/restricted network path. Do not expose the admin dashboard publicly.

## Install for a local, non-production evaluation

Preferred Windows path: install the signed FreeLLMAPI desktop app from its Microsoft Store listing linked in the upstream README. Alternatively use the upstream Docker installation instructions. The server requires Node.js 20+ when run from source; the existing N3mak bot's Node requirement is not a substitute for the router's runtime requirement.

After installation:

1. Open the local dashboard on the same machine.
2. Add only provider API keys that you are authorized to use; check each provider's current free-tier and proxy terms.
3. Create/copy the unified FreeLLMAPI key from its dashboard. Keep it private.
4. Run the smoke test below against the local endpoint.
5. Only if the test succeeds, point a disposable staging copy of the N3mak bot at that endpoint. Do not alter production secrets or customer traffic.

## Smoke test (PowerShell)

Set the values only in the current PowerShell session; do not paste the key into Git or support chats:

```powershell
$env:FREELLMAPI_BASE_URL = "http://127.0.0.1:3001/v1"
$env:FREELLMAPI_API_KEY = "PASTE-LOCAL-UNIFIED-KEY-HERE"
node scripts/freellmapi-smoke.mjs
```

A successful test must show both `/models` and `/chat/completions` returning HTTP 200, print the selected provider/model from `X-Routed-Via` when supplied, and return a non-empty answer. The script never prints the API key or prompt.

## Promotion gates

Do not promote this pilot to a live N3mak service unless all are true:

- A stable, always-on host with persistent storage and encrypted backups is available without unapproved spending.
- HTTPS, authentication, dashboard isolation, and network restrictions are verified.
- Provider terms explicitly permit the intended proxy/use case.
- Arabic and English evaluation prompts pass; tool-calling and structured-output behavior is tested for each selected model.
- Rate limits, provider outage, 429/5xx failover, and key rotation are verified.
- No paid provider can be called in free-only mode.
- Privacy review confirms no customer or payment data is sent to third parties.
- The upstream project's non-production disclaimer is resolved or the use remains strictly internal experimentation.

## Current result

Repository inspection confirms the N3mak bot already supports an OpenAI-compatible endpoint. Therefore no production code rewrite is needed to conduct a local pilot. This commit adds the safe evaluation procedure and smoke-test utility; it does not install the external router, create provider accounts/keys, deploy a server, or change production configuration.
