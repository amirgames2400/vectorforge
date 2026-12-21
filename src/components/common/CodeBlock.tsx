import { useMemo, type ReactNode } from 'react';
import { cn } from '@/utils/misc';
import { highlightXmlLines, plainLines } from '@/utils/xmlHighlight';
import { CopyButton } from './CopyButton';

export interface CodeBlockProps {
  code: string;
  /** "xml" adds syntax highlighting and line numbers; "plain" keeps text verbatim. */
  language?: 'xml' | 'plain';
  title?: ReactNode;
  meta?: ReactNode;
  /** Extra controls rendered next to the copy button. */
  actions?: ReactNode;
  copyLabel?: string;
  copySuccessMessage?: string;
  /** Maximum body height in pixels; the body scrolls beyond it. */
  maxHeight?: number | string;
  lineNumbers?: boolean;
  showCopy?: boolean;
  className?: string;
  /** Accessible name for the code region. */
  ariaLabel?: string;
}

export function CodeBlock({
  code,
  language = 'xml',
  title,
  meta,
  actions,
  copyLabel = 'Copy code',
  copySuccessMessage = 'Copied to clipboard.',
  maxHeight,
  lineNumbers,
  showCopy = true,
  className,
  ariaLabel,
}: CodeBlockProps) {
  const xml = language === 'xml';
  const lines = useMemo(() => (xml ? highlightXmlLines(code) : []), [code, xml]);
  const plain = useMemo(() => (xml ? [] : plainLines(code)), [code, xml]);
  const numbered = lineNumbers ?? xml;
  const totalLines = xml ? lines.length : plain.length;

  const bodyStyle = maxHeight !== undefined ? { maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight } : undefined;

  return (
    <div className={cn('code-block', className)}>
      <div className="code-block__header">
        <div className="code-block__title">
          {title ? <span className="truncate">{title}</span> : <span>Source</span>}
          {meta ? <span className="code-block__meta">{meta}</span> : null}
        </div>
        <div className="code-block__actions">
          {actions}
          {showCopy ? (
            <CopyButton
              text={code}
              label={copyLabel}
              successMessage={copySuccessMessage}
              variant="ghost"
              size="sm"
            />
          ) : null}
        </div>
      </div>
      <div
        className="code-block__body"
        style={bodyStyle}
        tabIndex={0}
        role="region"
        aria-label={ariaLabel ?? (typeof title === 'string' ? title : 'Code')}
      >
        {xml ? (
          <pre className="code-block__pre">
            <code>
              {lines.map((tokens, index) => (
                <span className="code-line" key={index}>
                  {numbered ? (
                    <span className="code-line__num" aria-hidden="true">
                      {index + 1}
                    </span>
                  ) : null}
                  <span className="code-line__content">
                    {tokens.length === 0
                      ? ' '
                      : tokens.map((token, tokenIndex) => (
                          <span key={tokenIndex} className={`tok-${token.type}`}>
                            {token.value}
                          </span>
                        ))}
                  </span>
                </span>
              ))}
            </code>
          </pre>
        ) : (
          <pre className="code-block__plain">
            <code>
              {numbered
                ? plain.map((line, index) => (
                    <span className="code-line" key={index}>
                      <span className="code-line__num" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="code-line__content">{line || ' '}</span>
                    </span>
                  ))
                : code}
            </code>
          </pre>
        )}
      </div>
      {numbered && totalLines > 1 ? (
        <span className="sr-only">{totalLines} lines of code</span>
      ) : null}
    </div>
  );
}
