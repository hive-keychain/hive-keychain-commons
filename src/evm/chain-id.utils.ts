export type ChainIdBinding = 'match' | 'mismatch' | 'absent';

/** Endpoint probes compare the returned string case-insensitively, without numeric coercion. */
export const matchesRpcChainId = (reported: unknown, expected: string): boolean =>
  typeof reported === 'string' &&
  typeof expected === 'string' &&
  reported.toLowerCase() === expected.toLowerCase();

const parseChainId = (value: unknown): bigint | null => {
  if (typeof value === 'bigint') {
    return value >= BigInt(0) ? value : null;
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
      return null;
    }
    return BigInt(value);
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (/^0x[0-9a-fA-F]+$/.test(trimmed) || /^[0-9]+$/.test(trimmed)) {
    try {
      return BigInt(trimmed);
    } catch {
      return null;
    }
  }

  return null;
};

export const compareChainIds = (
  requested: unknown,
  connected: unknown,
): ChainIdBinding => {
  const requestedChainId = parseChainId(requested);
  const connectedChainId = parseChainId(connected);
  if (requestedChainId === null || connectedChainId === null) {
    return 'absent';
  }
  return requestedChainId === connectedChainId ? 'match' : 'mismatch';
};

export const toHexChainId = (value: unknown): string | null => {
  const chainId = parseChainId(value);
  if (chainId === null) {
    return null;
  }
  return `0x${chainId.toString(16)}`;
};

export const toDecimalChainId = (value: unknown): string | null => {
  const chainId = parseChainId(value);
  if (chainId === null) {
    return null;
  }
  return chainId.toString();
};

export const normalizeEvmChainIdInput = (input: string): string => {
  const trimmed = input.trim();
  if (/^0x[0-9a-fA-F]+$/.test(trimmed) || /^[0-9]+$/.test(trimmed)) {
    return `0x${BigInt(trimmed).toString(16)}`;
  }
  throw new Error('invalid_chain_id');
};

/** Direct light-node routes expect a decimal chain id in the path, not hex (`0x…`). */
export const evmChainIdToDecimalPathSegment = (
  chainId: string | number,
): string => {
  if (typeof chainId === 'number' && Number.isFinite(chainId)) {
    return String(Math.trunc(chainId));
  }
  const normalizedChainId = String(chainId).trim();
  if (/^0x[0-9a-fA-F]+$/i.test(normalizedChainId)) {
    return BigInt(normalizedChainId).toString();
  }
  const numericChainId = Number(normalizedChainId);
  if (Number.isFinite(numericChainId)) {
    return String(Math.trunc(numericChainId));
  }
  return normalizedChainId;
};
