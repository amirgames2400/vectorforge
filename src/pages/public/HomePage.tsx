import {
  ArrowRight,
  Check,
  CloudOff,
  Code2,
  Laptop,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TOOLS, GENERAL_FAQ } from '@/content/tools';
import { PRO_PRICE } from '@/config/plans';
import { Accordion } from '@/components/common/Accordion';
import { buttonClass } from '@/components/common/Button';
import { ToolCard } from '@/components/public/ToolCard';
import { useSeo } from '@/hooks/useSeo';

const HERO_STATS = [
  { value: '6', label: 'focused SVG tools' },
  { value: '0', label: 'files uploaded' },
  { value: '100%', label: 'in-browser processing' },
  { value: 'Free', label: 'plan, no account' },
];

const PRINCIPLES = [
  {
    icon: CloudOff,
    title: 'Local by default',
    text: 'Files are read with the browser File API and processed on your device. There is no upload queue, no file server, and no analytics script watching what you open.',
  },
  {
    icon: Zap,
    title: 'A real workbench, not a demo',
    text: 'Batch optimization, sprite sheets, live recolor with undo, canvas export, and a structure inspector share one workspace so you do not have to re-add files for every task.',
  },
  {
    icon: Code2,
    title: 'Built for handoff',
    text: 'Copy optimized SVG, usage snippets, palette variables, or a JSON report. Batch results export individually or as a single ZIP archive.',
  },
];

const PIPELINE = [
  { step: '01', title: 'Validate', text: 'Check the file type, size, emptiness, and XML well-formedness before any work starts.' },
  { step: '02', title: 'Parse safely', text: 'Read markup with DOMParser as image/svg+xml — nothing runs, nothing is fetched.' },
  { step: '03', title: 'Sanitize', text: 'Strip scripts, event handlers, foreignObject, unsafe links, external URLs, and @import rules.' },
  { step: '04', title: 'Render as an image', text: 'Display through a short-lived blob URL in an <img> element, never as injected HTML.' },
];

