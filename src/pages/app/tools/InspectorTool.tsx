import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  Braces,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Code2,
  Download,
  FileWarning,
  Info,
  Layers,
  ListTree,
  Lock,
  Palette,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AuditItem, StructureNode, SvgAnalysis } from '@/services/svg/inspect';
import { getTool } from '@/content/tools';
import { PRO_FEATURES } from '@/config/plans';
import { usePlan } from '@/contexts/PlanContext';
import { useStatus } from '@/contexts/StatusContext';
import { useToast } from '@/contexts/ToastContext';
import { useToolFiles } from '@/hooks/useToolFiles';
import { ToolShell } from '@/components/layout/ToolShell';
import { ToolFilesPanel } from '@/components/files/ToolFilesPanel';
import { ToolOnboarding } from '@/components/files/ToolOnboarding';
import { WorkspaceFilePicker } from '@/components/files/WorkspaceFilePicker';
import { Button } from '@/components/common/Button';
import { CopyButton } from '@/components/common/CopyButton';
import { CodeBlock } from '@/components/common/CodeBlock';
import { Tabs, type TabItem } from '@/components/common/Tabs';
import { Notice, Stat } from '@/components/common/primitives';
import { ProGate, ProPill, ProUpsell } from '@/components/common/ProGate';
import {
  analyzeSvg,
  auditAccessibility,
  buildStructureReport,
} from '@/services/svg/inspect';
import { downloadText, safeDownloadName } from '@/services/export/download';
import { formatBytes, formatNumber, pluralize } from '@/utils/format';
import { baseName, cn } from '@/utils/misc';

const TOOL = getTool('inspector');
const CHECKER_FEATURE = PRO_FEATURES.inspector;

type InspectorTab = 'overview' | 'source' | 'structure' | 'elements' | 'styles' | 'accessibility' | 'json';

const BASE_TABS: TabItem[] = [
  { id: 'overview', label: 'Overview', icon: Info },
  { id: 'source', label: 'Source', icon: Code2 },
  { id: 'structure', label: 'Structure', icon: ListTree },
  { id: 'elements', label: 'Elements', icon: Layers },
  { id: 'styles', label: 'Styles', icon: Palette },
];

const PRO_TABS: TabItem[] = [
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
  { id: 'json', label: 'JSON report', icon: Braces },
];

/* -------------------------------------------------------------------------- */
/* Structure tree                                                             */
/* -------------------------------------------------------------------------- */

