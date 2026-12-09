import { ERC20_TOKEN_TYPE, NATIVE_TOKEN_TYPE } from '../evm/token-identity.utils';

type PortfolioToken = {
  balance: bigint;
  tokenInfo: { priceUsd?: number | null } & (
    | { type: typeof NATIVE_TOKEN_TYPE }
    | {
        type: typeof ERC20_TOKEN_TYPE;
        decimals: number;
        verifiedContract?: boolean;
        possibleSpam?: boolean;
        isUserDefinedMetadata?: boolean;
      }
  );
};

type FormatUnits = (balance: bigint, decimals: number) => string;

export const getPortfolioTokenDecimals = ({ tokenInfo }: PortfolioToken): number =>
  tokenInfo.type === ERC20_TOKEN_TYPE ? Number(tokenInfo.decimals) : 18;

export const getPortfolioTokenUsdValue = (
  token: PortfolioToken,
  formatUnits: FormatUnits,
): number | null => {
  const price = token.tokenInfo.priceUsd;
  if (price == null || !Number.isFinite(price) || price === 0) return null;

  const value =
    Number(formatUnits(token.balance, getPortfolioTokenDecimals(token))) * price;
  return Number.isFinite(value) ? value : null;
};

/** The accounts matrix only includes trusted mainnet holdings with positive value. */
export const getPortfolioAccountTokenUsdValue = (
  chain: { testnet?: boolean },
  token: PortfolioToken,
  formatUnits: FormatUnits,
): number | null => {
  const { tokenInfo } = token;
  if (
    chain.testnet ||
    (tokenInfo.type === ERC20_TOKEN_TYPE &&
      (tokenInfo.possibleSpam ||
        tokenInfo.verifiedContract !== true ||
        tokenInfo.isUserDefinedMetadata))
  ) {
    return null;
  }
  const value = getPortfolioTokenUsdValue(token, formatUnits);
  return value !== null && value > 0 ? value : null;
};

export const sumKnownPortfolioUsdValues = (values: Iterable<number | null>): number | null => {
  let total: number | null = null;
  for (const value of values) {
    if (value !== null) total = (total ?? 0) + value;
  }
  return total;
};
