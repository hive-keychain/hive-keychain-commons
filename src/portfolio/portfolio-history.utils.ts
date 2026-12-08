export type PortfolioHistoryStatusKind =
  | 'completed'
  | 'failed'
  | 'pending'
  | 'verification_required';

export type PortfolioHistoryStatusLinkKind = 'provider' | 'explorer';

export type PortfolioHistoryStatusLink = {
  url: string;
  kind: PortfolioHistoryStatusLinkKind;
};

export type PortfolioHistoryStatusInput =
  | string
  | {
      status: string;
      displayStatus?: string | null;
    };

export type PortfolioHistoryAsset = {
  assetId: string;
  ecosystem: string;
  symbol: string;
  name: string;
  chainId: string | null;
  address: string | null;
  decimals: number | null;
  isNative: boolean;
  familyId: string;
  logoUrl: string | null;
  priceUsd: number;
  rankScore: number;
};

const COMPLETED_STATUSES = new Set([
  'completed',
  'complete',
  'finished',
  'success',
  'succeeded',
  'done',
  'settled',
  'filled',
]);

const FAILED_STATUSES = new Set([
  'failed',
  'failure',
  'error',
  'errored',
  'cancelled',
  'canceled',
  'refunded',
  'expired',
  'rejected',
  'declined',
  'unknown',
]);

const VERIFICATION_REQUIRED_STATUS = 'verification_required';
const CREATED_OR_EXPIRED_STATUSES = new Set(['created', 'expired']);
const STATUS_MESSAGE_KEYS: Record<PortfolioHistoryStatusKind, string> = {
  completed: 'portfolio_history_status_completed',
  failed: 'portfolio_history_status_failed',
  pending: 'portfolio_history_status_pending',
  verification_required: 'portfolio_history_status_verification_required',
};

const EVM_CONTRACT_ADDRESS_PATTERN = /^0x[0-9a-f]{40}$/i;
const EVM_TX_HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;
const HIVE_TX_HASH_PATTERN = /^[a-fA-F0-9]{40}$/;
const HIVE_TX_EXPLORER_BASE_URL = 'https://hivehub.dev/tx';
const HIVE_ENGINE_TX_EXPLORER_BASE_URL = 'https://he.dtools.dev/tx';
const HIVE_CORE_SYMBOLS = new Set(['HIVE', 'HBD', 'HP']);
const HIVE_ENGINE_ASSET_ID_PREFIXES = ['hive_engine:', 'hive-engine:'];
const MAILTO_SCHEME = 'mailto:';

const normalizeExplorerBaseUrl = (url: string): string => url.replace(/\/+$/, '');

const isEvmTxHash = (txHash: string): boolean => EVM_TX_HASH_PATTERN.test(txHash);
const isHiveTxHash = (txHash: string): boolean => HIVE_TX_HASH_PATTERN.test(txHash);

export const resolvePortfolioHistoryDisplayStatus = (
  input: PortfolioHistoryStatusInput,
): string =>
  typeof input === 'string' ? input : input.displayStatus || input.status;

export const isPortfolioHistoryVerificationRequired = (
  input: PortfolioHistoryStatusInput,
): boolean =>
  resolvePortfolioHistoryDisplayStatus(input).trim().toLowerCase() ===
  VERIFICATION_REQUIRED_STATUS;

export const getPortfolioHistoryStatusKind = (
  status: PortfolioHistoryStatusInput,
): PortfolioHistoryStatusKind => {
  const normalized = resolvePortfolioHistoryDisplayStatus(status)
    .trim()
    .toLowerCase();
  if (normalized === VERIFICATION_REQUIRED_STATUS) return 'verification_required';
  if (COMPLETED_STATUSES.has(normalized)) return 'completed';
  if (FAILED_STATUSES.has(normalized)) return 'failed';
  return 'pending';
};

export const getPortfolioHistoryStatusMessageKey = (
  status: PortfolioHistoryStatusInput,
): string => STATUS_MESSAGE_KEYS[getPortfolioHistoryStatusKind(status)];

