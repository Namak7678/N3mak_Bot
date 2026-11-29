const BSC_CHAIN_ID = 56;
const DEFAULT_RPCS = [
  'https://bsc-dataseed.bnbchain.org',
  'https://bnb-mainnet.g.alchemy.com/public',
];

function errorWithCode(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

export function formatWei(value) {
  const wei = BigInt(value);
  const base = 10n ** 18n;
  const whole = wei / base;
  const fraction = (wei % base).toString().padStart(18, '0').replace(/0+$/, '');
  return fraction ? whole.toString() + '.' + fraction : whole.toString();
}

async function rpcCall(fetchImpl, url, method, params, id) {
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('RPC HTTP ' + response.status);
  const payload = await response.json();
  if (payload.error) throw new Error(payload.error.message || 'RPC request failed');
  if (!Object.prototype.hasOwnProperty.call(payload, 'result')) throw new Error('Malformed RPC response');
  return payload.result;
}

export async function readBscWallet({
  address,
  fetchImpl = fetch,
  rpcUrls = DEFAULT_RPCS,
} = {}) {
  if (typeof address !== 'string' || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
    throw errorWithCode('A valid 20-byte EVM address is required', 'INVALID_ADDRESS');
  }
  if (!Array.isArray(rpcUrls) || rpcUrls.length === 0) {
    throw errorWithCode('No read-only RPC endpoints configured', 'NO_RPC');
  }

  const failures = [];
  for (const rpcUrl of rpcUrls) {
    try {
      const chainHex = await rpcCall(fetchImpl, rpcUrl, 'eth_chainId', [], 1);
      const chainId = Number(BigInt(chainHex));
      if (chainId !== BSC_CHAIN_ID) {
        throw errorWithCode('RPC endpoint is not BNB Smart Chain (chainId 56)', 'WRONG_CHAIN');
      }
      const blockHex = await rpcCall(fetchImpl, rpcUrl, 'eth_blockNumber', [], 2);
      const balanceHex = await rpcCall(fetchImpl, rpcUrl, 'eth_getBalance', [address, 'latest'], 3);
      return {
        address,
        chainId,
        network: 'BNB Smart Chain Mainnet',
        standard: 'BEP-20',
        blockNumber: Number(BigInt(blockHex)),
        nativeAsset: {
          symbol: 'BNB',
          decimals: 18,
          balance: formatWei(balanceHex),
          balanceWei: BigInt(balanceHex).toString(),
        },
        source: rpcUrl,
        checkedAt: new Date().toISOString(),
        access: 'read-only',
      };
    } catch (error) {
      if (error.code === 'WRONG_CHAIN') throw error;
      failures.push(rpcUrl + ': ' + (error.message || 'RPC failure'));
    }
  }
  const error = errorWithCode('All public BSC RPC endpoints failed: ' + failures.join('; '), 'RPC_UNAVAILABLE');
  throw error;
}

export { BSC_CHAIN_ID, DEFAULT_RPCS };