function TreeNode({
  node,
  path,
  depth,
  collapsed,
  onToggle,
}: {
  node: StructureNode;
  path: string;
  depth: number;
  collapsed: Set<string>;
  onToggle: (path: string) => void;
}) {
  const children = node.children;
  const isCollapsed = collapsed.has(path);
  const hasChildren = children.length > 0;
  // Hide empty wrapper elements only on deeper levels to keep the tree readable.
  const attrPreview = node.attrs.filter((attr) => attr.name !== 'id' && attr.name !== 'class');
  return (
    <li className="tree-node" role="treeitem" aria-expanded={hasChildren ? !isCollapsed : undefined}>
      <div className="tree-row" style={{ paddingLeft: `${depth * 18}px` }}>
        {hasChildren ? (
          <button
            type="button"
            className="tree-toggle"
            onClick={() => onToggle(path)}
            aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} <${node.tag}>`}
          >
            {isCollapsed ? <ChevronRight size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
          </button>
        ) : (
          <span className="tree-toggle tree-toggle--leaf" aria-hidden="true">
            <span className="tree-dot" />
          </span>
        )}
        <div className="tree-content">
          <div className="tree-line">
            {node.truncated ? (
              <span className="tree-tag tree-tag--muted">… {node.tag} (truncated)</span>
            ) : (
              <>
                <span className="tree-punct">&lt;</span>
                <span className="tree-tag">{node.tag}</span>
                {node.id ? (
                  <span className="tree-id">
                    <span className="tree-punct"> id=</span>
                    <span className="tree-string">&quot;{node.id}&quot;</span>
                  </span>
                ) : null}
                {node.classes?.map((name) => (
                  <span key={name} className="tree-class">
                    .{name}
                  </span>
                ))}
                {attrPreview.slice(0, 5).map((attr) => (
                  <span key={attr.name} className="tree-attr">
                    <span className="tree-punct"> {attr.name}=</span>
                    <span className="tree-string">&quot;{attr.value}&quot;</span>
                  </span>
                ))}
                {attrPreview.length > 5 ? (
                  <span className="tree-more">+{attrPreview.length - 5} more</span>
                ) : null}
                <span className="tree-punct">&gt;</span>
              </>
            )}
          </div>
          {node.text ? <div className="tree-text">“{node.text}”</div> : null}
        </div>
        {hasChildren ? (
          <span className="tree-child-count tabular">{children.length}</span>
        ) : null}
      </div>
      {hasChildren && !isCollapsed ? (
        <ul role="group">
          {children.map((child, index) => (
            <TreeNode
              key={`${path}.${index}`}
              node={child}
              path={`${path}.${index}`}
              depth={depth + 1}
              collapsed={collapsed}
              onToggle={onToggle}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function StructureTree({ analysis }: { analysis: SvgAnalysis }) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const toggle = (path: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };
  const expandAll = () => setCollapsed(new Set());
  const collapseAll = () => {
    const all = new Set<string>();
    const walk = (nodes: StructureNode[], path: string) => {
      nodes.forEach((node, index) => {
        const key = `${path}.${index}`;
        if (node.children.length > 0) {
          all.add(key);
          walk(node.children, key);
        }
      });
    };
    walk(analysis.tree, 'root');
    setCollapsed(all);
  };

  return (
    <div className="tree-panel">
      <div className="tree-toolbar">
        <span className="field__hint">
          {pluralize(analysis.tree.length, 'top-level element')} · nested {analysis.maxDepth} levels deep
        </span>
        <div className="row">
          <Button variant="ghost" size="sm" onClick={expandAll}>
            Expand all
          </Button>
          <Button variant="ghost" size="sm" onClick={collapseAll}>
            Collapse all
          </Button>
        </div>
      </div>
      {analysis.treeTruncated ? (
        <Notice tone="warning" icon={<TriangleAlert size={16} />}>
          This file is very large. The tree is capped at 2,500 nodes and 24 levels; deeper nodes are
          shown as truncated.
        </Notice>
      ) : null}
      <div className="tree-scroll" tabIndex={0} role="tree" aria-label="SVG structure tree">
        <ul className="tree-root">
          <li className="tree-root-svg" role="treeitem" aria-expanded="true">
            <div className="tree-row tree-row--root">
              <span className="tree-toggle tree-toggle--leaf" aria-hidden="true">
                <span className="tree-dot" />
              </span>
              <div className="tree-content">
                <div className="tree-line">
                  <span className="tree-punct">&lt;</span>
                  <span className="tree-tag tree-tag--root">svg</span>
                  {analysis.dimensions.viewBox ? (
                    <span className="tree-attr">
                      <span className="tree-punct"> viewBox=</span>
                      <span className="tree-string">&quot;{analysis.dimensions.viewBox}&quot;</span>
                    </span>
                  ) : null}
                  {analysis.dimensions.widthAttr ? (
                    <span className="tree-attr">
                      <span className="tree-punct"> width=</span>
                      <span className="tree-string">&quot;{analysis.dimensions.widthAttr}&quot;</span>
                    </span>
                  ) : null}
                  {analysis.dimensions.heightAttr ? (
                    <span className="tree-attr">
                      <span className="tree-punct"> height=</span>
                      <span className="tree-string">&quot;{analysis.dimensions.heightAttr}&quot;</span>
                    </span>
                  ) : null}
                  <span className="tree-punct">&gt;</span>
                </div>
              </div>
              <span className="tree-child-count tabular">{analysis.tree.length}</span>
            </div>
            {analysis.tree.length > 0 ? (
              <ul role="group">
                {analysis.tree.map((node, index) => (
                  <TreeNode
                    key={`root.${index}`}
                    node={node}
                    path={`root.${index}`}
                    depth={1}
                    collapsed={collapsed}
                    onToggle={toggle}
                  />
                ))}
              </ul>
            ) : (
              <p className="tree-empty">This SVG has no child elements.</p>
            )}
          </li>
        </ul>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Tabs content                                                               */
/* -------------------------------------------------------------------------- */

function OverviewTab({ analysis }: { analysis: SvgAnalysis }) {
  const { major, dimensions } = analysis;
  const majorItems: { label: string; value: number }[] = [
    { label: 'Paths', value: major.paths },
    { label: 'Shapes', value: major.shapes },
    { label: 'Groups', value: major.groups },
    { label: 'Text', value: major.text },
    { label: 'Gradients', value: major.gradients },
    { label: 'Defs', value: major.defs },
    { label: 'Uses', value: major.uses },
    { label: 'Symbols', value: major.symbols },
    { label: 'Styles', value: major.styles },
    { label: 'Filters', value: major.filters },
    { label: 'Masks', value: major.masks },
    { label: 'Clip paths', value: major.clips },
    { label: 'Images', value: major.images },
  ];
  return (
    <div className="inspector-overview">
      <div className="stat-grid">
        <Stat label="File size" value={formatBytes(analysis.bytes)} mono sub={`${formatNumber(analysis.bytes)} bytes`} />
        <Stat label="Source lines" value={formatNumber(analysis.lines)} mono sub="Original file" />
        <Stat label="Elements" value={formatNumber(analysis.elementCount)} mono sub="Excluding root" />
        <Stat label="Nesting depth" value={String(analysis.maxDepth)} mono sub="Levels below root" />
      </div>

      <div className="inspector-grid">
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Dimensions</h2>
          </div>
          <div className="panel__body">
            <dl className="kv">
              <div className="kv__row">
                <dt>Rendered size</dt>
                <dd className="mono">
                  {Math.round(dimensions.effectiveWidth)} × {Math.round(dimensions.effectiveHeight)} px
                </dd>
              </div>
              <div className="kv__row">
                <dt>viewBox</dt>
                <dd className="mono">{dimensions.viewBox ?? 'Not set'}</dd>
              </div>
              <div className="kv__row">
                <dt>width attribute</dt>
                <dd className="mono">{dimensions.widthAttr ?? 'Not set'}</dd>
              </div>
              <div className="kv__row">
                <dt>height attribute</dt>
                <dd className="mono">{dimensions.heightAttr ?? 'Not set'}</dd>
              </div>
              <div className="kv__row">
                <dt>Intrinsic size</dt>
                <dd>
                  {dimensions.hasIntrinsicSize ? (
                    <span className="text-success">Yes</span>
                  ) : (
                    <span className="text-warning">No — relies on viewBox or defaults</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Document profile</h2>
          </div>
          <div className="panel__body">
            <dl className="kv">
              <div className="kv__row">
                <dt>Title</dt>
                <dd>{analysis.hasTitle ? analysis.titleText : <span className="muted">None</span>}</dd>
              </div>
              <div className="kv__row">
                <dt>Description</dt>
                <dd>{analysis.hasDesc ? 'Present' : <span className="muted">None</span>}</dd>
              </div>
              <div className="kv__row">
                <dt>Role</dt>
                <dd className="mono">{analysis.role ?? 'None'}</dd>
              </div>
              <div className="kv__row">
                <dt>aria-label</dt>
                <dd className="mono">{analysis.ariaLabel ?? 'None'}</dd>
              </div>
              <div className="kv__row">
                <dt>IDs / classes</dt>
                <dd className="tabular">
                  {analysis.ids.length} / {analysis.classes.length}
                </dd>
              </div>
              <div className="kv__row">
                <dt>Embedded styles</dt>
                <dd className="tabular">
                  {pluralize(analysis.styleElements, '<style> block')} ·{' '}
                  {pluralize(analysis.inlineStyleAttrs, 'inline style')}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Element breakdown</h2>
          <span className="field__hint">{pluralize(analysis.counts.length, 'distinct tag')}</span>
        </div>
        <div className="panel__body">
          <div className="major-grid">
            {majorItems.map((item) => (
              <div key={item.label} className={cn('major-cell', item.value === 0 && 'is-zero')}>
                <span className="major-cell__value tabular">{item.value}</span>
                <span className="major-cell__label">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {analysis.removed.length > 0 ? (
        <Notice
          tone="warning"
          icon={<ShieldCheck size={18} />}
          title={`${pluralize(analysis.removed.length, 'unsafe item')} removed before rendering`}
        >
          <ul className="clean-list">
            {analysis.removed.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
        </Notice>
      ) : null}
    </div>
  );
}

function SourceTab({ analysis, filename, onDownload, onStatus }: {
  analysis: SvgAnalysis;
  filename: string;
  onDownload: () => void;
  onStatus: (message: string) => void;
}) {
  return (
    <div className="inspector-tab-body">
      {analysis.removed.length > 0 ? (
        <Notice tone="warning" icon={<TriangleAlert size={18} />} title="This source is sanitized for safety">
          {pluralize(analysis.removed.length, 'unsafe item')} from the original file{' '}
          {analysis.removed.length === 1 ? 'was' : 'were'} removed before rendering and are not included
          in the source below. See the Styles tab for the full list.
        </Notice>
      ) : null}
      <CodeBlock
        code={analysis.sanitizedSvg}
        language="xml"
        title={filename}
        meta={<span>{pluralize(analysis.lines, 'line')}</span>}
        copyLabel="Copy SVG source"
        copySuccessMessage="SVG source copied to clipboard."
        maxHeight={560}
        actions={
          <Button variant="ghost" size="sm" icon={Download} onClick={onDownload}>
            Download
          </Button>
        }
        ariaLabel="Sanitized SVG source"
      />
      <p className="field__hint">
        The source shown here is the sanitized SVG used by every VectorForge tool. Press the copy button
        in the header to copy it, or download it as a new file.{' '}
        <button type="button" className="link-btn" onClick={() => onStatus('Sanitized source ready')}>
          Source is read-only in the Inspector.
        </button>
      </p>
    </div>
  );
}

function ElementsTab({ analysis }: { analysis: SvgAnalysis }) {
  return (
    <div className="inspector-grid">
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Element inventory</h2>
          <span className="file-panel__count">{analysis.counts.length}</span>
        </div>
        <div className="panel__body panel__body--flush">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Tag</th>
                  <th scope="col" className="data-table__num">
                    Count
                  </th>
                </tr>
              </thead>
              <tbody>
                {analysis.counts.map((entry) => (
                  <tr key={entry.tag}>
                    <td>
                      <code>&lt;{entry.tag}&gt;</code>
                    </td>
                    <td className="data-table__num tabular">{entry.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="inspector-side">
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">IDs</h2>
            <span className="file-panel__count">{analysis.ids.length}</span>
          </div>
          <div className="panel__body panel__body--flush">
            {analysis.ids.length === 0 ? (
              <p className="panel-empty">No id attributes were found in this SVG.</p>
            ) : (
              <>
                {analysis.duplicateIds.length > 0 ? (
                  <div className="table-notice">
                    <Notice tone="error" icon={<TriangleAlert size={16} />}>
                      Duplicate IDs: {analysis.duplicateIds.join(', ')}. IDs must be unique for references
                      to resolve reliably.
                    </Notice>
                  </div>
                ) : null}
                <ul className="inventory-list">
                  {analysis.ids.map((entry, index) => {
                    const duplicate = analysis.duplicateIds.includes(entry.value);
                    return (
                      <li key={`${entry.value}-${index}`} className={cn('inventory-row', duplicate && 'is-error')}>
                        <code className="inventory-row__value">#{entry.value}</code>
                        <span className="inventory-row__meta">&lt;{entry.tag}&gt;</span>
                        {duplicate ? <span className="badge badge--error">Duplicate</span> : null}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Classes</h2>
            <span className="file-panel__count">{analysis.classes.length}</span>
          </div>
          <div className="panel__body panel__body--flush">
            {analysis.classes.length === 0 ? (
              <p className="panel-empty">No class attributes were found in this SVG.</p>
            ) : (
              <ul className="inventory-list">
                {analysis.classes.map((entry) => (
                  <li key={entry.name} className="inventory-row">
                    <code className="inventory-row__value">.{entry.name}</code>
                    <span className="inventory-row__meta">{pluralize(entry.count, 'element')}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function StylesTab({ analysis }: { analysis: SvgAnalysis }) {
  return (
    <div className="inspector-tab-body">
      <div className="stat-grid">
        <Stat label="Style blocks" value={String(analysis.styleElements)} mono sub="Embedded <style> elements" />
        <Stat label="Inline styles" value={String(analysis.inlineStyleAttrs)} mono sub="style attributes" />
        <Stat label="Class names" value={String(analysis.classes.length)} mono sub="Distinct classes" />
        <Stat label="External refs" value={String(analysis.externalRefs.length)} mono sub="Removed or blocked" />
      </div>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">External references</h2>
          <span className="file-panel__count">{analysis.externalRefs.length}</span>
        </div>
        <div className="panel__body panel__body--flush">
          {analysis.externalRefs.length === 0 ? (
            <p className="panel-empty">
              No external images, fonts, stylesheets, or @import rules were found. This SVG is
              self-contained.
            </p>
          ) : (
            <ul className="inventory-list">
              {analysis.externalRefs.map((ref, index) => (
                <li key={`${ref.element}-${ref.attribute}-${index}`} className="inventory-row inventory-row--wrap">
                  <code className="inventory-row__value">
                    &lt;{ref.element}&gt; {ref.attribute}
                  </code>
                  <span className="inventory-row__meta truncate" title={ref.value}>
                    {ref.value}
                  </span>
                  <span className="badge badge--warning">External</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Removed unsafe content</h2>
          <span className="file-panel__count">{analysis.removed.length}</span>
        </div>
        <div className="panel__body panel__body--flush">
          {analysis.removed.length === 0 ? (
            <p className="panel-empty">
              Nothing was removed. No scripts, event handlers, foreignObject elements, or unsafe URLs
              were detected.
            </p>
          ) : (
            <ul className="inventory-list">
              {analysis.removed.map((item, index) => (
                <li key={`${item}-${index}`} className="inventory-row inventory-row--error">
                  <XCircle size={15} aria-hidden="true" />
                  <span className="inventory-row__meta">{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function AccessibilityTab({ analysis }: { analysis: SvgAnalysis }) {
  const items = useMemo<AuditItem[]>(() => auditAccessibility(analysis), [analysis]);
  const counts = useMemo(() => {
    const result = { pass: 0, warn: 0, fail: 0 };
    for (const item of items) result[item.status] += 1;
    return result;
  }, [items]);

  return (
    <div className="inspector-tab-body">
      <div className="audit-summary">
        <div className="audit-summary__score">
          <span className="audit-summary__value tabular">
            {counts.pass}
            <span className="audit-summary__total">/{items.length}</span>
          </span>
          <span className="audit-summary__label">checks passed</span>
        </div>
        <div className="audit-summary__pills">
          <span className="badge badge--success">
            <CheckCircle2 size={12} aria-hidden="true" /> {counts.pass} pass
          </span>
          <span className="badge badge--warning">
            <CircleAlert size={12} aria-hidden="true" /> {counts.warn} warning{counts.warn === 1 ? '' : 's'}
          </span>
          <span className="badge badge--error">
            <XCircle size={12} aria-hidden="true" /> {counts.fail} fail{counts.fail === 1 ? '' : 's'}
          </span>
        </div>
      </div>
      <ul className="audit-list">
        {items.map((item) => (
          <li key={item.id} className={cn('audit-row', `audit-row--${item.status}`)}>
            <span className="audit-row__icon" aria-hidden="true">
              {item.status === 'pass' ? (
                <CheckCircle2 size={18} />
              ) : item.status === 'warn' ? (
                <CircleAlert size={18} />
              ) : (
                <XCircle size={18} />
              )}
            </span>
            <div className="audit-row__body">
              <div className="audit-row__head">
                <span className="audit-row__label">{item.label}</span>
                <span className={cn('badge', item.status === 'pass' ? 'badge--success' : item.status === 'warn' ? 'badge--warning' : 'badge--error')}>
                  {item.status === 'pass' ? 'Pass' : item.status === 'warn' ? 'Warning' : 'Fail'}
                </span>
              </div>
              <p className="audit-row__detail">{item.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="field__hint">
        The audit is a practical checklist, not a formal WCAG certification. Use it as a starting point
        for manual testing with assistive technology.
      </p>
    </div>
  );
}

function JsonTab({ analysis, filename, onDownload }: { analysis: SvgAnalysis; filename: string; onDownload: () => void }) {
  const report = useMemo(() => buildStructureReport(analysis), [analysis]);
  return (
    <div className="inspector-tab-body">
      <CodeBlock
        code={report}
        language="plain"
        lineNumbers={false}
        title={filename}
        copyLabel="Copy JSON report"
        copySuccessMessage="JSON structure report copied to clipboard."
        maxHeight={540}
        actions={
          <Button variant="ghost" size="sm" icon={Download} onClick={onDownload}>
            Download JSON
          </Button>
        }
        ariaLabel="JSON structure report"
      />
      <p className="field__hint">
        The report contains file metrics, dimensions, element counts, IDs, classes, style totals,
        external references, removed content, and the structure tree.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Tool                                                                       */
/* -------------------------------------------------------------------------- */

export function InspectorTool() {
  const toolFiles = useToolFiles();
  const { active } = { active: toolFiles.activeFile };
  const { limits, plan, isPro } = usePlan();
  const { setStatus } = useStatus();
  const toast = useToast();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [tab, setTab] = useState<InspectorTab>('overview');

  const activeValid = Boolean(active && !active.error);

  const analyzed = useMemo(() => {
    if (!active || active.error) return null;
    return analyzeSvg(active.content);
  }, [active]);

  const analysis = analyzed?.analysis ?? null;
  const analysisError = analyzed?.error ?? null;

  // If the plan drops from Pro to Free while a Pro tab is open, return to
  // Overview. Selecting a locked tab on Free must still show its upsell panel.
  const wasPro = useRef(isPro);
  useEffect(() => {
    if (wasPro.current && !isPro && (tab === 'accessibility' || tab === 'json')) {
      setTab('overview');
    }
    wasPro.current = isPro;
  }, [isPro, tab]);

  useEffect(() => {
    if (!active) return;
    if (active.error) {
      setStatus(`${active.name}: invalid SVG`, 'error');
    } else if (analysis) {
      setStatus(
        `Inspecting ${active.name} — ${pluralize(analysis.elementCount, 'element')}, ${pluralize(analysis.ids.length, 'ID')}`,
        'idle',
        `${plan.name} plan`,
      );
    } else {
      setStatus(`${active.name}: could not be analyzed`, 'error');
    }
    // Only announce when the active file changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolFiles.activeId, analysis?.elementCount, analysisError]);

  const downloadSource = () => {
    if (!active || !analysis) return;
    const name = safeDownloadName(`${baseName(active.name)}-sanitized`, '.svg');
    downloadText(analysis.sanitizedSvg, name);
    toast.success(`${name} downloaded.`);
    setStatus(`Downloaded ${name}`, 'success');
  };

  const downloadJson = () => {
    if (!active || !analysis || !isPro) return;
    const name = safeDownloadName(`${baseName(active.name)}-report`, '.json');
    downloadText(buildStructureReport(analysis), name, 'application/json');
    toast.success(`${name} downloaded.`);
    setStatus(`Downloaded ${name}`, 'success');
  };

  const tabs: TabItem[] = [
    ...BASE_TABS,
    ...PRO_TABS.map((item) => ({
      ...item,
      icon: isPro ? item.icon : Lock,
    })),
  ];

  const actions = (
    <>
      <CopyButton
        text={analysis?.sanitizedSvg ?? ''}
        label="Copy sanitized SVG source"
        successMessage="SVG source copied to clipboard."
        variant="secondary"
        showLabel
        disabled={!analysis}
      />
      <Button variant="primary" icon={Download} onClick={downloadSource} disabled={!analysis}>
        Download SVG
      </Button>
    </>
  );

  const aside = (
    <>
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">File report</h2>
        </div>
        <div className="panel__body">
          {analysis && active ? (
            <>
              <dl className="kv">
                <div className="kv__row">
                  <dt>File</dt>
                  <dd className="truncate" title={active.name}>
                    {active.name}
                  </dd>
                </div>
                <div className="kv__row">
                  <dt>File size</dt>
                  <dd className="tabular">{formatBytes(analysis.bytes)}</dd>
                </div>
                <div className="kv__row">
                  <dt>Elements</dt>
                  <dd className="tabular">{formatNumber(analysis.elementCount)}</dd>
                </div>
                <div className="kv__row">
                  <dt>viewBox</dt>
                  <dd className="mono">{analysis.dimensions.viewBox ?? 'Not set'}</dd>
                </div>
                <div className="kv__row">
                  <dt>IDs</dt>
                  <dd className="tabular">
                    {analysis.ids.length}
                    {analysis.duplicateIds.length > 0 ? (
                      <span className="text-error"> · {analysis.duplicateIds.length} duplicate</span>
                    ) : null}
                  </dd>
                </div>
                <div className="kv__row">
                  <dt>Unsafe items removed</dt>
                  <dd className={analysis.removed.length > 0 ? 'text-warning' : 'text-success'}>
                    {analysis.removed.length}
                  </dd>
                </div>
              </dl>
              {analysis.removed.length > 0 ? (
                <Notice tone="warning" icon={<TriangleAlert size={16} />}>
                  {pluralize(analysis.removed.length, 'unsafe item')} stripped before rendering. Open the
                  Styles tab for the full list.
                </Notice>
              ) : null}
            </>
          ) : (
            <p className="field__hint">
              Open a valid SVG file to see dimensions, element counts, IDs, and style metrics.
            </p>
          )}
          <p className="field__hint">
            The Inspector is read-only. Everything is analyzed locally in your browser.
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">
            Pro insights {!isPro ? <ProPill /> : null}
          </h2>
        </div>
        <div className="panel__body">
          {!isPro ? (
            <ProUpsell
              feature={CHECKER_FEATURE}
              text="run the accessibility audit and export the JSON structure report."
            />
          ) : (
            <p className="field__hint">
              Pro insights are unlocked. Use the Accessibility and JSON report tabs to review and export
              findings.
            </p>
          )}
          <ul className="feature-checks">
            <li>
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Accessible name, description, viewBox, and dimension checks</span>
            </li>
            <li>
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Duplicate IDs, external references, and unsafe-content flags</span>
            </li>
            <li>
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Copyable and downloadable JSON structure report</span>
            </li>
          </ul>
        </div>
      </section>

      {activeValid && active && analysis ? (
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Continue with this file</h2>
          </div>
          <div className="panel__body">
            <div className="quick-links">
              {(['optimizer', 'preview', 'colors', 'converter'] as const).map((toolId) => {
                const target = getTool(toolId);
                const Icon = target.icon;
                return (
                  <Link
                    key={toolId}
                    to={target.appPath}
                    state={{ fileIds: [active.id] }}
                    className="quick-link"
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{target.name}</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );

  return (
    <ToolShell tool={TOOL} actions={actions} aside={aside} onFiles={toolFiles.addFiles}>
      {toolFiles.files.length === 0 ? (
        <ToolOnboarding
          tool={TOOL}
          onFiles={toolFiles.addFiles}
          onOpenWorkspace={() => setPickerOpen(true)}
          hint={`SVG only · up to ${limits.batchSize} files per batch · ${formatBytes(limits.maxFileBytes, 0)} max · analyzed locally`}
        />
      ) : (
        <div className="tool-split">
          <ToolFilesPanel
            files={toolFiles.files}
            activeId={toolFiles.activeId}
            onSelect={toolFiles.selectFile}
            onRemove={toolFiles.removeFile}
            onClear={toolFiles.clear}
            onAddFiles={toolFiles.addFiles}
            onOpenPicker={() => setPickerOpen(true)}
            canAddMore={toolFiles.canAddMore}
            isReading={toolFiles.isReading}
            batchLimit={toolFiles.batchLimit}
            maxFileBytes={limits.maxFileBytes}
            planName={plan.name}
          />

          <div className="tool-stack">
            {!active ? (
              <section className="panel">
                <div className="panel__body">
                  <p className="muted">Select a file from the list to inspect it.</p>
                </div>
              </section>
            ) : active.error ? (
              <Notice tone="error" icon={<FileWarning size={18} />} title={`${active.name} could not be loaded`}>
                {active.error} Remove the file from the list and add a valid SVG to inspect it.
              </Notice>
            ) : !analysis ? (
              <Notice tone="error" icon={<TriangleAlert size={18} />} title="This file could not be analyzed">
                {analysisError ?? 'The SVG could not be parsed.'} Remove the file and add a valid SVG, or
                check it for syntax errors in a text editor.
              </Notice>
            ) : (
              <section className="panel inspector-panel">
                <div className="panel__head inspector-head">
                  <div className="min-width-0">
                    <h2 className="panel__title">
                      Analysis <span className="panel-file-name">{active.name}</span>
                    </h2>
                    <p className="panel__description">
                      {pluralize(analysis.elementCount, 'element')} · {pluralize(analysis.ids.length, 'ID')} ·{' '}
                      {pluralize(analysis.classes.length, 'class')} · {formatBytes(analysis.bytes)}
                    </p>
                  </div>
                </div>
                <div className="panel__body panel__body--flush">
                  <Tabs
                    tabs={tabs}
                    value={tab}
                    onChange={(id) => setTab(id as InspectorTab)}
                    ariaLabel="Inspector views"
                    idPrefix="inspector"
                    className="result-tabs inspector-tabs"
                  />
                  <div
                    role="tabpanel"
                    id="inspector-panel-overview"
                    aria-labelledby="inspector-tab-overview"
                    hidden={tab !== 'overview'}
                    className="result-tab-panel result-tab-panel--pad"
                  >
                    <OverviewTab analysis={analysis} />
                  </div>
                  <div
                    role="tabpanel"
                    id="inspector-panel-source"
                    aria-labelledby="inspector-tab-source"
                    hidden={tab !== 'source'}
                    className="result-tab-panel result-tab-panel--pad"
                  >
                    <SourceTab
                      analysis={analysis}
                      filename={active.name}
                      onDownload={downloadSource}
                      onStatus={(message) => setStatus(message, 'idle')}
                    />
                  </div>
                  <div
                    role="tabpanel"
                    id="inspector-panel-structure"
                    aria-labelledby="inspector-tab-structure"
                    hidden={tab !== 'structure'}
                    className="result-tab-panel result-tab-panel--pad"
                  >
                    <StructureTree analysis={analysis} />
                  </div>
                  <div
                    role="tabpanel"
                    id="inspector-panel-elements"
                    aria-labelledby="inspector-tab-elements"
                    hidden={tab !== 'elements'}
                    className="result-tab-panel result-tab-panel--pad"
                  >
                    <ElementsTab analysis={analysis} />
                  </div>
                  <div
                    role="tabpanel"
                    id="inspector-panel-styles"
                    aria-labelledby="inspector-tab-styles"
                    hidden={tab !== 'styles'}
                    className="result-tab-panel result-tab-panel--pad"
                  >
                    <StylesTab analysis={analysis} />
                  </div>
                  <div
                    role="tabpanel"
                    id="inspector-panel-accessibility"
                    aria-labelledby="inspector-tab-accessibility"
                    hidden={tab !== 'accessibility'}
                    className="result-tab-panel"
                  >
                    <div className="inspector-pro-gate">
                      <ProGate feature={CHECKER_FEATURE}>
                        <AccessibilityTab analysis={analysis} />
                      </ProGate>
                    </div>
                  </div>
                  <div
                    role="tabpanel"
                    id="inspector-panel-json"
                    aria-labelledby="inspector-tab-json"
                    hidden={tab !== 'json'}
                    className="result-tab-panel"
                  >
                    <div className="inspector-pro-gate">
                      <ProGate feature={CHECKER_FEATURE}>
                        <JsonTab
                          analysis={analysis}
                          filename={safeDownloadName(`${baseName(active.name)}-report`, '.json')}
                          onDownload={downloadJson}
                        />
                      </ProGate>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      <WorkspaceFilePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={toolFiles.addExisting}
        excludeIds={toolFiles.files.map((file) => file.id)}
        title="Add SVG files to inspect"
      />
    </ToolShell>
  );
}
