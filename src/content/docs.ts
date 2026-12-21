export type DocBlock =
  | { kind: 'p'; text: string }
  | { kind: 'h2'; text: string }
  | { kind: 'list'; items: string[]; ordered?: boolean }
  | { kind: 'steps'; items: { title: string; text: string }[] }
  | { kind: 'code'; code: string; title?: string; language?: 'xml' | 'plain' }
  | { kind: 'note'; tone?: 'info' | 'warning' | 'success'; title?: string; text: string }
  | { kind: 'table'; head: string[]; rows: string[][] };

export interface DocSection {
  id: string;
  title: string;
  /** Short description used in the docs navigation and page metadata. */
  summary: string;
  readMinutes: number;
  blocks: DocBlock[];
}

export const DOC_SECTIONS: DocSection[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    summary: 'What VectorForge is, how it handles your files, and how to open your first SVG.',
    readMinutes: 4,
    blocks: [
      {
        kind: 'p',
        text: 'VectorForge is a local-first SVG toolkit. It gives you six focused tools — Optimizer, Preview, Sprite Builder, Color Editor, Converter, and Inspector — on top of a shared workspace. No account is needed for the Free plan: files are read with the browser File API, processed with JavaScript and the HTML Canvas API, and downloaded straight from your browser. The site owner can optionally enable accounts and Pro payments; even then, SVG files are never uploaded.',
      },
      {
        kind: 'h2',
        text: 'Opening files',
      },
      {
        kind: 'p',
        text: 'Every tool accepts SVG files in three ways: drag and drop onto the drop zone, the Browse files button, or the Workspace picker which reuses files you already opened on the dashboard.',
      },
      {
        kind: 'steps',
        items: [
          {
            title: 'Start from the workspace',
            text: 'Open /app and drop one or more .svg files onto the drop zone. They are validated immediately and added to this session’s workspace.',
          },
          {
            title: 'Pick a tool',
            text: 'Use the Open in menu on any file, the quick-action tiles, or the sidebar. The file is handed to the tool without uploading anything.',
          },
          {
            title: 'Process and download',
            text: 'Use the tool options, check the result in the preview, then copy the output or download it. Batch results can be exported as a ZIP.',
          },
        ],
      },
      {
        kind: 'note',
        tone: 'info',
        title: 'Validation happens up front',
        text: 'VectorForge checks the extension, MIME type, size, emptiness, and XML well-formedness before a file is processed. Invalid files stay visible in the file list with a clear error message, and can be removed with one click.',
      },
      {
        kind: 'h2',
        text: 'Supported formats',
      },
      {
        kind: 'list',
        items: [
          'Input: uncompressed SVG files (.svg) up to the plan limit — 2 MB on Free, 10 MB on Pro.',
          'Compressed .svgz archives are not supported; uncompress them first.',
          'Output: SVG, plus PNG (Free and Pro), WebP and JPEG (Pro) from the Converter, and ZIP archives for batch results.',
          'Other image types such as PNG, JPG, or PDF are rejected with a descriptive validation message so you always know which file caused the problem.',
        ],
      },
    ],
  },
  {
    id: 'workspace',
    title: 'Workspace and recent files',
    summary: 'How the dashboard, session files, recent files, and local storage work.',
    readMinutes: 4,
    blocks: [
      {
        kind: 'p',
        text: 'The workspace at /app is the home for your files while you work. Files added during a session live in memory only, which means a page reload clears the session workspace. Recently opened files are kept in localStorage so you can reopen them later.',
      },
      {
        kind: 'h2',
        text: 'Session files',
      },
      {
        kind: 'list',
        items: [
          'Up to 40 files are kept in the workspace at once. Adding a file with the same name and content reuses the existing entry instead of creating a duplicate.',
          'Each file shows its size, validation state, and when it was added, plus actions to open it in any tool, re-add it to the active tool, or remove it.',
          'Use the Open in menu to send a file to the Optimizer, Preview, Sprite Builder, Color Editor, Converter, or Inspector. Free plan batch limits still apply inside each tool.',
          'Removing a file from the workspace does not remove other files, and tools keep their own selection of open files.',
        ],
      },
      {
        kind: 'h2',
        text: 'Recent files',
      },
      {
        kind: 'p',
        text: 'Valid files are stored in your browser’s localStorage under the key vf.recent.v1 so you can reopen them from the dashboard, the workspace picker, or in Settings. Up to 8 recent files are kept, with a total content cap of roughly 320,000 characters. Very large files are skipped to avoid filling your storage quota.',
      },
      {
        kind: 'note',
        tone: 'warning',
        title: 'Shared computers',
        text: 'Recent files are stored unencrypted in this browser profile. If you work with sensitive artwork on a shared machine, turn off “Save recent files” in Settings, which immediately clears the stored copies, or use Clear recent files on the dashboard.',
      },
      {
        kind: 'h2',
        text: 'Storage keys',
      },
      {
        kind: 'table',
        head: ['Key', 'Contents'],
        rows: [
          ['vf.settings.v1', 'Theme, checkerboard, auto-optimize, and save-recent preferences'],
          ['vf.recent.v1', 'Recent valid SVG files, capped by count and size'],
        ],
      },
    ],
  },
  {
    id: 'optimizer',
    title: 'SVG Optimizer',
    summary: 'Presets, precision, plugin controls, multipass, and how to read the before/after report.',
    readMinutes: 5,
    blocks: [
      {
        kind: 'p',
        text: 'The Optimizer runs SVGO, a widely used SVG optimization library, entirely in your browser. It first sanitizes the file, then applies a preset-default configuration with the plugin choices for the selected preset.',
      },
      {
        kind: 'h2',
        text: 'Presets',
      },
      {
        kind: 'table',
        head: ['Preset', 'Best for', 'What it does'],
        rows: [
          ['Safe', 'Artwork with CSS classes, IDs, or groups you rely on', 'Removes comments and metadata, keeps IDs, groups, paths, hidden elements, and inline style blocks intact.'],
          ['Balanced', 'Everyday icons and illustrations', 'Removes comments and metadata, rounds numbers to 3 decimals, cleans IDs, collapses groups, merges paths, converts basic shapes, and minifies styles.'],
          ['Aggressive', 'Reviewed icons that need the smallest possible file', 'Uses Balanced cleanup with 2-decimal precision and runs multipass optimization until output stops shrinking.'],
        ],
      },
      {
        kind: 'h2',
        text: 'Pro controls',
      },
      {
        kind: 'p',
        text: 'On the Pro plan the Optimization panel exposes individual controls: float precision (0–6), multipass, pretty-printing with 2-space indentation, and 14 SVGO plugin toggles covering comments, metadata, description, IDs, groups, paths, shapes, hidden elements, useless stroke/fill, attribute sorting, style minification, dimensions, and the XML namespace.',
      },
      {
        kind: 'note',
        tone: 'info',
        title: 'Pro controls are locked on Free',
        text: 'Controls that require Pro sit behind a blurred, non-interactive gate with a lock overlay. On Free they cannot be clicked, focused, selected, or reached with the keyboard. There is no local unlock flag or “Try Pro” bypass. Pro controls become active only when the server reports an active Pro entitlement, which is granted after a verified payment (Zarinpal or a reviewed crypto transfer) or not at all if billing is not connected in this deployment.',
      },
      {
        kind: 'h2',
        text: 'Reading the results',
      },
      {
        kind: 'list',
        items: [
          'Each file shows the original size, optimized size, byte savings, and percentage reduction.',
          'The preview tab renders the optimized SVG through the same sanitizer used everywhere else, so you see what users will see.',
          'The source tab shows the generated code with copy and download actions.',
          'Use Download ZIP to export every optimized file in the batch; filenames gain an -optimized suffix. If the output is larger than the input (rare, for already-minified files), the tool notes it and still lets you download the original.',
        ],
      },
      {
        kind: 'code',
        language: 'plain',
        title: 'Example: before and after (Balanced)',
        code: `<!-- Before: 412 B -->
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
  <!-- Generated by an editor -->
  <g id="layer-1">
    <path fill="#7967F5" d="M24.000 4.000 L44.000 24.000 L24.000 44.000 L4.000 24.000 Z"/>
  </g>
</svg>

<!-- After: about 120 B -->
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><path fill="#7967F5" d="M24 4 44 24 24 44 4 24z"/></svg>`,
      },
    ],
  },
  {
    id: 'preview',
    title: 'SVG Preview',
    summary: 'Zoom, pan, backgrounds, checkerboard, and keyboard shortcuts for the preview stage.',
    readMinutes: 3,
    blocks: [
      {
        kind: 'p',
        text: 'The Preview tool renders an SVG in an isolated image element at a size you control. Use it to check transparency, contrast on different backgrounds, and how gradients or strokes hold up at high zoom.',
      },
      {
        kind: 'h2',
        text: 'Stage controls',
      },
      {
        kind: 'list',
        items: [
          'Zoom: use the − and + buttons, the zoom percentage menu (50%–800%), or Ctrl/⌘ + mouse wheel over the stage.',
          'Pan: drag the artwork when zoomed in, or focus the stage and use the arrow keys.',
          'Fit: the Fit button (or pressing 0) scales the artwork to fit the stage with padding.',
          'Backgrounds: choose Checkerboard, Light, Dark, or a custom hex color. The checkerboard can be disabled in Settings.',
        ],
      },
      {
        kind: 'h2',
        text: 'Multi-file preview',
      },
      {
        kind: 'p',
        text: 'Open several SVGs and switch between them in the file list. Each file keeps its own zoom-independent background choice, while the zoom level applies to the active stage.',
      },
      {
        kind: 'note',
        tone: 'info',
        title: 'Sanitized rendering',
        text: 'The Preview never injects SVG markup into the page DOM. The file is sanitized, converted to a blob URL, and displayed as an image, which prevents scripts and event handlers from running. External resources are stripped; embed images as data URIs if needed.',
      },
    ],
  },
  {
    id: 'sprite-builder',
    title: 'SVG Sprite Builder',
    summary: 'How symbols are generated, how IDs are managed, and what the Pro options change.',
    readMinutes: 5,
    blocks: [
      {
        kind: 'p',
        text: 'The Sprite Builder combines multiple SVG icons into one sprite file containing a <symbol> per icon. Each symbol keeps its own viewBox and artwork while sharing a single document, so pages can reference icons with <use>.',
      },
      {
        kind: 'steps',
        items: [
          { title: 'Add icons', text: 'Load at least two SVG files. IDs start as slugified filenames, e.g. arrow-left.svg becomes arrow-left.' },
          { title: 'Name and order', text: 'Edit IDs inline. Invalid characters are shown and blocked before export; duplicates are flagged and automatically deduplicated with numeric suffixes. Drag rows or use the arrow buttons to reorder icons.' },
          { title: 'Review warnings', text: 'The warnings panel lists missing viewBoxes, adjusted IDs, internal ID collisions, and icons that failed validation.' },
          { title: 'Export', text: 'Check the preview sheet, copy the HTML, React, or CSS usage snippets, and download sprite.svg.' },
        ],
      },
      {
        kind: 'h2',
        text: 'How symbols are built',
      },
      {
        kind: 'list',
        items: [
          'The root <svg> attributes are copied onto each <symbol> (excluding width, height, x, y, version, and namespace declarations) so presentation attributes such as fill or stroke are preserved.',
          'Top-level <title>, <desc>, and <metadata> from the icon are dropped and replaced by the Pro title option when enabled.',
          'Icons without a viewBox fall back to their numeric width and height, and then to 300 × 150 with a warning if neither exists.',
        ],
      },
      {
        kind: 'h2',
        text: 'Pro options',
      },
      {
        kind: 'table',
        head: ['Option', 'Effect'],
        rows: [
          ['ID prefix', 'Adds a shared prefix to every symbol ID, e.g. vf-home.'],
          ['Accessible titles', 'Inserts a <title> element as the first child of each symbol, using a per-icon title you can edit.'],
          ['Optimize icons', 'Runs each icon through the Balanced SVGO preset before adding it to the sprite.'],
          ['Prefix internal IDs', 'Renames gradient, mask, clipPath, and other internal IDs and their references per icon so icons cannot collide.'],
          ['Minify output', 'Removes indentation and whitespace-only text nodes from the generated sprite.'],
        ],
      },
      {
        kind: 'code',
        language: 'xml',
        title: 'Using the generated sprite',
        code: `<svg width="24" height="24" aria-hidden="true">
  <use href="sprite.svg#home"></use>
</svg>

<!-- If the sprite is inlined in the same document, simply use: -->
<svg width="24" height="24"><use href="#home"></use></svg>`,
      },
      {
        kind: 'note',
        tone: 'warning',
        title: 'External use and currentColor',
        text: 'When using an external sprite via <use href="sprite.svg#id">, colors set inside the symbol files are preserved, while currentColor inherits from the <use> element only when the symbol uses fill="currentColor" or an equivalent. Test in your target browsers.',
      },
    ],
  },
  {
    id: 'color-editor',
    title: 'SVG Color Editor',
    summary: 'How palette detection works, what replacement changes, and the Pro HSL and export tools.',
    readMinutes: 4,
    blocks: [
      {
        kind: 'p',
        text: 'The Color Editor scans your SVG for colors in presentation attributes, inline style attributes, gradient stops, and embedded <style> blocks. Each unique color is listed once with a usage count and a swatch.',
      },
      {
        kind: 'h2',
        text: 'Detected properties',
      },
      {
        kind: 'list',
        items: [
          'Attributes: fill, stroke, color, stop-color, flood-color, lighting-color, solid-color, and the color portion of the SVG font shorthand.',
          'CSS declarations inside style attributes and <style> blocks: fill, stroke, background-color, border colors, outline-color, text-decoration-color, text-shadow, box-shadow, caret-color, column-rule-color, accent-color, -webkit-text-fill-color, -webkit-text-stroke-color, and custom properties (--*).',
          'Keyword values such as none, currentColor, transparent, inherit, and url(...) references are left alone.',
        ],
      },
      {
        kind: 'h2',
        text: 'Editing colors',
      },
      {
        kind: 'list',
        items: [
          'Change a color with the swatch picker or by typing a hex value. Alpha is preserved separately for semi-transparent colors.',
          'Replace all replaces every occurrence of one detected color with the chosen replacement and reports how many uses changed.',
          'Undo and Redo step through the edit history. Reset restores the original file.',
          'The preview updates as soon as a valid color is entered.',
          'Palette entries can be copied as hex or normalized rgba strings.',
        ],
      },
      {
        kind: 'h2',
        text: 'Pro features',
      },
      {
        kind: 'p',
        text: 'Pro adds Hue, Saturation, and Lightness sliders for the selected color and palette export: copy the detected palette as CSS custom properties or as JSON, or download the palette as palette.css / palette.json.',
      },
      {
        kind: 'note',
        tone: 'info',
        title: 'Colors are matched by value',
        text: 'Different notations of the same color (#fff, #ffffff, rgb(255 255 255), and white) are normalized and treated as one entry. Replacing the entry updates every matched occurrence.',
      },
    ],
  },
  {
    id: 'converter',
    title: 'SVG Converter',
    summary: 'Scale math, custom dimensions, backgrounds, quality settings, and plan limits.',
    readMinutes: 4,
    blocks: [
      {
        kind: 'p',
        text: 'The Converter rasterizes SVG to PNG, WebP, or JPEG with the HTML Canvas API. It loads the sanitized SVG into an image element at the target pixel size and draws it to an offscreen canvas before encoding the result.',
      },
      {
        kind: 'h2',
        text: 'Size options',
      },
      {
        kind: 'list',
        items: [
          'Scale mode multiplies the SVG’s intrinsic dimensions (width/height, or viewBox when both are missing). Scale factors range from 1× to 2× on Free and up to 4× on Pro.',
          'Custom size mode sets exact pixel width and/or height. Keep “Lock aspect ratio” on to derive the other side automatically, or turn it off to stretch the artwork.',
          'Output is capped by plan: 2048 px per side on Free, 4096 px on Pro, and a hard browser safety limit of 8192 px per side and 16 megapixels.',
        ],
      },
      {
        kind: 'h2',
        text: 'Formats and backgrounds',
      },
      {
        kind: 'table',
        head: ['Format', 'Transparency', 'Availability'],
        rows: [
          ['PNG', 'Supported', 'Free and Pro'],
          ['WebP', 'Supported', 'Pro'],
          ['JPEG', 'Not supported (background is always filled)', 'Pro'],
        ],
      },
      {
        kind: 'p',
        text: 'Backgrounds can be transparent, white (#ffffff), dark (#10131b), or a custom hex color. For JPEG the default white background is applied even if transparency is selected. A quality slider (1–100) controls lossy encoding for WebP and JPEG, and is ignored for PNG.',
      },
      {
        kind: 'note',
        tone: 'warning',
        title: 'If an export fails',
        text: 'Large dimensions or complex SVG filters can exhaust browser canvas limits. If a conversion fails, reduce the scale or choose a smaller custom size, and check the error shown on that file’s row.',
      },
    ],
  },
  {
    id: 'inspector',
    title: 'SVG Inspector',
    summary: 'Source view, structure tree, element inventory, style metrics, accessibility audit, and JSON export.',
    readMinutes: 4,
    blocks: [
      {
        kind: 'p',
        text: 'The Inspector is a read-only analysis tool. It parses your SVG, keeps the original for reference, and builds a report of its dimensions, elements, IDs, classes, styles, and potential issues.',
      },
      {
        kind: 'h2',
        text: 'Report tabs',
      },
      {
        kind: 'list',
        items: [
          'Overview: file size and line count, rendered dimensions, viewBox, intrinsic-size check, element count, nesting depth, and counts for major element types.',
          'Source: syntax-highlighted SVG with line numbers, a copy button, and a download button for the sanitized source.',
          'Structure: an expandable tree of elements with IDs, classes, attributes, and text previews, truncated at 2,500 nodes and 24 levels with a visible notice.',
          'Elements: the full tag inventory and all IDs (with duplicates flagged) and classes with usage counts.',
          'Styles: embedded <style> blocks, inline style attributes, and any external references or unsafe content that was removed before rendering.',
          'Accessibility (Pro): pass / warn / fail checks for accessible name, description, viewBox, intrinsic dimensions, unique IDs, executable content, external references, and inline-usage labeling.',
          'JSON (Pro): a formatted structure report you can copy or download as a .json file.',
        ],
      },
      {
        kind: 'note',
        tone: 'info',
        title: 'Rendered versus original',
        text: 'The sanitized source is what VectorForge uses for previews and exports. If the file contains scripts, event handlers, foreignObject, unsafe links, @import rules, or external url() references, those items are stripped and listed under Styles → Removed content.',
      },
    ],
  },
  {
    id: 'privacy-security',
    title: 'Privacy and security',
    summary: 'The local-only data model, SVG sanitization rules, and what is stored in your browser.',
    readMinutes: 5,
    blocks: [
      {
        kind: 'p',
        text: 'VectorForge is designed as a local-first tool. SVG files and workspace contents are never uploaded, and there is no third-party analytics. Accounts and payments are optional and only exist when the site owner has connected Supabase for this deployment; without that, the build makes no runtime requests at all. When accounts are enabled, the server stores only your email, plan entitlement, and payment request details.',
      },
      {
        kind: 'h2',
        text: 'Sanitization',
      },
      {
        kind: 'p',
        text: 'Before an SVG is previewed, optimized, converted, or inspected, it passes through a sanitizer built on the browser’s XML parser (DOMParser with image/svg+xml). The parser does not execute scripts or fetch external resources. The sanitizer then removes the following:',
      },
      {
        kind: 'list',
        items: [
          'Elements: <script>, <foreignObject>, <iframe>, <object>, <embed>, <audio>, <video>, <canvas>, and any element in a non-SVG namespace.',
          'Attributes: every on* event handler, and attributes whose local name is srcdoc or style values containing script-capable constructs.',
          'Links: href and xlink:href values that point anywhere other than a same-document fragment (#id) or a data:image/ URI. External images, fonts, and stylesheets are removed.',
          'CSS: @import rules and url(...) references that are not fragments or data:image/ URIs are removed from <style> blocks, style attributes, and presentation attributes.',
        ],
      },
      {
        kind: 'h2',
        text: 'Safe rendering',
      },
      {
        kind: 'p',
        text: 'Sanitized SVG is rendered through an <img> element using a blob URL, never injected as innerHTML, so even a sanitizer bypass could not execute scripts in the app’s origin. The app codebase does not use dangerouslySetInnerHTML anywhere. Canvas rasterization uses the same sanitized content.',
      },
      {
        kind: 'h2',
        text: 'What stays on your device',
      },
      {
        kind: 'list',
        items: [
          'Session workspace files: kept in memory only and cleared when the tab is closed or reloaded.',
          'Recent files: stored in localStorage (vf.recent.v1) only when “Save recent files” is enabled.',
          'Preferences: theme, checkerboard, auto-optimize, and save-recent settings in localStorage (vf.settings.v1).',
          'Optional account session: if you sign in, your Supabase session token is kept in localStorage (vf.auth.v1) so you stay signed in. Your plan is always read from the server, never stored locally.',
        ],
      },
      {
        kind: 'note',
        tone: 'warning',
        title: 'No security guarantee for untrusted sources',
        text: 'Sanitization reduces risk when handling files from untrusted sources, but it is not a formal verification. Treat downloads with the same care you would treat any file from the internet, and keep your browser up to date.',
      },
    ],
  },
  {
    id: 'plans',
    title: 'Plans and Pro access',
    summary: 'Free versus Pro limits, how locked Pro controls work, and how accounts and payments activate Pro.',
    readMinutes: 4,
    blocks: [
      {
        kind: 'p',
        text: 'VectorForge has two plan definitions, Free and Pro, kept in a single configuration file (src/config/plans.ts). All six tools work on Free; Pro raises limits and unlocks advanced controls.',
      },
      {
        kind: 'table',
        head: ['Limit or feature', 'Free', 'Pro'],
        rows: [
          ['Files per batch', '3', '25'],
          ['Maximum file size', '2 MB', '10 MB'],
          ['Optimizer', '3 presets', 'Presets + precision, multipass, pretty, 14 plugin toggles'],
          ['Sprite Builder', 'IDs, reorder, preview, usage snippets', 'Adds ID prefix, titles, icon optimization, internal-ID prefixing, minify'],
          ['Color Editor', 'Detect, edit, replace, undo/redo', 'Adds HSL sliders and CSS/JSON palette export'],
          ['Converter', 'PNG, up to 2× and 2048 px', 'PNG, WebP, JPEG, up to 4× and 4096 px'],
          ['Inspector', 'Overview, source, structure, elements, styles', 'Adds accessibility audit and JSON structure report'],
          ['Price', 'Free forever', '$4.99 / 30 days (one-time)'],
          ['Account', 'Not required', 'Required — holds and restores Pro across devices'],
        ],
      },
      {
        kind: 'h2',
        text: 'How Pro access works',
      },
      {
        kind: 'p',
        text: 'Pro is a one-time 30-day purchase with no automatic renewal; buying again adds 30 days to the later of now or your current expiry. In deployments where the owner has connected accounts, sign in from the header or Plan & billing using Google (if enabled) or an email magic link, then pay with Zarinpal (automatic activation) or crypto (USDT on Ethereum, ETH, or BTC; activated after manual on-chain review). Free tools never require signing in.',
      },
      {
        kind: 'p',
        text: 'Pro sections render their real controls behind a blurred, non-interactive layer with a lock overlay: the controls are inert, hidden from assistive technology, and cannot be clicked, focused, or operated with the keyboard. There is no local unlock flag or “Try Pro” bypass. If accounts are not connected in this deployment, Pro cannot be purchased and stays locked on Free.',
      },
      {
        kind: 'note',
        tone: 'info',
        title: 'For developers',
        text: 'Pro gating is implemented through PlanContext (isPro, limits, openUpgrade), the ProGate wrapper, and the PLANS config. isPro is derived from the signed-in user’s server profile (plan = pro and an unexpired plan_expires_at). Only Supabase Edge Functions using the service role can approve payments and extend Pro via SECURITY DEFINER SQL functions; browser clients can only read their own profile and payment requests.',
      },
    ],
  },
  {
    id: 'keyboard-shortcuts',
    title: 'Keyboard shortcuts and accessibility',
    summary: 'Shortcuts in the Preview tool, focus behavior, and accessibility support in the interface.',
    readMinutes: 3,
    blocks: [
      {
        kind: 'h2',
        text: 'Preview tool shortcuts',
      },
      {
        kind: 'table',
        head: ['Shortcut', 'Action'],
        rows: [
          ['+ or =', 'Zoom in (when the stage is focused)'],
          ['− or _', 'Zoom out'],
          ['0', 'Fit artwork to the stage'],
          ['Arrow keys', 'Pan the artwork (when the stage is focused)'],
          ['Ctrl/⌘ + mouse wheel', 'Zoom around the pointer position'],
          ['Escape', 'Close menus and dialogs'],
        ],
      },
      {
        kind: 'h2',
        text: 'Interface accessibility',
      },
      {
        kind: 'list',
        items: [
          'All dialogs trap focus, close on Escape, and restore focus to the trigger when closed.',
          'Tabs, segmented controls, switches, accordions, and menus use appropriate ARIA roles and keyboard navigation.',
          'A skip-to-content link is available on every page, and focus rings use a high-contrast outline.',
          'Animations respect the prefers-reduced-motion setting.',
          'Both dark and light themes are tuned for text contrast; status is never communicated by color alone.',
        ],
      },
    ],
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting',
    summary: 'Common issues with files, previews, downloads, and local storage, and how to resolve them.',
    readMinutes: 4,
    blocks: [
      {
        kind: 'h2',
        text: 'A file was rejected',
      },
      {
        kind: 'list',
        items: [
          '“This is not an SVG file” — the file lacks an .svg extension and an image/svg+xml MIME type. Rename or export it as .svg first.',
          '“This file is empty” — the file has zero bytes or only whitespace.',
          '“larger than the … limit” — the file exceeds the active plan limit (2 MB Free, 10 MB Pro). Optimize it elsewhere or use Pro after upgrading from Plan & billing.',
          '“not well-formed XML” — the SVG has a syntax error such as an unclosed tag. Open it in the Inspector or a text editor to fix the markup.',
          '“Compressed .svgz files are not supported” — decompress the file to .svg before adding it.',
        ],
      },
      {
        kind: 'h2',
        text: 'The preview is blank',
      },
      {
        kind: 'list',
        items: [
          'The SVG may have width="0", height="0", or a viewBox that does not include the artwork. Check the Inspector’s dimensions and elements.',
          'The artwork might rely on external resources that the sanitizer removed. Embed images as data URIs and avoid external fonts or stylesheets.',
          'If custom fonts are referenced by name, the browser substitutes a local font in the image context, which can change text metrics.',
        ],
      },
      {
        kind: 'h2',
        text: 'A download did not start',
      },
      {
        kind: 'list',
        items: [
          'Some browsers block programmatic downloads if multiple are triggered too quickly. Allow downloads for the page or use the ZIP download for batch results.',
          'Check your browser’s download shelf or folder; popup or download blockers may hide the prompt.',
        ],
      },
      {
        kind: 'h2',
        text: 'Recent files did not save',
      },
      {
        kind: 'list',
        items: [
          'Check that “Save recent files” is on in Settings.',
          'Private browsing modes and strict storage settings can block localStorage; the app keeps working with in-memory files for the session.',
          'Only valid files smaller than roughly 320,000 characters are stored, and only the most recent 8 are kept.',
        ],
      },
    ],
  },
];

export const DOC_MAP: Record<string, DocSection> = DOC_SECTIONS.reduce(
  (map, section) => {
    map[section.id] = section;
    return map;
  },
  {} as Record<string, DocSection>,
);
