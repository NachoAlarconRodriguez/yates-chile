import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const BASE_HTML_PATH = path.join(DIST_DIR, 'index.html');

const SITE_URL = 'https://yateschile.com';

const BROCHURE_OG_ENTRIES = [
  {
    slug: 'ruta-de-los-glaciares',
    title: 'Ruta de los Glaciares — Expedición Canal Beagle · 5 Días | Yates Chile',
    description:
      'Cinco días de navegación privada entre glaciares milenarios, fiordos australes y vida marina a bordo del Yate Terranova (Hatteras 65 LRC) desde Puerto Williams.',
    ogImage: `${SITE_URL}/brochures/ruta-de-los-glaciares/og-cover-v2.jpg`,
    ogImageWidth: '1200',
    ogImageHeight: '630',
    ogImageAlt: 'Ruta de los Glaciares — Expedición privada en el Canal Beagle a bordo del Yate Terranova',
  },
];

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceMeta(html, pattern, replacement) {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function main() {
  if (!fs.existsSync(BASE_HTML_PATH)) {
    console.error(`[generate-brochure-og] Base dist/index.html not found at ${BASE_HTML_PATH}`);
    process.exit(1);
  }

  const baseHtml = fs.readFileSync(BASE_HTML_PATH, 'utf8');

  for (const entry of BROCHURE_OG_ENTRIES) {
    const canonicalUrl = `${SITE_URL}/brochure/${entry.slug}`;
    let html = baseHtml;

    html = replaceMeta(
      html,
      /<title>[\s\S]*?<\/title>/i,
      `<title>${escapeAttr(entry.title)}</title>`
    );
    html = replaceMeta(
      html,
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeAttr(entry.description)}" />`
    );
    html = replaceMeta(
      html,
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`
    );

    // Open Graph (WhatsApp, LinkedIn, Facebook, iMessage, Instagram DM)
    html = replaceMeta(
      html,
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeAttr(entry.title)}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeAttr(entry.description)}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeAttr(entry.ogImage)}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:width" content="${escapeAttr(entry.ogImageWidth)}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:height" content="${escapeAttr(entry.ogImageHeight)}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image:alt" content="${escapeAttr(entry.ogImageAlt)}" />`
    );

    // Twitter Cards
    html = replaceMeta(
      html,
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeAttr(entry.title)}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeAttr(entry.description)}" />`
    );
    html = replaceMeta(
      html,
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeAttr(entry.ogImage)}" />`
    );

    const outDir = path.join(DIST_DIR, 'brochure', entry.slug);
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, 'index.html');
    fs.writeFileSync(outFile, html, 'utf8');
    console.log(`[generate-brochure-og] Generated static OG HTML: ${path.relative(ROOT_DIR, outFile)}`);
  }
}

main();
