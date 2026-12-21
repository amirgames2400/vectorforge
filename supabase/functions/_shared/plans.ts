/** Shared billing constants for the Edge Functions. Keep in sync with src/config/plans.ts. */
export const PRO_PRICE_USD = 4.99;
export const PRO_DAYS = 30;

export const CRYPTO_ASSETS = {
  USDT: { network: 'ethereum', label: 'USDT (ERC-20)' },
  ETH: { network: 'ethereum', label: 'ETH' },
  BTC: { network: 'bitcoin', label: 'BTC' },
} as const;

export type CryptoAsset = keyof typeof CRYPTO_ASSETS;

export function isCryptoAsset(value: unknown): value is CryptoAsset {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(CRYPTO_ASSETS, value);
}

export function normalizeTxHash(value: string): string {
  const hash = value.trim();
  return hash.startsWith('0x') ? `0x${hash.slice(2).toLowerCase()}` : hash.toLowerCase();
}

export function isValidTxHash(asset: CryptoAsset, value: string): boolean {
  const hash = value.trim();
  if (asset === 'BTC') return /^[0-9a-fA-F]{64}$/.test(hash);
  return /^0x[0-9a-fA-F]{64}$/.test(hash);
}
