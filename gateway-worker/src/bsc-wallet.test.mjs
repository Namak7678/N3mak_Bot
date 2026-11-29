import test from 'node:test';
import assert from 'node:assert/strict';
import { readBscWallet, formatWei } from './bsc-wallet.mjs';

const ADDRESS = '0xE18e7F67Ad6429577af6c394eBE94717A87B3Fae';
function rpcFetch({ chainId = '0x38', balance = '0x16345785d8a0000', failFirst = false } = {}) {
  const calls = [];
  return {
    calls,
    fetchImpl: async (url, init) => {
      const body = JSON.parse(init.body);
      calls.push({ url, method: body.method });
      if (failFirst && url.includes('bnb-dataseed')) throw new Error('primary unavailable');
      const result = body.method === 'eth_chainId' ? chainId
        : body.method === 'eth_blockNumber' ? '0x123456'
        : body.method === 'eth_getBalance' ? balance : null;
      return new Response(JSON.stringify({ jsonrpc: '2.0', id: body.id, result }), {
        status: 200, headers: { 'content-type': 'application/json' },
      });
    },
  };
}

test('reads native BNB balance only after verifying BSC chain id', async () => {
  const mock = rpcFetch();
  const result = await readBscWallet({ address: ADDRESS, fetchImpl: mock.fetchImpl });
  assert.equal(result.chainId, 56);
  assert.equal(result.address, ADDRESS);
  assert.equal(result.nativeAsset.symbol, 'BNB');
  assert.equal(result.nativeAsset.balance, '0.1');
  assert.equal(result.blockNumber, 0x123456);
  assert.deepEqual(mock.calls.map((c) => c.method), ['eth_chainId', 'eth_blockNumber', 'eth_getBalance']);
});

test('rejects a provider responding for a different chain', async () => {
  const mock = rpcFetch({ chainId: '0x1' });
  await assert.rejects(
    () => readBscWallet({ address: ADDRESS, fetchImpl: mock.fetchImpl }),
    { code: 'WRONG_CHAIN' }
  );
});

test('fails over to the secondary public RPC when the primary is unavailable', async () => {
  const mock = rpcFetch({ failFirst: true });
  const result = await readBscWallet({ address: ADDRESS, fetchImpl: mock.fetchImpl });
  assert.equal(result.chainId, 56);
  assert.ok(mock.calls.some((c) => c.url.includes('bnb-mainnet.g.alchemy.com')));
});

test('rejects malformed EVM wallet addresses before making a network request', async () => {
  let calls = 0;
  await assert.rejects(
    () => readBscWallet({ address: 'not-an-address', fetchImpl: async () => { calls++; } }),
    { code: 'INVALID_ADDRESS' }
  );
  assert.equal(calls, 0);
});

test('formats wei exactly without floating point rounding', () => {
  assert.equal(formatWei('0x16345785d8a0000'), '0.1');
  assert.equal(formatWei('0x0'), '0');
});