export const resolvePortfolioHistoryFailureCodeMessageKey = (
  failureCode: string | null,
): string | null =>
  failureCode ? `portfolio_history_failure_${failureCode}` : null;

export const resolvePortfolioHistoryFailureActionMessageKey = (
  failureAction: string | null,
): string | null =>
  failureAction ? `portfolio_history_failure_action_${failureAction}` : null;

export const resolvePortfolioHistoryStatusLabelKey = (
  item: PortfolioHistoryStatusInput & { failureCode?: string | null },
): string => {
  const statusKind = getPortfolioHistoryStatusKind(item);
  const failureKey = resolvePortfolioHistoryFailureCodeMessageKey(
    item.failureCode ?? null,
  );
  if (
    failureKey &&
    (statusKind === 'failed' || statusKind === 'verification_required')
  ) {
    return failureKey;
  }
  return getPortfolioHistoryStatusMessageKey(item);
};

export const isCreatedOrExpiredHistoryStatus = (
  status: PortfolioHistoryStatusInput,
): boolean =>
  CREATED_OR_EXPIRED_STATUSES.has(
    resolvePortfolioHistoryDisplayStatus(status).trim().toLowerCase(),
  );

export const resolvePortfolioHistoryDisplayToAmount = (item: {
  toAmount: string | null;
  receivedAmount?: string | null;
}): string | null => {
  const receivedAmount = item.receivedAmount?.trim();
  if (receivedAmount) return receivedAmount;
  return item.toAmount;
};

type SafeUrlResolver = (
  url: string | null | undefined,
  allowMailto?: boolean,
) => string | null;

export const resolvePortfolioHistorySupportActionUrl = (
  item: { failureAction?: string | null; supportUrl?: string | null },
  resolveSafeExternalUrl: SafeUrlResolver,
): string | null => {
  if (item.failureAction !== 'contact_support') return null;
  return resolveSafeExternalUrl(item.supportUrl, true);
};

type HistoryAssetRef = { ecosystem?: string | null; chainId?: string | null };

export const resolvePortfolioHistoryExplorerUrl = (
  item: { txHash?: string | null },
  fromAsset: HistoryAssetRef | undefined,
  toAsset: HistoryAssetRef | undefined,
  resolveExplorerBaseUrl: (chainReference: string) => string | null | undefined,
): string | null => {
  const txHash = item.txHash?.trim();
  if (!txHash) return null;
  if (isHiveTxHash(txHash)) {
    const hiveAsset =
      fromAsset?.ecosystem === 'hive' || fromAsset?.ecosystem === 'hive_engine'
        ? fromAsset
        : toAsset?.ecosystem === 'hive' || toAsset?.ecosystem === 'hive_engine'
          ? toAsset
          : undefined;
    const baseUrl =
      hiveAsset?.ecosystem === 'hive_engine'
        ? HIVE_ENGINE_TX_EXPLORER_BASE_URL
        : HIVE_TX_EXPLORER_BASE_URL;
    return `${baseUrl}/${encodeURIComponent(txHash)}`;
  }
  if (!isEvmTxHash(txHash)) return null;
  const chainReferences = [fromAsset?.chainId, toAsset?.chainId].filter(
    (chainId): chainId is string => Boolean(chainId),
  );
  for (const chainReference of chainReferences) {
    const explorerUrl = resolveExplorerBaseUrl(chainReference)?.trim();
    if (explorerUrl) {
      return `${normalizeExplorerBaseUrl(explorerUrl)}/tx/${txHash}`;
    }
  }
  return null;
};

