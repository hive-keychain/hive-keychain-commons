export type HistoryEventSortable = {
  timestamp: number;
  blockNumber: number;
  transactionIndex: number;
  transactionHash: string;
};

export const getHistoryEventKey = (item: HistoryEventSortable) =>
  `${item.transactionHash.toLowerCase()}-${item.transactionIndex}`;

export const sortHistoryEvents = <T extends HistoryEventSortable>(
  events: readonly T[],
): T[] =>
  [...events].sort((a, b) => {
    if (a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
    if (a.blockNumber !== b.blockNumber) return b.blockNumber - a.blockNumber;
    return b.transactionIndex - a.transactionIndex;
  });

/** Append newly parsed events while preserving earlier order until a sort pass. */
export const mergeHistoryEvents = <T extends HistoryEventSortable>(
  previousEvents: readonly T[],
  nextEvents: readonly T[],
): T[] => {
  const dedupSet = new Set(previousEvents.map(getHistoryEventKey));
  const merged = [...previousEvents];
  for (const event of nextEvents) {
    const key = getHistoryEventKey(event);
    if (dedupSet.has(key)) continue;
    dedupSet.add(key);
    merged.push(event);
  }
  return sortHistoryEvents(merged);
};
