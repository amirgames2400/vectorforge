import {
  Boxes,
  Eye,
  ImageDown,
  Palette,
  ScanSearch,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export type ToolId = 'optimizer' | 'preview' | 'sprite' | 'colors' | 'converter' | 'inspector';

export interface ToolFeature {
  title: string;
  text: string;
}

export interface ToolStep {
  title: string;
  text: string;
}

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  id: ToolId;
  /** Public landing page slug, e.g. "svg-optimizer". */
  slug: string;
  /** Product name, e.g. "SVG Optimizer". */
  name: string;
  /** Short label used in navigation, e.g. "Optimizer". */
  shortName: string;
  icon: LucideIcon;
  appPath: string;
  publicPath: string;
  /** One-line summary for cards. */
  tagline: string;
  /** Short paragraph for the tool landing hero. */
  description: string;
  /** Landing page metadata title. */
  metaTitle: string;
  metaDescription: string;
  features: ToolFeature[];
  steps: ToolStep[];
  details: string[];
  faq: ToolFaq[];
  proNote: string;
  related: ToolId[];
}

export const TOOLS: ToolDefinition[] = [
  {
    id: 'optimizer',
    slug: 'svg-optimizer',
    name: 'SVG Optimizer',
    shortName: 'Optimizer',
    icon: Sparkles,
    appPath: '/app/optimizer',
    publicPath: '/tools/svg-optimizer',
    tagline: 'Shrink SVG files with SVGO and see exactly what changed.',
    description:
      'Clean up, minify, and compress SVG files in your browser with SVGO. Compare before and after sizes, tune precision and plugins, and export optimized files individually or as a ZIP.',
    metaTitle: 'SVG Optimizer — Compress and Clean SVG Files Online',
    metaDescription:
      'Free online SVG optimizer powered by SVGO. Remove comments and metadata, round numbers, merge paths, compare before/after sizes, and batch download optimized SVGs. Runs entirely in your browser.',
    features: [
      {
        title: 'Three ready-made presets',
        text: 'Start with Safe, Balanced, or Aggressive settings, each explained in plain language so you know what will be removed.',
      },
      {
        title: 'Before-and-after comparison',
        text: 'Every file shows original size, optimized size, and byte savings. Preview the rendered result side by side with the optimized source.',
      },
      {
        title: 'Batch processing and ZIP export',
        text: 'Optimize several files at once, download each result on its own, or bundle everything into a single ZIP archive.',
      },
    ],
    steps: [
      {
        title: 'Add your SVG files',
        text: 'Drop files onto the page, browse your device, or pick SVGs that are already open in your workspace. Free supports up to 3 files per batch.',
      },
      {
        title: 'Choose a preset',
        text: 'Balanced is a good default. Switch on Pro to control float precision, multipass, pretty-printing, and 14 individual SVGO plugins.',
      },
      {
        title: 'Review and download',
        text: 'Check the savings and rendered preview, then copy the result or download one file or a ZIP with every optimized SVG.',
      },
    ],
    details: [
      'Input is sanitized before SVGO runs, so scripts and event handlers can never survive into the optimized output.',
      'The optimizer strips XML comments, editor metadata, redundant attributes, and unnecessary IDs according to the selected preset.',
      'Floating point precision controls how many decimals are kept in path data and coordinates — lower values produce smaller files.',
      'Multipass runs SVGO repeatedly until the output stops shrinking, which usually saves a few extra bytes on complex artwork.',
    ],
    faq: [
      {
        question: 'Is my SVG uploaded to a server?',
        answer:
          'No. Parsing, sanitizing, and optimization using SVGO all happen inside your browser tab. Your files never leave your device.',
      },
      {
        question: 'Which preset should I use?',
        answer:
          'Start with Balanced for everyday icons and illustrations. Safe keeps IDs, groups, and style blocks untouched when you rely on CSS or scripting hooks. Aggressive runs two passes with lower precision for reviewed production assets.',
      },
      {
        question: 'Why did my file get slightly larger?',
        answer:
          'If a file is already hand-minified, SVGO may add attributes such as a namespace or reformat path data. In that case, copy the original or try the Safe preset. The size comparison always tells you the exact difference.',
      },
      {
        question: 'Can I optimize more than three files at once?',
        answer:
          'The Free plan processes batches of up to 3 files. The Pro plan raises the batch limit to 25 files and the file size limit from 2 MB to 10 MB.',
      },
    ],
    proNote: 'Pro adds precision, multipass, pretty output, and per-plugin controls.',
    related: ['inspector', 'preview', 'sprite'],
  },
  {
    id: 'preview',
    slug: 'svg-preview',
    name: 'SVG Preview',
    shortName: 'Preview',
    icon: Eye,
    appPath: '/app/preview',
    publicPath: '/tools/svg-preview',
    tagline: 'Inspect SVG artwork on any background, at any zoom level.',
    description:
      'Preview how SVG files render before you ship them. Zoom, pan, and switch between light, dark, checkerboard, and custom backgrounds to catch stray fills, clipped paths, and contrast problems.',
    metaTitle: 'SVG Preview — View and Test SVG Files on Any Background',
    metaDescription:
      'Preview SVG files in your browser with zoom, pan, fit-to-screen, checkerboard transparency, and light or dark backgrounds. Open multiple files, compare renders, and download the SVG safely.',
    features: [
      {
        title: 'Zoom, pan, and fit',
        text: 'Use the toolbar or Ctrl/⌘ + scroll to zoom, drag to pan, and press 0 to fit the artwork back into view.',
      },
      {
        title: 'Background checker',
        text: 'Test artwork over light, dark, checkerboard, or custom colors to verify transparency and contrast.',
      },
      {
        title: 'Safe rendering',
        text: 'Every file is sanitized and rendered through an isolated image element, so embedded scripts never run in the app.',
      },
    ],
    steps: [
      {
        title: 'Open one or more SVGs',
        text: 'Load files from your device, workspace, or recent files. Switch between them in the file list.',
      },
      {
        title: 'Check it in context',
        text: 'Toggle backgrounds, fit the artwork, and zoom in to inspect gradients, strokes, and small details.',
      },
      {
        title: 'Download or move on',
        text: 'Download the sanitized SVG or open the same file directly in the Optimizer, Color Editor, or Inspector.',
      },
    ],
    details: [
      'The preview pane reports the rendered size and viewBox so you can spot missing dimensions quickly.',
      'Pan with drag (or arrow keys when the stage is focused) and zoom with the toolbar, keyboard shortcuts, or Ctrl/⌘ + scroll.',
      'The checkerboard toggle can be turned off in Settings if you prefer a flat backdrop.',
      'Custom backgrounds accept any valid CSS hex color and apply instantly.',
    ],
    faq: [
      {
        question: 'Does the preview run JavaScript inside my SVG?',
        answer:
          'No. Scripts, event handlers, foreignObject, and unsafe links are removed by the sanitizer, and the result is displayed as an image rather than injected into the page.',
      },
      {
        question: 'Why do some external images not appear?',
        answer:
          'External images, fonts, and stylesheets are removed for safety and privacy. Embed them as data URIs if the artwork must be self-contained.',
      },
      {
        question: 'Can I compare two SVGs side by side?',
        answer:
          'Use the file list to switch between open files. You can also open a second browser tab or window to place two previews side by side.',
      },
    ],
    proNote: 'SVG Preview is fully available on the Free plan.',
    related: ['optimizer', 'inspector', 'colors'],
  },
  {
    id: 'sprite',
    slug: 'svg-sprite-builder',
    name: 'SVG Sprite Builder',
    shortName: 'Sprite Builder',
    icon: Boxes,
    appPath: '/app/sprite',
    publicPath: '/tools/svg-sprite-builder',
    tagline: 'Turn a folder of icons into one clean SVG symbol sprite.',
    description:
      'Combine individual SVG icons into a single sprite sheet made of <symbol> elements. Rename IDs, catch duplicates, reorder icons, preview the sheet, and copy ready-to-use HTML, React, or CSS snippets.',
    metaTitle: 'SVG Sprite Builder — Create SVG Symbol Sprites Online',
    metaDescription:
      'Build an SVG sprite from multiple SVG icons in your browser. Edit symbol IDs, detect duplicates, reorder icons, preview the sprite sheet, and copy HTML, React, or CSS usage examples.',
    features: [
      {
        title: 'Editable symbol IDs',
        text: 'Each icon gets a readable ID derived from its filename. Edit IDs inline, with instant checks for duplicates and invalid characters.',
      },
      {
        title: 'Order and preview',
        text: 'Drag icons or use the move buttons to change the order, then review the combined sprite sheet before you export.',
      },
      {
        title: 'Copy-ready usage examples',
        text: 'Copy an HTML <use> snippet, a small React component, or CSS helper styles that match the IDs in your sprite.',
      },
    ],
    steps: [
      {
        title: 'Add icons',
        text: 'Load two or more SVG icons. Their filenames seed the symbol IDs — home.svg becomes #home.',
      },
      {
        title: 'Tidy the IDs and order',
        text: 'Edit IDs, resolve duplicates, and drag to reorder. Check the warnings panel for missing viewBoxes or collisions.',
      },
      {
        title: 'Build and export',
        text: 'Preview the generated sprite, copy a usage example, and download sprite.svg to add to your project.',
      },
    ],
    details: [
      'A symbol inherits the icon’s viewBox, root attributes, and children while excluding duplicate namespace declarations.',
      'Pro options add an ID prefix, accessible <title> elements, SVGO icon optimization, internal ID prefixing, and whitespace removal.',
      'If two icons share the same filename, the second automatically receives a numeric suffix such as -2.',
      'Internal IDs used by gradients and clip paths are listed in the duplicate warnings so you can spot cross-icon conflicts.',
    ],
    faq: [
      {
        question: 'What is an SVG sprite?',
        answer:
          'A sprite is a single SVG file containing many <symbol> definitions. Pages reference each icon with <use href="sprite.svg#icon-id">, which reduces repeated markup and HTTP requests.',
      },
      {
        question: 'Why does my icon look wrong inside the sprite?',
        answer:
          'Check that the icon has a viewBox. Without one, the builder falls back to the icon’s width and height, or to a 300 × 150 default that may crop artwork. The warnings panel flags these files.',
      },
      {
        question: 'What do the internal ID options do?',
        answer:
          'Icons that use gradients, masks, or clip paths often define IDs like "a" or "gradient-1". Two icons with the same internal ID conflict in one document, so the Pro internal-ID prefix renames them per symbol.',
      },
    ],
    proNote: 'Pro adds ID prefixes, accessible titles, icon optimization, internal-ID prefixing, and minified output.',
    related: ['optimizer', 'preview', 'inspector'],
  },
  {
    id: 'colors',
    slug: 'svg-color-editor',
    name: 'SVG Color Editor',
    shortName: 'Color Editor',
    icon: Palette,
    appPath: '/app/colors',
    publicPath: '/tools/svg-color-editor',
    tagline: 'Find every color in an SVG and replace it in seconds.',
    description:
      'Detect the full color palette used by an SVG — in attributes, inline styles, and embedded CSS — then replace colors with a click. Preview changes live, undo mistakes, and download the updated file.',
    metaTitle: 'SVG Color Editor — Replace SVG Colors Online',
    metaDescription:
      'Detect and edit colors in SVG files. Change fills, strokes, gradient stops, and CSS colors, replace a color everywhere at once, preview live, undo changes, and download the edited SVG. Runs locally in your browser.',
    features: [
      {
        title: 'Automatic palette detection',
        text: 'Colors are collected from fill and stroke attributes, inline styles, gradient stops, and <style> blocks, with usage counts.',
      },
      {
        title: 'Replace everywhere',
        text: 'Pick a color, choose a new one, and replace every matching use at once. The live preview updates immediately.',
      },
      {
        title: 'Undo, redo, and reset',
        text: 'Every replacement is tracked in history. Step back and forward or reset to the original file without reloading it.',
      },
    ],
    steps: [
      {
        title: 'Open an SVG',
        text: 'Load a file from your device, workspace, or recent files. The palette appears automatically.',
      },
      {
        title: 'Edit a color',
        text: 'Change the hex value, pick from the color picker, or replace all uses of a color with one click.',
      },
      {
        title: 'Download the result',
        text: 'Review the live preview, then copy or download the updated SVG with the same filename.',
      },
    ],
    details: [
      'Colors are normalized so #fff, #ffffff, and rgb(255 255 255) are recognized as the same value.',
      'Named CSS colors such as "tomato" and "rebeccapurple" are detected and converted to their hex equivalents on replacement.',
      'Semi-transparent colors keep their alpha channel when you edit the hex value.',
      'Pro adds HSL sliders for quick palette shifts and one-click export of the detected palette as CSS variables or JSON.',
    ],
    faq: [
      {
        question: 'Which parts of my SVG get scanned?',
        answer:
          'Presentation attributes like fill and stroke, inline style declarations, gradient stop colors, flood colors, and rules inside embedded <style> blocks.',
      },
      {
        question: 'Will editing a color change my file structure?',
        answer:
          'Only the color values are replaced. Elements, IDs, and comments stay intact, although whitespace and attribute quoting may be normalized by the browser’s XML serializer.',
      },
      {
        question: 'What does replacing a color do?',
        answer:
          'It substitutes every occurrence of the selected color in the file with the replacement. Use undo if you want to revert.',
      },
    ],
    proNote: 'Pro adds HSL controls and palette export as CSS variables or JSON.',
    related: ['preview', 'optimizer', 'converter'],
  },
  {
    id: 'converter',
    slug: 'svg-converter',
    name: 'SVG Converter',
    shortName: 'Converter',
    icon: ImageDown,
    appPath: '/app/converter',
    publicPath: '/tools/svg-converter',
    tagline: 'Export crisp PNGs from SVG at exact pixel dimensions.',
    description:
      'Convert SVG files to high-resolution raster images using the HTML Canvas API. Choose a scale or exact output size, pick a background, and download individual images or a ZIP. Pro adds WebP and JPEG export.',
    metaTitle: 'SVG to PNG Converter — Export SVG to WebP and JPEG',
    metaDescription:
      'Convert SVG to PNG, WebP, or JPEG in your browser. Choose scale or custom dimensions, set a background, batch convert multiple files, and download individually or as a ZIP. No uploads required.',
    features: [
      {
        title: 'Exact dimensions and scale',
        text: 'Export at 1×, 2×, or 3× on Free, up to 4× on Pro, or enter a custom width and height with an optional aspect-ratio lock.',
      },
      {
        title: 'Backgrounds and transparency',
        text: 'Keep transparency for PNG and WebP, or add white, dark, or custom backgrounds for JPEG and consistent previews.',
      },
      {
        title: 'Batch conversion and ZIP',
        text: 'Convert several SVGs in one pass, see the output dimensions and file sizes, then download them all as a ZIP.',
      },
    ],
    steps: [
      {
        title: 'Add SVGs',
        text: 'Load one or more SVG files from your device, workspace, or recent files.',
      },
      {
        title: 'Choose format and size',
        text: 'Pick a scale or custom size and a background color. Free exports PNG up to 2048 px; Pro unlocks WebP, JPEG, and up to 4096 px.',
      },
      {
        title: 'Convert and download',
        text: 'Run the conversion, compare results, and download each image or a ZIP with every export.',
      },
    ],
    details: [
      'Rasterization draws the sanitized SVG onto a canvas at the target size, so the output is rendered by your browser’s own SVG engine.',
      'Very large outputs are capped at 8192 px per side and 16 megapixels to keep the browser responsive.',
      'Custom size mode lets you set width and height independently when aspect ratio is unlocked, which can stretch artwork intentionally.',
      'JPEG output has no transparency, so the selected background is always filled.',
    ],
    faq: [
      {
        question: 'What export formats are available?',
        answer:
          'The Free plan exports PNG. The Pro plan adds WebP and JPEG, plus larger output dimensions and scale factors up to 4×.',
      },
      {
        question: 'Why is my PNG blurry?',
        answer:
          'The artwork has a small intrinsic size. Increase the scale factor or enter a larger custom width to render more pixels before export.',
      },
      {
        question: 'Does converting happen on a server?',
        answer:
          'No. The conversion uses the HTML Canvas API inside your browser, so files stay on your device and conversion works offline.',
      },
    ],
    proNote: 'Pro unlocks WebP and JPEG, scales up to 4×, and outputs up to 4096 px.',
    related: ['preview', 'optimizer', 'colors'],
  },
  {
    id: 'inspector',
    slug: 'svg-inspector',
    name: 'SVG Inspector',
    shortName: 'Inspector',
    icon: ScanSearch,
    appPath: '/app/inspector',
    publicPath: '/tools/svg-inspector',
    tagline: 'Understand any SVG’s structure, metadata, and accessibility.',
    description:
      'Look inside an SVG file with a syntax-highlighted source view, a navigable structure tree, element counts, IDs and classes, style inventory, and an accessibility audit. Export a JSON structure report on Pro.',
    metaTitle: 'SVG Inspector — View SVG Structure, Metadata and Accessibility',
    metaDescription:
      'Inspect SVG files in your browser. View syntax-highlighted source, dimensions, viewBox, element counts, IDs, classes, styles, and a structure tree, plus an accessibility audit and JSON export on Pro.',
    features: [
      {
        title: 'Source and structure tree',
        text: 'Read highlighted SVG source next to an expandable tree of elements with IDs, classes, and attributes.',
      },
      {
        title: 'Element and style inventory',
        text: 'Count paths, shapes, groups, gradients, text, and more. See IDs, duplicate IDs, classes, embedded style blocks, and inline style attributes.',
      },
      {
        title: 'Accessibility audit',
        text: 'Pro checks for titles, descriptions, viewBox, intrinsic dimensions, duplicate IDs, external references, and unsafe content.',
      },
    ],
    steps: [
      {
        title: 'Open an SVG',
        text: 'Load a file from your device, workspace, or recent files to see its full breakdown.',
      },
      {
        title: 'Explore the tabs',
        text: 'Switch between Source, Structure, Elements, Styles, and (on Pro) the accessibility audit and JSON report.',
      },
      {
        title: 'Copy or export findings',
        text: 'Copy the source or download it, and on Pro export a structured JSON report of the file.',
      },
    ],
    details: [
      'Rendered dimensions, viewBox, and intrinsic-size detection help diagnose scaling and layout-shift problems.',
      'The structure tree is capped at 2,500 nodes and 24 levels deep to keep very large files responsive, and flags when truncated.',
      'External references and stripped unsafe content are listed so you know what was removed before rendering.',
      'The JSON report includes counts, IDs, classes, style totals, external references, and the structure tree.',
    ],
    faq: [
      {
        question: 'What is the accessibility audit?',
        answer:
          'A Pro checklist that reviews the accessible name, description, viewBox, intrinsic dimensions, duplicate IDs, executable content, external references, and inline-usage ARIA hints.',
      },
      {
        question: 'Why was something removed from my SVG?',
        answer:
          'For safety, VectorForge strips scripts, event handlers, foreignObject, external or unsafe links, @import rules, and non-SVG namespaces from rendered previews. The inspector lists exactly what was stripped.',
      },
      {
        question: 'Can I edit the source here?',
        answer:
          'The Inspector is read-only. Use the Optimizer to rewrite files or the Color Editor to change colors.',
      },
    ],
    proNote: 'Pro adds the accessibility audit and JSON structure export.',
    related: ['optimizer', 'preview', 'sprite'],
  },
];

