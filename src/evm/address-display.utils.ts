export const formatEvmAddress = (address: string) =>
  (
    address.slice(0, 7) +
    '...' +
    address.slice(address.length - 5)
  ).toLowerCase();

export const addHexPrefix = (str: string) => {
  if (typeof str !== 'string' || str.match(/^-?0x/u)) {
    return str;
  }

  if (str.match(/^-?0X/u)) {
    return str.replace('0X', '0x');
  }

  if (str.startsWith('-')) {
    return str.replace('-', '-0x');
  }

  return `0x${str}`;
};
