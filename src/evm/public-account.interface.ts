export enum EvmAccountSource {
  SEED = 'seed',
  LEDGER = 'ledger',
  IMPORTED = 'imported',
}

export enum EvmLedgerDerivationMode {
  BIP44 = 'bip44',
  LEDGER_LIVE = 'ledger_live',
  LEGACY = 'legacy',
}

export type EvmAccountMetadata = {
  id: number;
  path: string;
  address?: string;
  order?: number;
  hide?: boolean;
  nickname?: string;
};

export type EvmAccountPublic = EvmAccountMetadata & {
  address: string;
  seedId: number;
  seedNickname?: string;
  derivationMode?: EvmLedgerDerivationMode;
  source: EvmAccountSource;
};
