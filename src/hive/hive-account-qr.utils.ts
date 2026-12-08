export const HIVE_ACCOUNT_QR_PREFIX = 'keychain://add_accounts=';

export type HiveAccountQrPage<T> = {
  data: T[];
  index: number;
  total: number;
};

/** One-based pages of two account records, matching both Hive QR exporters. */
export const buildHiveAccountQrPages = <T>(
  records: readonly T[],
  pageSize = 2,
): HiveAccountQrPage<T>[] => {
  const total = Math.ceil(records.length / pageSize);
  const pages: HiveAccountQrPage<T>[] = [];
  for (let offset = 0; offset < records.length; offset += pageSize) {
    pages.push({
      data: records.slice(offset, offset + pageSize),
      index: pages.length + 1,
      total,
    });
  }
  return pages;
};
