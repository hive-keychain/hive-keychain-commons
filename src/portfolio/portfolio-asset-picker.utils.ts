import { evmChainIdToDecimalPathSegment } from '../evm/chain-id.utils';
import {
  PortfolioChainDisplay,
  PortfolioChainDisplayRecord,
  PortfolioEcosystem,
} from './portfolio-api.interface';
import { isDestinationOnlyPortfolioEcosystem } from './portfolio-recipient.utils';

export const HIVE_CHAIN_FILTER_VALUE = 'hive';
export const HIVE_ENGINE_CHAIN_FILTER_VALUE = 'hive_engine';
export const EVM_CHAIN_FILTER_PREFIX = 'evm:';

const HIVE_KEYCHAIN_SWAP_TARGET_SYMBOLS = new Set(['HIVE', 'HBD']);
const HIVE_EXTERNAL_BRIDGE_TARGET_SYMBOLS = new Set(['HIVE']);
const HIVE_SWAP_EXCLUDED_SYMBOLS = new Set(['HP']);

export type PortfolioPickerAsset = {
  assetId: string;
  ecosystem: PortfolioEcosystem;
  symbol: string;
  name: string;
  chainId: string | null;
  priceUsd?: number;
  rankScore?: number;
};

export const normalizePortfolioChainId = (
  chainId: string | null | undefined,
): string | null => {
  if (!chainId) return null;
  const trimmed = chainId.trim();
  if (!trimmed) return null;
  return evmChainIdToDecimalPathSegment(trimmed);
};

const portfolioChainsByNormalizedId = new WeakMap<
  PortfolioChainDisplayRecord,
  Map<string, PortfolioChainDisplay>
>();

const normalizeChainReference = (
  value: string | null | undefined,
): string | null => {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.toLowerCase() : null;
};

const getPortfolioChainsByNormalizedId = (
  portfolioChains: PortfolioChainDisplayRecord,
): Map<string, PortfolioChainDisplay> => {
  const cached = portfolioChainsByNormalizedId.get(portfolioChains);
  if (cached) return cached;
  const chainsById = new Map<string, PortfolioChainDisplay>();
  for (const chain of Object.values(portfolioChains)) {
    const normalizedId = chain.id.toLowerCase();
    if (!chainsById.has(normalizedId)) chainsById.set(normalizedId, chain);
  }
  portfolioChainsByNormalizedId.set(portfolioChains, chainsById);
  return chainsById;
};

export const resolvePortfolioChainDisplay = (
  chainId: string | null | undefined,
  portfolioChains: PortfolioChainDisplayRecord = {},
): PortfolioChainDisplay | undefined => {
  if (!chainId) return undefined;
  const directMatch =
    portfolioChains[chainId] ?? portfolioChains[chainId.toLowerCase()];
  if (directMatch) return directMatch;
  const normalizedChainId = normalizeChainReference(chainId);
  if (!normalizedChainId) return undefined;
  return getPortfolioChainsByNormalizedId(portfolioChains).get(normalizedChainId);
};

export const getPortfolioChainDisplayRankScore = (
  chain: PortfolioChainDisplay | undefined,
): number =>
  typeof chain?.rankScore === 'number' && Number.isFinite(chain.rankScore)
    ? chain.rankScore
    : 0;

export const getCanonicalAssetChainRankScore = (
  asset: Pick<PortfolioPickerAsset, 'ecosystem' | 'chainId'>,
  portfolioChains: PortfolioChainDisplayRecord = {},
): number => {
  if (asset.ecosystem === 'hive') {
    return getPortfolioChainDisplayRankScore(
      resolvePortfolioChainDisplay(HIVE_CHAIN_FILTER_VALUE, portfolioChains),
    );
  }
  if (asset.ecosystem === 'hive_engine') {
    return getPortfolioChainDisplayRankScore(
      resolvePortfolioChainDisplay(HIVE_ENGINE_CHAIN_FILTER_VALUE, portfolioChains),
    );
  }
  return getPortfolioChainDisplayRankScore(
    resolvePortfolioChainDisplay(asset.chainId, portfolioChains),
  );
};

