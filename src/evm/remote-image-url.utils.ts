export const MAX_REMOTE_IMAGE_URL_LENGTH = 8 * 1024;

const isPrivateIpv4Address = (hostname: string): boolean => {
  const parts = hostname.split('.');
  if (
    parts.length !== 4 ||
    parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)
  ) {
    return false;
  }

  const [first, second] = parts.map(Number);
  return (
    first === 0 ||
    first === 10 ||
    first === 127 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    (first === 198 && (second === 18 || second === 19)) ||
    first >= 224
  );
};

const REBINDING_HOST_SUFFIXES = [
  'nip.io',
  'sslip.io',
  'localtest.me',
  'lvh.me',
  'vcap.me',
  'xip.io',
  'localho.st',
  'traefik.me',
];

const normalizeHostname = (hostname: string): string =>
  hostname
    .trim()
    .toLowerCase()
    .replace(/^\[/, '')
    .replace(/\]$/, '')
    .replace(/\.+$/, '');

const isRebindingHostname = (hostname: string): boolean =>
  REBINDING_HOST_SUFFIXES.some(
    (suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`),
  );

const hasEmbeddedPrivateIpv4 = (hostname: string): boolean => {
  const match = hostname.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?:\.|$)/);
  return match ? isPrivateIpv4Address(match[1]) : false;
};

export const isPrivateOrLocalHostname = (hostname: string): boolean => {
  const normalizedHostname = normalizeHostname(hostname);

  if (
    !normalizedHostname ||
    normalizedHostname === 'localhost' ||
    normalizedHostname.endsWith('.localhost') ||
    normalizedHostname.endsWith('.local') ||
    normalizedHostname.endsWith('.internal') ||
    normalizedHostname.endsWith('.lan') ||
    normalizedHostname.endsWith('.home') ||
    isRebindingHostname(normalizedHostname) ||
    hasEmbeddedPrivateIpv4(normalizedHostname)
  ) {
    return true;
  }

  if (normalizedHostname.includes(':')) {
    return true;
  }

  return isPrivateIpv4Address(normalizedHostname);
};

type UrlLike = {
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  origin: string;
};

/** HTTPS-only remote image checks. Local paths, data URLs, and extension blobs stay with the host. */
export const createRemoteImageUrlPredicates = (
  URLCtor: new (value: string, base?: string) => UrlLike,
) => {
  const getSafeHttpsImageUrl = (value?: string | null): string | undefined => {
    const trimmedValue = value?.trim();
    if (!trimmedValue || trimmedValue.length > MAX_REMOTE_IMAGE_URL_LENGTH) {
      return undefined;
    }
    try {
      const url = new URLCtor(trimmedValue);
      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password ||
        isPrivateOrLocalHostname(url.hostname)
      ) {
        return undefined;
      }
      return trimmedValue;
    } catch {
      return undefined;
    }
  };

  const getSafeHttpsImageUrlForOrigin = (
    value: string | null | undefined,
    origin: string,
  ): string | undefined => {
    const safeUrl = getSafeHttpsImageUrl(value);
    if (!safeUrl) {
      return undefined;
    }
    try {
      return new URLCtor(safeUrl).origin === new URLCtor(origin).origin
        ? safeUrl
        : undefined;
    } catch {
      return undefined;
    }
  };

  return {
    MAX_REMOTE_IMAGE_URL_LENGTH,
    isPrivateOrLocalHostname,
    getSafeHttpsImageUrl,
    getSafeHttpsImageUrlForOrigin,
  };
};
