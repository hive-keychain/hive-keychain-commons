import {
  EvmFeeTrend,
  FeeDecimal,
  FeeDecimalConstructor,
  RpcGasOracleEstimates,
  RpcGasTierEstimate,
} from './gas-fee.interface';

/** Minimum suggested priority fee in gwei for custom-chain RPC tiers. */
export const MIN_SUGGESTED_PRIORITY_FEE_GWEI = 0.001;

export const fallbackPriorityFeeWei = (gasPrice?: bigint) =>
  gasPrice != null && gasPrice > BigInt(0) ? gasPrice / BigInt(10) : BigInt(0);

export const EIP1559_TIER_SETTINGS = {
  low: {
    baseFeeMultiplier: 1.1,
    priorityFeeMultiplier: 0.94,
    maxWaitTimeEstimate: 60_000,
  },
  medium: {
    baseFeeMultiplier: 1.2,
    priorityFeeMultiplier: 0.97,
    maxWaitTimeEstimate: 30_000,
  },
  high: {
    baseFeeMultiplier: 1.25,
    priorityFeeMultiplier: 0.98,
    maxWaitTimeEstimate: 15_000,
  },
} as const;

export const LEGACY_TIER_MULTIPLIERS = {
  low: 0.9,
  medium: 1.0,
  high: 1.1,
} as const;

export const createRpcGasTiers = <D extends FeeDecimal<D>>(
  Decimal: FeeDecimalConstructor<D>,
  sampledWeiToGwei: (wei: bigint) => D,
) => {
  const applyMinPriorityFeeGwei = (priorityGwei: D): D => {
    return Decimal.max(priorityGwei, MIN_SUGGESTED_PRIORITY_FEE_GWEI);
  };

  const buildEip1559Tier = (
    tier: keyof typeof EIP1559_TIER_SETTINGS,
    baseFeeGwei: D,
    priorityFeeGwei: D,
  ): RpcGasTierEstimate => {
    const settings = EIP1559_TIER_SETTINGS[tier];
    const adjustedBase = baseFeeGwei.mul(settings.baseFeeMultiplier);
    const adjustedPriority = applyMinPriorityFeeGwei(
      priorityFeeGwei.mul(settings.priorityFeeMultiplier),
    );
    const suggestedMaxFeePerGas = adjustedBase.add(adjustedPriority);

    return {
      suggestedMaxPriorityFeePerGas: adjustedPriority.toString(),
      suggestedMaxFeePerGas: suggestedMaxFeePerGas.toString(),
      maxWaitTimeEstimate: settings.maxWaitTimeEstimate,
    };
  };

  const buildLegacyTier = (
    tier: keyof typeof LEGACY_TIER_MULTIPLIERS,
    gasPriceGwei: D,
  ): RpcGasTierEstimate => {
    const adjustedGasPrice = gasPriceGwei.mul(LEGACY_TIER_MULTIPLIERS[tier]);
    const gasPriceString = adjustedGasPrice.toString();

    return {
      suggestedMaxPriorityFeePerGas: '0',
      suggestedMaxFeePerGas: gasPriceString,
      maxWaitTimeEstimate: EIP1559_TIER_SETTINGS[tier].maxWaitTimeEstimate,
    };
  };

  const fromBaseFee = (
    baseFeeWei: bigint,
    priorityFeeWei: bigint,
  ): RpcGasOracleEstimates => {
    const baseFeeGwei = sampledWeiToGwei(baseFeeWei);
    const priorityFeeGwei = applyMinPriorityFeeGwei(
      sampledWeiToGwei(priorityFeeWei),
    );

    const low = buildEip1559Tier('low', baseFeeGwei, priorityFeeGwei);
    const medium = buildEip1559Tier('medium', baseFeeGwei, priorityFeeGwei);
    const high = buildEip1559Tier('high', baseFeeGwei, priorityFeeGwei);

    const priorityMin = priorityFeeGwei.mul(0.8).toString();
    const priorityMax = priorityFeeGwei.mul(1.2).toString();
    const baseMin = baseFeeGwei.mul(0.9).toString();
    const baseMax = baseFeeGwei.mul(1.1).toString();

    return {
      low,
      medium,
      high,
      estimatedBaseFee: baseFeeGwei.toString(),
      latestPriorityFeeRange: [priorityMin, priorityMax],
      historicalPriorityFeeRange: [priorityMin, priorityMax],
      historicalBaseFeeRange: [baseMin, baseMax],
      baseFeeTrend: EvmFeeTrend.UP,
      priorityFeeTrend: EvmFeeTrend.DOWN,
    };
  };

  const fromGasPrice = (gasPriceWei: bigint): RpcGasOracleEstimates => {
    const gasPriceGwei = sampledWeiToGwei(gasPriceWei);
    const low = buildLegacyTier('low', gasPriceGwei);
    const medium = buildLegacyTier('medium', gasPriceGwei);
    const high = buildLegacyTier('high', gasPriceGwei);

    const gasPriceString = gasPriceGwei.toString();
    const gasPriceMin = gasPriceGwei.mul(0.9).toString();
    const gasPriceMax = gasPriceGwei.mul(1.1).toString();

    return {
      low,
      medium,
      high,
      estimatedBaseFee: gasPriceString,
      latestPriorityFeeRange: ['0', '0'],
      historicalPriorityFeeRange: ['0', '0'],
      historicalBaseFeeRange: [gasPriceMin, gasPriceMax],
      baseFeeTrend: EvmFeeTrend.UP,
      priorityFeeTrend: EvmFeeTrend.DOWN,
    };
  };

  return { fromBaseFee, fromGasPrice };
};