export const buildCanonicalAssetChainFilterValue = (
  asset: Pick<PortfolioPickerAsset, 'ecosystem' | 'chainId'>,
): string | null => {
  if (asset.ecosystem === 'hive') return HIVE_CHAIN_FILTER_VALUE;
  if (asset.ecosystem === 'hive_engine') return HIVE_ENGINE_CHAIN_FILTER_VALUE;
  if (isDestinationOnlyPortfolioEcosystem(asset.ecosystem)) {
    const chainId = asset.chainId?.trim().toLowerCase();
    if (!chainId) return null;
    return `${asset.ecosystem}:${chainId}`;
  }
  const normalizedChainId = normalizePortfolioChainId(asset.chainId);
  if (!normalizedChainId) return null;
  return `${EVM_CHAIN_FILTER_PREFIX}${normalizedChainId}`;
};

export const getCanonicalAssetChainFilterIdentity = (filterValue: string): string => {
  if (
    filterValue === HIVE_CHAIN_FILTER_VALUE ||
    filterValue === HIVE_ENGINE_CHAIN_FILTER_VALUE
  ) {
    return filterValue;
  }
  const separatorIndex = filterValue.indexOf(':');
  if (separatorIndex === -1) return filterValue;
  return filterValue.slice(separatorIndex + 1);
};

export const isPortfolioSwapExcludedSymbol = (symbol: string): boolean =>
  HIVE_SWAP_EXCLUDED_SYMBOLS.has(symbol.toUpperCase());

export const isPortfolioSwapExcludedAsset = (
  asset: Pick<PortfolioPickerAsset, 'ecosystem' | 'symbol'>,
): boolean =>
  asset.ecosystem === 'hive' && isPortfolioSwapExcludedSymbol(asset.symbol);

const isHiveKeychainSwapTargetAsset = (
  asset: Pick<PortfolioPickerAsset, 'ecosystem' | 'symbol'>,
): boolean =>
  asset.ecosystem === 'hive' &&
  HIVE_KEYCHAIN_SWAP_TARGET_SYMBOLS.has(asset.symbol.toUpperCase());

const isHiveExternalBridgeTargetAsset = (
  asset: Pick<PortfolioPickerAsset, 'ecosystem' | 'symbol'>,
): boolean =>
  asset.ecosystem === 'hive' &&
  HIVE_EXTERNAL_BRIDGE_TARGET_SYMBOLS.has(asset.symbol.toUpperCase());

export const isEligibleToAssetForFromAsset = (
  fromAsset: PortfolioPickerAsset,
  toAsset: PortfolioPickerAsset,
): boolean => {
  if (fromAsset.assetId === toAsset.assetId) return false;
  if (isPortfolioSwapExcludedAsset(toAsset)) return false;
  switch (fromAsset.ecosystem) {
    case 'hive_engine':
      return (
        toAsset.ecosystem === 'hive_engine' || isHiveKeychainSwapTargetAsset(toAsset)
      );
    case 'hive': {
      const fromSymbol = fromAsset.symbol.toUpperCase();
      if (isPortfolioSwapExcludedSymbol(fromSymbol)) return false;
      if (fromSymbol === 'HBD') {
        return toAsset.ecosystem === 'hive' || toAsset.ecosystem === 'hive_engine';
      }
      return true;
    }
    case 'evm':
      return (
        toAsset.ecosystem === 'evm' ||
        isHiveExternalBridgeTargetAsset(toAsset) ||
        isDestinationOnlyPortfolioEcosystem(toAsset.ecosystem)
      );
    default:
      return false;
  }
};

export const filterToAssetsByFromAsset = <T extends PortfolioPickerAsset>(
  assets: readonly T[],
  fromAsset: T | undefined,
): T[] => {
  const swappableAssets = assets.filter((asset) => !isPortfolioSwapExcludedAsset(asset));
  if (!fromAsset) return swappableAssets;
  return swappableAssets.filter((asset) =>
    isEligibleToAssetForFromAsset(fromAsset, asset),
  );
};

