import { EvmTransactionResolvedStatus } from './transaction-data.utils';

export const EVM_TX_NOTIFICATION_ID_PREFIX = 'evm-tx';

export const getTransactionNotificationId = (
  chainId: string | number | bigint,
  hash: string,
) => `${EVM_TX_NOTIFICATION_ID_PREFIX}:${chainId}:${hash}`;

export const isEvmTransactionNotificationId = (notificationId: string) =>
  notificationId.startsWith(`${EVM_TX_NOTIFICATION_ID_PREFIX}:`);

/** Map ethers wait() replacement and receipt failures to resolved statuses. */
export const getResolvedStatusFromWaitError = (
  error: {
    code?: unknown;
    reason?: unknown;
    receipt?: { status?: number | null } | null;
  } | null,
): EvmTransactionResolvedStatus => {
  if (error?.code === 'TRANSACTION_REPLACED') {
    if (error?.reason === 'cancelled') {
      return EvmTransactionResolvedStatus.CANCELED;
    }
    if (error?.receipt?.status === 0) {
      return EvmTransactionResolvedStatus.REVERTED;
    }
    return EvmTransactionResolvedStatus.SUCCESS;
  }

  if (error?.receipt?.status === 0) {
    return EvmTransactionResolvedStatus.REVERTED;
  }

  return EvmTransactionResolvedStatus.FAILED;
};
