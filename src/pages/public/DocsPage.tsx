import { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clock,
  FileText,
  Home,
  Info,
  Lightbulb,
  TriangleAlert,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { DOC_MAP, DOC_SECTIONS, type DocBlock, type DocSection } from '@/content/docs';
import { useSeo } from '@/hooks/useSeo';
import { CodeBlock } from '@/components/common/CodeBlock';
import { Notice } from '@/components/common/primitives';
import { NotFoundPage } from './NotFoundPage';
import { buttonClass } from '@/components/common/Button';

function renderInline(text: string) {
  // Split on `code` spans only; docs content intentionally keeps formatting simple.
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return <span key={index}>{part}</span>;
  });
}

function DocBlockView({ block }: { block: DocBlock }) {
  switch (block.kind) {
    case 'p':
      return <p>{renderInline(block.text)}</p>;
    case 'h2':
      return <h2>{block.text}</h2>;
    case 'list': {
      const ListTag = block.ordered ? 'ol' : 'ul';
      return (
        <ListTag className={block.ordered ? 'doc-list doc-list--ordered' : 'doc-list'}>
          {block.items.map((item, index) => (
            <li key={index}>{renderInline(item)}</li>
          ))}
        </ListTag>
      );
    }
    case 'steps':
      return (
        <ol className="doc-steps">
          {block.items.map((item, index) => (
            <li key={item.title} className="doc-step">
              <span className="doc-step__num" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <span className="doc-step__title">{item.title}</span>
                <p className="doc-step__text">{renderInline(item.text)}</p>
              </div>
            </li>
          ))}
        </ol>
      );
    case 'code':
      return (
        <CodeBlock
          code={block.code}
          language={block.language === 'xml' ? 'xml' : 'plain'}
          title={block.title}
          lineNumbers={block.language === 'xml'}
          maxHeight={420}
          ariaLabel={block.title ?? 'Code example'}
        />
      );
    case 'note': {
      const tone = block.tone ?? 'info';
      return (
        <Notice
          tone={tone}
          icon={
            tone === 'warning' ? (
              <TriangleAlert size={18} />
            ) : tone === 'success' ? (
              <Lightbulb size={18} />
            ) : (
              <Info size={18} />
            )
          }
          title={block.title}
        >
          {renderInline(block.text)}
        </Notice>
      );
    }
    case 'table':
      return (
        <div className="table-scroll doc-table-wrap">
          <table className="data-table data-table--wrap">
            <thead>
              <tr>
                {block.head.map((cell) => (
                  <th key={cell} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return null;
  }
}

function DocSidebar({ activeId }: { activeId?: string }) {
  return (
    <nav className="docs-nav" aria-label="Documentation sections">
      <span className="docs-nav__title">Documentation</span>
      <Link to="/docs" className="docs-nav__link docs-nav__link--home" aria-current={!activeId ? 'page' : undefined}>
        <BookOpen size={15} aria-hidden="true" />
        <span>Overview</span>
      </Link>
      <ul className="docs-nav__list">
        {DOC_SECTIONS.map((section, index) => (
          <li key={section.id}>
            <Link
              to={`/docs/${section.id}`}
              className="docs-nav__link"
              aria-current={activeId === section.id ? 'page' : undefined}
            >
              <span className="docs-nav__num mono">{String(index + 1).padStart(2, '0')}</span>
              <span>{section.title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="docs-nav__help">
        <span className="docs-nav__help-title">Need a hand?</span>
        <p>Check the troubleshooting section or send a message.</p>
        <Link to="/contact" className="text-link">
          Contact support
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </nav>
  );
}

function DocsHome() {
  useSeo({
    title: 'Documentation — Guides for Every SVG Tool',
    description:
      'Learn how to use VectorForge: getting started, optimizer presets, preview controls, sprite sheets, color editing, PNG/WebP/JPEG export, inspection, plans, security, and troubleshooting.',
    path: '/docs',
  });

  return (
    <>
      <section className="page-hero page-hero--docs">
        <div className="container page-hero__inner">
          <div className="page-hero__copy">
            <span className="eyebrow">
              <BookOpen size={14} aria-hidden="true" />
              Documentation
            </span>
            <h1 className="page-hero__title">Everything you need to get the most from your SVGs</h1>
            <p className="page-hero__lead">
              Practical guides for each tool, plus the details on how files are validated, sanitized,
              processed, and exported. No sign-up required to read any of it.
            </p>
          </div>
          <div className="page-hero__aside">
            <div className="aside-fact">
              <Clock size={18} aria-hidden="true" />
              <div>
                <strong>{DOC_SECTIONS.length} concise guides</strong>
                <span>Most read in under five minutes.</span>
              </div>
            </div>
            <div className="aside-fact">
              <FileText size={18} aria-hidden="true" />
              <div>
                <strong>Examples included</strong>
                <span>Copy-ready markup, filenames, and troubleshooting tips.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container docs-layout">
          <aside className="docs-sidebar">
            <DocSidebar />
          </aside>
          <div className="docs-main">
            <div className="docs-cards">
              {DOC_SECTIONS.map((section, index) => (
                <Link key={section.id} to={`/docs/${section.id}`} className="doc-card">
                  <span className="doc-card__num mono">{String(index + 1).padStart(2, '0')}</span>
                  <h2 className="doc-card__title">{section.title}</h2>
                  <p className="doc-card__summary">{section.summary}</p>
                  <span className="doc-card__foot">
                    <span className="doc-card__time">
                      <Clock size={13} aria-hidden="true" />
                      {section.readMinutes} min read
                    </span>
                    <span className="doc-card__arrow" aria-hidden="true">
                      <ArrowRight size={16} />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function DocArticle({ section }: { section: DocSection }) {
  const index = DOC_SECTIONS.findIndex((item) => item.id === section.id);
  const previous = index > 0 ? DOC_SECTIONS[index - 1] : undefined;
  const next = index < DOC_SECTIONS.length - 1 ? DOC_SECTIONS[index + 1] : undefined;

  return (
    <article className="doc-article">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">
          <Home size={14} aria-hidden="true" />
          <span>Home</span>
        </Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link to="/docs">Docs</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">{section.title}</span>
      </nav>
      <header className="doc-article__head">
        <span className="doc-article__kicker mono">
          Guide {String(index + 1).padStart(2, '0')} / {String(DOC_SECTIONS.length).padStart(2, '0')}
        </span>
        <h1 className="doc-article__title">{section.title}</h1>
        <p className="doc-article__summary">{section.summary}</p>
        <span className="doc-article__meta">
          <Clock size={14} aria-hidden="true" />
          {section.readMinutes} min read
        </span>
      </header>
      <div className="doc-article__body">
        {section.blocks.map((block, blockIndex) => (
          <DocBlockView key={blockIndex} block={block} />
        ))}
      </div>
      <nav className="doc-pager" aria-label="Guide navigation">
        {previous ? (
          <Link to={`/docs/${previous.id}`} className="doc-pager__link">
            <span className="doc-pager__label">
              <ArrowLeft size={14} aria-hidden="true" /> Previous
            </span>
            <span className="doc-pager__title">{previous.title}</span>
          </Link>
        ) : (
          <Link to="/docs" className="doc-pager__link">
            <span className="doc-pager__label">
              <ArrowLeft size={14} aria-hidden="true" /> Back
            </span>
            <span className="doc-pager__title">Documentation overview</span>
          </Link>
        )}
        {next ? (
          <Link to={`/docs/${next.id}`} className="doc-pager__link doc-pager__link--next">
            <span className="doc-pager__label">
              Next <ArrowRight size={14} aria-hidden="true" />
            </span>
            <span className="doc-pager__title">{next.title}</span>
          </Link>
        ) : (
          <Link to="/app" className="doc-pager__link doc-pager__link--next">
            <span className="doc-pager__label">
              Ready? <ArrowRight size={14} aria-hidden="true" />
            </span>
            <span className="doc-pager__title">Open the workspace</span>
          </Link>
        )}
      </nav>
    </article>
  );
}

export function DocsPage() {
  const { sectionId } = useParams<{ sectionId?: string }>();
  const section = sectionId ? DOC_MAP[sectionId] : undefined;
  const notFound = Boolean(sectionId) && !section;

  const seo = useMemo(() => {
    if (!sectionId) {
      return {
        title: 'Documentation — Guides for Every SVG Tool',
        description:
          'Learn how to use VectorForge: getting started, optimizer presets, preview controls, sprite sheets, color editing, PNG/WebP/JPEG export, inspection, plans, security, and troubleshooting.',
        path: '/docs',
        noindex: false,
      };
    }
    if (!section) {
      return {
        title: 'Guide not found — VectorForge',
        description: 'The requested documentation guide could not be found.',
        rawTitle: true,
        path: `/docs/${sectionId}`,
        noindex: true,
      };
    }
    return {
      title: `${section.title} — Documentation`,
      description: section.summary,
      path: `/docs/${section.id}`,
      noindex: false,
    };
  }, [sectionId, section]);

  useSeo(seo);

  if (!sectionId) return <DocsHome />;
  if (notFound || !section) return <NotFoundPage />;

  const index = DOC_SECTIONS.findIndex((item) => item.id === section.id);
  const previous = index > 0 ? DOC_SECTIONS[index - 1] : undefined;
  const next = index < DOC_SECTIONS.length - 1 ? DOC_SECTIONS[index + 1] : undefined;

  return (
    <section className="section section--flush-top docs-section">
      <div className="container docs-layout">
        <aside className="docs-sidebar">
          <DocSidebar activeId={section.id} />
        </aside>
        <div className="docs-main">
          <DocArticle section={section} />
          {(previous || next) && (
            <div className="docs-more">
              <span className="field__hint">Keep reading</span>
              <div className="docs-more__links">
                {previous ? (
                  <Link to={`/docs/${previous.id}`} className="text-link">
                    <ArrowLeft size={14} aria-hidden="true" />
                    {previous.title}
                  </Link>
                ) : null}
                {next ? (
                  <Link to={`/docs/${next.id}`} className="text-link">
                    {next.title}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="container docs-cta">
        <div className="docs-cta__inner">
          <div>
            <h2 className="docs-cta__title">Ready to try it with a real file?</h2>
            <p className="docs-cta__text">The workspace opens instantly and keeps everything on your device.</p>
          </div>
          <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg' })}>
            Open workspace
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