const getCanonicalAssetPriceUsd = (asset: PortfolioPickerAsset): number =>
  typeof asset.priceUsd === 'number' && Number.isFinite(asset.priceUsd)
    ? asset.priceUsd
    : 0;

const getCanonicalAssetRankScore = (asset: PortfolioPickerAsset): number =>
  typeof asset.rankScore === 'number' && Number.isFinite(asset.rankScore)
    ? asset.rankScore
    : 0;

const compareCanonicalAssetsByPriceUsd = (
  left: PortfolioPickerAsset,
  right: PortfolioPickerAsset,
): number => {
  const priceDiff = getCanonicalAssetPriceUsd(right) - getCanonicalAssetPriceUsd(left);
  if (priceDiff !== 0) return priceDiff;
  return left.symbol.localeCompare(right.symbol);
};

const compareCanonicalAssetsByRank = (
  left: PortfolioPickerAsset,
  right: PortfolioPickerAsset,
  portfolioChains: PortfolioChainDisplayRecord = {},
): number => {
  const rankDiff = getCanonicalAssetRankScore(right) - getCanonicalAssetRankScore(left);
  if (rankDiff !== 0) return rankDiff;
  const chainRankDiff =
    getCanonicalAssetChainRankScore(right, portfolioChains) -
    getCanonicalAssetChainRankScore(left, portfolioChains);
  if (chainRankDiff !== 0) return chainRankDiff;
  return compareCanonicalAssetsByPriceUsd(left, right);
};

export const sortCanonicalAssetsByPriceUsd = <T extends PortfolioPickerAsset>(
  assets: readonly T[],
): T[] => [...assets].sort(compareCanonicalAssetsByPriceUsd);

type RankSortKey<T extends PortfolioPickerAsset> = {
  asset: T;
  rankScore: number;
  chainRankScore: number;
  priceUsd: number;
};

export const sortCanonicalAssetsByRank = <T extends PortfolioPickerAsset>(
  assets: readonly T[],
  portfolioChains: PortfolioChainDisplayRecord = {},
): T[] => {
  const rankedAssets = assets.map(
    (asset): RankSortKey<T> => ({
      asset,
      rankScore: getCanonicalAssetRankScore(asset),
      chainRankScore: getCanonicalAssetChainRankScore(asset, portfolioChains),
      priceUsd: getCanonicalAssetPriceUsd(asset),
    }),
  );
  rankedAssets.sort((left, right) => {
    const rankDiff = right.rankScore - left.rankScore;
    if (rankDiff !== 0) return rankDiff;
    const chainRankDiff = right.chainRankScore - left.chainRankScore;
    if (chainRankDiff !== 0) return chainRankDiff;
    const priceDiff = right.priceUsd - left.priceUsd;
    if (priceDiff !== 0) return priceDiff;
    return left.asset.symbol.localeCompare(right.asset.symbol);
  });
  return rankedAssets.map((entry) => entry.asset);
};

export type PortfolioEvmChainNameResolver = (
  chainId: string | null | undefined,
) => string | null | undefined;

export const resolveCanonicalAssetNetworkLabel = (
  asset: PortfolioPickerAsset,
  portfolioChains: PortfolioChainDisplayRecord = {},
  resolveEvmChainName: PortfolioEvmChainNameResolver = () => null,
): string => {
  if (asset.ecosystem === 'hive') return 'Hive';
  if (asset.ecosystem === 'hive_engine') return 'Hive Engine';
  const portfolioChain = resolvePortfolioChainDisplay(asset.chainId, portfolioChains);
  if (portfolioChain?.name) return portfolioChain.name;
  if (isDestinationOnlyPortfolioEcosystem(asset.ecosystem)) {
    if (asset.chainId) {
      return asset.chainId.charAt(0).toUpperCase() + asset.chainId.slice(1);
    }
    return asset.name || asset.symbol;
  }
  const chainName = resolveEvmChainName(asset.chainId);
  if (chainName) return chainName;
  return asset.chainId ?? '';
};

