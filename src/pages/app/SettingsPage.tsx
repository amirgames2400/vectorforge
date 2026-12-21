import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CreditCard,
  Database,
  Info,
  Lock,
  Monitor,
  Moon,
  RotateCcw,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings, type AppSettings } from '@/contexts/SettingsContext';
import { usePlan } from '@/contexts/PlanContext';
import { useAuthOptional } from '@/contexts/AuthContext';
import { PRO_BILLING_DAYS, PRO_PRICE } from '@/config/plans';
import type { Plan } from '@/types';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useToast } from '@/contexts/ToastContext';
import { useStatus } from '@/contexts/StatusContext';
import { useSeo } from '@/hooks/useSeo';
import { SegmentedControl, type SegmentedOption } from '@/components/common/SegmentedControl';
import { Toggle } from '@/components/common/Toggle';
import { Button, buttonClass } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Notice } from '@/components/common/primitives';
import { storageSize } from '@/utils/storage';
import { formatBytes, formatNumber, pluralize } from '@/utils/format';

const THEME_OPTIONS: SegmentedOption<AppSettings['theme']>[] = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
];

function formatStorageChars(chars: number): string {
  // localStorage stores UTF-16 code units; report an approximate byte size.
  return formatBytes(chars * 2, 1);
}

function planFeatureList(planId: Plan): string[] {
  if (planId === 'free') {
    return [
      '3 valid files per batch in each tool',
      '2 MB maximum file size',
      'PNG export up to 2× and 2048 px',
      'Optimizer presets, sprite IDs, palette replace, undo/redo',
      'Inspector source, structure, elements, and styles',
      'Workspace with up to 40 session files and 8 recent files',
    ];
  }
  return [
    '25 valid files per batch in each tool',
    '10 MB maximum file size',
    'PNG, WebP, and JPEG exports up to 4× and 4096 px',
    'Optimizer precision, multipass, pretty-print, and 14 plugin toggles',
    'Sprite prefix, titles, icon optimization, internal-ID prefix, minify',
    'Color HSL controls and CSS / JSON palette export',
    'Inspector accessibility audit and JSON structure report',
  ];
}

