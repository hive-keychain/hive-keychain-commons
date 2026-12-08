export enum ChainType {
  HIVE = 'HIVE',
  EVM = 'EVM',
  NONE = 'NONE',
}

export enum BlockExplorerType {
  BLOCKSCOUT = 'BLOCKSCOUT',
  ETHERSCAN = 'ETHERSCAN',
  AVALANCHE_SCAN = 'AVALANCHE_SCAN',
}

export interface BlockExplorer {
  url: string;
  /** API payloads may omit the type; callers can infer it from the URL. */
  type?: BlockExplorerType;
}

export interface MultichainRpc {
  url: string;
  isDefault?: boolean;
}

export interface Chain {
  name: string;
  type: ChainType;
  logo: string;
  chainId: string;
  /** Present on chains from the API / stored config; not user-edited in custom-chain form. */
  active?: boolean;
  testnet?: boolean;
  blockExplorer?: BlockExplorer;
  blockExplorerApi?: BlockExplorer;
  network?: string;
  rpcs: MultichainRpc[];
  isPopular?: boolean;
  /** Omitted on default/API chains. */
  isCustom?: boolean;
  /** A supported default chain with locally edited metadata. */
  isDefaultOverride?: boolean;
}

export type EvmMainToken = string;

export interface EvmChain extends Chain {
  type: ChainType.EVM;
  mainToken: EvmMainToken;
  nativeCoinId?: string;
  isEth?: boolean;
}
