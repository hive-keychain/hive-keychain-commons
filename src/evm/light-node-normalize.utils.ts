export type LightNodeSecurityCheck = {
  isMalicious: boolean;
  reasons: string[];
  stale: boolean;
  isRugPull?: boolean;
  isRugPullReason?: string[];
};

export const normalizeNonEmptyString = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const normalizedValue = value.trim();
  return normalizedValue.length ? normalizedValue : undefined;
};

export const normalizeCoingeckoIdFromPayload = (
  payload: unknown,
  keys: string[],
): string | undefined => {
  const directValue = normalizeNonEmptyString(payload);
  if (directValue) {
    return directValue;
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return undefined;
  }

  const record = payload as Record<string, unknown>;
  for (const key of keys) {
    const value = normalizeNonEmptyString(record[key]);
    if (value) {
      return value;
    }
  }

  return undefined;
};

export const normalizeProxyTarget = (
  proxyTarget: unknown,
  depth = 0,
): string | null => {
  if (depth > 2 || proxyTarget == null) {
    return null;
  }

  if (typeof proxyTarget === 'string') {
    const normalizedProxyTarget = proxyTarget.trim();
    return normalizedProxyTarget.length ? normalizedProxyTarget : null;
  }

  if (Array.isArray(proxyTarget)) {
    return normalizeProxyTarget(proxyTarget[0], depth + 1);
  }

  if (typeof proxyTarget === 'object') {
    const nestedProxyTarget = proxyTarget as Record<string, unknown>;
    for (const key of ['target', 'proxyTarget', 'address']) {
      if (key in nestedProxyTarget) {
        return normalizeProxyTarget(nestedProxyTarget[key], depth + 1);
      }
    }
  }

  return null;
};

export const normalizeSecurityCheck = (
  payload: unknown,
): LightNodeSecurityCheck | undefined => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return undefined;
  }
  const record = payload as Record<string, unknown>;
  if (typeof record.isMalicious !== 'boolean') {
    return undefined;
  }
  const reasons = Array.isArray(record.reasons)
    ? record.reasons.filter(
        (reason): reason is string => typeof reason === 'string',
      )
    : [];
  const isRugPullReason = Array.isArray(record.isRugPullReason)
    ? record.isRugPullReason.filter(
        (reason): reason is string => typeof reason === 'string',
      )
    : undefined;
  return {
    isMalicious: record.isMalicious,
    reasons,
    stale: record.stale === true,
    ...(record.isRugPull === true ? { isRugPull: true } : {}),
    ...(isRugPullReason?.length ? { isRugPullReason } : {}),
  };
};

type UrlLike = { hostname: string };
type UrlCtor = new (value: string, base?: string) => UrlLike;

/** Aligns with light-node `normalizeDomainInput` for GET /domain/:domain. */
export const createNormalizeDomainForLightNode = (URLCtor: UrlCtor) => {
  return (rawDomain: string | undefined): string | null => {
    if (!rawDomain?.trim()) {
      return null;
    }
    let decoded: string;
    try {
      decoded = decodeURIComponent(rawDomain.trim());
    } catch {
      decoded = rawDomain.trim();
    }
    if (!decoded) {
      return null;
    }

    let hostname: string;
    try {
      if (/^[a-z][a-z0-9+.-]*:\/\//i.test(decoded)) {
        hostname = new URLCtor(decoded).hostname;
      } else if (decoded.startsWith('//')) {
        hostname = new URLCtor(`https:${decoded}`).hostname;
      } else {
        hostname = new URLCtor(`https://${decoded}`).hostname;
      }
    } catch {
      return null;
    }

    const normalized = hostname.toLowerCase().replace(/\.$/, '');
    if (!normalized || normalized.length > 253) {
      return null;
    }
    return normalized;
  };
};

export const normalizeContractFields = <
  T extends {
    proxyTarget?: unknown;
    proxyTargetAddress?: string | null;
    security?: unknown;
  },
>(
  contract: T,
): T & {
  proxyTarget: string | null;
  security: LightNodeSecurityCheck | T['security'];
} => {
  const proxyTarget =
    normalizeProxyTarget(contract.proxyTarget) ??
    (contract.proxyTargetAddress?.trim() || null);
  return {
    ...contract,
    proxyTarget: proxyTarget || null,
    security: normalizeSecurityCheck(contract.security) ?? contract.security,
  };
};
