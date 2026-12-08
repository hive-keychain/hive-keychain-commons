interface TransferValuePrimitives {
  Decimal: new (amount: string | number) => { toFixed(): string };
  parseUnits: (amount: string, decimals: number) => bigint;
  toQuantity: (value: bigint) => string;
}

// Use the consumer's Decimal and ethers implementations to preserve their
// accepted inputs, precision limits and errors without loading them for Hive.
export const createEvmTransferValueEncoder = ({
  Decimal,
  parseUnits,
  toQuantity,
}: TransferValuePrimitives) => {
  const getEvmTransferUnits = (amount: string | number, decimals: number) =>
    parseUnits(new Decimal(amount).toFixed(), decimals);

  const getEvmTransferValueHex = (amount: string | number, decimals: number) =>
    toQuantity(getEvmTransferUnits(amount, decimals));

  return { getEvmTransferUnits, getEvmTransferValueHex };
};