export const resolvePortfolioHistoryStatusLink = (
  item: { providerStatusUrl?: string | null; txHash?: string | null },
  fromAsset: HistoryAssetRef | undefined,
  toAsset: HistoryAssetRef | undefined,
  resolveSafeExternalUrl: SafeUrlResolver,
  resolveExplorerBaseUrl: (chainReference: string) => string | null | undefined,
): PortfolioHistoryStatusLink | null => {
  const providerStatusUrl = resolveSafeExternalUrl(item.providerStatusUrl);
  if (providerStatusUrl) return { url: providerStatusUrl, kind: 'provider' };
  const explorerUrl = resolvePortfolioHistoryExplorerUrl(
    item,
    fromAsset,
    toAsset,
    resolveExplorerBaseUrl,
  );
  if (!explorerUrl) return null;
  return { url: explorerUrl, kind: 'explorer' };
};

export const getPortfolioHistoryHiveEngineAssetSymbol = (
  assetId: string | null,
): string | null => {
  const normalizedAssetId = assetId?.trim() ?? '';
  const lowerAssetId = normalizedAssetId.toLowerCase();
  const prefix = HIVE_ENGINE_ASSET_ID_PREFIXES.find((candidate) =>
    lowerAssetId.startsWith(candidate),
  );
  if (!prefix) return null;
  const symbol = normalizedAssetId.slice(prefix.length).trim().toUpperCase();
  return symbol || null;
};

export const getPortfolioHistoryHiveAssetSymbol = (
  assetId: string | null,
): string | null => {
  const normalizedAssetId = assetId?.trim() ?? '';
  const lowerAssetId = normalizedAssetId.toLowerCase();
  const prefix = ['hive:', 'hive-'].find((candidate) =>
    lowerAssetId.startsWith(candidate),
  );
  if (!prefix) return null;
  const symbol = normalizedAssetId.slice(prefix.length).trim().toUpperCase();
  return HIVE_CORE_SYMBOLS.has(symbol) ? symbol : null;
};

const assetsByNormalizedId = new WeakMap<
  readonly PortfolioHistoryAsset[],
  Map<string, PortfolioHistoryAsset>
>();

const getAssetsByNormalizedId = (
  assets: readonly PortfolioHistoryAsset[],
): Map<string, PortfolioHistoryAsset> => {
  const cached = assetsByNormalizedId.get(assets);
  if (cached) return cached;
  const assetsById = new Map<string, PortfolioHistoryAsset>();
  for (const asset of assets) {
    const normalizedAssetId = asset.assetId.trim().toLowerCase();
    if (normalizedAssetId && !assetsById.has(normalizedAssetId)) {
      assetsById.set(normalizedAssetId, asset);
    }
  }
  assetsByNormalizedId.set(assets, assetsById);
  return assetsById;
};

export const resolvePortfolioAssetById = <T extends PortfolioHistoryAsset>(
  assetId: string | null,
  assets: readonly T[],
  hiveEngineTokenLogoUrls: Record<string, string> = {},
): T | undefined => {
  const trimmedAssetId = assetId?.trim();
  if (!trimmedAssetId) return undefined;
  const normalizedAssetId = trimmedAssetId.toLowerCase();
  const asset = getAssetsByNormalizedId(assets).get(normalizedAssetId) as
    | T
    | undefined;
  if (asset) {
    const hiveEngineLogoUrl =
      asset.ecosystem === 'hive_engine'
        ? hiveEngineTokenLogoUrls[asset.symbol.toUpperCase()]
        : undefined;
    return hiveEngineLogoUrl && !asset.logoUrl
      ? { ...asset, logoUrl: hiveEngineLogoUrl }
      : asset;
  }
  const hiveEngineSymbol = getPortfolioHistoryHiveEngineAssetSymbol(assetId);
  if (hiveEngineSymbol) {
    return {
      assetId: trimmedAssetId,
      ecosystem: 'hive_engine',
      symbol: hiveEngineSymbol,
      name: hiveEngineSymbol,
      chainId: 'hive_engine',
      address: null,
      decimals: null,
      isNative: false,
      familyId: `hive_engine:${hiveEngineSymbol.toLowerCase()}`,
      logoUrl: hiveEngineTokenLogoUrls[hiveEngineSymbol] ?? null,
      priceUsd: 0,
      rankScore: 0,
    } as T;
  }
  const hiveSymbol = getPortfolioHistoryHiveAssetSymbol(assetId);
  if (hiveSymbol) {
    return {
      assetId: trimmedAssetId,
      ecosystem: 'hive',
      symbol: hiveSymbol,
      name: hiveSymbol,
      chainId: 'hive',
      address: null,
      decimals: 3,
      isNative: true,
      familyId: `hive:${hiveSymbol.toLowerCase()}`,
      logoUrl: null,
      priceUsd: 0,
      rankScore: 0,
    } as T;
  }
  return undefined;
};

