export interface EvmCallReceipt {
  logs: { address: string; data: string; topics: string[] }[];
  status: string;
  blockHash: string;
  blockNumber: string;
  gasUsed: string;
  transactionHash: string;
}

export interface EvmSubmissionTransaction {
  hash: string;
  raw?: string;
  broadcast: boolean;
  nonceConsumed?: boolean;
  failed?: boolean;
  receipt?: EvmCallReceipt;
}

export interface EvmTransactionSubmission {
  token: string;
  from: string;
  chainId: string;
  nonce: number;
  count: number;
  createdAt: number;
  expiresAt: number;
  batch?: { id: string; origin: string };
  transactions?: EvmSubmissionTransaction[];
}
