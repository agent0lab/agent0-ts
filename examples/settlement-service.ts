/**
 * Settlement Service Example (offline — no keys, no network, no transaction)
 *
 * ERC-8004 service names are fully customizable. Alongside MCP/A2A (how to
 * talk to the agent), an agent can advertise a `settlement` service: it
 * accepts conditional settlement — funds locked in a contract and released
 * only when the agreed conditions are true — instead of only direct payment.
 * The endpoint resolves to a machine-readable catalog of the settlement
 * terms on offer, so a consumer agent can decide at discovery time.
 *
 * This builds the registration file an `agentURI` would resolve to and
 * prints it. The same file is committed as
 * `examples/settlement-registration.json`. In a real registration flow you
 * would instead call:
 *
 *   agent.setSettlement('https://api.timotheia.com/api/v1/blocks', 'v1', {
 *     capabilities: ['delivery_vs_payment', 'arbiter_escrow'],
 *     chains: ['base'],
 *     assets: ['usdc'],
 *   });
 *   await agent.registerIPFS(); // or registerHTTP / registerOnChain
 *
 * Run with: npx tsx examples/settlement-service.ts
 */

import { EndpointType, TrustModel } from '../src/models/enums';
import type { RegistrationFile } from '../src/models/interfaces';
import { buildErc8004RegistrationJson } from '../src/utils/registration-json';

const registrationFile: RegistrationFile = {
  name: 'Settlement Agent (example)',
  description:
    'Example agent that accepts conditional settlement instead of direct payment: ' +
    'funds are locked in a contract and released only when the agreed conditions are true.',
  image: 'https://example.com/agent-image.png',
  endpoints: [
    {
      type: EndpointType.SETTLEMENT,
      value: 'https://api.timotheia.com/api/v1/blocks',
      meta: {
        version: 'v1',
        capabilities: [
          'delivery_vs_payment',
          'arbiter_escrow',
          'milestones',
          'cross_chain_settlement',
        ],
        chains: ['base', 'arc', 'elysium', 'robinhood', 'solana'],
        assets: ['usdc', 'usdg'],
      },
    },
  ],
  trustModels: [TrustModel.REPUTATION, TrustModel.CRYPTO_ECONOMIC],
  owners: [],
  operators: [],
  active: false,
  x402support: false,
  metadata: {},
  updatedAt: 0,
};

const registrationJson = buildErc8004RegistrationJson(registrationFile);
console.log(JSON.stringify(registrationJson, null, 2));

const services = registrationJson.services as Array<Record<string, unknown>>;
const settlement = services.find((service) => service.name === 'settlement');
if (!settlement || settlement.endpoint !== 'https://api.timotheia.com/api/v1/blocks') {
  throw new Error('settlement service missing from registration file');
}
console.log('\nOK: registration file advertises a settlement service.');
