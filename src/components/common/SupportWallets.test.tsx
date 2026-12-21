import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { CRYPTO_WALLETS, CONTACT_EMAIL } from '@/config/support';
import { SupportWallets } from './SupportWallets';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const BTC_ADDRESS = 'bc1qs9kgjrqky6ye37at6hp2fdvgegmgpzwpxujls2';
const EVM_ADDRESS = '0x264e0fe794b9B6677D34A5e948408fa5dd3BF8a4';
const USDT_CONTRACT = '0xdAC17F958D2ee523a2206206994597C13D831ec7';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  vi.restoreAllMocks();
});

describe('SupportWallets', () => {
  it('renders the configured contact email and receive addresses only', () => {
    expect(CONTACT_EMAIL).toBe('amirgames2400@gmail.com');
    expect(CRYPTO_WALLETS.map((wallet) => wallet.address)).toEqual([BTC_ADDRESS, EVM_ADDRESS]);
    expect(CRYPTO_WALLETS.map((wallet) => wallet.address)).not.toContain(USDT_CONTRACT);
  });

  it('copies each wallet address to the clipboard and confirms it with a toast', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    await act(async () => {
      root.render(
        <ToastProvider>
          <SupportWallets />
        </ToastProvider>,
      );
    });

    const addresses = Array.from(container.querySelectorAll('code')).map((node) => node.textContent);
    expect(addresses).toEqual([BTC_ADDRESS, EVM_ADDRESS]);

    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons).toHaveLength(2);

    await act(async () => {
      buttons[0]?.click();
    });
    expect(writeText).toHaveBeenLastCalledWith(BTC_ADDRESS);
    expect(document.body.textContent).toContain('Bitcoin address copied to clipboard.');

    await act(async () => {
      buttons[1]?.click();
    });
    expect(writeText).toHaveBeenLastCalledWith(EVM_ADDRESS);
    expect(document.body.textContent).toContain('Ethereum / EVM address copied to clipboard.');
  });
});