export const createPortfolioHistoryAssetSymbols = (
  shortenAddress: (value: string) => string,
) => {
  const getPortfolioHistoryAssetSymbol = (
    assetId: string | null,
    asset?: { symbol?: string | null },
    fiatCurrency?: string | null,
  ): string => {
    if (asset?.symbol) return asset.symbol;
    if (!assetId) {
      const fiatSymbol = fiatCurrency?.trim();
      return fiatSymbol ? fiatSymbol.toUpperCase() : '';
    }
    const hiveSymbol =
      getPortfolioHistoryHiveAssetSymbol(assetId) ??
      getPortfolioHistoryHiveEngineAssetSymbol(assetId);
    if (hiveSymbol) return hiveSymbol;
    const tail = assetId.split(':').filter(Boolean).pop() ?? assetId;
    if (EVM_CONTRACT_ADDRESS_PATTERN.test(tail)) return shortenAddress(tail);
    return tail.toUpperCase();
  };

  const appendPortfolioHistorySearchableValues = (
    values: string[],
    value: unknown,
  ): void => {
    if (value == null) return;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed) values.push(trimmed);
      return;
    }
    if (
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      typeof value === 'bigint'
    ) {
      values.push(String(value));
      return;
    }
    if (Array.isArray(value)) {
      for (const entry of value) appendPortfolioHistorySearchableValues(values, entry);
      return;
    }
    if (typeof value === 'object') {
      for (const entry of Object.values(value as Record<string, unknown>)) {
        appendPortfolioHistorySearchableValues(values, entry);
      }
    }
  };

  const doesPortfolioHistoryItemMatchTextFilter = (
    item: {
      fromAssetId?: string | null;
      toAssetId?: string | null;
      fiatCurrency?: string | null;
    },
    textFilter: string,
  ): boolean => {
    const needle = textFilter.trim().toLowerCase();
    if (!needle) return true;
    const values: string[] = [];
    appendPortfolioHistorySearchableValues(values, item);
    const fromSymbol = getPortfolioHistoryAssetSymbol(
      item.fromAssetId ?? null,
      undefined,
      item.fiatCurrency,
    );
    const toSymbol = getPortfolioHistoryAssetSymbol(
      item.toAssetId ?? null,
      undefined,
      item.fiatCurrency,
    );
    if (fromSymbol) values.push(fromSymbol);
    if (toSymbol) values.push(toSymbol);
    return values.some((value) => value.toLowerCase().includes(needle));
  };

  return {
    getPortfolioHistoryAssetSymbol,
    doesPortfolioHistoryItemMatchTextFilter,
  };
};

export type PortfolioHistorySupportMailtoContext = {
  item: {
    providerReferenceId?: string | null;
    providerName?: string | null;
    provider?: string | null;
    fromAmount?: string | null;
    toAmount?: string | null;
    fromAddress?: string | null;
    toAddress?: string | null;
    status: string;
    displayStatus?: string | null;
  };
  fromSymbol: string;
  toSymbol: string;
};

type UrlSearchParamsLike = {
  forEach: (callback: (value: string, key: string) => void) => void;
};
type UrlSearchParamsCtor = new (value?: string) => UrlSearchParamsLike;

