import {
  ArrowRight,
  Check,
  CloudOff,
  Code2,
  Heart,
  Laptop,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonClass } from '@/components/common/Button';
import { useSeo } from '@/hooks/useSeo';
import { useAuthOptional } from '@/contexts/AuthContext';
import { PRO_BILLING_DAYS, PRO_PRICE } from '@/config/plans';

const VALUES = [
  {
    icon: CloudOff,
    title: 'Local-first, always',
    text: 'Your files are your business. Opening, editing, and exporting artwork never sends it to a server — all processing happens in your browser. Accounts for Pro are optional and only store your email and plan.',
  },
  {
    icon: Wrench,
    title: 'Tools that respect your time',
    text: 'Each tool does one job with clear options and immediate feedback. No onboarding maze, no forced account, no upsell wall blocking the basic workflow.',
  },
  {
    icon: ShieldCheck,
    title: 'Security is a feature',
    text: 'SVG files can carry scripts and remote resources. We treat every file as untrusted input and strip dangerous content before anything is rendered or converted.',
  },
  {
    icon: Code2,
    title: 'Output built for handoff',
    text: 'Results are meant to leave the browser cleanly: optimized files, ZIP archives, sprite usage snippets, palette variables, PNG, WebP, and JPEG exports, and JSON inspection reports.',
  },
];

const STACK = [
  { name: 'React + TypeScript', detail: 'A typed, component-driven interface compiled with Vite.' },
  { name: 'SVGO', detail: 'Battle-tested SVG optimization running entirely in the browser.' },
  { name: 'HTML Canvas API', detail: 'Raster exports to PNG, WebP, and JPEG at precise dimensions.' },
  { name: 'File API + Blob URLs', detail: 'Local file reading, ZIP packaging, and safe image rendering.' },
  { name: 'Browser localStorage', detail: 'Settings, workspace metadata, optional recent files, and an optional sign-in session.' },
];

