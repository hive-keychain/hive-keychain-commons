import { ChainType } from '../evm/chains.interface';

export type PortfolioMode = 'buy' | 'sell' | 'swap' | 'bridge';

export type PortfolioEcosystem =
  | 'evm'
  | 'hive'
  | 'hive_engine'
  | 'utxo'
  | 'svm'
  | 'mvm'
  | 'tvm'
  | 'external';

export type PortfolioDestinationOnlyEcosystem = Extract<
  PortfolioEcosystem,
  'utxo' | 'svm' | 'mvm' | 'tvm' | 'external'
>;

export type PortfolioRecipientAddressKind =
  | 'evm'
  | 'hive'
  | PortfolioDestinationOnlyEcosystem;

export type PortfolioFlowAccountKind = 'hive' | 'evm';

export type PortfolioRecipientAsset = {
  ecosystem: PortfolioEcosystem;
  chainId?: string | null;
};

const HIVE_PORTFOLIO_ECOSYSTEMS = new Set<PortfolioEcosystem>([
  'hive',
  'hive_engine',
]);

const DESTINATION_ONLY_ECOSYSTEMS = new Set<PortfolioDestinationOnlyEcosystem>([
  'utxo',
  'svm',
  'mvm',
  'tvm',
  'external',
]);

const BITCOIN_ADDRESS_PATTERN =
  /^(bc1[a-z0-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/i;
const SOLANA_ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const SUI_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{64}$/;
const TRON_ADDRESS_PATTERN = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const GENERIC_DESTINATION_ADDRESS_PATTERN = /^[^\s]{10,200}$/;
const HIVE_ACCOUNT_NAME_PATTERN =
  /^(?=.{3,16}$)[a-z]([0-9a-z]|[0-9a-z\-](?=[0-9a-z])){2,}([\.](?=[a-z][0-9a-z\-][0-9a-z\-])[a-z]([0-9a-z]|[0-9a-z\-](?=[0-9a-z])){1,}){0,}$/;

const resolveUtxoAddressPattern = (chainId?: string | null): RegExp => {
  switch (chainId?.trim().toLowerCase()) {
    case 'bitcoin':
      return BITCOIN_ADDRESS_PATTERN;
    case 'litecoin':
      return /^(ltc1[a-z0-9]{25,87}|[LM3][a-km-zA-HJ-NP-Z1-9]{26,33})$/i;
    case 'dogecoin':
      return /^D[1-9A-HJ-NP-Za-km-z]{33}$/;
    case 'bitcoin-cash':
      return /^((bitcoincash:)?(q|p)[a-z0-9]{41}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/i;
    default:
      return /^[a-zA-Z0-9:._-]{26,120}$/;
  }
};

const resolveExternalAddressPattern = (chainId?: string | null): RegExp => {
  switch (chainId?.trim().toLowerCase()) {
    case 'ripple':
      return /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;
    case 'cardano':
      return /^addr1[a-z0-9]{50,110}$/;
    case 'polkadot':
      return /^1[a-zA-Z0-9]{47,48}$/;
    case 'cosmos':
      return /^cosmos1[a-z0-9]{38,58}$/;
    case 'algorand':
      return /^[A-Z2-7]{58}$/;
    case 'stellar':
      return /^G[A-Z2-7]{55}$/;
    case 'near':
      return /^([a-z0-9._-]+\.)*[a-z0-9._-]+\.near$|^[a-f0-9]{64}$/;
    default:
      return GENERIC_DESTINATION_ADDRESS_PATTERN;
  }
};

export const isDestinationOnlyPortfolioEcosystem = (
  ecosystem: PortfolioEcosystem,
): ecosystem is PortfolioDestinationOnlyEcosystem =>
  DESTINATION_ONLY_ECOSYSTEMS.has(
    ecosystem as PortfolioDestinationOnlyEcosystem,
  );

export const filterActionableSwapSourceAssets = <
  T extends { ecosystem: PortfolioEcosystem },
>(
  assets: readonly T[],
): T[] =>
  assets.filter((asset) => !isDestinationOnlyPortfolioEcosystem(asset.ecosystem));

export const isHivePortfolioEcosystem = (
  ecosystem: PortfolioEcosystem,
): boolean => HIVE_PORTFOLIO_ECOSYSTEMS.has(ecosystem);

export const resolvePortfolioFlowAccountKindForAsset = (
  asset: PortfolioRecipientAsset | undefined,
): PortfolioFlowAccountKind | undefined => {
  if (!asset) return undefined;
  return isHivePortfolioEcosystem(asset.ecosystem) ? 'hive' : 'evm';
};

export const lastUsedSwapMatchesAccountType = (
  fromAsset: PortfolioRecipientAsset | undefined,
  accountType: ChainType | undefined,
): boolean => {
  const assetKind = resolvePortfolioFlowAccountKindForAsset(fromAsset);
  return (
    (assetKind === 'hive' && accountType === ChainType.HIVE) ||
    (assetKind === 'evm' && accountType === ChainType.EVM)
  );
};

export const PORTFOLIO_RECIPIENT_OTHER_VALUE = 'other';

export const resolvePortfolioRecipientFromAsset = <
  T extends PortfolioRecipientAsset,
>(
  mode: PortfolioMode,
  fromAsset: T | undefined,
): T | undefined => (mode === 'buy' ? undefined : fromAsset);

export const requiresPortfolioRecipientAddress = (
  fromAsset: PortfolioRecipientAsset | undefined,
  toAsset: PortfolioRecipientAsset | undefined,
): boolean => {
  if (!toAsset) return false;
  if (isDestinationOnlyPortfolioEcosystem(toAsset.ecosystem)) return true;
  if (!fromAsset) return false;
  const fromIsHive = isHivePortfolioEcosystem(fromAsset.ecosystem);
  const toIsHive = isHivePortfolioEcosystem(toAsset.ecosystem);
  return (
    (fromIsHive && toAsset.ecosystem === 'evm') ||
    (fromAsset.ecosystem === 'evm' && toIsHive)
  );
};

export const requiresPortfolioRecipientAddressForMode = (
  mode: PortfolioMode,
  fromAsset: PortfolioRecipientAsset | undefined,
  toAsset: PortfolioRecipientAsset | undefined,
): boolean => {
  if (mode === 'sell') return false;
  return requiresPortfolioRecipientAddress(
    resolvePortfolioRecipientFromAsset(mode, fromAsset),
    toAsset,
  );
};

export const resolvePortfolioRecipientAddressKind = (
  toAsset: PortfolioRecipientAsset,
): PortfolioRecipientAddressKind => {
  if (toAsset.ecosystem === 'evm') return 'evm';
  if (isDestinationOnlyPortfolioEcosystem(toAsset.ecosystem)) {
    return toAsset.ecosystem;
  }
  return 'hive';
};

export const resolvePortfolioRecipientAccountKind = (
  toAsset: PortfolioRecipientAsset | undefined,
): PortfolioFlowAccountKind | undefined => {
  if (!toAsset) return undefined;
  const kind = resolvePortfolioRecipientAddressKind(toAsset);
  if (kind === 'hive' || kind === 'evm') return kind;
  return undefined;
};

export const resolvePortfolioRecipientAddressLabelKey = (
  toAsset: PortfolioRecipientAsset | undefined,
): string => {
  switch (toAsset?.ecosystem) {
    case 'evm':
      return 'evm_swap_receiver_address';
    case 'utxo':
      return toAsset.chainId?.toLowerCase() === 'bitcoin'
        ? 'portfolio_recipient_bitcoin_address'
        : 'portfolio_recipient_destination_address';
    case 'svm':
      return 'portfolio_recipient_solana_address';
    case 'mvm':
      return 'portfolio_recipient_sui_address';
    case 'tvm':
      return 'portfolio_recipient_tron_address';
    case 'external':
      return 'portfolio_recipient_destination_address';
    default:
      return 'portfolio_recipient_hive_account';
  }
};

export const normalizePortfolioRecipientAddress = (address: string): string =>
  address.trim().replace(/^@+/, '');

const PORTFOLIO_QUOTE_PLACEHOLDER_EVM_ADDRESS =
  '0x0000000000000000000000000000000000000001';
const PORTFOLIO_QUOTE_PLACEHOLDER_HIVE_ACCOUNT = 'portfolio';
const PORTFOLIO_QUOTE_PLACEHOLDER_BITCOIN_ADDRESS =
  'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh';
const PORTFOLIO_QUOTE_PLACEHOLDER_LITECOIN_ADDRESS =
  'ltc1qw508d6qejxtdg4y5r3zarvary0c5xw7kgmn4n9';
const PORTFOLIO_QUOTE_PLACEHOLDER_DOGECOIN_ADDRESS =
  'DBXu2MgC1EozT9d6zHZXRjmDqEurJZGRoq';
const PORTFOLIO_QUOTE_PLACEHOLDER_BITCOIN_CASH_ADDRESS =
  'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy';
const PORTFOLIO_QUOTE_PLACEHOLDER_SOLANA_ADDRESS =
  '11111111111111111111111111111112';
const PORTFOLIO_QUOTE_PLACEHOLDER_SUI_ADDRESS = `0x${'0'.repeat(64)}`;
const PORTFOLIO_QUOTE_PLACEHOLDER_TRON_ADDRESS =
  'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb';
const PORTFOLIO_QUOTE_PLACEHOLDER_RIPPLE_ADDRESS =
  'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
const PORTFOLIO_QUOTE_PLACEHOLDER_CARDANO_ADDRESS = `addr1${'q'.repeat(98)}`;
const PORTFOLIO_QUOTE_PLACEHOLDER_POLKADOT_ADDRESS = `1${'A'.repeat(47)}`;
const PORTFOLIO_QUOTE_PLACEHOLDER_COSMOS_ADDRESS = `cosmos1${'q'.repeat(38)}`;
const PORTFOLIO_QUOTE_PLACEHOLDER_ALGORAND_ADDRESS = 'A'.repeat(58);
const PORTFOLIO_QUOTE_PLACEHOLDER_STELLAR_ADDRESS = `G${'A'.repeat(55)}`;
const PORTFOLIO_QUOTE_PLACEHOLDER_NEAR_ADDRESS = 'portfolio.near';
const PORTFOLIO_QUOTE_PLACEHOLDER_GENERIC_ADDRESS =
  'portfolio-quote-placeholder-address';

export const resolvePortfolioQuotePlaceholderAddress = (
  toAsset: PortfolioRecipientAsset,
): string => {
  const kind = resolvePortfolioRecipientAddressKind(toAsset);
  const chainId = toAsset.chainId?.trim().toLowerCase();
  switch (kind) {
    case 'evm':
      return PORTFOLIO_QUOTE_PLACEHOLDER_EVM_ADDRESS;
    case 'hive':
      return PORTFOLIO_QUOTE_PLACEHOLDER_HIVE_ACCOUNT;
    case 'utxo':
      switch (chainId) {
        case 'litecoin':
          return PORTFOLIO_QUOTE_PLACEHOLDER_LITECOIN_ADDRESS;
        case 'dogecoin':
          return PORTFOLIO_QUOTE_PLACEHOLDER_DOGECOIN_ADDRESS;
        case 'bitcoin-cash':
          return PORTFOLIO_QUOTE_PLACEHOLDER_BITCOIN_CASH_ADDRESS;
        case 'bitcoin':
        default:
          return PORTFOLIO_QUOTE_PLACEHOLDER_BITCOIN_ADDRESS;
      }
    case 'svm':
      return PORTFOLIO_QUOTE_PLACEHOLDER_SOLANA_ADDRESS;
    case 'mvm':
      return PORTFOLIO_QUOTE_PLACEHOLDER_SUI_ADDRESS;
    case 'tvm':
      return PORTFOLIO_QUOTE_PLACEHOLDER_TRON_ADDRESS;
    case 'external':
      switch (chainId) {
        case 'ripple':
          return PORTFOLIO_QUOTE_PLACEHOLDER_RIPPLE_ADDRESS;
        case 'cardano':
          return PORTFOLIO_QUOTE_PLACEHOLDER_CARDANO_ADDRESS;
        case 'polkadot':
          return PORTFOLIO_QUOTE_PLACEHOLDER_POLKADOT_ADDRESS;
        case 'cosmos':
          return PORTFOLIO_QUOTE_PLACEHOLDER_COSMOS_ADDRESS;
        case 'algorand':
          return PORTFOLIO_QUOTE_PLACEHOLDER_ALGORAND_ADDRESS;
        case 'stellar':
          return PORTFOLIO_QUOTE_PLACEHOLDER_STELLAR_ADDRESS;
        case 'near':
          return PORTFOLIO_QUOTE_PLACEHOLDER_NEAR_ADDRESS;
        default:
          return PORTFOLIO_QUOTE_PLACEHOLDER_GENERIC_ADDRESS;
      }
    default:
      return PORTFOLIO_QUOTE_PLACEHOLDER_GENERIC_ADDRESS;
  }
};

export const createPortfolioRecipientValidation = (
  isValidEvmAddress: (address: string) => boolean,
) => {
  const isValidPortfolioRecipientAddress = (
    address: string,
    kind: PortfolioRecipientAddressKind,
    chainId?: string | null,
  ): boolean => {
    const normalized = normalizePortfolioRecipientAddress(address);
    if (!normalized) return false;
    switch (kind) {
      case 'evm':
        return isValidEvmAddress(normalized);
      case 'hive':
        return HIVE_ACCOUNT_NAME_PATTERN.test(normalized);
      case 'utxo':
        return resolveUtxoAddressPattern(chainId).test(normalized);
      case 'svm':
        return SOLANA_ADDRESS_PATTERN.test(normalized);
      case 'mvm':
        return SUI_ADDRESS_PATTERN.test(normalized);
      case 'tvm':
        return TRON_ADDRESS_PATTERN.test(normalized);
      case 'external':
        return resolveExternalAddressPattern(chainId).test(normalized);
      default:
        return false;
    }
  };

  const resolvePortfolioToAddress = ({
    fromAddress,
    recipientAddress,
    fromAsset,
    toAsset,
    requireRecipientAddress = false,
  }: {
    fromAddress: string;
    recipientAddress: string;
    fromAsset: PortfolioRecipientAsset | undefined;
    toAsset: PortfolioRecipientAsset | undefined;
    requireRecipientAddress?: boolean;
  }): string | undefined => {
    if (!toAsset) return undefined;
    if (isDestinationOnlyPortfolioEcosystem(toAsset.ecosystem)) {
      const kind = resolvePortfolioRecipientAddressKind(toAsset);
      const normalizedRecipient =
        normalizePortfolioRecipientAddress(recipientAddress);
      if (
        !isValidPortfolioRecipientAddress(
          normalizedRecipient,
          kind,
          toAsset.chainId,
        )
      ) {
        return undefined;
      }
      return normalizedRecipient;
    }
    if (
      !requireRecipientAddress &&
      !requiresPortfolioRecipientAddress(fromAsset, toAsset)
    ) {
      return fromAddress;
    }
    const kind = resolvePortfolioRecipientAddressKind(toAsset);
    const normalizedRecipient =
      normalizePortfolioRecipientAddress(recipientAddress);
    if (
      !isValidPortfolioRecipientAddress(
        normalizedRecipient,
        kind,
        toAsset.chainId,
      )
    ) {
      return undefined;
    }
    return normalizedRecipient;
  };

  const resolvePortfolioQuoteToAddress = ({
    fromAddress,
    recipientAddress,
    fromAsset,
    toAsset,
    requireRecipientAddress = false,
  }: {
    fromAddress: string;
    recipientAddress: string;
    fromAsset: PortfolioRecipientAsset | undefined;
    toAsset: PortfolioRecipientAsset | undefined;
    requireRecipientAddress?: boolean;
  }): string | undefined => {
    const resolvedToAddress = resolvePortfolioToAddress({
      fromAddress,
      recipientAddress,
      fromAsset,
      toAsset,
      requireRecipientAddress,
    });
    if (resolvedToAddress) return resolvedToAddress;
    if (
      !toAsset ||
      (!requireRecipientAddress &&
        !requiresPortfolioRecipientAddress(fromAsset, toAsset))
    ) {
      return undefined;
    }
    return resolvePortfolioQuotePlaceholderAddress(toAsset);
  };

  return {
    isValidPortfolioRecipientAddress,
    resolvePortfolioToAddress,
    resolvePortfolioQuoteToAddress,
  };
};