export const createPortfolioHistoryMailto = (
  URLSearchParamsCtor: UrlSearchParamsCtor,
) => {
  const appendLine = (
    lines: string[],
    label: string,
    value: string | null | undefined,
  ): void => {
    const trimmed = value?.trim();
    if (trimmed) lines.push(`${label}: ${trimmed}`);
  };

  const formatAmountLine = (
    amount: string | null | undefined,
    symbol: string,
    label: string,
  ): string | null => {
    const trimmedAmount = amount?.trim();
    const trimmedSymbol = symbol.trim();
    if (!trimmedAmount) return null;
    return `${label}: ${trimmedAmount}${trimmedSymbol ? ` ${trimmedSymbol}` : ''}`;
  };

  const buildSubject = (context: PortfolioHistorySupportMailtoContext): string => {
    const { item } = context;
    const exchangeId = item.providerReferenceId?.trim();
    const providerLabel = item.providerName?.trim() || item.provider?.trim();
    if (exchangeId) return `Compliance review - Exchange ${exchangeId}`;
    if (providerLabel) return `Exchange support - ${providerLabel}`;
    return 'Exchange support request';
  };

  const buildBody = (context: PortfolioHistorySupportMailtoContext): string => {
    const { item, fromSymbol, toSymbol } = context;
    const intro = isPortfolioHistoryVerificationRequired(item)
      ? 'My swap appears to be stuck due to KYC/compliance verification. Could you please advise on the next steps?'
      : 'I am writing regarding an exchange transaction and would appreciate your assistance in reviewing the details below.';
    const lines = ['Hello,', '', intro, ''];
    appendLine(lines, 'Exchange ID', item.providerReferenceId);
    const fromAmountLine = formatAmountLine(item.fromAmount, fromSymbol, 'From amount');
    if (fromAmountLine) lines.push(fromAmountLine);
    const toAmountLine = formatAmountLine(item.toAmount, toSymbol, 'To amount');
    if (toAmountLine) lines.push(toAmountLine);
    appendLine(lines, 'From address', item.fromAddress);
    appendLine(lines, 'To address', item.toAddress);
    lines.push('', 'Thank you for your assistance.');
    return lines.join('\r\n');
  };

  const encodeMailtoQueryValue = (value: string): string =>
    encodeURIComponent(value).replace(/%0A/g, '%0D%0A');

  const parseMailtoQueryString = (query: string): Record<string, string> => {
    if (!query.trim()) return {};
    const parsed: Record<string, string> = {};
    const params = new URLSearchParamsCtor(query);
    params.forEach((value, key) => {
      parsed[key] = value;
    });
    return parsed;
  };

  const buildMailtoQueryString = (params: Record<string, string>): string =>
    Object.entries(params)
      .map(
        ([key, value]) =>
          `${encodeURIComponent(key)}=${encodeMailtoQueryValue(value)}`,
      )
      .join('&');

  const buildPortfolioHistorySupportMailtoUrl = (
    supportUrl: string,
    context: PortfolioHistorySupportMailtoContext,
  ): string => {
    const trimmedUrl = supportUrl.trim();
    if (!trimmedUrl.toLowerCase().startsWith(MAILTO_SCHEME)) return trimmedUrl;
    const withoutScheme = trimmedUrl.slice(MAILTO_SCHEME.length);
    const queryIndex = withoutScheme.indexOf('?');
    const address =
      queryIndex >= 0 ? withoutScheme.slice(0, queryIndex) : withoutScheme;
    const existingQuery = queryIndex >= 0 ? withoutScheme.slice(queryIndex + 1) : '';
    const queryParams = parseMailtoQueryString(existingQuery);
    if (!queryParams.subject?.trim()) queryParams.subject = buildSubject(context);
    const enrichedBody = buildBody(context);
    const existingBody = queryParams.body?.trim();
    queryParams.body = existingBody
      ? `${existingBody}\r\n\r\n${enrichedBody}`
      : enrichedBody;
    const query = buildMailtoQueryString(queryParams);
    return query
      ? `${MAILTO_SCHEME}${address}?${query}`
      : `${MAILTO_SCHEME}${address}`;
  };

  return { buildPortfolioHistorySupportMailtoUrl };
};
