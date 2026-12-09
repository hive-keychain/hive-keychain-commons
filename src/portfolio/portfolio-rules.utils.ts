import type { PortfolioMode } from './portfolio-api.interface';

export type PortfolioFeatureState = 'activated' | 'deactivated' | 'comingSoon';

export type PortfolioFeatureFlags = {
  swapBridge: PortfolioFeatureState;
  buy: PortfolioFeatureState;
  sell: PortfolioFeatureState;
};

export type PortfolioNavSection = 'portfolio' | 'buy' | 'sell' | 'swap' | 'history';
export type PortfolioFeatureSection = PortfolioNavSection | 'bridge';

const isPortfolioFeatureVisible = (state: PortfolioFeatureState): boolean =>
  state === 'activated' || state === 'comingSoon';

const isPortfolioFeatureActivated = (state: PortfolioFeatureState): boolean =>
  state === 'activated';

export const getPortfolioSectionFeatureState = (
  section: PortfolioFeatureSection,
  features: PortfolioFeatureFlags,
): PortfolioFeatureState | null => {
  if (section === 'buy') return features.buy;
  if (section === 'sell') return features.sell;
  if (section === 'swap' || section === 'bridge') return features.swapBridge;
  return null;
};

export const resolveVisiblePortfolioSections = (
  features: PortfolioFeatureFlags,
): PortfolioNavSection[] => {
  const sections: PortfolioNavSection[] = ['portfolio'];
  if (isPortfolioFeatureVisible(features.swapBridge)) sections.push('swap');
  if (isPortfolioFeatureVisible(features.buy)) sections.push('buy');
  if (isPortfolioFeatureVisible(features.sell)) sections.push('sell');
  if (
    isPortfolioFeatureActivated(features.buy) ||
    isPortfolioFeatureActivated(features.sell) ||
    isPortfolioFeatureActivated(features.swapBridge)
  ) {
    sections.push('history');
  }
  return sections;
};

/** null marks a preview; an explicitly supplied placeholder address is a real recipient. */
export type PortfolioSwapQuoteRecipient = string | null | undefined;

export const resolvePortfolioSwapQuoteRecipient = (
  mode: PortfolioMode,
  requiresRecipientInput: boolean,
  resolvedToAddress: string | undefined,
): PortfolioSwapQuoteRecipient =>
  mode === 'swap' && requiresRecipientInput ? resolvedToAddress ?? null : undefined;

export const resolvePortfolioQuoteAction = (
  swapRecipient: PortfolioSwapQuoteRecipient,
  providerCanExecute: boolean,
): 'validate_recipient' | 'execute' | 'unavailable' => {
  if (swapRecipient === null) return 'validate_recipient';
  return providerCanExecute ? 'execute' : 'unavailable';
};

export type ExecutablePortfolioQuote = {
  quoteId: string;
  provider: string;
  executionType: string;
  routeMetadata: Record<string, unknown> | null;
  redirectUrl: string | null;
  transaction: unknown;
};

const canExecuteDeferredKeychainSwapQuote = (
  quote: ExecutablePortfolioQuote,
): boolean => {
  if (quote.provider !== 'keychain_swap' || quote.executionType !== 'in_app') {
    return false;
  }
  const metadata = quote.routeMetadata;
  if (!metadata) return false;
  const steps = metadata.steps;
  const account = metadata.account;
  const slippage = metadata.slippage;
  return (
    Array.isArray(steps) &&
    steps.length > 0 &&
    typeof account === 'string' &&
    account.trim().length > 0 &&
    typeof slippage === 'number' &&
    Number.isFinite(slippage)
  );
};

export const canExecutePortfolioQuote = (
  quote: ExecutablePortfolioQuote,
): boolean => {
  if (canExecuteDeferredKeychainSwapQuote(quote)) return true;
  if (quote.executionType === 'in_app') return Boolean(quote.transaction);
  return quote.executionType === 'redirect' || Boolean(quote.redirectUrl);
};

export const resolveExecutablePortfolioQuoteId = (
  quotes: readonly ExecutablePortfolioQuote[],
  preferredQuoteId?: string,
): string => {
  if (preferredQuoteId) {
    const preferredQuote = quotes.find(
      (quote) => quote.quoteId === preferredQuoteId,
    );
    if (preferredQuote && canExecutePortfolioQuote(preferredQuote)) {
      return preferredQuoteId;
    }
  }
  return (
    quotes.find((quote) => canExecutePortfolioQuote(quote))?.quoteId ??
    quotes[0]?.quoteId ??
    ''
  );
};

