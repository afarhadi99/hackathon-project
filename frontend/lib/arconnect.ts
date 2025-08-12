export interface ArConnect {
  getActiveAddress(): Promise<string>;
  getActivePublicKey(): Promise<string>;
  signMessage(message: string, options?: any): Promise<string>;
  connect(permissions: string[]): Promise<void>;
}

export async function getArConnect(): Promise<ArConnect> {
  const w = window as any;
  if (!w.arweaveWallet) throw new Error("ArConnect not found. Install ArConnect.");
  await w.arweaveWallet.connect(["ACCESS_ADDRESS", "ACCESS_PUBLIC_KEY", "SIGNATURE"]);
  return w.arweaveWallet as ArConnect;
}

export async function signLogin(arc: ArConnect, nonce: string): Promise<string> {
  const message = `Perma-Press Login:${nonce}`;
  const sig = await (arc as any).signMessage(message, { hashAlgorithm: "SHA-256" });
  return sig;
}