export const WATCH_ASSET_INVALID_PARAMS_ERROR =
  'Invalid wallet_watchAsset parameters. Keychain only supports ERC20 assets';

export type WatchAssetRequestLike = {
  method?: string;
  params?: unknown[];
};

export const isWatchAssetMethod = (method: unknown) =>
  method === 'wallet_watchAsset' || method === 'metamask_watchAsset';

export const createWatchAssetValidation = ({
  isValidEvmAddress,
  getSafeImageUrl,
}: {
  isValidEvmAddress: (address: unknown) => boolean;
  getSafeImageUrl: (value?: string | null) => string | undefined;
}) => {
  const isWatchAssetRequest = (request: WatchAssetRequestLike) =>
    isWatchAssetMethod(request.method);

  const isValidWatchAssetRequest = (request: WatchAssetRequestLike) => {
    const params = request.params?.[0] as
      | {
          type?: unknown;
          options?: {
            address?: unknown;
            symbol?: unknown;
            decimals?: unknown;
            image?: unknown;
          };
        }
      | undefined;

    if (
      !params ||
      params.type !== 'ERC20' ||
      !params.options ||
      typeof params.options.address !== 'string' ||
      !isValidEvmAddress(params.options.address)
    ) {
      return false;
    }

    if (
      params.options.symbol !== undefined &&
      typeof params.options.symbol !== 'string'
    ) {
      return false;
    }

    if (
      params.options.image !== undefined &&
      (typeof params.options.image !== 'string' ||
        !getSafeImageUrl(params.options.image))
    ) {
      return false;
    }

    if (params.options.decimals === undefined) {
      return true;
    }

    return (
      typeof params.options.decimals === 'number' &&
      Number.isInteger(params.options.decimals) &&
      params.options.decimals >= 0 &&
      params.options.decimals <= 255
    );
  };

  const getWatchAssetAddress = (request: WatchAssetRequestLike) => {
    const options = (
      request.params?.[0] as { options?: { address?: unknown } } | undefined
    )?.options;
    return typeof options?.address === 'string' ? options.address : undefined;
  };

  return {
    WATCH_ASSET_INVALID_PARAMS_ERROR,
    isWatchAssetRequest,
    isValidWatchAssetRequest,
    getWatchAssetAddress,
  };
};
