type SelectorInterface = {
  getFunction: (selector: string) => unknown;
};

type SelectorInterfaceCtor = new (abi: any) => SelectorInterface;

/**
 * Match a 4-byte calldata selector against bundled ABI entries.
 * The host supplies ethers `Interface` and the ABI tables.
 */
export const findAbiJsonBySelector = (
  data: string,
  abiEntries: readonly { abi: any }[],
  InterfaceCtor: SelectorInterfaceCtor,
): string | undefined => {
  if (!data || data.length < 10) return undefined;
  const selector = data.slice(0, 10);
  for (const entry of abiEntries) {
    try {
      const iface = new InterfaceCtor(entry.abi);
      let fn: unknown;
      try {
        fn = iface.getFunction(selector);
      } catch {
        continue;
      }
      if (fn == null) continue;
      return JSON.stringify(entry.abi);
    } catch {
      continue;
    }
  }
  return undefined;
};