type UrlLike = { protocol: string; pathname: string };
type UrlCtor = new (value: string) => UrlLike;

export const createPortfolioUrlRules = (URLCtor: UrlCtor) => {
  const resolveSafePortfolioExternalUrl = (
    url: string | null | undefined,
    allowMailto = false,
  ): string | null => {
    const trimmedUrl = url?.trim();
    if (!trimmedUrl) return null;
    try {
      const parsedUrl = new URLCtor(trimmedUrl);
      const isAllowed =
        parsedUrl.protocol === 'https:' ||
        (allowMailto &&
          parsedUrl.protocol === 'mailto:' &&
          Boolean(parsedUrl.pathname.trim()));
      return isAllowed ? trimmedUrl : null;
    } catch {
      return null;
    }
  };

  const resolvePortfolioExecutionRedirectUrl = (
    execution: { redirectUrl?: string | null },
    quote?: { redirectUrl?: string | null },
  ): string | null =>
    resolveSafePortfolioExternalUrl(
      execution.redirectUrl ?? quote?.redirectUrl ?? null,
    );

  return {
    resolveSafePortfolioExternalUrl,
    resolvePortfolioExecutionRedirectUrl,
  };
};

const parseComparableAmount = (value: string): number =>
  Number(value.replace(/,/g, '').trim());

export const canFillPortfolioMinimumAmount = ({
  fillAmount,
  availableBalance,
  skipBalanceCheck = false,
}: {
  fillAmount: string | undefined;
  availableBalance: string | null | undefined;
  skipBalanceCheck?: boolean;
}): boolean => {
  if (!fillAmount?.trim()) return false;
  if (skipBalanceCheck) return true;
  if (availableBalance == null || availableBalance.trim() === '') return false;
  const minimum = parseComparableAmount(fillAmount);
  const balance = parseComparableAmount(availableBalance);
  return Number.isFinite(minimum) && Number.isFinite(balance) && balance >= minimum;
};

export type PortfolioLocalizedMessage = {
  key: string;
  params?: string[];
  fillAmount?: string;
};

export type PortfolioAmountHints = {
  blocked: ReadonlyArray<{
    provider: { id: string; name: string | null };
  }>;
  nextUnlock: {
    amount: string;
    direction: 'increase' | 'decrease';
    additionalProviderCount: number;
    providers: readonly string[];
  } | null;
};

export const resolvePortfolioQuoteAmountHint = (
  amountHints: PortfolioAmountHints | null | undefined,
): PortfolioLocalizedMessage | null => {
  const nextUnlock = amountHints?.nextUnlock;
  if (!nextUnlock?.amount.trim()) return null;
  const providerId = nextUnlock.providers[0];
  const namedProvider =
    nextUnlock.additionalProviderCount === 1 && providerId
      ? amountHints?.blocked.find((entry) => entry.provider.id === providerId)
          ?.provider
      : undefined;
  const providerLabel =
    namedProvider?.name?.trim() || namedProvider?.id.replace(/_/g, ' ') || '';
  if (providerLabel) {
    return {
      key:
        nextUnlock.direction === 'decrease'
          ? 'portfolio_amount_hint_decrease_provider'
          : 'portfolio_amount_hint_increase_provider',
      params: [nextUnlock.amount, providerLabel],
      fillAmount: nextUnlock.amount,
    };
  }
  return {
    key:
      nextUnlock.direction === 'decrease'
        ? 'portfolio_amount_hint_decrease'
        : 'portfolio_amount_hint_increase',
    params: [nextUnlock.amount, String(nextUnlock.additionalProviderCount)],
    fillAmount: nextUnlock.amount,
  };
};

export type PortfolioRequiredApproval = {
  spender: string;
  amount: string;
  tokenAddress: string;
};

/** Compare a live allowance with the quote's required approval. */
export const getRequiredErc20Approval = ({
  spender,
  amount,
  tokenAddress,
  allowance,
}: {
  spender?: string | null;
  amount?: string | null;
  tokenAddress?: string | null;
  allowance: bigint;
}): PortfolioRequiredApproval | null => {
  if (!spender || !amount || !tokenAddress) return null;
  const requiredAmount = BigInt(amount);
  if (requiredAmount <= BigInt(0)) return null;
  if (allowance >= requiredAmount) return null;
  return { spender, amount, tokenAddress };
};