export function SettingsPage() {
  const { settings, resolvedTheme, updateSettings, setTheme, resetSettings } = useSettings();
  const { plan, isPro, limits } = usePlan();
  const auth = useAuthOptional();
  const accountsEnabled = auth?.configured ?? false;
  const proDays = auth?.billingConfig?.proDays ?? PRO_BILLING_DAYS;
  const { files, recentFiles, clearFiles, clearRecent } = useWorkspace();
  const toast = useToast();
  const { setStatus } = useStatus();

  const [confirm, setConfirm] = useState<'recent' | 'workspace' | 'reset' | null>(null);

  useSeo({
    title: 'Settings — VectorForge',
    description: 'Customize appearance, optimization behaviour, recent files, and your local plan.',
    rawTitle: true,
  });

  const storage = useMemo(
    () => ({
      settings: storageSize('vf.settings.v1'),
      recent: storageSize('vf.recent.v1'),
    }),
    // Recompute whenever any value that writes to storage changes.
    [settings, recentFiles],
  );
  const totalChars = storage.settings + storage.recent;

  const handleReset = () => {
    resetSettings();
    toast.success('Appearance and behaviour settings restored to defaults.');
    setStatus('Settings reset to defaults', 'idle');
  };

  return (
    <div className="settings-page">
      <header className="dash-header">
        <div>
          <span className="eyebrow">
            <SettingsIcon size={14} aria-hidden="true" />
            Preferences
          </span>
          <h1 className="dash-header__title">Settings</h1>
          <p className="dash-header__text">
            Appearance, processing behaviour, local storage, and your plan. All preferences are saved in
            this browser only.
          </p>
        </div>
      </header>

      <div className="settings-grid">
        <div className="settings-col">
          <section className="panel" aria-labelledby="settings-appearance">
            <div className="panel__head">
              <h2 className="panel__title" id="settings-appearance">
                Appearance
              </h2>
              <span className="badge badge--neutral">Saved locally</span>
            </div>
            <div className="panel__body settings-stack">
              <div className="settings-row">
                <div className="settings-row__text">
                  <span className="settings-row__label" id="theme-label">
                    Theme
                  </span>
                  <span className="settings-row__desc">
                    Dark is the default VectorForge palette. System follows your operating system
                    preference. Currently showing <strong>{resolvedTheme}</strong>.
                  </span>
                </div>
                <div aria-labelledby="theme-label">
                  <SegmentedControl
                    options={THEME_OPTIONS}
                    value={settings.theme}
                    onChange={(value) => setTheme(value)}
                    ariaLabel="Theme preference"
                  />
                </div>
              </div>
              <div className="settings-divider" />
              <div className="theme-swatches" aria-hidden="true">
                <div className="theme-swatch theme-swatch--current">
                  <span className="theme-swatch__label">Current · {resolvedTheme}</span>
                  <div className="theme-swatch__bars">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <div className="theme-swatch theme-swatch--dark">
                  <span className="theme-swatch__label">Dark</span>
                  <div className="theme-swatch__bars">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <div className="theme-swatch theme-swatch--light">
                  <span className="theme-swatch__label">Light</span>
                  <div className="theme-swatch__bars">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="panel" aria-labelledby="settings-behaviour">
            <div className="panel__head">
              <h2 className="panel__title" id="settings-behaviour">
                Processing &amp; privacy
              </h2>
            </div>
            <div className="panel__body settings-stack">
              <Toggle
                id="setting-checkerboard"
                checked={settings.checkerboard}
                onChange={(checked) => {
                  updateSettings({ checkerboard: checked });
                  setStatus(`Checkerboard ${checked ? 'enabled' : 'disabled'}`, 'idle');
                }}
                label="Show checkerboard for transparency"
                description="When a preview uses the checkerboard background, show the transparency grid behind the artwork."
              />
              <div className="settings-divider" />
              <Toggle
                id="setting-auto"
                checked={settings.autoOptimize}
                onChange={(checked) => updateSettings({ autoOptimize: checked })}
                label="Auto-optimize in the SVG Optimizer"
                description="Re-run optimization automatically when files or options change. Turn off to run every pass manually with the Optimize button."
              />
              <div className="settings-divider" />
              <Toggle
                id="setting-recent"
                checked={settings.saveRecent}
                onChange={(checked) => {
                  updateSettings({ saveRecent: checked });
                  if (!checked) {
                    toast.info('Recent files are turned off and the saved copies were removed from this browser.');
                  }
                }}
                label="Save recent files on this device"
                description="Stores up to eight valid SVG files in localStorage so you can reopen them later. Nothing is uploaded. Turning this off clears the saved copies immediately."
              />
              {!settings.saveRecent ? (
                <Notice tone="info" icon={<Info size={16} />}>
                  Recent files are paused. Files still work normally in the current session workspace.
                </Notice>
              ) : null}
            </div>
          </section>

          <section className="panel" aria-labelledby="settings-storage">
            <div className="panel__head">
              <h2 className="panel__title" id="settings-storage">
                Local data
              </h2>
              <span className="field__hint">localStorage on this device</span>
            </div>
            <div className="panel__body settings-stack">
              <div className="storage-meter" aria-label="Local storage usage">
                <div className="storage-meter__head">
                  <span className="storage-meter__label">
                    <Database size={15} aria-hidden="true" /> VectorForge keys
                  </span>
                  <span className="storage-meter__value tabular">
                    ≈ {formatStorageChars(totalChars)} · {formatNumber(totalChars)} chars
                  </span>
                </div>
                <div className="storage-meter__bar" aria-hidden="true">
                  <span
                    className="storage-meter__seg storage-meter__seg--settings"
                    style={{ width: `${totalChars > 0 ? (storage.settings / totalChars) * 100 : 0}%` }}
                  />
                  <span
                    className="storage-meter__seg storage-meter__seg--recent"
                    style={{ width: `${totalChars > 0 ? (storage.recent / totalChars) * 100 : 0}%` }}
                  />
                </div>
                <ul className="storage-legend">
                  <li>
                    <span className="storage-legend__dot storage-legend__dot--settings" aria-hidden="true" />
                    <code>vf.settings.v1</code>
                    <span className="tabular">{formatNumber(storage.settings)} chars</span>
                  </li>
                  <li>
                    <span className="storage-legend__dot storage-legend__dot--recent" aria-hidden="true" />
                    <code>vf.recent.v1</code>
                    <span className="tabular">
                      {formatNumber(storage.recent)} chars · {pluralize(recentFiles.length, 'file')}
                    </span>
                  </li>
                </ul>
              </div>

              <div className="settings-divider" />

              <div className="settings-action-row">
                <div className="settings-row__text">
                  <span className="settings-row__label">Session workspace</span>
                  <span className="settings-row__desc">
                    {pluralize(files.length, 'file')} currently in memory for this tab. Clearing removes
                    them from the dashboard.
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Trash2}
                  disabled={files.length === 0}
                  onClick={() => setConfirm('workspace')}
                >
                  Clear workspace
                </Button>
              </div>

              <div className="settings-action-row">
                <div className="settings-row__text">
                  <span className="settings-row__label">Recent files</span>
                  <span className="settings-row__desc">
                    {pluralize(recentFiles.length, 'file')} saved in localStorage on this device.
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Trash2}
                  disabled={recentFiles.length === 0}
                  onClick={() => setConfirm('recent')}
                >
                  Clear recent files
                </Button>
              </div>

              <div className="settings-action-row">
                <div className="settings-row__text">
                  <span className="settings-row__label">Settings</span>
                  <span className="settings-row__desc">
                    Restore dark theme, checkerboard on, auto-optimize on, and recent files on.
                  </span>
                </div>
                <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => setConfirm('reset')}>
                  Reset settings
                </Button>
              </div>
            </div>
          </section>
        </div>

        <div className="settings-col">
          <section className="panel plan-settings" aria-labelledby="settings-plan">
            <div className="panel__head">
              <h2 className="panel__title" id="settings-plan">
                Plan
              </h2>
              <span className={isPro ? 'badge badge--pro' : 'badge badge--neutral'}>{plan.name}</span>
            </div>
            <div className="panel__body settings-stack">
              <div className="plan-settings__summary">
                <div>
                  <span className="plan-settings__name">VectorForge {plan.name}</span>
                  <span className="plan-settings__price">
                    {isPro ? `$${PRO_PRICE.toFixed(2)} / ${proDays} days` : '$0 · forever'}
                  </span>
                </div>
                {isPro ? <Sparkles size={22} aria-hidden="true" /> : <ShieldCheck size={22} aria-hidden="true" />}
              </div>

              <ul className="feature-checks">
                {planFeatureList(plan.id).map((feature) => (
                  <li key={feature}>
                    <Check size={15} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="plan-settings__limits">
                <span>
                  Batch size <strong>{limits.batchSize}</strong>
                </span>
                <span>
                  Max file <strong>{formatBytes(limits.maxFileBytes, 0)}</strong>
                </span>
                <span>
                  Max export <strong>{limits.maxOutputDimension} px</strong>
                </span>
                <span>
                  Max scale <strong>{limits.maxScale}×</strong>
                </span>
              </div>

              {isPro ? (
                <Notice tone="info" icon={<Sparkles size={17} />} title="Pro subscription active">
                  All Pro controls are unlocked on this device while your entitlement is valid. View
                  payments and the expiry date in Plan &amp; billing.
                </Notice>
              ) : accountsEnabled ? (
                <Notice
                  tone="info"
                  icon={<Lock size={17} />}
                  title={auth?.user ? 'Pro is locked on the Free plan' : 'Sign in to get Pro'}
                >
                  {auth?.user
                    ? `Pay once for ${proDays} days of Pro with Zarinpal or crypto. There is no automatic renewal.`
                    : `Create a free account with Google or an email magic link, then pay for ${proDays} days of Pro. All six tools stay free without signing in.`}
                </Notice>
              ) : (
                <Notice tone="info" icon={<Lock size={17} />} title="Pro is locked in this build">
                  Billing is not connected, so Pro cannot be purchased or unlocked locally. Pro controls
                  stay blurred and inactive until a subscription is active.
                </Notice>
              )}

              {accountsEnabled ? (
                <Link
                  to="/app/billing"
                  className={buttonClass({
                    variant: isPro ? 'secondary' : 'primary',
                    size: 'sm',
                    block: true,
                  })}
                >
                  <CreditCard size={15} aria-hidden="true" />
                  {isPro ? 'Manage plan & payments' : auth?.user ? 'Get Pro' : 'Sign in & view plans'}
                </Link>
              ) : null}

              <p className="field__hint">
                {isPro
                  ? 'Paying again adds more days to your current expiry.'
                  : accountsEnabled
                    ? `Pro is $${PRO_PRICE.toFixed(2)} for ${proDays} days. One-time payment, no auto-renewal.`
                    : `Pro is planned at $${PRO_PRICE.toFixed(2)}/month (provisional) once billing is available.`}{' '}
                Compare plans on the{' '}
                <Link to="/pricing" className="text-link">
                  pricing page
                </Link>
                .
              </p>
            </div>
          </section>

          <section className="panel" aria-labelledby="settings-about">
            <div className="panel__head">
              <h2 className="panel__title" id="settings-about">
                About &amp; help
              </h2>
            </div>
            <div className="panel__body">
              <dl className="kv">
                <div className="kv__row">
                  <dt>Version</dt>
                  <dd className="mono">1.0.0</dd>
                </div>
                <div className="kv__row">
                  <dt>Processing</dt>
                  <dd>100% in this browser</dd>
                </div>
                <div className="kv__row">
                  <dt>Uploads</dt>
                  <dd>None</dd>
                </div>
                <div className="kv__row">
                  <dt>Default theme</dt>
                  <dd>Dark</dd>
                </div>
              </dl>
              <div className="settings-links">
                <Link to="/docs" className="quick-link">
                  <span>Documentation</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/docs/troubleshooting" className="quick-link">
                  <span>Troubleshooting</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/privacy" className="quick-link">
                  <span>Privacy policy</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <Link to="/contact" className="quick-link">
                  <span>Contact</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'workspace'}
        onClose={() => setConfirm(null)}
        title="Clear the session workspace?"
        description="Every file in this tab's workspace will be removed. Recent files are not affected."
        confirmLabel="Clear workspace"
        onConfirm={() => {
          const count = files.length;
          clearFiles();
          toast.info(`${pluralize(count, 'file')} removed from the workspace.`);
          setStatus('Workspace cleared', 'idle');
        }}
      />

      <ConfirmDialog
        open={confirm === 'recent'}
        onClose={() => setConfirm(null)}
        title="Clear recent files?"
        description="The saved copies of recent files will be deleted from this browser's localStorage."
        confirmLabel="Clear recent files"
        onConfirm={() => {
          clearRecent();
          toast.info('Recent files cleared from this device.');
          setStatus('Recent files cleared', 'idle');
        }}
      />

      <ConfirmDialog
        open={confirm === 'reset'}
        onClose={() => setConfirm(null)}
        title="Reset settings to defaults?"
        description="Theme returns to dark, checkerboard and auto-optimize turn on, and recent files turn back on. Your workspace files, recent files, and plan are kept."
        confirmLabel="Reset settings"
        tone="primary"
        onConfirm={handleReset}
      />
    </div>
  );
}
