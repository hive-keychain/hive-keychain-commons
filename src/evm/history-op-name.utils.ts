export type KnownHistoryOpName =
  | 'NATIVE_SEND'
  | 'NATIVE_RECEIVE'
  | 'ERC20_SEND'
  | 'ERC20_RECEIVE'
  | 'ERC20_APPROVE'
  | 'ERC20_MINT'
  | 'ERC20_BURN'
  | 'ERC721_SEND'
  | 'ERC721_RECEIVE'
  | 'ERC721_APPROVE'
  | 'ERC721_APPROVE_FOR_ALL'
  | 'ERC721_MINT'
  | 'ERC721_BURN'
  | 'ERC1155_SEND'
  | 'ERC1155_RECEIVE'
  | 'ERC1155_APPROVE_FOR_ALL'
  | 'ERC1155_MINT'
  | 'ERC1155_BURN'
  | 'SWAP'
  | 'AIRDROP_RECEIVE'
  | 'CONTRACT_CALL'
  | 'CONTRACT_DEPLOY'
  | 'ADD_LIQUIDITY'
  | 'REMOVE_LIQUIDITY'
  | 'WRAP'
  | 'UNWRAP'
  | 'UNKNOWN';

const KNOWN_HISTORY_OP_NAMES: KnownHistoryOpName[] = [
  'NATIVE_SEND',
  'NATIVE_RECEIVE',
  'ERC20_SEND',
  'ERC20_RECEIVE',
  'ERC20_APPROVE',
  'ERC20_MINT',
  'ERC20_BURN',
  'ERC721_SEND',
  'ERC721_RECEIVE',
  'ERC721_APPROVE',
  'ERC721_APPROVE_FOR_ALL',
  'ERC721_MINT',
  'ERC721_BURN',
  'ERC1155_SEND',
  'ERC1155_RECEIVE',
  'ERC1155_APPROVE_FOR_ALL',
  'ERC1155_MINT',
  'ERC1155_BURN',
  'SWAP',
  'AIRDROP_RECEIVE',
  'CONTRACT_CALL',
  'CONTRACT_DEPLOY',
  'ADD_LIQUIDITY',
  'REMOVE_LIQUIDITY',
  'WRAP',
  'UNWRAP',
];

export const toKnownHistoryOpName = (opName: string): KnownHistoryOpName => {
  const value = (opName || 'UNKNOWN').toUpperCase();
  return (
    KNOWN_HISTORY_OP_NAMES.includes(value as KnownHistoryOpName)
      ? value
      : 'UNKNOWN'
  ) as KnownHistoryOpName;
};
