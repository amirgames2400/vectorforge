import { describe, expect, it } from 'vitest';
import {
  CRYPTO_PAYMENT_ASSETS,
  getCryptoAsset,
  getWalletForAsset,
  normalizeTxHash,
  validateTxHash,
} from './crypto';
import { CRYPTO_WALLETS } from '@/config/support';

const EVM_HASH = `0x${'AbCd'.repeat(16)}`;
const BTC_HASH = 'AbCd'.repeat(16);

describe('crypto payment assets', () => {
  it('maps each asset to a configured wallet and never publishes the USDT contract', () => {
    for (const asset of CRYPTO_PAYMENT_ASSETS) {
      const wallet = getWalletForAsset(asset);
      expect(CRYPTO_WALLETS.some((item) => item.id === wallet.id)).toBe(true);
      expect(wallet.address.toLowerCase()).not.toBe(
        '0xdac17f958d2ee523a2206206994597c13d831ec7',
      );
    }
  });

  it('exposes USDT, ETH, and BTC with Ethereum or Bitcoin explorers', () => {
    expect(CRYPTO_PAYMENT_ASSETS.map((asset) => asset.id)).toEqual(['USDT', 'ETH', 'BTC']);
    expect(getCryptoAsset('USDT')?.network).toBe('ethereum');
    expect(getCryptoAsset('ETH')?.network).toBe('ethereum');
    expect(getCryptoAsset('BTC')?.network).toBe('bitcoin');
    expect(getCryptoAsset('DOGE')).toBeNull();
  });

  it('rejects the USDT token contract as a payment address', () => {
    const evm = getWalletForAsset(getCryptoAsset('USDT')!);
    expect(evm.address).not.toBe('0xdAC17F958D2ee523a2206206994597C13D831ec7');
  });
});

describe('normalizeTxHash', () => {
  it('lowercases EVM hashes and keeps the 0x prefix', () => {
    expect(normalizeTxHash(`  ${EVM_HASH}  `)).toBe(`0x${'abcd'.repeat(16)}`);
  });

  it('lowercases BTC hashes without adding a prefix', () => {
    expect(normalizeTxHash(BTC_HASH)).toBe(BTC_HASH.toLowerCase());
  });
});

describe('validateTxHash', () => {
  it('accepts a valid EVM hash for USDT and ETH', () => {
    expect(validateTxHash('USDT', EVM_HASH)).toBeNull();
    expect(validateTxHash('ETH', `  ${EVM_HASH} `)).toBeNull();
  });

  it('accepts a valid BTC transaction id', () => {
    expect(validateTxHash('BTC', BTC_HASH)).toBeNull();
  });

  it('rejects empty values', () => {
    expect(validateTxHash('USDT', '   ')).toMatch(/Enter the transaction hash/);
  });

  it('rejects EVM hashes without 0x or with the wrong length', () => {
    expect(validateTxHash('USDT', 'a'.repeat(64))).toMatch(/starts with 0x/);
    expect(validateTxHash('ETH', `0x${'a'.repeat(63)}`)).toMatch(/starts with 0x/);
    expect(validateTxHash('ETH', `0x${'g'.repeat(64)}`)).toMatch(/starts with 0x/);
  });

  it('rejects BTC hashes that are too short, too long, or have 0x', () => {
    expect(validateTxHash('BTC', 'a'.repeat(63))).toMatch(/64 hexadecimal/);
    expect(validateTxHash('BTC', `0x${'a'.repeat(64)}`)).toMatch(/64 hexadecimal/);
  });
});
