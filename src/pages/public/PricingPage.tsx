import { Check, Heart, HelpCircle, Lock, Minus, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PLAN_COMPARISON, PLANS, PRO_PRICE } from '@/config/plans';
import { Accordion } from '@/components/common/Accordion';
import { SupportWallets } from '@/components/common/SupportWallets';
import { Button, buttonClass } from '@/components/common/Button';
import { usePlan } from '@/contexts/PlanContext';
import { useSeo } from '@/hooks/useSeo';
import { cn } from '@/utils/misc';

const FREE_FEATURES = [
  'All six SVG tools',
  'Optimizer: Safe, Balanced, and Aggressive presets',
  'Preview: zoom, pan, fit, backgrounds, multi-file',
  'Sprite Builder: editable IDs, duplicate checks, reorder, preview, usage snippets',
  'Color Editor: palette detection, replace, undo / redo, live preview',
  'Converter: PNG up to 2× and 2048 px with transparency',
  'Inspector: source, structure tree, elements, and styles',
  'Workspace: up to 40 session files and 8 recent files',
  'Batches of up to 3 files · 2 MB max per file',
  'ZIP downloads for batch results',
];

const PRO_FEATURES_LIST = [
  'Everything in Free, still 100% in your browser',
  'Optimizer: precision, multipass, pretty-print, 14 plugin toggles',
  'Sprite Builder: ID prefix, accessible titles, icon optimization, internal-ID prefixing, minify',
  'Color Editor: HSL sliders and CSS / JSON palette export',
  'Converter: WebP and JPEG, scales up to 4×, outputs up to 4096 px',
  'Inspector: accessibility audit and JSON structure report',
  'Batches of up to 25 files · 10 MB max per file',
  'Priority access to future Pro tools and options',
];

const PRICING_FAQ = [
  {
    question: 'How do I pay for Pro?',
    answer:
      'You cannot pay in this build. Billing is not connected, so there is no checkout, card form, or account system. Pro cannot be purchased or unlocked on this device, and Pro controls stay blurred and locked on the Free plan. The $4.99/month price is provisional for when a real billing provider is connected.',
  },
  {
    question: 'Is the $4.99 price final?',
    answer:
      'It is a provisional price for planning purposes. The plan configuration lives in one file, so the price, limits, and feature list can be adjusted before a real billing provider is connected.',
  },
  {
    question: 'What happens to my files when Pro is introduced?',
    answer:
      'Nothing is uploaded in either plan. On Free, batch and export limits apply. When a Pro subscription is active, its larger limits apply instead, and controls stay unlocked only while that verified subscription remains active.',
  },
  {
    question: 'Can I try Pro before paying?',
    answer:
      'Not in this build. Because there is no billing provider, there is also no free trial, local preview flag, or “Try Pro” bypass. Pro sections show a blurred preview behind a lock overlay and cannot be clicked, focused, or used on Free. A trial can be offered once billing exists.',
  },
  {
    question: 'Can I support the project with crypto?',
    answer:
      'Yes — optional BTC and ETH/ERC-20 tip addresses are listed in the “Support the project” section. Tips are voluntary, do not unlock Pro, and are non-refundable because crypto transfers cannot be reversed. Always confirm the address and network in your wallet before sending.',
  },
];