export function AboutPage() {
  const auth = useAuthOptional();
  const accountsEnabled = auth?.configured ?? false;
  const proDays = auth?.billingConfig?.proDays ?? PRO_BILLING_DAYS;

  useSeo({
    title: 'About VectorForge — Local-First SVG Tools',
    description:
      'VectorForge is a local-first SVG toolkit built around privacy, speed, and craft. Learn why it exists, how it works, and the principles behind every tool.',
    path: '/about',
  });

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div className="page-hero__copy">
            <span className="eyebrow">
              <Heart size={14} aria-hidden="true" />
              About VectorForge
            </span>
            <h1 className="page-hero__title">SVG tools should be fast, private, and pleasant to use</h1>
            <p className="page-hero__lead">
              VectorForge exists because working with SVG files online usually means uploading your
              artwork to someone else’s server just to trim a few kilobytes or export a PNG. We think
              the browser can do better — and that the tools should feel like a proper workbench.
            </p>
            <div className="page-hero__actions">
              <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg' })}>
                Open workspace
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/about#principles" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
                Read our principles
              </Link>
            </div>
          </div>
          <div className="page-hero__aside">
            <div className="aside-fact">
              <Laptop size={18} aria-hidden="true" />
              <div>
                <strong>Runs in your browser</strong>
                <span>No file uploads and no analytics. Optional accounts store only your email and plan.</span>
              </div>
            </div>
            <div className="aside-fact">
              <Sparkles size={18} aria-hidden="true" />
              <div>
                <strong>Six focused tools</strong>
                <span>Optimizer, Preview, Sprite Builder, Color Editor, Converter, and Inspector.</span>
              </div>
            </div>
            <div className="aside-fact">
              <ShieldCheck size={18} aria-hidden="true" />
              <div>
                <strong>Free to use</strong>
                <span>Every tool works on the Free plan with no sign-up.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container container--narrow about-story">
          <span className="eyebrow">The story</span>
          <h2 className="section-head__title">Built for the way designers and developers actually handle SVGs</h2>
          <div className="prose">
            <p>
              SVG is the native format of the modern web: icons, illustrations, charts, logos, and
              diagrams. Yet the day-to-day chores around SVG files are surprisingly tedious. Exporting
              from a design tool leaves behind metadata, comments, and editor attributes. Converting an
              icon to PNG for a store listing or a raster-only pipeline is a few clicks too many. Making
              a sprite sheet usually means hand-editing IDs and repeating markup. Finding out why a tiny
              SVG is 40&nbsp;KB often requires opening a bloated text editor.
            </p>
            <p>
              VectorForge bundles those chores into one workspace where files carry over between tools.
              Drop a logo on the dashboard, optimize it, preview it against light and dark backgrounds,
              swap a brand color, export a PNG at exactly 512&nbsp;px, and inspect the resulting
              structure — all without uploading a byte.
            </p>
            <p>
              The entire application is a static front-end. Processing happens with JavaScript in your
              tab: SVGO for optimization, the DOM parser for inspection and sanitization, the HTML
              Canvas API for raster export, and JSZip for archives. That architecture is what makes the
              privacy promise simple to keep: there is nowhere for your files to go.
            </p>
          </div>
        </div>
      </section>

      <section className="section section--alt" id="principles">
        <div className="container">
          <div className="section-head section-head--center">
            <span className="eyebrow eyebrow--center">Principles</span>
            <h2 className="section-head__title">What we optimize for</h2>
            <p className="section-head__text">
              Four ideas shape every decision, from the smallest control to the way exports are named.
            </p>
          </div>
          <div className="principles-grid principles-grid--four">
            {VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <article key={value.title} className="principle-card">
                  <span className="principle-card__icon" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <h3 className="principle-card__title">{value.title}</h3>
                  <p className="principle-card__text">{value.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container about-two-col">
          <div>
            <span className="eyebrow">Under the hood</span>
            <h2 className="section-head__title">A small, dependable stack</h2>
            <p className="section-head__text">
              VectorForge deliberately avoids heavy frameworks, cloud services, and unnecessary
              dependencies. The result is a quick static bundle you can host anywhere — or run from a
              folder on your own machine.
            </p>
            <ul className="stack-list">
              {STACK.map((item, index) => (
                <li key={item.name}>
                  <span className="stack-list__num mono">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.detail}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <aside className="panel about-facts">
            <div className="panel__head">
              <h2 className="panel__title">VectorForge at a glance</h2>
            </div>
            <div className="panel__body">
              <dl className="kv">
                <div className="kv__row">
                  <dt>Model</dt>
                  <dd>Local-first, browser-only web app</dd>
                </div>
                <div className="kv__row">
                  <dt>Tools</dt>
                  <dd>6 working SVG utilities + shared workspace</dd>
                </div>
                <div className="kv__row">
                  <dt>Plans</dt>
                  <dd>Free · Pro (${PRO_PRICE.toFixed(2)} / {proDays} days, one-time)</dd>
                </div>
                <div className="kv__row">
                  <dt>Accounts</dt>
                  <dd>
                    {accountsEnabled
                      ? 'Optional — only needed to buy or restore Pro across devices'
                      : 'Not connected in this build — no sign-up needed'}
                  </dd>
                </div>
                <div className="kv__row">
                  <dt>Payments</dt>
                  <dd>
                    {accountsEnabled
                      ? 'Zarinpal (when enabled) or crypto; Pro activates after verification'
                      : 'Not connected in this build (Pro stays locked)'}
                  </dd>
                </div>
                <div className="kv__row">
                  <dt>Data collected</dt>
                  <dd>
                    {accountsEnabled
                      ? 'No SVG files; only email and plan/payment records if you sign in'
                      : 'None by VectorForge; settings live in localStorage'}
                  </dd>
                </div>
              </dl>
              <ul className="check-list check-list--compact">
                <li>
                  <Check size={16} aria-hidden="true" />
                  <span>No file uploads, ever</span>
                </li>
                <li>
                  <Check size={16} aria-hidden="true" />
                  <span>No third-party analytics or ad scripts</span>
                </li>
                <li>
                  <Check size={16} aria-hidden="true" />
                  <span>Open documentation for every tool</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <section className="section section--alt section--tight">
        <div className="container">
          <div className="about-note">
            <h2 className="about-note__title">A note on this build</h2>
            <p>
              This release is a complete, self-contained front-end. Pro controls are built and visibly
              gated behind blurred, non-interactive lock overlays.{' '}
              {accountsEnabled
                ? `Optional accounts and payments are connected: sign-in uses Google or an email magic link, and Pro (${
                    PRO_PRICE.toFixed(2)
                  } for ${proDays} days, one-time) is activated only after Zarinpal verification or a reviewed crypto payment. SVG files never leave your browser.`
                : 'Billing is not connected in this build, so Pro cannot be purchased or unlocked locally. The site owner can enable optional accounts and payments with Supabase, Zarinpal, and crypto.'}{' '}
              The contact form composes an email in your own mail app; no message is sent to a server by
              this site.
            </p>
            <div className="about-note__actions">
              <Link to="/pricing" className="text-link">
                See plans and pricing
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link to="/contact" className="text-link">
                Get in touch
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-band__inner">
          <div>
            <h2 className="cta-band__title">See what a local-first workflow feels like</h2>
            <p className="cta-band__text">
              Open the workspace and drop in an SVG. It takes about five seconds to get from file to
              optimized result.
            </p>
          </div>
          <div className="cta-band__actions">
            <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Open workspace
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link to="/docs/getting-started" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
              Read getting started
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
