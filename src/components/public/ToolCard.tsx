import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ToolDefinition } from '@/content/tools';
import { cn } from '@/utils/misc';

interface ToolCardProps {
  tool: ToolDefinition;
  /** Show feature bullets and both primary actions. */
  detailed?: boolean;
  className?: string;
}

const PRO_TOOLS = new Set(['optimizer', 'sprite', 'colors', 'converter', 'inspector']);

export function ToolCard({ tool, detailed = false, className }: ToolCardProps) {
  const Icon = tool.icon;
  return (
    <article className={cn('tool-card', detailed && 'tool-card--detailed', className)}>
      <div className="tool-card__head">
        <span className="tool-card__icon" aria-hidden="true">
          <Icon size={21} />
        </span>
        <div className="tool-card__badges">
          <span className="badge badge--success">Free</span>
          {PRO_TOOLS.has(tool.id) ? <span className="badge badge--pro">Pro extras</span> : null}
        </div>
      </div>
      <h3 className="tool-card__title">
        <Link to={tool.publicPath}>{tool.name}</Link>
      </h3>
      <p className="tool-card__text">{tool.tagline}</p>
      {detailed ? (
        <ul className="tool-card__features">
          {tool.features.map((feature) => (
            <li key={feature.title}>
              <Check size={14} aria-hidden="true" />
              <span>{feature.title}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="tool-card__actions">
        <Link to={tool.appPath} className="tool-card__open">
          Open tool
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <Link to={tool.publicPath} className="tool-card__more">
          {detailed ? 'Overview' : 'Learn more'}
        </Link>
      </div>
    </article>
  );
}
