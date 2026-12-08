import type { EvmAccountPublic } from './public-account.interface';

type EvmSelectorAccount = Pick<EvmAccountPublic, 'seedId' | 'id' | 'order'>;
type HiveOrderRef = { type: 'hive'; name: string };
type EvmOrderRef = { type: 'evm'; seedId: number; accountId: number };
export type AccountSelectorOrderRef = HiveOrderRef | EvmOrderRef;

export const hiveOrderRef = (name: string): HiveOrderRef => ({
  type: 'hive',
  name,
});

export const evmOrderRef = (
  seedId: number,
  accountId: number,
): EvmOrderRef => ({
  type: 'evm',
  seedId,
  accountId,
});

export const getOrderRefKey = (ref: AccountSelectorOrderRef): string =>
  ref.type === 'hive'
    ? `hive:${ref.name}`
    : `evm:${ref.seedId}-${ref.accountId}`;

export const isEvmOrderRef = (
  ref: AccountSelectorOrderRef,
): ref is EvmOrderRef => ref.type === 'evm';

export const areEvmOrderRefsEqual = (
  left: readonly AccountSelectorOrderRef[],
  right: readonly AccountSelectorOrderRef[],
): boolean => {
  const a = left.filter(isEvmOrderRef);
  const b = right.filter(isEvmOrderRef);
  return (
    a.length === b.length &&
    a.every(
      (ref, i) =>
        ref.seedId === b[i].seedId && ref.accountId === b[i].accountId,
    )
  );
};

const refFromEvmAccount = ({ seedId, id }: EvmSelectorAccount) =>
  evmOrderRef(seedId, id);

export const buildDefaultDisplayOrder = (
  hiveNames: readonly string[],
  visibleEvmAccounts: readonly EvmSelectorAccount[],
): AccountSelectorOrderRef[] => [
  ...hiveNames.map(hiveOrderRef),
  ...[...visibleEvmAccounts]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map(refFromEvmAccount),
];

export const mergeDisplayOrder = (
  saved: readonly AccountSelectorOrderRef[],
  hiveNames: readonly string[],
  visibleEvmAccounts: readonly EvmSelectorAccount[],
): AccountSelectorOrderRef[] => {
  const available = [
    ...hiveNames.map(hiveOrderRef),
    ...visibleEvmAccounts.map(refFromEvmAccount),
  ];
  const remaining = new Set(available.map(getOrderRefKey));
  return [...saved, ...available].filter(
    (ref) =>
      (ref.type === 'hive' || isEvmOrderRef(ref)) &&
      remaining.delete(getOrderRefKey(ref)),
  );
};

// Return positions so the host can sort rows without sharing their wallet objects.
export const getDisplayOrderIndices = (
  items: readonly AccountSelectorOrderRef[],
  order: readonly AccountSelectorOrderRef[],
): number[] => {
  const keys = items.map(getOrderRefKey);
  const indexByKey = new Map(keys.map((key, index) => [key, index] as const));
  const indices: number[] = [];
  const seen = new Set<string>();
  for (const ref of order) {
    const key = getOrderRefKey(ref);
    const index = indexByKey.get(key);
    if (index !== undefined && !seen.has(key)) {
      indices.push(index);
      seen.add(key);
    }
  }
  keys.forEach((key, index) => {
    if (!seen.has(key)) {
      indices.push(index);
      seen.add(key);
    }
  });
  return indices;
};
