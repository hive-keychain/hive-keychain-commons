export const NATIVE_TOKEN_PLACEHOLDER_ADDRESS =
  '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';

export const isNativeTokenPlaceholderAddress = (address?: string) =>
  address?.trim().toLowerCase() === NATIVE_TOKEN_PLACEHOLDER_ADDRESS;

export const normalizeTokenFilterAddress = (address: string) =>
  address.trim().toLowerCase();

export const normalizeCustomWalletKey = (walletAddress: string) =>
  walletAddress.toLowerCase();

export const normalizeOptionalCoingeckoId = (value: string | undefined) => {
  const normalizedValue = value?.trim();
  return normalizedValue?.length ? normalizedValue : undefined;
};

export const normalizeCustomNftTokenId = (tokenId: string) => {
  const trimmedTokenId = tokenId.trim();
  if (!trimmedTokenId.length) {
    return '';
  }
  try {
    return BigInt(trimmedTokenId).toString(10);
  } catch {
    return trimmedTokenId;
  }
};

/** Checksum when the host accepts the address; otherwise keep the trimmed input. */
export const createTokenAddressUtils = ({
  isAddress,
  getAddress,
}: {
  isAddress: (value: string) => boolean;
  getAddress: (value: string) => string;
}) => {
  const normalizeCustomTokenAddress = (address: string) => {
    const trimmedAddress = address.trim();
    if (!trimmedAddress.length) {
      return '';
    }
    return isAddress(trimmedAddress) ? getAddress(trimmedAddress) : trimmedAddress;
  };

  return { normalizeCustomTokenAddress };
};

export type TokenVisibilityPreferences = {
  displayNonVerifiedContracts: boolean;
  displayPossibleSpam: boolean;
};

export type VisibleTokenInfo = {
  type: string;
  contractAddress?: string;
  verifiedContract?: boolean;
  possibleSpam?: boolean;
};

export const NATIVE_TOKEN_TYPE = 'NATIVE';
export const ERC20_TOKEN_TYPE = 'ERC20';

export const filterVisibleTokens = <T extends { tokenInfo: VisibleTokenInfo }>(
  tokens: readonly T[],
  preferences: TokenVisibilityPreferences,
  options: {
    customTokenAddresses?: readonly string[];
    hiddenAutoDetectedTokenAddresses?: readonly string[];
  } = {},
): T[] => {
  const hiddenAutoDetectedTokenAddresses = new Set(
    (options.hiddenAutoDetectedTokenAddresses ?? [])
      .map(normalizeTokenFilterAddress)
      .filter(Boolean),
  );
  const customTokenAddresses = new Set(
    (options.customTokenAddresses ?? [])
      .map(normalizeTokenFilterAddress)
      .filter(Boolean),
  );

  return tokens.filter((token) => {
    if (token.tokenInfo.type === NATIVE_TOKEN_TYPE) {
      return true;
    }

    const erc20Address =
      token.tokenInfo.type === ERC20_TOKEN_TYPE && token.tokenInfo.contractAddress
        ? normalizeTokenFilterAddress(token.tokenInfo.contractAddress)
        : '';
    if (erc20Address && hiddenAutoDetectedTokenAddresses.has(erc20Address)) {
      return false;
    }
    if (erc20Address && customTokenAddresses.has(erc20Address)) {
      return true;
    }
    if (
      !preferences.displayNonVerifiedContracts &&
      !token.tokenInfo.verifiedContract
    ) {
      return false;
    }
    if (!preferences.displayPossibleSpam && token.tokenInfo.possibleSpam) {
      return false;
    }
    return true;
  });
};

export const mergeCustomErc20TokenInfos = <
  T extends { type: string; contractAddress?: string },
>(
  tokenInfos: readonly T[],
  customTokenInfos: readonly T[],
): T[] => {
  const existingAddresses = new Set(
    tokenInfos
      .filter((tokenInfo) => tokenInfo.type === ERC20_TOKEN_TYPE)
      .map((tokenInfo) => tokenInfo.contractAddress?.toLowerCase())
      .filter((address): address is string => !!address),
  );

  return [
    ...tokenInfos,
    ...customTokenInfos.filter(
      (tokenInfo) =>
        !tokenInfo.contractAddress ||
        !existingAddresses.has(tokenInfo.contractAddress.toLowerCase()),
    ),
  ];
};

export type PricedToken = {
  type: string;
  priceUsd?: number | null;
  decimals?: number;
};

/** Native tokens stay first. Remaining tokens sort by USD value descending. */
export const sortTokensByUsdValue = <
  T extends { balance: bigint; tokenInfo: PricedToken },
>(
  tokens: readonly T[],
  formatUnits: (value: bigint, decimals: number) => string,
): T[] =>
  [...tokens].sort((tokenA, tokenB) => {
    if (tokenA.tokenInfo.type === NATIVE_TOKEN_TYPE) return -1;
    if (tokenB.tokenInfo.type === NATIVE_TOKEN_TYPE) return 1;
    const valueOf = (token: T) =>
      (token.tokenInfo.priceUsd ?? 0) *
      Number(
        formatUnits(token.balance, token.tokenInfo.decimals ?? 18),
      );
    return valueOf(tokenB) - valueOf(tokenA);
  });

export const getTotalBalanceInUsd = <
  T extends { balance: bigint; tokenInfo: PricedToken },
>(
  tokens: readonly T[],
  formatUnits: (value: bigint, decimals: number) => string,
) =>
  tokens.reduce((total, token) => {
    const price = token.tokenInfo.priceUsd ?? 0;
    const decimals =
      token.tokenInfo.type === ERC20_TOKEN_TYPE
        ? Number(token.tokenInfo.decimals ?? 18)
        : 18;
    return total + price * Number(formatUnits(token.balance, decimals));
  }, 0);
