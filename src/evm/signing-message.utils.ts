/** Host supplies hex/UTF-8 helpers (e.g. ethers). */
export const createSigningMessageUtils = ({
  isHexString,
  hexlify,
  toUtf8Bytes,
}: {
  isHexString: (value: string) => boolean;
  hexlify: (value: Uint8Array) => string;
  toUtf8Bytes: (value: string) => Uint8Array;
}) => {
  const getMessageHex = (message: string) => {
    if (isHexString(message)) {
      return message.replace(/^0x/, '');
    }
    return hexlify(toUtf8Bytes(message)).replace(/^0x/, '');
  };

  return { getMessageHex };
};
