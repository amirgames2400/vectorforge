import { Bitcoin, Copy, Wallet } from 'lucide-react';
import { Button } from './Button';
import { CRYPTO_WALLETS, type CryptoWallet } from '@/config/support';
import { useToast } from '@/contexts/ToastContext';
import { copyToClipboard } from '@/utils/clipboard';

/** Optional crypto tip addresses shown on the Contact and Pricing pages. */
export function SupportWallets() {
  const toast = useToast();

  const handleCopy = async (wallet: CryptoWallet) => {
    const ok = await copyToClipboard(wallet.address);
    if (ok) toast.success(`${wallet.name} address copied to clipboard.`);
    else toast.error('Could not copy the address. Select it manually instead.');
  };

  return (
    <div className="support-wallets">
      {CRYPTO_WALLETS.map((wallet) => {
        const Icon = wallet.id === 'btc' ? Bitcoin : Wallet;
        return (
          <article key={wallet.id} className="wallet-card">
            <div className="wallet-card__head">
              <span className="wallet-card__icon" aria-hidden="true">
                <Icon size={19} />
              </span>
              <div className="wallet-card__heading">
                <h3 className="wallet-card__title">{wallet.name}</h3>
                <span className="wallet-card__network">{wallet.network}</span>
              </div>
              <span className="wallet-card__symbol">{wallet.symbol}</span>
            </div>
            <code className="wallet-card__address">{wallet.address}</code>
            <div className="wallet-card__foot">
              <p className="wallet-card__note">{wallet.note}</p>
              <Button
                variant="secondary"
                size="sm"
                icon={Copy}
                onClick={() => handleCopy(wallet)}
                aria-label={`Copy ${wallet.name} address`}
              >
                Copy address
              </Button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
