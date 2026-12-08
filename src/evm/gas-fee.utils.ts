import {
  FeeDecimal,
  FeeDecimalConstructor,
  GasFeeAmounts,
  RpcGasOracleEstimates,
  RpcGasTierEstimate,
} from './gas-fee.interface';
import {
  createRpcGasTiers,
  fallbackPriorityFeeWei,
} from './rpc-gas-tiers.utils';

export const isPlausibleGasLimit = (n?: number | null): n is number =>
  n != null && Number.isFinite(n) && n >= 21_000 && n <= 200_000_000;

export const resolveGasLimit = (
  provided: number | undefined,
  requested: number | undefined,
  estimated: number | undefined,
  calldata?: string,
): number => {
  const limit = isPlausibleGasLimit(provided) ? provided : requested;
  if (isPlausibleGasLimit(limit)) {
    return isPlausibleGasLimit(estimated) ? Math.max(limit, estimated) : limit;
  }
  if (isPlausibleGasLimit(estimated)) return estimated;
  const data = calldata?.trim();
  return data && data !== '0x' && data !== '0x0' ? 500_000 : 21_000;
};

export const isLegacyFeeType = (type: string) =>
  type === '0x0' || type === '0x1';

export const isGasFeeEstimateInvalid = <D extends { lte(n: number): boolean }>(
  fee?: GasFeeAmounts<D, string>,
) => {
  const invalid = (value?: D) => !value || value.lte(0);
  if (
    !fee ||
    invalid(fee.gasLimit) ||
    invalid(fee.estimatedFeeInEth) ||
    invalid(fee.maxFeeInEth)
  )
    return true;
  if (isLegacyFeeType(fee.type)) return invalid(fee.gasPriceInGwei);
  return (
    invalid(fee.priorityFeeInGwei) ||
    invalid(fee.type === '0x2' ? fee.maxFeePerGasInGwei : fee.gasPriceInGwei)
  );
};

export interface FeeChainPolicy {
  isCustom?: boolean;
  customMinGasPriceInGwei?: string;
}

