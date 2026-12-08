export type SecurityReasonWarningMessage = {
  message: string;
  messageParams?: string[];
};

export type SecurityReasonWarningContext = 'address' | 'domain';

const ADDRESS_REASON_MESSAGE_KEYS: Record<string, string> = {
  blacklist_doubt: 'evm_security_reason_blacklist_doubt',
  blackmail_activities: 'evm_security_reason_blackmail_activities',
  cybercrime: 'evm_security_reason_cybercrime',
  darkweb_transactions: 'evm_security_reason_darkweb_transactions',
  fake_kyc: 'evm_security_reason_fake_kyc',
  fake_token: 'evm_security_reason_fake_token',
  financial_crime: 'evm_security_reason_financial_crime',
  gas_abuse: 'evm_security_reason_gas_abuse',
  honeypot_related_address: 'evm_security_reason_honeypot_related_address',
  malicious_mining_activities: 'evm_security_reason_malicious_mining_activities',
  mixer: 'evm_security_reason_mixer',
  money_laundering: 'evm_security_reason_money_laundering',
  phishing_activities: 'evm_security_reason_phishing_activities',
  reinit: 'evm_security_reason_reinit',
  sanctioned: 'evm_security_reason_sanctioned',
  stealing_attack: 'evm_security_reason_stealing_attack',
  scamsniffer_blacklist: 'evm_security_reason_scamsniffer_blacklist',
  phishing_site: 'evm_security_reason_phishing_site',
};

/** GoPlus rug-pull keys from light-node `isRugPullReason`. */
const RUG_PULL_REASON_MESSAGE_KEYS: Record<string, string> = {
  privilege_withdraw: 'evm_security_reason_rug_pull_privilege_withdraw',
  withdraw_missing: 'evm_security_reason_rug_pull_withdraw_missing',
  blacklist: 'evm_security_reason_rug_pull_blacklist',
  selfdestruct: 'evm_security_reason_rug_pull_selfdestruct',
  approval_abuse: 'evm_security_reason_rug_pull_approval_abuse',
};

const ADDRESS_FALLBACK_MESSAGE = 'evm_transaction_receiver_malicious';
const DOMAIN_FALLBACK_MESSAGE = 'evm_transaction_domain_phishing';
const RUG_PULL_FALLBACK_MESSAGE = 'evm_security_reason_rug_pull';

export const getWarningForReason = (
  reason: string,
): SecurityReasonWarningMessage => {
  const normalizedReason = reason.trim();
  if (!normalizedReason) {
    return { message: 'evm_security_reason_unknown', messageParams: [reason] };
  }

  if (normalizedReason.startsWith('address_risk:')) {
    return {
      message: 'evm_security_reason_address_risk',
      messageParams: [normalizedReason.slice('address_risk:'.length)],
    };
  }

  if (normalizedReason.startsWith('nft_risk:')) {
    return {
      message: 'evm_security_reason_nft_risk',
      messageParams: [normalizedReason.slice('nft_risk:'.length)],
    };
  }

  const messageKey = ADDRESS_REASON_MESSAGE_KEYS[normalizedReason];
  if (messageKey) {
    return { message: messageKey };
  }

  return {
    message: 'evm_security_reason_unknown',
    messageParams: [normalizedReason],
  };
};

export const getWarningForRugPullReason = (
  reason: string,
): SecurityReasonWarningMessage => {
  const normalizedReason = reason.trim();
  if (!normalizedReason) {
    return { message: 'evm_security_reason_unknown', messageParams: [reason] };
  }

  const messageKey = RUG_PULL_REASON_MESSAGE_KEYS[normalizedReason];
  if (messageKey) {
    return { message: messageKey };
  }

  return {
    message: 'evm_security_reason_unknown',
    messageParams: [normalizedReason],
  };
};

export const buildWarningsForSecurityReasons = (
  reasons: string[],
  isMalicious: boolean,
  context: SecurityReasonWarningContext = 'address',
): SecurityReasonWarningMessage[] => {
  const dedupedReasons = [
    ...new Set(
      reasons.map((reason) => reason.trim()).filter((reason) => reason.length > 0),
    ),
  ].sort((a, b) => a.localeCompare(b));

  if (dedupedReasons.length > 0) {
    return dedupedReasons.map((reason) => getWarningForReason(reason));
  }

  if (!isMalicious) {
    return [];
  }

  return [
    {
      message:
        context === 'domain' ? DOMAIN_FALLBACK_MESSAGE : ADDRESS_FALLBACK_MESSAGE,
    },
  ];
};

export const buildWarningsForRugPullReasons = (
  reasons: string[] = [],
  isRugPull = true,
): SecurityReasonWarningMessage[] => {
  if (!isRugPull) {
    return [];
  }

  const dedupedReasons = [
    ...new Set(
      reasons.map((reason) => reason.trim()).filter((reason) => reason.length > 0),
    ),
  ].sort((a, b) => a.localeCompare(b));

  if (dedupedReasons.length > 0) {
    return dedupedReasons.map((reason) => getWarningForRugPullReason(reason));
  }

  return [{ message: RUG_PULL_FALLBACK_MESSAGE }];
};
