/**
 * Public contact and optional support addresses.
 *
 * The EVM wallet accepts ETH and ERC-20 tokens on Ethereum mainnet. USDT on
 * Ethereum is an ERC-20 token and must be sent to the EVM wallet address below;
 * never send funds to the USDT token contract address itself.
 */
export const CONTACT_EMAIL = 'amirgames2400@gmail.com';

export interface CryptoWallet {
  id: 'btc' | 'evm';
  name: string;
  symbol: string;
  network: string;
  address: string;
  note: string;
}

export const CRYPTO_WALLETS: CryptoWallet[] = [
  {
    id: 'btc',
    name: 'Bitcoin',
    symbol: 'BTC',
    network: 'Bitcoin mainnet · Native SegWit (Bech32)',
    address: 'bc1qs9kgjrqky6ye37at6hp2fdvgegmgpzwpxujls2',
    note: 'Send BTC on the Bitcoin network only. Double-check every character before sending.',
  },
  {
    id: 'evm',
    name: 'Ethereum / EVM',
    symbol: 'ETH',
    network: 'Ethereum mainnet · ERC-20',
    address: '0x264e0fe794b9B6677D34A5e948408fa5dd3BF8a4',
    note: 'Use this address for ETH and ERC-20 tokens such as USDT or USDC on Ethereum. Do not send BTC here.',
  },
];
