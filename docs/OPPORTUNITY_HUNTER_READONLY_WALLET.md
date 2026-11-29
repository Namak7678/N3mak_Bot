# N3mak Opportunity Hunter — Read-only wallet integration

Status: preparation branch; not deployed. This module is strictly read-only.

## Wallet
- Address: `0xE18e7F67Ad6429577af6c394eBE94717A87B3Fae`
- Address family: EVM (0x + 20-byte account address).
- Selected network for this integration: BNB Smart Chain Mainnet (BEP-20), chainId 56. This is the user's explicit receiving-network selection; on-chain balance/activity still requires a successful RPC read.
- No private key, seed phrase, wallet-connect session, exchange API key, or signing permission is required or permitted.

## Initial chain discovery
Probe public address data on these EVM networks independently and retain chain identity on every record:
- Ethereum mainnet (chainId 1)
- BNB Smart Chain (chainId 56)
- Polygon PoS (chainId 137)
- Arbitrum One (chainId 42161)
- Optimism (chainId 10)
- Base (chainId 8453)
- Avalanche C-Chain (chainId 43114)

A positive balance or transaction history identifies observed activity on that chain. An empty result is not proof that the wallet was never used there; provider/indexer coverage and historical limits must be recorded.

## Read-only data contract
For each chain collect:
- native asset balance
- ERC-20 token balances and contract addresses
- normal transactions and ERC-20 transfer events
- last observed block / data timestamp
- source/provider, response status, and freshness

Never merge same-symbol assets across chains without preserving chainId and token contract. Token symbols are not unique; identify assets by (chainId, contractAddress).

## Opportunity Hunter boundary
- Wallet monitoring is separate from exchange market scanning.
- Market signals may use public Binance market data.
- Wallet data is observational and must not be used to infer ownership beyond the public address activity.
- No swap, transfer, approval, permit, transaction signing, withdrawal, or automated execution endpoints.
- Profit alerts are informational. "Profit" is confirmed only for closed positions with recorded entry, exit, quantity, fees, and chain/exchange source; wallet inflows alone are not trading profit.

## Safety and operations
- Do not ask for or store seed phrases or private keys.
- Do not connect a signer or enable transaction-writing RPC methods.
- Public explorer reads do not require gas; on-chain writes would require explicit user action and are out of scope.
- Do not add a paid provider or subscription without explicit approval.
- Do not deploy or send Telegram alerts until the read-only chain scan and notification routing are tested.
- All timestamps must be UTC; all monetary amounts must retain raw units and decimals.

## Implementation sequence
1. Discover chain activity via public explorer pages / supported read-only APIs.
2. Select a free provider strategy and document rate limits before integration.
3. Add a read-only wallet adapter and tests; no signer dependencies.
4. Persist snapshots and transfer events in the existing N3mak data layer only after schema review.
5. Connect SARA/Telegram alerts after user destination and delivery test are verified.
6. Run dry-run monitoring; report balances by chain with data freshness and source.

## Implemented read-only foundation

- `gateway-worker/src/bsc-wallet.mjs` verifies RPC chainId 56, reads latest block and native BNB balance, and fails over between the official BNB Chain public RPC and Alchemy's public BNB endpoint.
- `GET /admin/wallet/bsc` is protected by the existing `ADMIN_TOKEN`; it reads and stores a snapshot in D1.
- Additive migration: `gateway-worker/migrations/0001_wallet_snapshots.sql`.
- Optional one-shot owner notification: append `?notify=1`; this uses the existing Telegram bot token and `OWNER_TELEGRAM_ID`. It does not create a scheduled background monitor.
- Automated token enumeration, historical transaction indexing, periodic scheduling, and market-signal generation are not yet enabled. They require a verified free indexer/data source and additional tests; no token balances or transaction history are inferred from the native-balance RPC call.
- No transaction-writing methods, signer libraries, swap routes, approvals, withdrawals, or trade execution are present.

## Activation checklist

1. Apply `gateway-worker/migrations/0001_wallet_snapshots.sql` to the existing `n3mak-gateway` D1 database.
2. Deploy the existing Worker only after CI tests and dry-run bundle pass.
3. Call `GET /admin/wallet/bsc` with `Authorization: Bearer <ADMIN_TOKEN>`.
4. Optionally call `GET /admin/wallet/bsc?notify=1` to verify one Telegram delivery.
5. Confirm returned `chainId=56`, balance, block number, source, and timestamp before treating the wallet as connected.
