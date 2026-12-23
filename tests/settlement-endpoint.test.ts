import { readFileSync } from 'fs';
import { join } from 'path';
import type { RegistrationFile } from '../src/models/interfaces';
import { EndpointType, TrustModel } from '../src/models/enums';
import { Agent } from '../src/core/agent';
import type { SDK } from '../src/core/sdk';
import { buildErc8004RegistrationJson } from '../src/utils/registration-json';

function makeAgent(): Agent {
  const regFile: RegistrationFile = {
    name: 'Settlement Agent',
    description: 'Accepts conditional settlement',
    endpoints: [],
    trustModels: [TrustModel.REPUTATION],
    owners: [],
    operators: [],
    active: true,
    x402support: false,
    metadata: {},
    updatedAt: 0,
  };
  // setSettlement does not touch sdk, so a stub is fine here.
  return new Agent({} as unknown as SDK, regFile);
}

describe('settlement service', () => {
  it('setSettlement advertises a settlement endpoint with discovery meta', () => {
    const agent = makeAgent();
    agent.setSettlement('https://api.timotheia.com/api/v1/blocks', 'v1', {
      capabilities: ['delivery_vs_payment', 'arbiter_escrow'],
      chains: ['base'],
      assets: ['usdc'],
    });

    const endpoints = agent.getRegistrationFile().endpoints;
    expect(endpoints).toHaveLength(1);
    expect(endpoints[0].type).toBe(EndpointType.SETTLEMENT);
    expect(endpoints[0].value).toBe('https://api.timotheia.com/api/v1/blocks');
    expect(endpoints[0].meta).toEqual({
      version: 'v1',
      capabilities: ['delivery_vs_payment', 'arbiter_escrow'],
      chains: ['base'],
      assets: ['usdc'],
    });
  });

  it('setSettlement replaces a previous settlement endpoint', () => {
    const agent = makeAgent();
    agent.setSettlement('https://old.example/blocks');
    agent.setSettlement('https://api.timotheia.com/api/v1/blocks');

    const settlement = agent
      .getRegistrationFile()
      .endpoints.filter((ep) => ep.type === EndpointType.SETTLEMENT);
    expect(settlement).toHaveLength(1);
    expect(settlement[0].value).toBe('https://api.timotheia.com/api/v1/blocks');
    expect(settlement[0].meta).toEqual({ version: 'v1' });
  });

  it('registration JSON emits the settlement service verbatim', () => {
    const agent = makeAgent();
    agent.setSettlement('https://api.timotheia.com/api/v1/blocks', 'v1', {
      chains: ['base'],
      assets: ['usdc'],
    });

    const json = buildErc8004RegistrationJson(agent.getRegistrationFile());
    expect(json.type).toBe('https://eips.ethereum.org/EIPS/eip-8004#registration-v1');
    expect(json.services).toEqual([
      {
        name: 'settlement',
        endpoint: 'https://api.timotheia.com/api/v1/blocks',
        version: 'v1',
        chains: ['base'],
        assets: ['usdc'],
      },
    ]);
  });

  it('committed example registration file is valid and lists settlement', () => {
    const example = JSON.parse(
      readFileSync(join(__dirname, '..', 'examples', 'settlement-registration.json'), 'utf8')
    );
    expect(example.type).toBe('https://eips.ethereum.org/EIPS/eip-8004#registration-v1');
    expect(typeof example.name).toBe('string');
    expect(typeof example.description).toBe('string');
    const settlement = example.services.filter(
      (service: { name: string }) => service.name === 'settlement'
    );
    expect(settlement).toHaveLength(1);
    expect(settlement[0].endpoint).toBe('https://api.timotheia.com/api/v1/blocks');
    expect(settlement[0].version).toBe('v1');
  });
});
