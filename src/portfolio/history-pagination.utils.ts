export const dedupePortfolioHistoryItems = <T extends { id: string }>(
  items: readonly T[],
): T[] => {
  const seenIds = new Set<string>();
  const uniqueItems: T[] = [];

  for (const item of items) {
    if (seenIds.has(item.id)) {
      continue;
    }
    seenIds.add(item.id);
    uniqueItems.push(item);
  }

  return uniqueItems;
};

/**
 * Applies a page-1 refresh onto already-loaded pages.
 * Offset paging shifts later rows when new items appear at the top, so extra
 * pages are kept and matched ids take the refreshed page-1 version.
 */
export const mergePortfolioHistoryPageOne = <T extends { id: string }>(
  currentItems: readonly T[],
  pageOneItems: readonly T[],
  loadedPageCount: number,
): T[] => {
  if (loadedPageCount <= 1) {
    return dedupePortfolioHistoryItems(pageOneItems);
  }

  const pageOneIds = new Set(pageOneItems.map((item) => item.id));
  const olderItems = currentItems.filter((item) => !pageOneIds.has(item.id));
  return dedupePortfolioHistoryItems([...pageOneItems, ...olderItems]);
};

export const appendPortfolioHistoryPage = <T extends { id: string }>(
  currentItems: readonly T[],
  nextPageItems: readonly T[],
): T[] => dedupePortfolioHistoryItems([...currentItems, ...nextPageItems]);
