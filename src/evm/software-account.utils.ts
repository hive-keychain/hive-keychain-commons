import {
  EVM_ACCOUNT_DERIVATION_BASE_PATH,
  getEvmAccountDerivationPath,
} from './derivation-path.utils';

type MnemonicError =
  | { code: 'invalid_mnemonic_length' }
  | { code: 'invalid_mnemonic_word'; wordNumber: number }
  | { code: 'invalid_mnemonic_checksum' }
  | { code: 'unknown_mnemonic_error' };

export type EvmSoftwareAccountError =
  | MnemonicError
  | { code: 'invalid_private_key' };

type ImportResult<T, E> =
  | { wallet: T; error?: undefined }
  | { wallet?: undefined; error: E };

const classifyMnemonicError = (error: unknown): MnemonicError => {
  const message = (error as { shortMessage?: unknown } | null)?.shortMessage;
  if (message === 'invalid mnemonic length') {
    return { code: 'invalid_mnemonic_length' };
  }
  if (message === 'invalid mnemonic checksum') {
    return { code: 'invalid_mnemonic_checksum' };
  }
  const match =
    typeof message === 'string' &&
    /^invalid mnemonic word at index (\d+)$/.exec(message);
  if (match) {
    return { code: 'invalid_mnemonic_word', wordNumber: Number(match[1]) + 1 };
  }
  return { code: 'unknown_mnemonic_error' };
};

interface SoftwareAccountPrimitives<Mnemonic, HdWallet, KeyWallet> {
  mnemonicFromEntropy: (entropy: Uint8Array) => Mnemonic;
  fromMnemonic: (mnemonic: Mnemonic, path: string) => HdWallet;
  fromPhrase: (phrase: string, path: string) => HdWallet;
  fromPrivateKey: (privateKey: string) => KeyWallet;
}

// Host wallets supply their own cryptography; this module neither loads a
// signer implementation nor selects a source of randomness.
export const createEvmSoftwareAccountUtils = <Mnemonic, HdWallet, KeyWallet>({
  mnemonicFromEntropy,
  fromMnemonic,
  fromPhrase,
  fromPrivateKey,
}: SoftwareAccountPrimitives<Mnemonic, HdWallet, KeyWallet>) => {
  const deriveAccount = (mnemonic: Mnemonic, index: number) =>
    fromMnemonic(mnemonic, getEvmAccountDerivationPath(index));

  const deriveSeedBase = (phrase: string) =>
    fromPhrase(phrase, EVM_ACCOUNT_DERIVATION_BASE_PATH);

  const restoreSeed = (
    phrase: string,
  ): ImportResult<HdWallet, MnemonicError> => {
    try {
      return { wallet: deriveSeedBase(phrase) };
    } catch (error) {
      return { error: classifyMnemonicError(error) };
    }
  };

  const importPrivateKey = (
    privateKey: string,
  ): ImportResult<KeyWallet, { code: 'invalid_private_key' }> => {
    try {
      return { wallet: fromPrivateKey(privateKey.trim()) };
    } catch {
      return { error: { code: 'invalid_private_key' } };
    }
  };

  const createWallet = (
    wordCount: number,
    secureRandomBytes: (length: number) => Uint8Array,
  ) => {
    const length = wordCount === 12 ? 16 : 32;
    const entropy = secureRandomBytes(length);
    if (entropy.length !== length) {
      throw new Error('Unexpected entropy length');
    }
    return deriveAccount(mnemonicFromEntropy(entropy), 0);
  };

  return {
    deriveAccount,
    deriveSeedBase,
    restoreSeed,
    importPrivateKey,
    createWallet,
  };
};
