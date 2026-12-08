import type { EvmChain } from './chains.interface';

export enum EvmTransactionType {
  LEGACY = '0x0',
  EIP_155 = '0x1',
  EIP_1559 = '0x2',
  EIP_4844 = '0x3',
  EIP_7702 = '0x4',
}

export const UNSUPPORTED_BLOB_OR_DELEGATION_TRANSACTION_MESSAGE =
  'Keychain does not support EIP-4844 or EIP-7702 transactions';

const BLOB_OR_DELEGATION_FIELDS = [
  'authorizationList',
  'blobs',
  'blobVersionedHashes',
  'maxFeePerBlobGas',
] as const;

const normalizeTransactionType = (type: unknown): bigint | undefined => {
  if (typeof type === 'number' && Number.isFinite(type)) {
    return BigInt(type);
  }
  if (typeof type === 'bigint') {
    return type;
  }
  if (typeof type !== 'string') {
    return undefined;
  }
  const trimmed = type.trim();
  if (!/^0x[0-9a-fA-F]+$/.test(trimmed) && !/^\d+$/.test(trimmed)) {
    return undefined;
  }
  try {
    return BigInt(trimmed);
  } catch {
    return undefined;
  }
};

export const isBlobOrDelegationTransactionType = (type: unknown): boolean => {
  const normalized = normalizeTransactionType(type);
  return normalized === BigInt(3) || normalized === BigInt(4);
};

export const hasBlobOrDelegationFields = (transaction: unknown): boolean => {
  if (!transaction || typeof transaction !== 'object') {
    return false;
  }
  const record = transaction as Record<string, unknown>;
  return BLOB_OR_DELEGATION_FIELDS.some((field) => record[field] != null);
};

export const hasUnsupportedTransactionPayload = (
  transaction: unknown,
): boolean =>
  hasBlobOrDelegationFields(transaction) ||
  isBlobOrDelegationTransactionType(
    transaction && typeof transaction === 'object'
      ? (transaction as { type?: unknown }).type
      : undefined,
  );

/** Saved wallet defaults can still reference types no longer supported for sends. */
export const coerceWalletTransactionType = (
  type: EvmTransactionType,
): EvmTransactionType =>
  isBlobOrDelegationTransactionType(type) ? EvmTransactionType.EIP_1559 : type;

export const getAllTransactionTypes = () => Object.values(EvmTransactionType);

const coerceSignedTransactionType = (type: number) =>
  isBlobOrDelegationTransactionType(type)
    ? Number(EvmTransactionType.EIP_1559)
    : type;

export const getTransactionType = (
  requestType: number | null | undefined,
  gasFee?: { type: EvmTransactionType },
) => {
  if (gasFee?.type !== undefined)
    return coerceSignedTransactionType(Number(gasFee.type));
  if (requestType != null)
    return coerceSignedTransactionType(Number(requestType));
  return undefined;
};

export const getTransactionData = (data: string | null | undefined) =>
  data == null ? undefined : data === '' ? '0x' : data;

// Use the caller's Decimal precision; a positive fraction of a wei rounds up.
export const weiFromDecimalGwei = (gwei: {
  mul(
    scale: string,
  ): {
    lte(value: number): boolean;
    ceil(): { toFixed(places: number): string };
  };
}) => {
  const wei = gwei.mul('1000000000');
  return wei.lte(0) ? BigInt(0) : BigInt(wei.ceil().toFixed(0));
};

export interface ProviderTransactionData<Chain = EvmChain> {
  abi?: any;
  method?: string;
  signature?: string;
  args?: any[];
  to?: string;
  from: string;
  decodedData?: {
    receiverAddress: string;
    amount: number;
  };
  data: string;
  type: EvmTransactionType;
  value: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  gasPrice?: string;
  gasLimit?: number;
  accessList?: any[];
  nonce?: number;
  chain?: Chain;
}

export enum EvmTransactionResolvedStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  REVERTED = 'reverted',
  CANCELED = 'canceled',
}

export interface EvmTransactionResolvedPayload<DisplayItem = unknown> {
  chainId: string;
  from: string;
  hash: string;
  status: EvmTransactionResolvedStatus;
  transactionResponseParams?: any;
  transactionReceiptParams?: any;
  displayItem?: DisplayItem;
  errorMessage?: string;
}

interface ResponseFields {
  data?: string | Uint8Array | null;
  type: number;
  from: string;
  to?: string | null;
  nonce: number;
  value?: bigint | null;
  gasLimit?: bigint | null;
  maxFeePerGas?: bigint | null;
  maxPriorityFeePerGas?: bigint | null;
  gasPrice?: bigint | null;
}

// Keep the host encoder's byte padding and errors; these are not RPC quantities.
export const providerTransactionDataFromResponse = (
  tx: ResponseFields,
  {
    hexlify,
    toBeHex,
  }: {
    hexlify: (data: Uint8Array) => string;
    toBeHex: (value: bigint) => string;
  },
): Omit<ProviderTransactionData, 'chain'> => {
  const rawData = tx.data;
  let data = '';
  if (rawData != null && rawData !== '0x') {
    data = typeof rawData === 'string' ? rawData : hexlify(rawData);
  }
  const isEip1559 =
    tx.type === 2 ||
    (tx.maxFeePerGas != null && tx.maxPriorityFeePerGas != null);
  const out: Omit<ProviderTransactionData, 'chain'> = {
    from: tx.from,
    data,
    type: isEip1559 ? EvmTransactionType.EIP_1559 : EvmTransactionType.LEGACY,
    value: tx.value != null ? toBeHex(tx.value) : '0x0',
    nonce: Number(tx.nonce),
  };
  if (tx.to) out.to = tx.to;
  if (tx.gasLimit != null) out.gasLimit = Number(tx.gasLimit);
  if (tx.maxFeePerGas != null) out.maxFeePerGas = toBeHex(tx.maxFeePerGas);
  if (tx.maxPriorityFeePerGas != null)
    out.maxPriorityFeePerGas = toBeHex(tx.maxPriorityFeePerGas);
  if (tx.gasPrice != null && tx.maxFeePerGas == null)
    out.gasPrice = toBeHex(tx.gasPrice);
  return out;
};
