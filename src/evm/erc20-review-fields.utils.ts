/** Includes Maker/DAI-style `dst` / `wad` / `src` names from verified contract ABIs. */
export const erc20TransferRecipientArgNames = [
  'recipient',
  'to',
  '_to',
  'dst',
];
export const erc20TransferAmountArgNames = ['amount', 'value', '_value', 'wad'];
export const erc20TransferFromSenderArgNames = [
  'sender',
  'from',
  'src',
  '_from',
];
export const erc20ApproveSpenderArgNames = [
  'spender',
  '_spender',
  'usr',
  'guy',
];
export const erc20ApproveAmountArgNames = ['amount', 'value', '_value', 'wad'];

export const isErc20TransferRecipientArg = (
  methodName: string,
  inputName: string,
): boolean =>
  methodName === 'transfer' &&
  erc20TransferRecipientArgNames.includes(inputName.toLowerCase());

export const isErc20TransferAmountArg = (
  methodName: string,
  inputName: string,
): boolean =>
  methodName === 'transfer' &&
  erc20TransferAmountArgNames.includes(inputName.toLowerCase());

export const getErc20DecodedFieldName = (
  methodName: string,
  inputName: string,
): string | undefined => {
  const normalizedMethodName = methodName.toLowerCase();
  const normalizedInputName = inputName.toLowerCase();

  if (normalizedMethodName === 'transfer') {
    if (isErc20TransferRecipientArg(methodName, inputName)) {
      return 'evm_operation_to';
    }
    if (isErc20TransferAmountArg(methodName, inputName)) {
      return 'evm_operation_amount';
    }
  }

  if (normalizedMethodName === 'transferfrom') {
    if (erc20TransferFromSenderArgNames.includes(normalizedInputName)) {
      return 'evm_operation_from';
    }
    if (erc20TransferRecipientArgNames.includes(normalizedInputName)) {
      return 'evm_operation_to';
    }
    if (erc20TransferAmountArgNames.includes(normalizedInputName)) {
      return 'evm_operation_amount';
    }
  }

  if (normalizedMethodName === 'approve') {
    if (erc20ApproveSpenderArgNames.includes(normalizedInputName)) {
      return 'evm_operation_spender';
    }
    if (erc20ApproveAmountArgNames.includes(normalizedInputName)) {
      return 'evm_operation_amount';
    }
  }

  return undefined;
};
