/** Host supplies address validation (e.g. ethers.isAddress). */
export const createEvmAddressUtils = (
  isAddress: (value: string) => boolean,
) => {
  const isValidEvmAddress = (address: unknown): address is string =>
    typeof address === 'string' && isAddress(address.toLowerCase());

  return { isValidEvmAddress };
};