export function PricingPage() {
  const { isPro } = usePlan();

  useSeo({
    title: 'Pricing — Free SVG Toolkit and VectorForge Pro',
    description:
      'Use every VectorForge tool free in your browser. Pro adds advanced SVGO controls, WebP and JPEG export, larger batches, palette export, and accessibility audits for a provisional $4.99/month.',
    path: '/pricing',
  });

  return (
    <>
      <section className="page-hero page-hero--center">
        <div className="container container--narrow">
          <span className="eyebrow eyebrow--center">
            <Sparkles size={14} aria-hidden="true" />
            Simple pricing
          </span>
          <h1 className="page-hero__title">Free for everyday SVG work. Pro for the fine details.</h1>
          <p className="page-hero__lead page-hero__lead--center">
            Every tool works on the Free plan. Pro adds fine-grained controls and bigger limits for
            production workflows — and both plans keep every file inside your browser.
          </p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container">
          <div className="billing-note">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              <strong>No billing is connected in this build.</strong> There is no checkout and no card is
              collected, so Pro cannot be purchased yet. Pro sections stay blurred and locked on Free
              until a verified subscription is connected.
            </span>
          </div>

          <div className="pricing-grid">
            <article className="price-card">
              <div className="price-card__head">
                <div>
                  <h2 className="price-card__name">Free</h2>
                  <p className="price-card__tagline">{PLANS.free.tagline}</p>
                </div>
                <span className="badge badge--neutral">Forever</span>
              </div>
              <div className="price-card__price">
                <span className="price-card__amount">$0</span>
                <span className="price-card__period">no account needed</span>
              </div>
              <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg', block: true })}>
                Open workspace
              </Link>
              <p className="price-card__note">Start using all six tools immediately.</p>
              <div className="price-card__divider" />
              <p className="price-card__includes">What’s included</p>
              <ul className="price-list">
                {FREE_FEATURES.map((feature) => (
                  <li key={feature}>
                    <Check size={15} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className={cn('price-card price-card--pro', isPro && 'is-active')}>
              <div className="price-card__ribbon">
                {isPro ? 'Pro active' : 'For production work'}
              </div>
              <div className="price-card__head">
                <div>
                  <h2 className="price-card__name">Pro</h2>
                  <p className="price-card__tagline">{PLANS.pro.tagline}</p>
                </div>
                <span className="badge badge--pro">Pro</span>
              </div>
              <div className="price-card__price">
                <span className="price-card__amount">${PRO_PRICE.toFixed(2)}</span>
                <span className="price-card__period">per month · provisional</span>
              </div>
              {isPro ? (
                <>
                  <div className="price-card__active" role="status">
                    <Check size={16} aria-hidden="true" />
                    <span>Your Pro subscription is active.</span>
                  </div>
                  <p className="price-card__note">Manage billing through your subscription provider.</p>
                </>
              ) : (
                <>
                  <Button variant="secondary" size="lg" block icon={Lock} disabled>
                    Pro unavailable in this build
                  </Button>
                  <p className="price-card__note">
                    Billing is not connected, so Pro cannot be purchased or unlocked locally. Pro controls
                    remain blurred and locked on Free.
                  </p>
                </>
              )}
              <div className="price-card__divider" />
              <p className="price-card__includes">Everything in Free, plus</p>
              <ul className="price-list">
                {PRO_FEATURES_LIST.map((feature) => (
                  <li key={feature}>
                    <Check size={15} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section-head section-head--center">
            <span className="eyebrow eyebrow--center">Compare plans</span>
            <h2 className="section-head__title">What changes between Free and Pro</h2>
            <p className="section-head__text">
              Pro raises limits and unlocks advanced controls. The privacy model stays the same: nothing
              is ever uploaded.
            </p>
          </div>
          <div className="compare-wrap">
            <table className="compare-table">
              <caption className="sr-only">Feature comparison of the Free and Pro plans</caption>
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col">Free</th>
                  <th scope="col" className="compare-table__pro">
                    Pro <span className="badge badge--pro">${PRO_PRICE.toFixed(2)}/mo</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {PLAN_COMPARISON.map((row) => (
                  <tr key={row.label} className={cn(row.highlight && 'is-highlight')}>
                    <th scope="row">{row.label}</th>
                    <td>{row.free}</td>
                    <td className="compare-table__pro">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="compare-foot">
            <HelpCircle size={14} aria-hidden="true" />
            Prices and limits are provisional and configured in{' '}
            <code>src/config/plans.ts</code>.
          </p>
        </div>
      </section>

      <section className="section" id="support">
        <div className="container">
          <div className="section-head section-head--center">
            <span className="eyebrow eyebrow--center">
              <Heart size={14} aria-hidden="true" />
              Support the project
            </span>
            <h2 className="section-head__title">Pro isn’t on sale yet — you can still support VectorForge</h2>
            <p className="section-head__text">
              Billing is not connected, so there is no way to buy Pro in this build. If you would like
              to help cover hosting and development, you can send a voluntary crypto tip below. Tips do
              not unlock Pro, create a subscription, or require an account.
            </p>
          </div>
          <SupportWallets />
          <p className="support-wallets__disclaimer">
            Only send the asset shown for each network. Crypto transfers are irreversible — verify the
            address and network in your wallet before sending. VectorForge never asks for a seed phrase
            or private key.
          </p>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container faq-layout">
          <div className="faq-intro">
            <span className="eyebrow">Pricing FAQ</span>
            <h2 className="section-head__title">Honest answers about the Pro plan</h2>
            <p className="section-head__text">
              VectorForge is a local-first build with no server, so there is no real checkout yet — and no
              surprise charges, either.
            </p>
          </div>
          <div className="faq-list">
            <Accordion
              items={PRICING_FAQ.map((item) => ({ question: item.question, answer: item.answer }))}
              defaultOpen={0}
            />
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-band__inner">
          <div>
            <h2 className="cta-band__title">Try every tool before you decide</h2>
            <p className="cta-band__text">
              The Free plan includes all six tools. Open the workspace and drop in an SVG.
            </p>
          </div>
          <div className="cta-band__actions">
            <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Open workspace
            </Link>
            <Link to="/docs/plans" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
              <Minus size={15} aria-hidden="true" />
              How plans work
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
