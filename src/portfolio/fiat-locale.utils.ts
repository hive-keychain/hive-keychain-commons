/**
 * ISO 3166-1 alpha-2 → primary ISO 4217 currency. Used to default the buy/sell
 * fiat selector from IP geo (preferred) or browser/UI locale region.
 */
const REGION_TO_FIAT_CURRENCY: Record<string, string> = {
  AD: 'EUR',
  AE: 'AED',
  AF: 'AFN',
  AG: 'XCD',
  AI: 'XCD',
  AL: 'ALL',
  AM: 'AMD',
  AO: 'AOA',
  AR: 'ARS',
  AT: 'EUR',
  AU: 'AUD',
  AW: 'AWG',
  AZ: 'AZN',
  BA: 'BAM',
  BB: 'BBD',
  BD: 'BDT',
  BE: 'EUR',
  BF: 'XOF',
  BG: 'BGN',
  BH: 'BHD',
  BI: 'BIF',
  BJ: 'XOF',
  BM: 'BMD',
  BN: 'BND',
  BO: 'BOB',
  BR: 'BRL',
  BS: 'BSD',
  BT: 'BTN',
  BW: 'BWP',
  BY: 'BYN',
  BZ: 'BZD',
  CA: 'CAD',
  CD: 'CDF',
  CF: 'XAF',
  CG: 'XAF',
  CH: 'CHF',
  CI: 'XOF',
  CL: 'CLP',
  CM: 'XAF',
  CN: 'CNY',
  CO: 'COP',
  CR: 'CRC',
  CV: 'CVE',
  CY: 'EUR',
  CZ: 'CZK',
  DE: 'EUR',
  DJ: 'DJF',
  DK: 'DKK',
  DM: 'XCD',
  DO: 'DOP',
  DZ: 'DZD',
  EC: 'USD',
  EE: 'EUR',
  EG: 'EGP',
  ER: 'ERN',
  ES: 'EUR',
  ET: 'ETB',
  FI: 'EUR',
  FJ: 'FJD',
  FR: 'EUR',
  GA: 'XAF',
  GB: 'GBP',
  GD: 'XCD',
  GE: 'GEL',
  GH: 'GHS',
  GI: 'GIP',
  GM: 'GMD',
  GN: 'GNF',
  GQ: 'XAF',
  GR: 'EUR',
  GT: 'GTQ',
  GW: 'XOF',
  GY: 'GYD',
  HK: 'HKD',
  HN: 'HNL',
  HR: 'EUR',
  HT: 'HTG',
  HU: 'HUF',
  ID: 'IDR',
  IE: 'EUR',
  IL: 'ILS',
  IN: 'INR',
  IQ: 'IQD',
  IR: 'IRR',
  IS: 'ISK',
  IT: 'EUR',
  JM: 'JMD',
  JO: 'JOD',
  JP: 'JPY',
  KE: 'KES',
  KG: 'KGS',
  KH: 'KHR',
  KM: 'KMF',
  KN: 'XCD',
  KR: 'KRW',
  KW: 'KWD',
  KY: 'KYD',
  KZ: 'KZT',
  LA: 'LAK',
  LB: 'LBP',
  LC: 'XCD',
  LI: 'CHF',
  LK: 'LKR',
  LR: 'LRD',
  LS: 'LSL',
  LT: 'EUR',
  LU: 'EUR',
  LV: 'EUR',
  LY: 'LYD',
  MA: 'MAD',
  MC: 'EUR',
  MD: 'MDL',
  ME: 'EUR',
  MG: 'MGA',
  MK: 'MKD',
  ML: 'XOF',
  MM: 'MMK',
  MN: 'MNT',
  MO: 'MOP',
  MR: 'MRU',
  MT: 'EUR',
  MU: 'MUR',
  MV: 'MVR',
  MW: 'MWK',
  MX: 'MXN',
  MY: 'MYR',
  MZ: 'MZN',
  NA: 'NAD',
  NE: 'XOF',
  NG: 'NGN',
  NI: 'NIO',
  NL: 'EUR',
  NO: 'NOK',
  NP: 'NPR',
  NZ: 'NZD',
  OM: 'OMR',
  PA: 'PAB',
  PE: 'PEN',
  PG: 'PGK',
  PH: 'PHP',
  PK: 'PKR',
  PL: 'PLN',
  PT: 'EUR',
  PY: 'PYG',
  QA: 'QAR',
  RO: 'RON',
  RS: 'RSD',
  RU: 'RUB',
  RW: 'RWF',
  SA: 'SAR',
  SC: 'SCR',
  SD: 'SDG',
  SE: 'SEK',
  SG: 'SGD',
  SI: 'EUR',
  SK: 'EUR',
  SL: 'SLE',
  SM: 'EUR',
  SN: 'XOF',
  SO: 'SOS',
  SR: 'SRD',
  SS: 'SSP',
  ST: 'STN',
  SV: 'USD',
  SY: 'SYP',
  SZ: 'SZL',
  TD: 'XAF',
  TG: 'XOF',
  TH: 'THB',
  TJ: 'TJS',
  TM: 'TMT',
  TN: 'TND',
  TO: 'TOP',
  TR: 'TRY',
  TT: 'TTD',
  TW: 'TWD',
  TZ: 'TZS',
  UA: 'UAH',
  UG: 'UGX',
  US: 'USD',
  UY: 'UYU',
  UZ: 'UZS',
  VA: 'EUR',
  VC: 'XCD',
  VE: 'VES',
  VN: 'VND',
  VU: 'VUV',
  WS: 'WST',
  XK: 'EUR',
  YE: 'YER',
  ZA: 'ZAR',
  ZM: 'ZMW',
  ZW: 'ZWG',
};

