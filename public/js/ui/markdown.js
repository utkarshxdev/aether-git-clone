function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(rawUrl) {
  const decoded = rawUrl
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();

  if (!decoded) return '#';

  // Allow relative paths, fragment links, and safe schemes only.
  const lower = decoded.replace(/[\s\u0000-\u001f]+/g, '').toLowerCase();
  if (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('/') ||
    lower.startsWith('./') ||
    lower.startsWith('../') ||
    lower.startsWith('#')
  ) {
    return escapeHtml(decoded);
  }

  // Allow scheme-less relative URLs (no colon before first slash/query/hash).
  const firstColon = lower.indexOf(':');
  const firstSep = lower.search(/[/?#]/);
  if (firstColon === -1 || (firstSep !== -1 && firstColon > firstSep)) {
    return escapeHtml(decoded);
  }

  return '#';
}

function applyEmphasis(escapedText) {
  return escapedText
    .replace(/\*\*\*([^*\n]+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/___([^_\n]+?)___/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+?)__/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>')
    .replace(/(^|[^\w])_([^_\n]+?)_(?=[^\w]|$)/g, '$1<em>$2</em>');
}

function formatInline(rawText) {
  const tokens = [];
  const putToken = (html) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\u0000T${idx}\u0000`;
  };

  // 1. Extract inline code before escaping/formatting so inner syntax is preserved.
  const withCodeTokens = rawText.replace(/`([^`\n]+)`/g, (_, code) =>
    putToken(`<code>${escapeHtml(code)}</code>`)
  );

  // 2. Escape remaining HTML safely.
  let escaped = escapeHtml(withCodeTokens);

  // 3. Extract markdown links before emphasis so underscores in URLs stay intact.
  escaped = escaped.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const safeHref = sanitizeUrl(url);
    const isExternal = /^https?:\/\//i.test(safeHref);
    const attrs = isExternal
      ? `href="${safeHref}" target="_blank" rel="noopener noreferrer"`
      : `href="${safeHref}"`;
    return putToken(`<a ${attrs}>${applyEmphasis(label)}</a>`);
  });

  // 4. Apply bold and italic formatting.
  let formatted = applyEmphasis(escaped);

  // 5. Restore tokens (supports inline code inside link labels).
  let pass = 0;
  while (formatted.includes('\u0000T') && pass < 4) {
    formatted = formatted.replace(/\u0000T(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] ?? '');
    pass += 1;
  }

  return formatted;
}

function isBlockStarter(line) {
  return (
    /^\s*```/.test(line) ||
    /^\s*(#{1,6})\s+/.test(line) ||
    /^\s*(?:-\s*){3,}$|^\s*(?:\*\s*){3,}$|^\s*(?:_\s*){3,}$/.test(line) ||
    /^\s*>/.test(line) ||
    /^\s*[-*+]\s+/.test(line)
  );
}

function renderBlocks(lines) {
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip blank lines.
    if (/^\s*$/.test(line)) {
      i += 1;
      continue;
    }

    // Fenced code blocks (```lang ... ```).
    const fenceMatch = line.match(/^\s*```([a-zA-Z0-9_+-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1];
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && /^\s*```\s*$/.test(lines[i])) {
        i += 1;
      }
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      out.push(`<pre><code${cls}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // Horizontal rules (---, ***, ___).
    if (/^\s*(?:-\s*){3,}$|^\s*(?:\*\s*){3,}$|^\s*(?:_\s*){3,}$/.test(line)) {
      out.push('<hr>');
      i += 1;
      continue;
    }

    // Headings (#..######).
    const headingMatch = line.match(/^\s*(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${formatInline(headingMatch[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquotes (> ...).
    if (/^\s*>/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote>${renderBlocks(quoteLines)}</blockquote>`);
      continue;
    }

    // Unordered lists (-, *, +).
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length) {
        const itemMatch = lines[i].match(/^\s*[-*+]\s+(.+)$/);
        if (!itemMatch) break;
        items.push(`<li>${formatInline(itemMatch[1])}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Paragraphs.
    const paraLines = [];
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !isBlockStarter(lines[i])) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      out.push(`<p>${formatInline(paraLines.join(' '))}</p>`);
    } else {
      i += 1;
    }
  }

  return out.join('\n');
}

export function renderMarkdown(md = '') {
  if (md == null) {
    return '<div class="md-body"></div>';
  }
  const normalized = String(md).replace(/\u0000/g, '').replace(/\r\n?/g, '\n');
  if (!normalized.trim()) {
    return '<div class="md-body"></div>';
  }
  const html = renderBlocks(normalized.split('\n'));
  return `<div class="md-body">${html}</div>`;
}
