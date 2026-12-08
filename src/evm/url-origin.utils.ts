type UrlLike = {
  origin: string;
  hostname: string;
};

type UrlCtor = new (value: string, base?: string) => UrlLike;

/** Host supplies URL so Hermes can inject a polyfill when needed. */
export const createUrlOriginUtils = (URLCtor: UrlCtor) => {
  const getUrl = (url?: string): UrlLike | null => {
    if (!url) return null;
    try {
      const parsedUrl = new URLCtor(url);
      return parsedUrl.origin === 'null' ? null : parsedUrl;
    } catch {
      return null;
    }
  };

  const getOriginFromUrl = (url?: string): string | null =>
    getUrl(url)?.origin ?? null;

  const getHostnameFromUrl = (url?: string): string | null =>
    getUrl(url)?.hostname ?? null;

  return { getUrl, getOriginFromUrl, getHostnameFromUrl };
};