function HeroDemo() {
  return (
    <div className="hero-demo" aria-hidden="true">
      <div className="hero-demo__chrome">
        <span className="hero-demo__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="hero-demo__path">vectorforge / workspace / optimizer</span>
        <span className="hero-demo__local">
          <ShieldCheck size={12} />
          Local
        </span>
      </div>
      <div className="hero-demo__body">
        <div className="hero-demo__files">
          <span className="hero-demo__panel-label">Files</span>
          {['logo-mark.svg', 'icon-set.svg', 'illustration.svg'].map((name, index) => (
            <span key={name} className={`hero-demo__file${index === 0 ? ' is-active' : ''}`}>
              <Code2 size={13} />
              <span>{name}</span>
            </span>
          ))}
          <span className="hero-demo__preset">
            <span>Preset</span>
            <strong>Balanced</strong>
          </span>
        </div>
        <div className="hero-demo__stage bg-checker">
          <svg viewBox="0 0 220 168" className="hero-demo__art" role="presentation">
            <defs>
              <linearGradient id="vf-hero-a" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#7967F5" />
                <stop offset="1" stopColor="#5b49e8" />
              </linearGradient>
              <linearGradient id="vf-hero-b" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#24C9A0" />
                <stop offset="1" stopColor="#6fe0c4" />
              </linearGradient>
            </defs>
            <rect x="30" y="24" width="160" height="120" rx="20" fill="#222a3b" opacity="0.55" />
            <rect x="44" y="34" width="132" height="100" rx="16" fill="url(#vf-hero-a)" />
            <path d="M78 62l24 48 24-48" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="78" cy="62" r="7.5" fill="#ffffff" />
            <circle cx="126" cy="62" r="7.5" fill="#ffffff" />
            <circle cx="102" cy="110" r="7.5" fill="#ffffff" />
            <rect x="140" y="92" width="54" height="54" rx="14" fill="url(#vf-hero-b)" />
            <path d="M156 119l9 9 15-19" fill="none" stroke="#0c2a23" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="hero-demo__tag">After · 4.2 KB</span>
        </div>
        <div className="hero-demo__stats">
          <div className="hero-demo__stat">
            <span>Original</span>
            <strong>12.6 KB</strong>
          </div>
          <div className="hero-demo__stat">
            <span>Optimized</span>
            <strong className="is-success">4.2 KB</strong>
          </div>
          <div className="hero-demo__saving">
            <span className="hero-demo__saving-row">
              <span>Saved</span>
              <strong>66.7%</strong>
            </span>
            <span className="hero-demo__bar">
              <i />
            </span>
          </div>
          <div className="hero-demo__checks">
            <span><Check size={12} /> Comments removed</span>
            <span><Check size={12} /> IDs shortened</span>
            <span><Check size={12} /> Paths merged</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomePage() {
  useSeo({
    title: 'VectorForge — Make SVG work better',
    description:
      'Optimize, preview, edit, convert, and inspect SVG files in a local-first browser workspace. Six focused tools, no uploads, no account required.',
    path: '/',
    rawTitle: true,
  });

  return (
    <>
      <section className="home-hero">
        <div className="container home-hero__inner">
          <div className="home-hero__copy">
            <span className="hero-badge">
              <ShieldCheck size={14} aria-hidden="true" />
              Local-first SVG toolkit
            </span>
            <h1 className="home-hero__title">
              Make SVG <span className="text-accent">work better.</span>
            </h1>
            <p className="home-hero__lead">
              Optimize, preview, recolor, convert, and inspect SVG files in one focused workspace.
              Everything runs in your browser — no uploads, no account required, no waiting.
            </p>
            <div className="home-hero__actions">
              <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg' })}>
                Open workspace
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/tools" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
                Explore the tools
              </Link>
            </div>
            <ul className="home-hero__points">
              <li><Check size={15} aria-hidden="true" /> No uploads</li>
              <li><Check size={15} aria-hidden="true" /> No account needed</li>
              <li><Check size={15} aria-hidden="true" /> All six tools on Free</li>
            </ul>
          </div>
          <div className="home-hero__visual">
            <HeroDemo />
          </div>
        </div>
        <div className="container">
          <dl className="hero-stats">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="hero-stat">
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section" id="tools">
        <div className="container">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">
                <Sparkles size={14} aria-hidden="true" />
                The toolkit
              </span>
              <h2 className="section-head__title">Six tools that cover the whole SVG workflow</h2>
            </div>
            <p className="section-head__text">
              Start with a file from your desktop, then move it between tools without uploading or
              starting over. Each tool does one job and does it well.
            </p>
          </div>
          <div className="tool-grid">
            {TOOLS.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
          <div className="section-foot">
            <Link to="/tools" className={buttonClass({ variant: 'secondary' })}>
              Compare all tools
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">
              <Laptop size={14} aria-hidden="true" />
              Why VectorForge
            </span>
            <h2 className="section-head__title">Professional SVG utilities without the cloud tax</h2>
            <p className="section-head__text">
              Most online converters ask you to upload client artwork to an unknown server. VectorForge
              flips that model: your browser already has everything needed to do the work.
            </p>
          </div>
          <div className="principles-grid">
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="principle-card">
                  <span className="principle-card__icon" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <h3 className="principle-card__title">{item.title}</h3>
                  <p className="principle-card__text">{item.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" id="security">
        <div className="container security-grid">
          <div className="security-copy">
            <span className="eyebrow">
              <ShieldCheck size={14} aria-hidden="true" />
              Safe by construction
            </span>
            <h2 className="section-head__title">Your SVGs are treated as untrusted input</h2>
            <p className="section-head__text">
              SVG is a document format that can carry scripts, event handlers, and external resources.
              VectorForge assumes every file might be hostile and removes the dangerous parts before
              anything is displayed or processed.
            </p>
            <ul className="check-list">
              <li>
                <Check size={16} aria-hidden="true" />
                <span>Scripts, event handlers, foreignObject, and non-SVG namespaces are stripped.</span>
              </li>
              <li>
                <Check size={16} aria-hidden="true" />
                <span>External links, images, fonts, @import rules, and remote url() references are removed.</span>
              </li>
              <li>
                <Check size={16} aria-hidden="true" />
                <span>Preview and export render through an isolated image element, never injected HTML.</span>
              </li>
              <li>
                <Check size={16} aria-hidden="true" />
                <span>Canvas conversion uses the same sanitized markup, so scripts cannot run there either.</span>
              </li>
            </ul>
            <Link to="/docs/privacy-security" className="text-link">
              Read how sanitization works
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="pipeline-card">
            <div className="pipeline-card__head">
              <span className="pipeline-card__dot" aria-hidden="true" />
              <span>Sanitization pipeline</span>
              <span className="badge badge--neutral">Every file</span>
            </div>
            <ol className="pipeline-list">
              {PIPELINE.map((item) => (
                <li key={item.step} className="pipeline-step">
                  <span className="pipeline-step__num mono">{item.step}</span>
                  <div>
                    <span className="pipeline-step__title">{item.title}</span>
                    <p className="pipeline-step__text">{item.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="pipeline-card__foot">
              <Lock size={14} aria-hidden="true" />
              No dangerouslySetInnerHTML anywhere in the app
            </div>
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="pro-teaser">
            <div className="pro-teaser__copy">
              <span className="eyebrow">
                <Sparkles size={14} aria-hidden="true" />
                Free and Pro
              </span>
              <h2 className="section-head__title">Start free. Unlock advanced controls when you need them.</h2>
              <p className="section-head__text">
                Every tool works on the Free plan. Pro adds fine-grained SVGO controls, larger batches and
                exports, sprite options, palette export, and accessibility reporting — still 100%
                in-browser.
              </p>
              <div className="home-hero__actions">
                <Link to="/app" className={buttonClass({ variant: 'primary' })}>
                  Start in the workspace
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link to="/pricing" className={buttonClass({ variant: 'secondary' })}>
                  See pricing · ${PRO_PRICE.toFixed(2)}/mo
                </Link>
              </div>
            </div>
            <div className="pro-teaser__cards">
              <div className="mini-plan">
                <div className="mini-plan__head">
                  <span className="mini-plan__name">Free</span>
                  <span className="mini-plan__price">$0</span>
                </div>
                <ul>
                  <li><Check size={14} aria-hidden="true" /> 6 tools, 3 presets</li>
                  <li><Check size={14} aria-hidden="true" /> 3 files per batch · 2 MB max</li>
                  <li><Check size={14} aria-hidden="true" /> PNG up to 2× and 2048 px</li>
                  <li><Check size={14} aria-hidden="true" /> History, ZIP export, workspace</li>
                </ul>
              </div>
              <div className="mini-plan mini-plan--pro">
                <div className="mini-plan__head">
                  <span className="mini-plan__name">Pro <span className="badge badge--pro">$4.99/mo</span></span>
                  <Lock size={15} aria-hidden="true" />
                </div>
                <ul>
                  <li><Check size={14} aria-hidden="true" /> Precision, multipass, 14 plugin toggles</li>
                  <li><Check size={14} aria-hidden="true" /> 25 files per batch · 10 MB max</li>
                  <li><Check size={14} aria-hidden="true" /> WebP, JPEG, 4×, 4096 px exports</li>
                  <li><Check size={14} aria-hidden="true" /> Sprite options, HSL, audit & JSON</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="container faq-layout">
          <div className="faq-intro">
            <span className="eyebrow">Questions</span>
            <h2 className="section-head__title">Answers before you open a file</h2>
            <p className="section-head__text">
              Everything important about privacy, plans, and browser support. Still curious?{' '}
              <Link to="/contact">Get in touch</Link> or browse the <Link to="/docs">documentation</Link>.
            </p>
          </div>
          <div className="faq-list">
            <Accordion items={GENERAL_FAQ.map((item) => ({ question: item.question, answer: item.answer }))} />
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-band__inner">
          <div>
            <h2 className="cta-band__title">Ready to make your SVGs smaller and cleaner?</h2>
            <p className="cta-band__text">
              Open the workspace, drop in a file, and see the result in seconds. Nothing leaves your
              device.
            </p>
          </div>
          <div className="cta-band__actions">
            <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Open workspace
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link to="/docs/getting-started" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
              Read the docs
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
