import {
  KeychainKeyTypesLC,
  KeychainRequestTypes,
} from '../interfaces/keychain';

export const anonymousHiveRequestTypes = [
  KeychainRequestTypes.delegation,
  KeychainRequestTypes.witnessVote,
  KeychainRequestTypes.vote,
  KeychainRequestTypes.proxy,
  KeychainRequestTypes.savings,
  KeychainRequestTypes.custom,
  KeychainRequestTypes.signBuffer,
  KeychainRequestTypes.sendToken,
  KeychainRequestTypes.powerUp,
  KeychainRequestTypes.convert,
  KeychainRequestTypes.recurrentTransfer,
  KeychainRequestTypes.updateProposalVote,
  KeychainRequestTypes.swap,
];

type HiveKeyRequest = {
  type: string;
  method?: string;
  typeWif?: string;
};

/** Authority requests use the active key. Method is only honored for signing and custom calls. */
export const getRequiredHiveKeyType = (
  request: HiveKeyRequest,
): KeychainKeyTypesLC => {
  switch (request.type) {
    case KeychainRequestTypes.decode:
    case KeychainRequestTypes.encode:
    case KeychainRequestTypes.signBuffer:
    case KeychainRequestTypes.broadcast:
    case KeychainRequestTypes.signTx:
      return request.method!.toLowerCase() as KeychainKeyTypesLC;
    case KeychainRequestTypes.post:
    case KeychainRequestTypes.vote:
      return KeychainKeyTypesLC.posting;
    case KeychainRequestTypes.custom:
      return !request.method
        ? KeychainKeyTypesLC.posting
        : (request.method.toLowerCase() as KeychainKeyTypesLC);
    case KeychainRequestTypes.signedCall:
      return request.typeWif!.toLowerCase() as KeychainKeyTypesLC;
    case KeychainRequestTypes.transfer:
    case KeychainRequestTypes.savings:
    case KeychainRequestTypes.sendToken:
    case KeychainRequestTypes.delegation:
    case KeychainRequestTypes.witnessVote:
    case KeychainRequestTypes.proxy:
    case KeychainRequestTypes.powerUp:
    case KeychainRequestTypes.powerDown:
    case KeychainRequestTypes.createClaimedAccount:
    case KeychainRequestTypes.createProposal:
    case KeychainRequestTypes.removeProposal:
    case KeychainRequestTypes.updateProposalVote:
    case KeychainRequestTypes.convert:
    case KeychainRequestTypes.recurrentTransfer:
    case KeychainRequestTypes.addAccountAuthority:
    case KeychainRequestTypes.removeAccountAuthority:
    case KeychainRequestTypes.removeKeyAuthority:
    case KeychainRequestTypes.addKeyAuthority:
    default:
      return KeychainKeyTypesLC.active;
  }
};
