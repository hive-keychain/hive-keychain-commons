import { EvmGasPriceErrorUtils } from './evm-gas-price-error.utils';
import type {
  EvmSubmissionTransaction,
  EvmTransactionSubmission,
} from './transaction-submission.interface';

type Reservation = Pick<EvmTransactionSubmission, 'from' | 'chainId' | 'nonce'>;

/** The reservation holds a lowercase sender and canonical chain quantity. */
export const matchesReservedTransaction = (
  record: Reservation,
  index: number,
  transaction: { from: string | null; chainId: bigint; nonce: number },
): boolean =>
  transaction.from?.toLowerCase() === record.from &&
  transaction.chainId === BigInt(record.chainId) &&
  transaction.nonce === record.nonce + index;

type DecodedCall = { to: string | null; value: bigint; data: string };

export const hasSameSubmissionCall = (first: DecodedCall, second: DecodedCall) =>
  first.to === second.to &&
  first.value === second.value &&
  first.data === second.data;

export const isSubmissionFinished = (record: EvmTransactionSubmission) =>
  record.transactions?.every((tx) => tx.receipt || tx.failed) === true;

export const blocksNonceReservation = (record: EvmTransactionSubmission) =>
  !record.transactions ||
  record.transactions.some(
    (tx) => !tx.broadcast && !tx.nonceConsumed && !tx.receipt && !tx.failed,
  );

export const getNextSubmissionNonce = (
  pendingNonce: number,
  related: readonly EvmTransactionSubmission[],
) => {
  let next = pendingNonce;
  for (const record of related) {
    record.transactions?.forEach((tx, index) => {
      if (!tx.failed) next = Math.max(next, record.nonce + index + 1);
    });
  }
  return next;
};

/** Journal records carry canonical scope fields; a batch can start at any nonce. */
export const getSubmissionAtNonce = (
  candidate: EvmTransactionSubmission,
  record: Reservation,
  index: number,
) =>
  candidate.from === record.from && candidate.chainId === record.chainId
    ? candidate.transactions?.[record.nonce + index - candidate.nonce]
    : undefined;

export const hasLaterCommittedReplacement = (
  records: readonly EvmTransactionSubmission[],
  record: EvmTransactionSubmission,
  index: number,
) => {
  const recordIndex = records.indexOf(record);
  return records.some((candidate, candidateIndex) => {
    if (candidateIndex <= recordIndex) return false;
    const tx = getSubmissionAtNonce(candidate, record, index);
    return !!tx && !tx.failed;
  });
};

export const isDefinitiveSubmissionError = (error: unknown): boolean => {
  const code = (error as { code?: unknown } | null)?.code;
  return (
    code === 'INSUFFICIENT_FUNDS' ||
    code === 'INVALID_ARGUMENT' ||
    code === 'CALL_EXCEPTION' ||
    code === 'REPLACEMENT_UNDERPRICED' ||
    EvmGasPriceErrorUtils.isInsufficientGasPriceError(error)
  );
};

/** Unknown outcomes must keep the same committed hashes available for recovery. */
export const getRejectedSubmissionSuffix = (
  transactions: readonly EvmSubmissionTransaction[],
  index: number,
  error: unknown,
): EvmSubmissionTransaction[] | undefined =>
  isDefinitiveSubmissionError(error)
    ? transactions.slice(index).filter((tx) => !tx.broadcast)
    : undefined;
