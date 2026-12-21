import { ArrowRight, Check, ChevronRight, Home, Sparkles, Wrench } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getTool, getToolBySlug } from '@/content/tools';
import { Accordion } from '@/components/common/Accordion';
import { buttonClass } from '@/components/common/Button';
import { useSeo } from '@/hooks/useSeo';
import { NotFoundPage } from './NotFoundPage';

export function ToolLandingPage() {
  const { slug } = useParams<{ slug: string }>();
  const tool = getToolBySlug(slug);

  useSeo({
    title: tool ? tool.metaTitle : 'Tool not found',
    description: tool?.metaDescription ?? 'The requested tool page could not be found.',
    path: tool ? tool.publicPath : undefined,
    noindex: !tool,
  });

  if (!tool) {
    return <NotFoundPage />;
  }

  const Icon = tool.icon;
  const related = tool.related.map((id) => getTool(id));
  const isFullyFree = tool.id === 'preview';

  return (
    <>
      <section className="page-hero tool-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">
              <Home size={14} aria-hidden="true" />
              <span>Home</span>
            </Link>
            <ChevronRight size={14} aria-hidden="true" />
            <Link to="/tools">Tools</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{tool.name}</span>
          </nav>
          <div className="tool-hero__inner">
            <div className="tool-hero__copy">
              <span className="tool-hero__icon" aria-hidden="true">
                <Icon size={26} />
              </span>
              <h1 className="page-hero__title">{tool.name}</h1>
              <p className="page-hero__lead">{tool.description}</p>
              <div className="page-hero__actions">
                <Link to={tool.appPath} className={buttonClass({ variant: 'primary', size: 'lg' })}>
                  Open {tool.shortName}
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/pricing" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
                  View pricing
                </Link>
              </div>
              <div className="tool-hero__meta">
                <span className="badge badge--success">Included in Free</span>
                <span className="badge badge--neutral">Runs locally</span>
                {!isFullyFree ? <span className="badge badge--pro">Pro extras available</span> : null}
              </div>
            </div>
            <div className="tool-hero__card">
              <div className="tool-hero__card-head">
                <span className="tool-hero__card-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <div>
                  <span className="tool-hero__card-title">{tool.name}</span>
                  <span className="tool-hero__card-sub">{tool.tagline}</span>
                </div>
              </div>
              <ul className="tool-hero__card-list">
                {tool.features.map((feature) => (
                  <li key={feature.title}>
                    <Check size={15} aria-hidden="true" />
                    <div>
                      <strong>{feature.title}</strong>
                      <span>{feature.text}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <Link to={tool.appPath} className={buttonClass({ variant: 'primary', block: true })}>
                Open {tool.name}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              Features
            </span>
            <h2 className="section-head__title">What {tool.name} does</h2>
          </div>
          <div className="feature-grid">
            {tool.features.map((feature, index) => (
              <article key={feature.title} className="feature-card">
                <span className="feature-card__num mono">{String(index + 1).padStart(2, '0')}</span>
                <h3 className="feature-card__title">{feature.title}</h3>
                <p className="feature-card__text">{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container landing-two-col">
          <div>
            <span className="eyebrow">
              <Wrench size={14} aria-hidden="true" />
              How it works
            </span>
            <h2 className="section-head__title">From file to finished in three steps</h2>
            <ol className="landing-steps">
              {tool.steps.map((step, index) => (
                <li key={step.title}>
                  <span className="landing-steps__num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="landing-steps__title">{step.title}</h3>
                    <p className="landing-steps__text">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="landing-details">
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__title">Good to know</h2>
              </div>
              <div className="panel__body">
                <ul className="check-list check-list--compact">
                  {tool.details.map((detail) => (
                    <li key={detail}>
                      <Check size={16} aria-hidden="true" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="pro-note-card">
              <div className="pro-note-card__head">
                <Sparkles size={16} aria-hidden="true" />
                <span>{isFullyFree ? 'Free on every plan' : 'Pro options'}</span>
              </div>
              <p>{tool.proNote}</p>
              {!isFullyFree ? (
                <Link to="/pricing" className="text-link">
                  Compare Free and Pro
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container landing-two-col landing-two-col--faq">
          <div>
            <span className="eyebrow">FAQ</span>
            <h2 className="section-head__title">{tool.shortName} questions</h2>
            <p className="section-head__text">
              Explore the full <Link to="/docs">documentation</Link> for detailed guides and troubleshooting.
            </p>
          </div>
          <Accordion items={tool.faq.map((item) => ({ question: item.question, answer: item.answer }))} />
        </div>
      </section>

      <section className="section section--alt section--tight">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Keep going</span>
            <h2 className="section-head__title">Pairs well with</h2>
          </div>
          <div className="related-grid">
            {related.map((item) => {
              const RelatedIcon = item.icon;
              return (
                <Link key={item.id} to={item.publicPath} className="related-card">
                  <span className="related-card__icon" aria-hidden="true">
                    <RelatedIcon size={18} />
                  </span>
                  <span className="related-card__body">
                    <strong>{item.name}</strong>
                    <span>{item.tagline}</span>
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-band__inner">
          <div>
            <h2 className="cta-band__title">Try {tool.name} in your browser</h2>
            <p className="cta-band__text">
              No sign-up, no upload, and no install. Your first file can be open in seconds.
            </p>
          </div>
          <div className="cta-band__actions">
            <Link to={tool.appPath} className={buttonClass({ variant: 'primary', size: 'lg' })}>
              Open {tool.name}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link to="/tools" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
              All tools
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
