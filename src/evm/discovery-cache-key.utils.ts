import { evmChainIdToDecimalPathSegment } from './chain-id.utils';

export type DiscoveryCacheEntry<T> = {
  updatedAt: number;
  response: T;
};

export const normalizeDiscoveryChainKey = (chainId: string | number): string =>
  evmChainIdToDecimalPathSegment(chainId).toLowerCase();

export const normalizeDiscoveryWalletKey = (walletAddress: string): string =>
  walletAddress.toLowerCase();

export const readDiscoveryCacheEntry = <T>(
  cache: Record<string, Record<string, DiscoveryCacheEntry<T>>> | null | undefined,
  chainId: string | number,
  walletAddress: string,
): DiscoveryCacheEntry<T> | null => {
  const chainKey = normalizeDiscoveryChainKey(chainId);
  const walletKey = normalizeDiscoveryWalletKey(walletAddress);
  return cache?.[chainKey]?.[walletKey] ?? null;
};
