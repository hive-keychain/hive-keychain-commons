export const MAX_REQUEST_BYTES = 256 * 1024;
export const HIVE_TRANSACTION_BYTES = 128 * 1024;
export const EVM_TRANSACTION_BYTES = 200 * 1024;
export const EVM_MESSAGE_SIGN_BYTES = 1024 * 1024;

const EVM_TRANSACTION_METHODS = new Set([
  'eth_sendTransaction',
  'wallet_sendCalls',
]);

const EVM_MESSAGE_SIGN_METHODS = new Set([
  'personal_sign',
  'eth_sign',
  'eth_signTypedData',
  'eth_signTypedData_v1',
  'eth_signTypedData_v3',
  'eth_signTypedData_v4',
]);

const encodeUtf8Bytes = (value: string): number => {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).byteLength;
  }
  let bytes = 0;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x7f) bytes += 1;
    else if (code <= 0x7ff) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i += 1;
    } else bytes += 3;
  }
  return bytes;
};

export const getJsonByteSize = (value: unknown): number | null => {
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) return null;
    return encodeUtf8Bytes(serialized);
  } catch {
    return null;
  }
};

export const isValidRequestId = (requestId: unknown): requestId is number =>
  typeof requestId === 'number' &&
  Number.isSafeInteger(requestId) &&
  requestId > 0;

export const getMaxRequestBytes = (
  chain: 'hive' | 'evm',
  method: string,
): number | null => {
  if (chain === 'hive') {
    return method === 'signBuffer' ? null : HIVE_TRANSACTION_BYTES;
  }
  if (EVM_TRANSACTION_METHODS.has(method)) return EVM_TRANSACTION_BYTES;
  if (EVM_MESSAGE_SIGN_METHODS.has(method)) return EVM_MESSAGE_SIGN_BYTES;
  return MAX_REQUEST_BYTES;
};

export const getRequestPayloadSize = (
  value: unknown,
  maxBytes: number | null = MAX_REQUEST_BYTES,
) => {
  const byteSize = getJsonByteSize(value);
  return {
    byteSize,
    isValid: byteSize !== null && (maxBytes === null || byteSize <= maxBytes),
  };
};
