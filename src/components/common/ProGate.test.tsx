import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlanProvider, usePlan } from '@/contexts/PlanContext';
import { ProGate } from './ProGate';
import { UpgradeDialog } from './UpgradeDialog';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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
  localStorage.clear();
});

function render(node: React.ReactNode) {
  return act(async () => {
    root.render(<MemoryRouter>{node}</MemoryRouter>);
  });
}

function PlanProbe() {
  const { isPro, plan } = usePlan();
  return (
    <span data-testid="plan-probe">
      {plan.name}:{String(isPro)}
    </span>
  );
}

describe('ProGate', () => {
  it('keeps browsers on Free even when a legacy preview flag exists', async () => {
    localStorage.setItem('vf.plan.v1', JSON.stringify({ proPreview: true }));

    await render(
      <PlanProvider>
        <PlanProbe />
      </PlanProvider>,
    );

    expect(container.textContent).toBe('Free:false');
    expect(localStorage.getItem('vf.plan.v1')).toBeNull();
  });

  it('blurs and makes gated controls inert and hidden from assistive technology', async () => {
    await render(
      <PlanProvider>
        <ProGate feature="Advanced controls">
          <button type="button">Secret action</button>
          <input aria-label="Secret value" defaultValue="hidden" />
        </ProGate>
      </PlanProvider>,
    );

    const gate = container.querySelector<HTMLElement>('[data-pro-gate]');
    expect(gate).not.toBeNull();
    expect(gate?.dataset.proGate).toBe('Advanced controls');
    expect(gate?.classList.contains('pro-gate--locked')).toBe(true);

    const content = gate?.querySelector<HTMLElement>('.pro-gate__content');
    expect(content).not.toBeNull();
    expect(content?.hasAttribute('inert')).toBe(true);
    expect(content?.getAttribute('aria-hidden')).toBe('true');
    expect(content?.querySelector('button')?.textContent).toBe('Secret action');

    const veil = gate?.querySelector<HTMLButtonElement>('.pro-gate__veil');
    expect(veil?.getAttribute('aria-label')).toBe('Unlock Advanced controls with Pro');
  });

  it('intercepts clicks on gated controls and opens the locked upgrade dialog', async () => {
    const onProClick = vi.fn();
    await render(
      <PlanProvider>
        <ProGate feature="Advanced controls">
          <button type="button" onClick={onProClick}>
            Secret action
          </button>
        </ProGate>
        <UpgradeDialog />
      </PlanProvider>,
    );

    const secret = container.querySelector<HTMLButtonElement>('.pro-gate__content button');
    expect(secret).not.toBeNull();
    await act(async () => {
      secret?.click();
    });

    expect(onProClick).not.toHaveBeenCalled();
    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain('Advanced controls');
    expect(dialog?.textContent).toContain('Locked until a subscription is purchased');
    expect(dialog?.textContent).not.toContain('Try Pro on this device');
    expect(document.body.textContent).not.toContain('Try Pro on this device');
  });

  it('blocks keyboard activation and keeps focus out of gated controls', async () => {
    const onProClick = vi.fn();
    await render(
      <PlanProvider>
        <ProGate feature="Advanced controls">
          <button type="button" onClick={onProClick}>
            Secret action
          </button>
        </ProGate>
        <UpgradeDialog />
      </PlanProvider>,
    );

    const secret = container.querySelector<HTMLButtonElement>('.pro-gate__content button');
    const content = container.querySelector<HTMLElement>('.pro-gate__content');
    const veil = container.querySelector<HTMLButtonElement>('.pro-gate__veil');
    expect(secret).not.toBeNull();
    expect(content).not.toBeNull();
    expect(veil).not.toBeNull();

    await act(async () => {
      secret?.focus();
    });
    expect(content?.contains(document.activeElement)).toBe(false);

    await act(async () => {
      secret?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
      );
    });
    expect(onProClick).not.toHaveBeenCalled();
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
    expect(content?.contains(document.activeElement)).toBe(false);
  });

  it('opens the upgrade dialog from the veil and offers no local unlock', async () => {
    await render(
      <PlanProvider>
        <ProGate feature="WebP and JPEG export" compact>
          <button type="button">WebP</button>
        </ProGate>
        <UpgradeDialog />
      </PlanProvider>,
    );

    const veil = container.querySelector<HTMLButtonElement>('.pro-gate__veil');
    expect(veil).not.toBeNull();
    await act(async () => {
      veil?.click();
    });

    const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog?.textContent).toContain('WebP and JPEG export');
    const buttons = Array.from(dialog?.querySelectorAll('button, a') ?? []).map((node) =>
      node.textContent?.trim(),
    );
    expect(buttons).toContain('Close');
    expect(buttons).toContain('View Pro plan');
    expect(buttons.some((label) => /try pro|unlock locally|enable preview/i.test(label ?? ''))).toBe(
      false,
    );
  });
});
