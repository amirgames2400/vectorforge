import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TOOLS } from '@/content/tools';
import { buttonClass } from '@/components/common/Button';
import { ToolCard } from '@/components/public/ToolCard';
import { useSeo } from '@/hooks/useSeo';

export function ToolsPage() {
  useSeo({
    title: 'SVG Tools — Optimize, Preview, Build Sprites, Edit Colors, Convert and Inspect',
    description:
      'Explore the six VectorForge SVG tools: optimizer, preview, sprite builder, color editor, converter, and inspector. All run locally in your browser.',
    path: '/tools',
  });

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div className="page-hero__copy">
            <span className="eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              The toolkit
            </span>
            <h1 className="page-hero__title">Six tools. One local workspace.</h1>
            <p className="page-hero__lead">
              Every tool works on the Free plan and runs entirely in your browser. Open files from your
              device, reuse them across tools, and export clean results without creating an account.
            </p>
            <div className="page-hero__actions">
              <Link to="/app" className={buttonClass({ variant: 'primary', size: 'lg' })}>
                Open workspace
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/pricing" className={buttonClass({ variant: 'secondary', size: 'lg' })}>
                See what Pro adds
              </Link>
            </div>
          </div>
          <div className="page-hero__aside">
            <div className="aside-fact">
              <ShieldCheck size={18} aria-hidden="true" />
              <div>
                <strong>Private by default</strong>
                <span>Files never leave this browser tab.</span>
              </div>
            </div>
            <div className="aside-fact">
              <Sparkles size={18} aria-hidden="true" />
              <div>
                <strong>Free includes every tool</strong>
                <span>3 files per batch, 2 MB files, PNG up to 2× and 2048 px.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="tool-grid tool-grid--detailed">
            {TOOLS.map((tool) => (
              <ToolCard key={tool.id} tool={tool} detailed />
            ))}
          </div>
        </div>
      </section>

      <section className="section section--alt section--tight">
        <div className="container workflow-strip">
          <div className="workflow-strip__head">
            <span className="eyebrow">How files move</span>
            <h2 className="section-head__title">One workspace, no re-uploading</h2>
            <p className="section-head__text">
              Add files once from the dashboard, then send any file to any tool using the Open in menu.
              Tools keep their own working set, while recent files stay available for later.
            </p>
          </div>
          <ol className="workflow-steps">
            <li>
              <span className="workflow-steps__num mono">01</span>
              <strong>Add files</strong>
              <span>Drop SVGs on the dashboard or open a tool and add them there.</span>
            </li>
            <li>
              <span className="workflow-steps__num mono">02</span>
              <strong>Work across tools</strong>
              <span>Hand a file to the Optimizer, Preview, Sprite Builder, Color Editor, Converter, or Inspector.</span>
            </li>
            <li>
              <span className="workflow-steps__num mono">03</span>
              <strong>Export the result</strong>
              <span>Download individual files, copy snippets, or bundle batch results in a ZIP.</span>
            </li>
          </ol>
        </div>
      </section>
    </>
  );
}