export const createGasFeeCalculator = <D extends FeeDecimal<D>>(
  Decimal: FeeDecimalConstructor<D>,
) => {
  const GWEI = 1_000_000_000;
  // Deliberately retain Number coercion of RPC samples, even above 2^53.
  const sampledWeiToGwei = (wei: bigint) => new Decimal(Number(wei)).div(GWEI);
  const getBufferedGasLimit = (estimate: bigint, contract: boolean) =>
    new Decimal(Number(estimate))
      .mul(contract ? 1.5 : 1.2)
      .ceil()
      .toNumber();
  const feeFromGweiAndGasLimit = (gwei: number | string, gas: number) =>
    new Decimal(gwei).mul(new Decimal(gas).div(1_000_000)).div(1000);
  const positiveMinimum = (value: string | null | undefined) => {
    if (value == null) return undefined;
    const min = new Decimal(value);
    return min.gt(0) ? min : undefined;
  };
  const getChainMinGasPriceInGwei = (policy: FeeChainPolicy, type: string) =>
    isLegacyFeeType(type) && policy.isCustom && policy.customMinGasPriceInGwei
      ? positiveMinimum(policy.customMinGasPriceInGwei)
      : undefined;
  const applyChainMinGasPrice = (
    estimates: RpcGasOracleEstimates,
    policy: FeeChainPolicy,
    type: string,
  ) => {
    const minimum = getChainMinGasPriceInGwei(policy, type);
    if (!minimum) return estimates;
    const oracleMin = positiveMinimum(estimates.minGasPrice);
    return {
      ...estimates,
      minGasPrice: (oracleMin
        ? Decimal.max(oracleMin, minimum)
        : minimum
      ).toString(),
    };
  };
  const getCappedLegacyGasPriceInWei = (wei: string, minimum?: D) =>
    minimum
      ? Decimal.max(new Decimal(wei).div(GWEI), minimum).mul(GWEI).toFixed(0)
      : wei;

  const buildEstimation = <T extends string>(
    estimates: RpcGasOracleEstimates,
    type: T,
    gas: number,
    price: D,
  ) => {
    const minGasPriceInGwei = isLegacyFeeType(type)
      ? positiveMinimum(estimates.minGasPrice)
      : undefined;
    const base = new Decimal(estimates.estimatedBaseFee ?? 0);
    const tier = (sample: RpcGasTierEstimate): GasFeeAmounts<D, T> => {
      const priority = new Decimal(
        Math.max(
          Number(sample.suggestedMaxPriorityFeePerGas),
          Number(estimates.latestPriorityFeeRange[0]),
        ),
      );
      const suggested = new Decimal(sample.suggestedMaxFeePerGas);
      const maximum = minGasPriceInGwei
        ? Decimal.max(suggested, minGasPriceInGwei)
        : suggested;
      const estimated = isLegacyFeeType(type) ? maximum : priority.add(base);
      const estimatedFeeInEth = feeFromGweiAndGasLimit(
        estimated.toString(),
        gas,
      );
      const maxFeeInEth = feeFromGweiAndGasLimit(maximum.toString(), gas);
      return {
        type,
        estimatedFeeInEth,
        estimatedFeeUSD: estimatedFeeInEth.mul(price),
        maxFeeInEth,
        maxFeeUSD: maxFeeInEth.mul(price),
        estimatedMaxDuration: new Decimal(sample.maxWaitTimeEstimate / 1000),
        priorityFeeInGwei: priority,
        maxFeePerGasInGwei: maximum,
        baseFeePerGasInGwei: base,
        gasPriceInGwei: maximum,
        gasLimit: new Decimal(gas),
      };
    };
    const range = ([min, max]: [string, string]) => ({
      min: Number(min).toFixed(2),
      max: Number(max).toFixed(2),
    });
    return {
      low: tier(estimates.low),
      medium: tier(estimates.medium),
      aggressive: tier(estimates.high),
      minGasPriceInGwei,
      extraInfo: {
        baseFee: {
          baseFeeRange: range(estimates.historicalBaseFeeRange),
          estimated: base.toFixed(2),
        },
        priorityFee: {
          history: range(estimates.historicalPriorityFeeRange),
          latest: range(estimates.latestPriorityFeeRange),
        },
        trends: {
          baseFee: estimates.baseFeeTrend,
          priorityFee: estimates.priorityFeeTrend,
        },
      },
    };
  };

  const buildRpcFallback = <T extends string>(
    sample: {
      gasPrice: bigint;
      priority: bigint;
      maximum: bigint;
      base?: bigint | null;
    },
    type: T,
    gas: number,
    price: D,
    minimum?: D,
  ): GasFeeAmounts<D, T> => {
    const zero = BigInt(0);
    const gasPriceWei =
      sample.gasPrice > zero && minimum
        ? BigInt(
            getCappedLegacyGasPriceInWei(sample.gasPrice.toString(), minimum),
          )
        : sample.gasPrice;
    const priority =
      sample.priority <= zero && gasPriceWei > zero
        ? fallbackPriorityFeeWei(gasPriceWei)
        : sample.priority;
    let maximum = sample.maximum;
    if (maximum <= zero && gasPriceWei > zero) maximum = gasPriceWei;
    if (maximum <= zero && priority > zero) maximum = priority;

    const priorityFeeInGwei = sampledWeiToGwei(priority);
    const maxFeePerGasInGwei = sampledWeiToGwei(maximum);
    const gasPriceInGwei = sampledWeiToGwei(gasPriceWei);
    const baseFeePerGasInGwei = sample.base
      ? sampledWeiToGwei(sample.base)
      : maxFeePerGasInGwei.sub(priorityFeeInGwei);
    const estimate = Decimal.max(
      baseFeePerGasInGwei.add(priorityFeeInGwei),
      gasPriceInGwei,
    );
    const estimatedFeeInEth = feeFromGweiAndGasLimit(estimate.toString(), gas);
    const maxFeeInEth = feeFromGweiAndGasLimit(
      maxFeePerGasInGwei.toString(),
      gas,
    );
    return {
      type,
      estimatedFeeInEth,
      estimatedFeeUSD: estimatedFeeInEth.mul(price),
      maxFeeInEth,
      maxFeeUSD: maxFeeInEth.mul(price),
      priorityFeeInGwei,
      maxFeePerGasInGwei,
      gasPriceInGwei,
      baseFeePerGasInGwei,
      gasLimit: new Decimal(gas),
      estimatedMaxDuration: new Decimal(0),
    };
  };

  const buildDappSuggestion = <T extends string>(
    sample: {
      gasPrice?: string;
      maxFeePerGas?: string;
      maxPriorityFeePerGas?: string;
    },
    type: T,
    gas: number,
    price: D,
    base: string | undefined,
    tiers: Partial<
      Record<'aggressive' | 'medium' | 'low', GasFeeAmounts<D, T>>
    >,
  ): GasFeeAmounts<D, T> => {
    const gasPriceInGwei = new Decimal(Number(sample.gasPrice)).div(GWEI);
    const maxFeePerGasInGwei = new Decimal(Number(sample.maxFeePerGas)).div(
      GWEI,
    );
    const priorityFeeInGwei = new Decimal(
      Number(sample.maxPriorityFeePerGas),
    ).div(GWEI);
    if (type !== '0x2' && !isLegacyFeeType(type))
      throw new Error('Unsupported fee type');
    const maxPerGas = isLegacyFeeType(type)
      ? gasPriceInGwei
      : maxFeePerGasInGwei;
    const perGas = isLegacyFeeType(type)
      ? maxPerGas
      : new Decimal(Number(base ?? 0)).add(priorityFeeInGwei);
    const maxFeeInEth = maxPerGas
      .mul(new Decimal(gas).div(1_000_000))
      .div(1000);
    // dApp estimates take a second Number round trip after adding the base.
    const estimatedFeeInEth = feeFromGweiAndGasLimit(Number(perGas), gas);
    const matched = [tiers.aggressive, tiers.medium, tiers.low].find(
      (tier) => tier?.maxFeeInEth && maxFeeInEth.gte(tier.maxFeeInEth),
    );
    return {
      type,
      gasLimit: new Decimal(gas),
      gasPriceInGwei,
      maxFeePerGasInGwei,
      priorityFeeInGwei,
      estimatedFeeInEth,
      estimatedFeeUSD: estimatedFeeInEth.mul(price),
      maxFeeInEth,
      maxFeeUSD: maxFeeInEth.mul(price),
      estimatedMaxDuration: matched?.estimatedMaxDuration ?? new Decimal(0),
    };
  };
  return {
    rpcTiers: createRpcGasTiers(Decimal, sampledWeiToGwei),
    getBufferedGasLimit,
    getChainMinGasPriceInGwei,
    applyChainMinGasPrice,
    getCappedLegacyGasPriceInWei,
    buildEstimation,
    buildRpcFallback,
    buildDappSuggestion,
  };
};
