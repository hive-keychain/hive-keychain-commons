export enum CatchupStatus {
  SKIPPED = 'SKIPPED',
  RUNNING = 'RUNNING',
  DONE = 'DONE',
  PARTIAL = 'PARTIAL',
  ERROR = 'ERROR',
}

export enum PricingStatus {
  READY = 'READY',
  PARTIAL = 'PARTIAL',
  PENDING = 'PENDING',
}

export const isCatchupStatusPending = (
  catchupStatus?: CatchupStatus | string | null,
) =>
  catchupStatus !== CatchupStatus.DONE && catchupStatus !== CatchupStatus.ERROR;
