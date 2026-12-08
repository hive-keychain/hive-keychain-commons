import { SwapStatus } from '../swaps/swap.interface';

export const buildHiveSwapEstimatePath = (
  startToken: string,
  endToken: string,
  amount: string,
): string | null => {
  if (startToken && endToken && amount.length && parseFloat(amount) > 0) {
    return `token-swap/estimate/${startToken}/${endToken}/${parseFloat(amount)}`;
  }
  return null;
};

export const buildHiveSwapSaveBody = <TStep>({
  steps,
  slipperage,
  startToken,
  endToken,
  amount,
  username,
  partnerFee,
  partnerUsername,
}: {
  steps: TStep[];
  slipperage: number;
  startToken: string;
  endToken: string;
  amount: number;
  username: string;
  partnerFee?: number;
  partnerUsername?: string;
}) => ({
  slipperage,
  steps,
  startToken,
  endToken,
  amount,
  username,
  partnerFee,
  partnerUsername,
});

export const shouldIncludeHiveSwapHistoryItem = (swap: {
  status: string;
  transferInitiated?: boolean;
}): boolean =>
  !(swap.status === SwapStatus.PENDING && !swap.transferInitiated);
