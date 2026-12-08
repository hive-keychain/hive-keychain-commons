// Import compares address case only. Unlike provider account normalization,
// it must not trim or discard previously stored values.
export const containsImportAddress = (
  addresses: readonly string[],
  candidate: string,
): boolean => {
  const key = candidate.toLowerCase();
  return addresses.some((address) => address.toLowerCase() === key);
};

// Keep one set for the whole import, including addresses accepted earlier
// in this file from a different account source.
export const createImportAddressFilter = (existing: readonly string[]) => {
  const seen = new Set(existing.map((address) => address.toLowerCase()));
  return (candidate: string): boolean => {
    const key = candidate.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
};