export const TOOL_MAP: Record<ToolId, ToolDefinition> = TOOLS.reduce(
  (map, tool) => {
    map[tool.id] = tool;
    return map;
  },
  {} as Record<ToolId, ToolDefinition>,
);

export function getTool(id: ToolId): ToolDefinition {
  return TOOL_MAP[id];
}

export function getToolBySlug(slug: string | undefined): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}

/** Common questions for the home page, pricing page, and docs. */
export const GENERAL_FAQ = [
  {
    question: 'Do my files get uploaded anywhere?',
    answer:
      'No. Every tool runs entirely in your browser using JavaScript, the File API, HTML Canvas, and SVGO compiled for the browser. SVG files are never sent to a server, and there is no analytics or tracking script. If optional accounts are enabled, signing in stores only your email and Pro entitlement.',
  },
  {
    question: 'What is included in the Free plan?',
    answer:
      'All six tools work on Free: optimize, preview, build sprites, edit colors, convert to PNG, and inspect SVG files. Free includes batches of up to 3 files, files up to 2 MB, PNG exports up to 2× and 2048 px, and palette detection with undo/redo.',
  },
  {
    question: 'How does the Pro plan work?',
    answer:
      'All six tools work on Free with no account. Pro ($4.99 for 30 days, one-time, no auto-renewal) unlocks advanced controls and larger limits. Where accounts are enabled, sign in with Google or an email magic link and pay via Zarinpal (automatic) or crypto (manual review). Pro is activated only after server-side verification; there is no local unlock. Where accounts are not connected, Pro stays locked on Free.',
  },
  {
    question: 'Can VectorForge work offline?',
    answer:
      'Once the app has loaded, every tool runs locally. If you serve the production build from a local server or install it as a PWA-style shortcut later, you can keep working without an internet connection. The hosted-domain features like fonts are bundled with the app.',
  },
  {
    question: 'Which browsers are supported?',
    answer:
      'VectorForge targets current versions of Chrome, Edge, Firefox, and Safari. It relies on standard SVG, File, and Canvas APIs plus ES2020 JavaScript.',
  },
  {
    question: 'Is my SVG safe to preview if it contains scripts?',
    answer:
      'VectorForge sanitizes every SVG before displaying it and renders it through an image element rather than inline HTML. Scripts, event handlers, foreignObject, and unsafe URLs are removed before anything is shown, and the original file is never executed.',
  },
];
