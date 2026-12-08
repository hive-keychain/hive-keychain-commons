export const EVM_ACCOUNT_DERIVATION_BASE_PATH = "44'/60'/0'/0";

export const getEvmAccountDerivationPath = (index: number): string =>
  `${EVM_ACCOUNT_DERIVATION_BASE_PATH}/${index}`;

export const getNextEvmAccountDerivationIndex = (
  accountIndices: readonly number[],
): number =>
  accountIndices.reduce((maxIndex, index) => Math.max(maxIndex, index), 0) + 1;
