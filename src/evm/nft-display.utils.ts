export type NftQuantityItem = {
  balance?: number;
  id: string | number;
  metadata?: { name?: string | null } | null;
};

export type NftQuantityCollection = {
  collection: ReadonlyArray<NftQuantityItem>;
};

export const getNftOwnedQuantity = (item: NftQuantityItem) =>
  typeof item.balance === 'number' ? item.balance : 1;

export const getCollectionOwnedQuantity = (collection: NftQuantityCollection) =>
  collection.collection.reduce(
    (total, item) => total + getNftOwnedQuantity(item),
    0,
  );

export const getNftDisplayName = (
  item: NftQuantityItem,
  collectionName?: string,
) => {
  const metadataName = item.metadata?.name?.trim();
  if (metadataName) {
    return metadataName;
  }
  const fallbackCollectionName = collectionName?.trim();
  return fallbackCollectionName
    ? `${fallbackCollectionName} #${item.id}`
    : `#${item.id}`;
};

export const namesMatch = (nftName: string, collectionName?: string) => {
  const normalizedCollectionName = collectionName?.trim().toLowerCase();
  return (
    !!normalizedCollectionName &&
    nftName.trim().toLowerCase() === normalizedCollectionName
  );
};

export const getNftContractExplorerUrl = (
  explorerBaseUrl: string | undefined,
  contractAddress: string,
): string | undefined => {
  if (!explorerBaseUrl) {
    return undefined;
  }
  return `${explorerBaseUrl.replace(/\/+$/, '')}/token/${contractAddress}`;
};

/** ERC-1155 metadata URIs substitute a 64-hex token id for `{id}`. */
export const getTokenIdForUriTemplate = (tokenId: string): string => {
  try {
    return BigInt(tokenId).toString(16).padStart(64, '0');
  } catch {
    return tokenId;
  }
};

export const substituteNftMetadataUriId = (uri: string, tokenId: string) =>
  uri.includes('{id}')
    ? uri.replace('{id}', getTokenIdForUriTemplate(tokenId))
    : uri;
