type CodePointRange = [number, number];

/** Base64 data URLs, keyed by font file URL. */
const dataUrlCache = new Map<string, string>();

const URL_RE = /url\(\s*([^)]+?)\s*\)/g;
const UNICODE_TOKEN_RE = /^U\+([0-9A-Fa-f?]+)(?:-([0-9A-Fa-f]+))?$/;

/** Trims a CSS token and removes surrounding quotes. */
function unquote(value: string): string {
  return value.trim().replace(/^['"]|['"]$/g, '').trim();
}

/** Collects every code point used by the node, plus printable ASCII. */
function collectCodePoints(node: HTMLElement): Set<number> {
  const points = new Set<number>();
  for (let cp = 0x20; cp <= 0x7e; cp++) points.add(cp);

  const add = (text: string): void => {
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      if (cp !== undefined) points.add(cp);
    }
  };

  add(node.innerText ?? '');
  node.querySelectorAll('input,textarea').forEach((el) => {
    add((el as HTMLInputElement | HTMLTextAreaElement).value ?? '');
  });
  return points;
}

/** Collects the normalized font-family names computed inside the node. */
function collectFamilies(node: HTMLElement): Set<string> {
  const families = new Set<string>();
  const elements: Element[] = [node, ...Array.from(node.querySelectorAll('*'))];
  for (const el of elements) {
    for (const part of getComputedStyle(el).fontFamily.split(',')) {
      const name = unquote(part).toLowerCase();
      if (name) families.add(name);
    }
  }
  return families;
}

/** Parses a `unicode-range` value, expanding `?` wildcards. */
function parseUnicodeRange(value: string): CodePointRange[] {
  const ranges: CodePointRange[] = [];
  for (const raw of value.split(',')) {
    const match = UNICODE_TOKEN_RE.exec(raw.trim());
    if (!match) continue;
    const low = parseInt(match[1].replace(/\?/g, '0'), 16);
    const high =
      match[2] !== undefined
        ? parseInt(match[2], 16)
        : parseInt(match[1].replace(/\?/g, 'F'), 16);
    ranges.push([low, high]);
  }
  return ranges;
}

/** True when at least one used code point falls inside the ranges. */
function isRangeUsed(ranges: CodePointRange[], points: Set<number>): boolean {
  for (const cp of points) {
    for (const [low, high] of ranges) {
      if (cp >= low && cp <= high) return true;
    }
  }
  return false;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Collects @font-face rules from same-origin stylesheets (the bundled fonts),
 * with every url() resolved to an absolute URL.
 */
function collectFontFaceBlocks(): string[] {
  const blocks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // cross-origin sheet
    }
    const base = sheet.href ?? document.baseURI;
    for (const rule of Array.from(rules)) {
      if (rule.type !== CSSRule.FONT_FACE_RULE) continue;
      blocks.push(
        rule.cssText.replace(URL_RE, (_m, raw: string) => `url("${new URL(unquote(raw), base).href}")`),
      );
    }
  }
  return blocks;
}

async function fetchFontDataUrl(url: string): Promise<string> {
  const cached = dataUrlCache.get(url);
  if (cached !== undefined) return cached;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Font fetch failed: ${response.status}`);
  const dataUrl = await blobToDataUrl(await response.blob());
  dataUrlCache.set(url, dataUrl);
  return dataUrl;
}

/** Inlines every http(s) font URL of a block; returns null if any fetch fails. */
async function embedBlock(block: string): Promise<string | null> {
  const urls = Array.from(
    new Set(
      Array.from(block.matchAll(URL_RE))
        .map((match) => unquote(match[1]))
        .filter((url) => /^https?:\/\//.test(url)),
    ),
  );
  if (urls.length === 0) return block;

  try {
    const dataUrls = await Promise.all(urls.map(fetchFontDataUrl));
    const replacements = new Map<string, string>(urls.map((url, i) => [url, dataUrls[i]]));
    return block.replace(URL_RE, (match, rawUrl: string) => {
      const dataUrl = replacements.get(unquote(rawUrl));
      return dataUrl !== undefined ? `url("${dataUrl}")` : match;
    });
  } catch {
    return null;
  }
}

/** Returns @font-face CSS with only the needed subsets inlined as base64 data URLs. */
export async function buildFontEmbedCSS(node: HTMLElement): Promise<string> {
  const points = collectCodePoints(node);
  const families = collectFamilies(node);

  const blocks: string[] = [];
  for (const block of collectFontFaceBlocks()) {
    const familyMatch = /font-family\s*:\s*([^;]+);/.exec(block);
    if (familyMatch && !families.has(unquote(familyMatch[1]).toLowerCase())) continue;

    const rangeMatch = /unicode-range\s*:\s*([^;]+);/.exec(block);
    if (rangeMatch) {
      const ranges = parseUnicodeRange(rangeMatch[1]);
      if (ranges.length > 0 && !isRangeUsed(ranges, points)) continue;
    }

    blocks.push(block);
  }

  const embedded = await Promise.all(blocks.map(embedBlock));
  return embedded.filter((block): block is string => block !== null).join('\n');
}
