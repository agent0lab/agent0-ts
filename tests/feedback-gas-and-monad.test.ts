import { describe, expect, it, jest } from '@jest/globals';
import {
  DEFAULT_REGISTRIES,
  DEFAULT_RPC_URLS,
  FeedbackManager,
  GIVE_FEEDBACK_GAS_LIMIT,
  SDK,
  type ChainClient,
  type TransactionOptions,
} from '../src/index.js';

const MONAD_CHAIN_ID = 143;
const MONAD_RPC_URL = 'https://rpc.monad.xyz';
const IDENTITY_ADDRESS = '0x8004A169FB4a3325136EB29fA0ceB6D2e539a432';
const REPUTATION_ADDRESS = '0x8004BAa17C55a88189AE136b182e5fdA19dE9b63';
const CLIENT_ADDRESS = '0x1111111111111111111111111111111111111111';
const TX_HASH = ('0x' + 'aa'.repeat(32)) as `0x${string}`;

function createMockChainClient(
  chainId: number,
  rpcUrl: string
): {
  client: ChainClient;
  writeContract: jest.MockedFunction<ChainClient['writeContract']>;
} {
  const writeContract = jest.fn<ChainClient['writeContract']>().mockResolvedValue(TX_HASH);
  const readContract = jest.fn<ChainClient['readContract']>().mockResolvedValue(0n);

  const client: ChainClient = {
    chainId,
    rpcUrl,
    getAddress: async () => CLIENT_ADDRESS,
    ensureAddress: async () => CLIENT_ADDRESS,
    readContract,
    writeContract,
    sendTransaction: async () => TX_HASH,
    waitForTransaction: async () => ({
      transactionHash: TX_HASH,
      blockNumber: 1n,
      status: 'success',
      logs: [],
    }),
    getEventLogs: async () => [],
    getBlockNumber: async () => 1n,
    getBlockTimestamp: async () => 1n,
    keccak256Utf8: () => ('0x' + '00'.repeat(32)) as `0x${string}`,
    isAddress: () => true,
    toChecksumAddress: (addr) => addr,
    signMessage: async () => '0x',
    signTypedData: async () => '0x',
  };

  return { client, writeContract };
}

describe('Monad mainnet defaults and giveFeedback gas limit', () => {
  it('includes Monad mainnet (chain 143) in DEFAULT_REGISTRIES and DEFAULT_RPC_URLS', () => {
    expect(DEFAULT_REGISTRIES[MONAD_CHAIN_ID]).toEqual({
      IDENTITY: IDENTITY_ADDRESS,
      REPUTATION: REPUTATION_ADDRESS,
    });
    expect(DEFAULT_RPC_URLS[MONAD_CHAIN_ID]).toBe(MONAD_RPC_URL);
  });

  it('initializes SDK for Monad mainnet without registryOverrides or rpcUrl', () => {
    const sdk = new SDK({ chainId: MONAD_CHAIN_ID });
    expect(sdk.identityRegistryAddress()).toBe(IDENTITY_ADDRESS);
    expect(sdk.reputationRegistryAddress()).toBe(REPUTATION_ADDRESS);
    expect(sdk.chainClient.rpcUrl).toBe(MONAD_RPC_URL);
  });

  it('uses GIVE_FEEDBACK_GAS_LIMIT above Monad gas usage by default', async () => {
    expect(GIVE_FEEDBACK_GAS_LIMIT).toBe(500_000n);
    expect(GIVE_FEEDBACK_GAS_LIMIT).toBeGreaterThan(318_617n);

    const { client, writeContract } = createMockChainClient(MONAD_CHAIN_ID, MONAD_RPC_URL);
    const manager = new FeedbackManager(client, undefined, REPUTATION_ADDRESS, IDENTITY_ADDRESS);

    await manager.giveFeedback('143:8317', 50, 'trade_execution', 'test', '');

    expect(writeContract).toHaveBeenCalledTimes(1);
    expect(writeContract.mock.calls[0][0].options).toEqual({ gasLimit: GIVE_FEEDBACK_GAS_LIMIT });
  });

  it('honors custom txOptions gasLimit overrides and explicit undefined', async () => {
    const { client, writeContract } = createMockChainClient(MONAD_CHAIN_ID, MONAD_RPC_URL);
    const manager = new FeedbackManager(client, undefined, REPUTATION_ADDRESS, IDENTITY_ADDRESS);

    const customOptions: TransactionOptions = { gasLimit: 750_000n };
    await manager.giveFeedback(
      '143:8317',
      50,
      'trade_execution',
      'test',
      '',
      undefined,
      undefined,
      customOptions
    );
    expect(writeContract.mock.calls[0][0].options).toEqual({ gasLimit: 750_000n });

    await manager.giveFeedback(
      '143:8317',
      50,
      'trade_execution',
      'test',
      '',
      undefined,
      undefined,
      { gasLimit: undefined }
    );
    expect(writeContract.mock.calls[1][0].options).toEqual({ gasLimit: undefined });
  });

  it('forwards txOptions from SDK.giveFeedback to writeContract', async () => {
    const sdk = new SDK({ chainId: MONAD_CHAIN_ID });
    const manager = (sdk as unknown as { _feedbackManager: FeedbackManager })._feedbackManager;
    const spy = jest.spyOn(manager, 'giveFeedback').mockResolvedValue({} as never);

    await sdk.giveFeedback('143:8317', 50, 'tag1', 'tag2', '', undefined, { gasLimit: 650_000n });

    expect(spy).toHaveBeenCalledWith('143:8317', 50, 'tag1', 'tag2', '', undefined, undefined, {
      gasLimit: 650_000n,
    });
  });
});
