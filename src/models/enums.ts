/**
 * Enums for Agent0 SDK
 */

/**
 * Types of endpoints that agents can advertise
 */
export enum EndpointType {
  MCP = 'MCP',
  A2A = 'A2A',
  ENS = 'ENS',
  DID = 'DID',
  WALLET = 'wallet',
  OASF = 'OASF',
  /**
   * Conditional settlement: the agent accepts payment locked in a contract
   * and released when agreed conditions are true, instead of (or in addition
   * to) direct payment. The endpoint should resolve to a machine-readable
   * catalog of the settlement terms on offer (blocks, chains, assets, cost),
   * so a consumer agent can decide at discovery time. ERC-8004 service names
   * are fully customizable; `settlement` documents this capability the same
   * way `MCP`/`A2A` document how to talk to the agent.
   */
  SETTLEMENT = 'settlement',
}

/**
 * Trust models supported by the SDK
 */
export enum TrustModel {
  REPUTATION = 'reputation',
  CRYPTO_ECONOMIC = 'crypto-economic',
  TEE_ATTESTATION = 'tee-attestation',
}

