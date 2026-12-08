export type HiveHoldingsUsdInput = {
  hive: number;
  hbd: number;
  savingsHive: number;
  savingsHbd: number;
  hivePower: number;
  layerTwoUsd: number;
  lockedHive: number;
  lockedHbd: number;
  hiveUsd: number;
  hbdUsd: number;
};

/** Liquid, savings, vesting, layer-two, and open-order holdings in USD. */
export const getHiveHoldingsUsd = (
  input: HiveHoldingsUsdInput,
): number | null => {
  if (!input.hiveUsd || !input.hbdUsd) return null;
  return (
    (input.hbd + input.savingsHbd + input.lockedHbd) * input.hbdUsd +
    (input.hivePower + input.hive + input.savingsHive + input.lockedHive) *
      input.hiveUsd +
    input.layerTwoUsd
  );
};
