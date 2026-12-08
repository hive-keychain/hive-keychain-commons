import { ProviderRpcErrorItem, ProviderRpcErrorList } from './provider-errors.utils';
import { EvmTransactionType, getAllTransactionTypes } from './transaction-data.utils';

export const EVM_CHAIN_ID_REGEX = /^0x[1-9a-fA-F][0-9a-fA-F]*$/;

export type ProviderRpcErrorShape = ProviderRpcErrorItem & { data?: unknown };

const asError = (
  base: ProviderRpcErrorItem,
  message?: string,
): ProviderRpcErrorShape =>
  ({
    ...base,
    ...(message ? { message } : {}),
  }) as ProviderRpcErrorShape;

export type SendTransactionParams = {
  type?: EvmTransactionType | string;
  value?: string;
  to?: string;
  gasLimit?: number;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
};

export type AddChainParams = {
  chainId?: unknown;
  rpcUrls?: unknown;
  blockExplorerUrls?: unknown;
  iconUrls?: unknown;
};

export const createRequestParamValidation = ({
  isValidEvmAddress,
  isValidHttpsRpcUrl,
  getSafeImageUrl,
}: {
  isValidEvmAddress: (address: unknown) => boolean;
  isValidHttpsRpcUrl: (url: unknown) => boolean;
  getSafeImageUrl: (value?: string | null) => string | undefined;
}) => {
  const getProviderRpcError = (
    error: keyof typeof ProviderRpcErrorList,
    message?: string,
  ) => asError(ProviderRpcErrorList[error], message);

  const getSafeAddChainRpcUrls = (rpcUrls: unknown[]): string[] =>
    rpcUrls.filter(
      (rpcUrl): rpcUrl is string =>
        typeof rpcUrl === 'string' && isValidHttpsRpcUrl(rpcUrl),
    );

  const validateSwitchEthereumChain = (params: unknown[]) => {
    const switchParams = params[0] as { chainId?: unknown } | undefined;
    if (
      !switchParams ||
      typeof switchParams !== 'object' ||
      Array.isArray(switchParams)
    ) {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        'Invalid parameters. Missing chainId',
      );
    }
    if (typeof switchParams.chainId !== 'string') {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        'Invalid parameter. ChainId must be a string',
      );
    }
    if (!EVM_CHAIN_ID_REGEX.test(switchParams.chainId)) {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        `Invalid parameter. ${switchParams.chainId} is not a valid chainId. It must be using hexadecimal format`,
      );
    }
  };

  const validateAddEthereumChain = (params: unknown[]) => {
    const addChainParams = params[0] as AddChainParams | undefined;
    if (
      !addChainParams ||
      typeof addChainParams !== 'object' ||
      Array.isArray(addChainParams)
    ) {
      throw getProviderRpcError(
        'invalidMethodParams',
        'Invalid parameter. Missing chain parameters.',
      );
    }

    if (
      typeof addChainParams.chainId !== 'string' ||
      !EVM_CHAIN_ID_REGEX.test(addChainParams.chainId)
    ) {
      throw getProviderRpcError(
        'invalidMethodParams',
        'Invalid parameter. ChainId must be a hexadecimal string.',
      );
    }

    if (
      !Array.isArray(addChainParams.rpcUrls) ||
      addChainParams.rpcUrls.length === 0
    ) {
      throw getProviderRpcError(
        'invalidMethodParams',
        'Invalid parameter. Missing RPC URLs.',
      );
    }

    if (getSafeAddChainRpcUrls(addChainParams.rpcUrls).length === 0) {
      throw getProviderRpcError(
        'invalidMethodParams',
        'Invalid parameter. RPC URLs must use HTTPS.',
      );
    }

    if (
      addChainParams.blockExplorerUrls !== undefined &&
      (!Array.isArray(addChainParams.blockExplorerUrls) ||
        addChainParams.blockExplorerUrls.some(
          (blockExplorerUrl) =>
            typeof blockExplorerUrl !== 'string' ||
            !isValidHttpsRpcUrl(blockExplorerUrl),
        ))
    ) {
      throw getProviderRpcError(
        'invalidMethodParams',
        'Invalid parameter. Block explorer URLs must use HTTPS.',
      );
    }

    if (
      addChainParams.iconUrls !== undefined &&
      (!Array.isArray(addChainParams.iconUrls) ||
        addChainParams.iconUrls.some(
          (iconUrl) =>
            typeof iconUrl !== 'string' || !getSafeImageUrl(iconUrl),
        ))
    ) {
      throw getProviderRpcError(
        'invalidMethodParams',
        'Invalid parameter. Icon URLs must use public HTTPS URLs.',
      );
    }
  };

  const validateSendTransaction = (params: unknown[]) => {
    const transactionParams = params[0] as SendTransactionParams | undefined;
    if (!transactionParams || typeof transactionParams !== 'object') {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        'Invalid parameter. Missing transaction parameters.',
      );
    }

    if (transactionParams.type === EvmTransactionType.LEGACY) {
      if (
        !!transactionParams.maxFeePerGas ||
        !!transactionParams.maxPriorityFeePerGas
      ) {
        throw ProviderRpcErrorList.invalidMethodParams as ProviderRpcErrorShape;
      }
    }
    if (transactionParams.type === EvmTransactionType.EIP_1559) {
      if (!!transactionParams.gasPrice)
        throw ProviderRpcErrorList.invalidMethodParams as ProviderRpcErrorShape;
    }
    if (transactionParams.value && isNaN(Number(transactionParams.value))) {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        `Invalid parameter. Value is not a valid number (value: ${transactionParams.value})`,
      );
    }
    if (
      transactionParams.to &&
      !isValidEvmAddress(transactionParams.to)
    ) {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        `Invalid parameter. Receiver address is not valid (receiver: ${transactionParams.to})`,
      );
    }
    if (transactionParams.gasLimit && isNaN(transactionParams.gasLimit)) {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        `Invalid parameter. Gas limit is not a valid number (gasLimit: ${transactionParams.gasLimit})`,
      );
    }
    if (
      transactionParams.maxFeePerGas &&
      isNaN(Number(transactionParams.maxFeePerGas))
    ) {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        `Invalid parameter. Max fee per gas is not a valid number (max fee per gas: ${transactionParams.maxFeePerGas})`,
      );
    }
    if (
      transactionParams.type &&
      !getAllTransactionTypes().includes(
        transactionParams.type as EvmTransactionType,
      )
    ) {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        `Invalid parameter. Transaction Type should be included in [${getAllTransactionTypes().join(
          ', ',
        )}] (type: ${transactionParams.type})`,
      );
    }
    if (
      transactionParams.value &&
      !transactionParams.value.startsWith('0x')
    ) {
      throw asError(
        ProviderRpcErrorList.invalidMethodParams,
        `Invalid parameter. ${transactionParams.value} is not a valid hexadecimal`,
      );
    }
  };

  return {
    getProviderRpcError,
    getSafeAddChainRpcUrls,
    validateSwitchEthereumChain,
    validateAddEthereumChain,
    validateSendTransaction,
  };
};
