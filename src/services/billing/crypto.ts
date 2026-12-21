import { CRYPTO_WALLETS, type CryptoWallet } from '@/config/support';

export type CryptoAssetId = 'USDT' | 'ETH' | 'BTC';

export interface CryptoAssetDefinition {
  id: CryptoAssetId;
  label: string;
  network: string;
  networkLabel: string;
  walletId: CryptoWallet['id'];
  explorerTxBase: string;
  explorerName: string;
  placeholder: string;
}

/**
 * Fixed asset/network list for Pro payments. Each asset maps to exactly one
 * wallet and one network so a payment can be verified unambiguously.
 * Keep this list in sync with `supabase/functions/_shared/plans.ts`.
 */
export const CRYPTO_PAYMENT_ASSETS: readonly CryptoAssetDefinition[] = [
  {
    id: 'USDT',
    label: 'USDT (ERC-20)',
    network: 'ethereum',
    networkLabel: 'Ethereum mainnet · ERC-20',
    walletId: 'evm',
    explorerTxBase: 'https://etherscan.io/tx/',
    explorerName: 'Etherscan',
    placeholder: '0x… (64 hex characters)',
  },
  {
    id: 'ETH',
    label: 'ETH',
    network: 'ethereum',
    networkLabel: 'Ethereum mainnet',
    walletId: 'evm',
    explorerTxBase: 'https://etherscan.io/tx/',
    explorerName: 'Etherscan',
    placeholder: '0x… (64 hex characters)',
  },
  {
    id: 'BTC',
    label: 'Bitcoin (BTC)',
    network: 'bitcoin',
    networkLabel: 'Bitcoin mainnet',
    walletId: 'btc',
    explorerTxBase: 'https://mempool.space/tx/',
    explorerName: 'mempool.space',
    placeholder: '64 hex characters',
  },
];

export function getCryptoAsset(id: string): CryptoAssetDefinition | null {
  return CRYPTO_PAYMENT_ASSETS.find((asset) => asset.id === id) ?? null;
}

export function getWalletForAsset(asset: CryptoAssetDefinition): CryptoWallet {
  const wallet = CRYPTO_WALLETS.find((item) => item.id === asset.walletId);
  if (!wallet) throw new Error(`No wallet configured for ${asset.id}`);
  return wallet;
}

/** Trim and normalize a transaction hash for storage and duplicate checks. */
export function normalizeTxHash(value: string): string {
  const hash = value.trim();
  return hash.startsWith('0x') ? `0x${hash.slice(2).toLowerCase()}` : hash.toLowerCase();
}

/** Returns a user-facing error message, or null when the hash looks valid. */
export function validateTxHash(assetId: CryptoAssetId, value: string): string | null {
  const hash = value.trim();
  if (!hash) return 'Enter the transaction hash from your wallet.';
  if (assetId === 'BTC') {
    return /^[0-9a-fA-F]{64}$/.test(hash)
      ? null
      : 'A Bitcoin transaction ID is exactly 64 hexadecimal characters.';
  }
  return /^0x[0-9a-fA-F]{64}$/.test(hash)
    ? null
    : 'An Ethereum transaction hash starts with 0x followed by 64 hexadecimal characters.';
}
