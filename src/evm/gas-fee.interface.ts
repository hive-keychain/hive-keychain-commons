// Use the caller's Decimal implementation/configuration for the same precision
// and rounding in estimates, without requiring a second copy in either app.
export interface FeeDecimal<D> {
  mul(value: D | number): D;
  div(value: D | number): D;
  add(value: D | number): D;
  sub(value: D): D;
  gt(value: number): boolean;
  gte(value: D): boolean;
  lte(value: number): boolean;
  ceil(): D;
  toNumber(): number;
  toFixed(places: number): string;
  toString(): string;
}

export interface FeeDecimalConstructor<D> {
  new (value: string | number | D): D;
  max(a: D, b: D | number): D;
}

export enum EvmFeeTrend {
  UP = 'up',
  DOWN = 'down',
}

export interface RpcGasTierEstimate {
  suggestedMaxPriorityFeePerGas: string;
  suggestedMaxFeePerGas: string;
  maxWaitTimeEstimate: number;
}

export interface RpcGasOracleEstimates {
  low: RpcGasTierEstimate;
  medium: RpcGasTierEstimate;
  high: RpcGasTierEstimate;
  minGasPrice?: string | null;
  estimatedBaseFee: string | null;
  latestPriorityFeeRange: [string, string];
  historicalPriorityFeeRange: [string, string];
  historicalBaseFeeRange: [string, string];
  baseFeeTrend: EvmFeeTrend;
  priorityFeeTrend: EvmFeeTrend;
}

export interface GasFeeAmounts<D, T extends string> {
  type: T;
  estimatedFeeInEth: D;
  estimatedFeeUSD: D;
  maxFeeInEth: D;
  maxFeeUSD: D;
  estimatedMaxDuration: D;
  gasLimit: D;
  priorityFeeInGwei?: D;
  maxFeePerGasInGwei?: D;
  baseFeePerGasInGwei?: D;
  gasPriceInGwei?: D;
}

export interface FullGasFeeEstimation<F, D> {
  low?: F;
  medium?: F;
  aggressive?: F;
  suggested?: F;
  custom?: F;
  suggestedByDApp?: F;
  increased?: F;
  extraInfo?: GasFeeEstimationExtraInfo;
  minGasPriceInGwei?: D;
}

export interface GasFeeEstimationExtraInfo {
  priorityFee: {
    latest: {
      min: string;
      max: string;
    };
    history: {
      min: string;
      max: string;
    };
  };
  baseFee: {
    estimated: string;
    baseFeeRange: {
      min: string;
      max: string;
    };
  };
  trends: {
    baseFee: EvmFeeTrend;
    priorityFee: EvmFeeTrend;
  };
}
