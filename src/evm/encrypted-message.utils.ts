export const ENCRYPTED_MESSAGE_VERSION = 'x25519-xsalsa20-poly1305';
export const INVALID_ENCRYPTED_MESSAGE_ERROR = 'Invalid encrypted message';

const HEX_REGEX = /^[0-9a-fA-F]+$/;

export interface EncryptedMessageData {
  version: typeof ENCRYPTED_MESSAGE_VERSION;
  nonce: string;
  ephemPublicKey: string;
  ciphertext: string;
}

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

export const isHexEncodedEncryptedMessage = (
  message: unknown,
): message is string => {
  if (typeof message !== 'string' || !message.startsWith('0x')) {
    return false;
  }
  const hexPayload = message.substring(2);
  return (
    hexPayload.length > 0 &&
    hexPayload.length % 2 === 0 &&
    HEX_REGEX.test(hexPayload)
  );
};

// Prefer TextDecoder when present; fall back for Hermes hosts that omit it.
const hexToUtf8 = (hex: string) => {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }
  let utf8 = '';
  for (let i = 0; i < bytes.length; i++) {
    utf8 += String.fromCharCode(bytes[i]);
  }
  return utf8;
};

export const validateEncryptedData = (data: unknown): EncryptedMessageData => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(INVALID_ENCRYPTED_MESSAGE_ERROR);
  }
  const encryptedData = data as Partial<EncryptedMessageData>;
  if (
    encryptedData.version !== ENCRYPTED_MESSAGE_VERSION ||
    !isNonEmptyString(encryptedData.nonce) ||
    !isNonEmptyString(encryptedData.ephemPublicKey) ||
    !isNonEmptyString(encryptedData.ciphertext)
  ) {
    throw new Error(INVALID_ENCRYPTED_MESSAGE_ERROR);
  }
  return {
    version: encryptedData.version,
    nonce: encryptedData.nonce,
    ephemPublicKey: encryptedData.ephemPublicKey,
    ciphertext: encryptedData.ciphertext,
  };
};

export const parseEncryptedMessage = (message: unknown): EncryptedMessageData => {
  if (!isHexEncodedEncryptedMessage(message)) {
    throw new Error(INVALID_ENCRYPTED_MESSAGE_ERROR);
  }
  try {
    return validateEncryptedData(JSON.parse(hexToUtf8(message.substring(2))));
  } catch {
    throw new Error(INVALID_ENCRYPTED_MESSAGE_ERROR);
  }
};