/**
 * Representative region for shared / multi-country currencies when rendering a
 * flag. Overrides the first region found while inverting REGION_TO_FIAT_CURRENCY.
 */
const FIAT_CURRENCY_FLAG_REGION_OVERRIDES: Record<string, string> = {
  ANG: 'CW',
  EUR: 'EU',
  USD: 'US',
  XAF: 'CM',
  XCD: 'AG',
  XOF: 'SN',
  XPF: 'PF',
};

const buildFiatCurrencyToFlagRegion = (): Record<string, string> => {
  const map: Record<string, string> = {};
  for (const [region, currency] of Object.entries(REGION_TO_FIAT_CURRENCY)) {
    if (!map[currency]) {
      map[currency] = region;
    }
  }
  return { ...map, ...FIAT_CURRENCY_FLAG_REGION_OVERRIDES };
};

const FIAT_CURRENCY_TO_FLAG_REGION = buildFiatCurrencyToFlagRegion();

export const DEFAULT_FIAT_CURRENCY = 'USD';
export type ResolvedFiatLocale = {
  countryCode: string | undefined;
  fiatCurrency: string;
  source: 'geo' | 'browser_locale' | 'default';
};

export const getRegionCodeFromLocale = (locale: string): string | undefined => {
  try {
    const region = new Intl.Locale(locale).maximize().region;
    const normalized = region?.trim().toUpperCase();
    return normalized && /^[A-Z]{2}$/.test(normalized) ? normalized : undefined;
  } catch {
    const match = locale.trim().match(/[-_]([A-Za-z]{2})$/);
    return match?.[1]?.toUpperCase();
  }
};

export const getFiatCurrencyForRegion = (
  region: string | undefined,
): string => {
  if (!region) {
    return DEFAULT_FIAT_CURRENCY;
  }
  return REGION_TO_FIAT_CURRENCY[region] ?? DEFAULT_FIAT_CURRENCY;
};

export const getGeoFiatLocale = (
  country: unknown,
): ResolvedFiatLocale | undefined => {
  const countryCode =
    typeof country === 'string' ? country.trim().toUpperCase() : '';
  return /^[A-Z]{2}$/.test(countryCode)
    ? {
        countryCode,
        fiatCurrency: getFiatCurrencyForRegion(countryCode),
        source: 'geo',
      }
    : undefined;
};

export const getFiatLocaleFromUiLanguage = (
  locale: string,
): ResolvedFiatLocale => {
  const countryCode = getRegionCodeFromLocale(locale);
  return {
    countryCode,
    fiatCurrency: getFiatCurrencyForRegion(countryCode),
    source: countryCode ? 'browser_locale' : 'default',
  };
};

export const normalizePaymentMethodId = (methodId: string): string =>
  methodId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

export const pickPreferredFiatCurrency = (
  availableCurrencies: readonly string[],
  preferredCurrency: string,
): string => {
  if (availableCurrencies.length === 0) {
    return preferredCurrency;
  }

  if (availableCurrencies.includes(preferredCurrency)) {
    return preferredCurrency;
  }

  if (availableCurrencies.includes(DEFAULT_FIAT_CURRENCY)) {
    return DEFAULT_FIAT_CURRENCY;
  }

  return availableCurrencies[0];
};

export const normalizeFiatCurrencyCode = (currencyCode: string): string =>
  currencyCode.trim().toUpperCase();

export const getFiatCurrencyFlagRegion = (
  currencyCode: string,
): string | undefined =>
  FIAT_CURRENCY_TO_FLAG_REGION[normalizeFiatCurrencyCode(currencyCode)];
