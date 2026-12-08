export const SWAP_INCOMING_SYMBOL_PARAM = 'toSymbol';
export const SWAP_INCOMING_ECOSYSTEM_PARAM = 'toEcosystem';
export const SWAP_INCOMING_CHAIN_PARAM = 'toChainId';
export const SWAP_INCOMING_CONTRACT_PARAM = 'toContract';

export type PortfolioSwapIncomingToken = {
  symbol: string;
  ecosystem: 'hive' | 'evm';
  chainId?: string;
  contractAddress?: string;
};

type SearchParamsLike = {
  get(name: string): string | null;
  set(name: string, value: string): void;
  delete(name: string): void;
  toString(): string;
};

type SearchParamsCtor = new (init?: string) => SearchParamsLike;

/** Host supplies URLSearchParams so Hermes can inject a polyfill when needed. */
export const createSwapShortcutUtils = (
  URLSearchParamsCtor: SearchParamsCtor,
) => {
  const buildSwapIncomingTokenParams = (
    incomingToken?: PortfolioSwapIncomingToken,
  ): SearchParamsLike => {
    const params = new URLSearchParamsCtor();
    const symbol = incomingToken?.symbol.trim();
    if (symbol && incomingToken) {
      params.set(SWAP_INCOMING_SYMBOL_PARAM, symbol);
      params.set(SWAP_INCOMING_ECOSYSTEM_PARAM, incomingToken.ecosystem);
      const chainId = incomingToken.chainId?.trim();
      const contractAddress = incomingToken.contractAddress?.trim();
      if (chainId) {
        params.set(SWAP_INCOMING_CHAIN_PARAM, chainId);
      }
      if (contractAddress) {
        params.set(SWAP_INCOMING_CONTRACT_PARAM, contractAddress);
      }
    }
    return params;
  };

  const readSwapIncomingToken = (
    search: string,
  ): PortfolioSwapIncomingToken | null => {
    const params = new URLSearchParamsCtor(
      search.startsWith('?') ? search.slice(1) : search,
    );
    const symbol = params.get(SWAP_INCOMING_SYMBOL_PARAM)?.trim();
    const ecosystem = params.get(SWAP_INCOMING_ECOSYSTEM_PARAM);
    if (!symbol || (ecosystem !== 'hive' && ecosystem !== 'evm')) {
      return null;
    }

    const chainId = params.get(SWAP_INCOMING_CHAIN_PARAM)?.trim() ?? undefined;
    const contractAddress =
      params.get(SWAP_INCOMING_CONTRACT_PARAM)?.trim() ?? undefined;

    return {
      symbol,
      ecosystem,
      ...(chainId ? { chainId } : {}),
      ...(contractAddress ? { contractAddress } : {}),
    };
  };

  const clearSwapIncomingTokenParams = (search: string): SearchParamsLike => {
    const params = new URLSearchParamsCtor(
      search.startsWith('?') ? search.slice(1) : search,
    );
    params.delete(SWAP_INCOMING_SYMBOL_PARAM);
    params.delete(SWAP_INCOMING_ECOSYSTEM_PARAM);
    params.delete(SWAP_INCOMING_CHAIN_PARAM);
    params.delete(SWAP_INCOMING_CONTRACT_PARAM);
    return params;
  };

  return {
    buildSwapIncomingTokenParams,
    readSwapIncomingToken,
    clearSwapIncomingTokenParams,
  };
};