const getCanonicalAssetTextMatchRank = (
  text: string,
  normalizedFilter: string,
  baseRank: number,
): number => {
  const normalizedText = text.toLowerCase();
  if (normalizedText === normalizedFilter) return baseRank;
  if (normalizedText.startsWith(normalizedFilter)) return baseRank + 1;
  if (normalizedText.includes(normalizedFilter)) return baseRank + 2;
  return Number.POSITIVE_INFINITY;
};

const getCanonicalAssetTextFilterRank = (
  asset: PortfolioPickerAsset,
  filter: string,
  portfolioChains: PortfolioChainDisplayRecord,
  resolveEvmChainName: PortfolioEvmChainNameResolver,
): number => {
  const normalizedFilter = filter.trim().toLowerCase();
  if (!normalizedFilter) return 0;
  return Math.min(
    getCanonicalAssetTextMatchRank(asset.symbol, normalizedFilter, 0),
    getCanonicalAssetTextMatchRank(asset.name, normalizedFilter, 3),
    getCanonicalAssetTextMatchRank(
      resolveCanonicalAssetNetworkLabel(asset, portfolioChains, resolveEvmChainName),
      normalizedFilter,
      6,
    ),
  );
};

const matchesCanonicalAssetTextFilter = (
  asset: PortfolioPickerAsset,
  filter: string,
  portfolioChains: PortfolioChainDisplayRecord,
  resolveEvmChainName: PortfolioEvmChainNameResolver,
): boolean => {
  const normalizedFilter = filter.trim().toLowerCase();
  if (!normalizedFilter) return true;
  const normalizedNetwork = resolveCanonicalAssetNetworkLabel(
    asset,
    portfolioChains,
    resolveEvmChainName,
  ).toLowerCase();
  return (
    asset.symbol.toLowerCase().includes(normalizedFilter) ||
    asset.name.toLowerCase().includes(normalizedFilter) ||
    normalizedNetwork.includes(normalizedFilter)
  );
};

const matchesCanonicalAssetChainFilter = (
  asset: PortfolioPickerAsset,
  chainFilter: string,
): boolean => {
  if (!chainFilter) return true;
  const assetFilterValue = buildCanonicalAssetChainFilterValue(asset);
  if (!assetFilterValue) return false;
  if (assetFilterValue === chainFilter) return true;
  return (
    getCanonicalAssetChainFilterIdentity(assetFilterValue) ===
    getCanonicalAssetChainFilterIdentity(chainFilter)
  );
};

export const filterCanonicalAssets = <T extends PortfolioPickerAsset>(
  assets: readonly T[],
  options: {
    textFilter?: string;
    chainFilter?: string;
    maxResults?: number;
    portfolioChains?: PortfolioChainDisplayRecord;
  } = {},
  resolveEvmChainName: PortfolioEvmChainNameResolver = () => null,
): { assets: T[]; totalMatches: number } => {
  const maxResults = options.maxResults ?? Number.POSITIVE_INFINITY;
  const textFilter = options.textFilter ?? '';
  const portfolioChains = options.portfolioChains ?? {};
  const filteredAssets = assets.filter(
    (asset) =>
      matchesCanonicalAssetTextFilter(
        asset,
        textFilter,
        portfolioChains,
        resolveEvmChainName,
      ) && matchesCanonicalAssetChainFilter(asset, options.chainFilter ?? ''),
  );
  const sortedAssets = textFilter.trim()
    ? [...filteredAssets].sort((left, right) => {
        const textRankDiff =
          getCanonicalAssetTextFilterRank(
            left,
            textFilter,
            portfolioChains,
            resolveEvmChainName,
          ) -
          getCanonicalAssetTextFilterRank(
            right,
            textFilter,
            portfolioChains,
            resolveEvmChainName,
          );
        if (textRankDiff !== 0) return textRankDiff;
        return compareCanonicalAssetsByRank(left, right, portfolioChains);
      })
    : sortCanonicalAssetsByRank(filteredAssets, portfolioChains);
  return {
    assets: sortedAssets.slice(0, maxResults),
    totalMatches: filteredAssets.length,
  };
};
