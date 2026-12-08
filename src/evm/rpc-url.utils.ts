/** Use the host's WHATWG URL implementation; Commons does not require a URL global. */
export const createRpcUrlPredicates = (
  URLConstructor: new (input: string) => { protocol: string },
) => {
  const protocolOf = (url: string): string | undefined => {
    try {
      return new URLConstructor(url).protocol;
    } catch {
      return undefined;
    }
  };

  return {
    isValidHttpsRpcUrl: (url: string): boolean => protocolOf(url) === 'https:',
    isValidHttpOrHttpsRpcUrl: (url: string): boolean => {
      const protocol = protocolOf(url);
      return protocol === 'https:' || protocol === 'http:';
    },
    isHttpRpcUrl: (url: string): boolean => protocolOf(url) === 'http:',
  };
};
