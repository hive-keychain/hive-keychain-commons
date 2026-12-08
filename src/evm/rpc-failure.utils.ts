/** Transport or node failure for which trying another endpoint may help. */
export const isEvmRpcInfrastructureFailure = (err: unknown): boolean => {
  if (err == null) return false;
  if (typeof err !== 'object') return true;
  const e = err as { code?: string; message?: string; shortMessage?: string };
  switch (e.code) {
    case 'NETWORK_ERROR':
    case 'SERVER_ERROR':
    case 'TIMEOUT':
    case 'UNKNOWN_ERROR':
      return true;
  }
  const text = [e.message, e.shortMessage].filter(Boolean).join(' ').toLowerCase();
  return [
    'fetch', 'network', '429', 'too many requests', 'rate limit', 'ratelimit',
    'econnrefused', 'etimedout', 'socket', 'timeout', '503', '502', '504',
  ].some((term) => text.includes(term));
};
