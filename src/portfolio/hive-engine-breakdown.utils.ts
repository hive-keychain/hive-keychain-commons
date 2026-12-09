export type HiveEngineBalanceBreakdown = {
  liquid: number;
  stake: number;
  delegationsIn: number;
  delegationsOut: number;
  pendingUnstake: number;
  pendingUndelegations: number;
};

export type HiveEngineBreakdownLabels = {
  liquid: string;
  staked: string;
  delegatedIn: string;
  delegatedOut: string;
  unstaking: string;
  undelegating: string;
};

export type HiveEngineBreakdownItem = {
  key: string;
  label: string;
  amount: number;
};

/** Incoming delegations belong to the delegator, not this account. */
export const getOwnedHiveEngineBalance = (breakdown: HiveEngineBalanceBreakdown): number =>
  breakdown.liquid +
  breakdown.stake +
  breakdown.delegationsOut +
  breakdown.pendingUnstake +
  breakdown.pendingUndelegations;

export const hasHiveEngineBalanceBreakdown = (
  breakdown?: HiveEngineBalanceBreakdown | null,
): boolean => {
  if (!breakdown) return false;
  return (
    breakdown.stake > 0 ||
    breakdown.delegationsIn > 0 ||
    breakdown.delegationsOut > 0 ||
    breakdown.pendingUnstake > 0 ||
    breakdown.pendingUndelegations > 0
  );
};

export const getHiveEngineBalanceBreakdownItems = (
  breakdown: HiveEngineBalanceBreakdown,
  labels: HiveEngineBreakdownLabels,
): HiveEngineBreakdownItem[] => {
  if (!hasHiveEngineBalanceBreakdown(breakdown)) return [];
  const items: HiveEngineBreakdownItem[] = [
    { key: 'liquid', label: labels.liquid, amount: breakdown.liquid },
  ];
  if (breakdown.stake > 0) {
    items.push({ key: 'stake', label: labels.staked, amount: breakdown.stake });
  }
  if (breakdown.pendingUnstake > 0) {
    items.push({
      key: 'pendingUnstake',
      label: labels.unstaking,
      amount: breakdown.pendingUnstake,
    });
  }
  if (breakdown.delegationsIn > 0) {
    items.push({
      key: 'delegationsIn',
      label: labels.delegatedIn,
      amount: breakdown.delegationsIn,
    });
  }
  if (breakdown.delegationsOut > 0) {
    items.push({
      key: 'delegationsOut',
      label: labels.delegatedOut,
      amount: breakdown.delegationsOut,
    });
  }
  if (breakdown.pendingUndelegations > 0) {
    items.push({
      key: 'pendingUndelegations',
      label: labels.undelegating,
      amount: breakdown.pendingUndelegations,
    });
  }
  return items;
};
