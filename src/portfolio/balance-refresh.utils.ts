export const PORTFOLIO_EVM_BALANCE_REFRESH_DEBOUNCE_MS = 1500;

export const EVM_TRANSACTION_RESOLVED_COMMAND = 'evmTransactionResolved';
export const EVM_INCOMING_TRANSACTION_COMMAND = 'evmIncomingTransaction';

export type PortfolioEvmBalanceRefreshMessage = {
  command?: string;
  value?: {
    from?: string;
    address?: string;
  };
};

export const resolvePortfolioEvmBalanceRefreshAddress = (
  message: PortfolioEvmBalanceRefreshMessage,
): string | undefined => {
  if (message.command === EVM_TRANSACTION_RESOLVED_COMMAND) {
    const from = message.value?.from?.trim().toLowerCase();
    return from || undefined;
  }
  if (message.command === EVM_INCOMING_TRANSACTION_COMMAND) {
    const address = message.value?.address?.trim().toLowerCase();
    return address || undefined;
  }
  return undefined;
};

export const shouldRefreshPortfolioBalancesForEvmAddress = (
  eventAddress: string | undefined,
  selectedEvmAddress: string | undefined,
): boolean => {
  if (!eventAddress || !selectedEvmAddress) return false;
  return eventAddress === selectedEvmAddress.trim().toLowerCase();
};
