/**
 * Syntax highlighter for code viewer and diff viewer.
 * Escapes HTML and wraps tokens in .tok-kw, .tok-str, .tok-com, .tok-num, and .tok-fn spans.
 */

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function kwPattern(words) {
  return `\\b(?:${words.join('|')})\\b`;
}

function detectLanguage(filename) {
  const base = String(filename || '').trim().split(/[\\/]/).pop().toLowerCase();
  if (!base) return 'js';

  if (base === 'makefile' || base === 'gnumakefile' || base.endsWith('.mk') || base.endsWith('.mak')) {
    return 'makefile';
  }

  const directMap = {
    js: 'js',
    javascript: 'js',
    ts: 'ts',
    typescript: 'ts',
    py: 'py',
    python: 'py',
    c: 'c',
    cpp: 'c',
    verilog: 'verilog',
    systemverilog: 'verilog',
    aether: 'aether',
    html: 'html',
    xml: 'html',
    svg: 'html',
    css: 'css',
    json: 'json',
    make: 'makefile',
  };
  if (directMap[base]) return directMap[base];

  const dot = base.lastIndexOf('.');
  const ext = dot >= 0 ? base.slice(dot + 1) : '';
  const extMap = {
    js: 'js',
    mjs: 'js',
    cjs: 'js',
    jsx: 'js',
    ts: 'ts',
    mts: 'ts',
    cts: 'ts',
    tsx: 'ts',
    py: 'py',
    pyw: 'py',
    pyi: 'py',
    c: 'c',
    h: 'c',
    cpp: 'c',
    cc: 'c',
    cxx: 'c',
    hpp: 'c',
    hh: 'c',
    hxx: 'c',
    v: 'verilog',
    vh: 'verilog',
    sv: 'verilog',
    svh: 'verilog',
    aeth: 'aether',
    aether: 'aether',
    html: 'html',
    htm: 'html',
    xhtml: 'html',
    xml: 'html',
    svg: 'html',
    css: 'css',
    scss: 'css',
    less: 'css',
    json: 'json',
    jsonc: 'json',
    json5: 'json',
  };

  return extMap[ext] || null;
}

function runRules(src, rules, flags = 'g') {
  const combined = new RegExp(rules.map((r) => `(${r.pattern})`).join('|'), flags);
  let out = '';
  let lastIndex = 0;
  let match;

  while ((match = combined.exec(src)) !== null) {
    if (match[0].length === 0) {
      combined.lastIndex += 1;
      continue;
    }
    if (match.index > lastIndex) {
      out += escapeHtml(src.slice(lastIndex, match.index));
    }
    for (let i = 0; i < rules.length; i++) {
      if (match[i + 1] !== undefined) {
        const rule = rules[i];
        if (rule.render) {
          out += rule.render(match[0]);
        } else if (rule.token) {
          out += `<span class="${rule.token}">${escapeHtml(match[0])}</span>`;
        } else {
          out += escapeHtml(match[0]);
        }
        break;
      }
    }
    lastIndex = combined.lastIndex;
  }

  if (lastIndex < src.length) {
    out += escapeHtml(src.slice(lastIndex));
  }
  return out;
}

const JS_KEYWORDS = [
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'debugger', 'default', 'delete', 'do', 'else', 'export', 'extends', 'false',
  'finally', 'for', 'from', 'function', 'if', 'import', 'in', 'instanceof',
  'let', 'new', 'null', 'of', 'return', 'static', 'super', 'switch', 'this',
  'throw', 'true', 'try', 'typeof', 'undefined', 'var', 'void', 'while',
  'with', 'yield',
];

const TS_KEYWORDS = [
  ...JS_KEYWORDS,
  'abstract', 'any', 'as', 'asserts', 'bigint', 'boolean', 'declare', 'enum',
  'implements', 'infer', 'interface', 'is', 'keyof', 'module', 'namespace',
  'never', 'number', 'object', 'override', 'package', 'private', 'protected',
  'public', 'readonly', 'satisfies', 'string', 'symbol', 'type', 'unique',
  'unknown',
];

const PY_KEYWORDS = [
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
  'case', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except',
  'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda',
  'match', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'self', 'cls',
  'try', 'while', 'with', 'yield',
];

const C_KEYWORDS = [
  'auto', 'bool', 'break', 'case', 'catch', 'char', 'class', 'const',
  'constexpr', 'continue', 'default', 'delete', 'do', 'double', 'else', 'enum',
  'extern', 'false', 'final', 'float', 'for', 'goto', 'if', 'inline', 'int',
  'int8_t', 'int16_t', 'int32_t', 'int64_t', 'long', 'namespace', 'new',
  'noexcept', 'nullptr', 'NULL', 'override', 'private', 'protected', 'public',
  'register', 'restrict', 'return', 'short', 'signed', 'size_t', 'sizeof',
  'ssize_t', 'static', 'struct', 'switch', 'template', 'this', 'throw', 'true',
  'try', 'typedef', 'typename', 'uint8_t', 'uint16_t', 'uint32_t', 'uint64_t',
  'union', 'unsigned', 'using', 'virtual', 'void', 'volatile', 'while',
  '_Bool', '_Complex', '_Imaginary',
];

const VERILOG_KEYWORDS = [
  'always', 'always_comb', 'always_ff', 'always_latch', 'and', 'assign',
  'assume', 'assert', 'begin', 'bit', 'byte', 'case', 'casex', 'casez',
  'clocking', 'cover', 'deassign', 'default', 'else', 'end', 'endcase',
  'endclocking', 'endfunction', 'endgenerate', 'endinterface', 'endmodule',
  'endpackage', 'endproperty', 'endtask', 'enum', 'export', 'for', 'force',
  'forever', 'function', 'generate', 'genvar', 'if', 'import', 'initial',
  'inout', 'input', 'int', 'integer', 'interface', 'localparam', 'logic',
  'modport', 'module', 'nand', 'negedge', 'nor', 'not', 'or', 'output',
  'package', 'parameter', 'posedge', 'property', 'real', 'reg', 'release',
  'repeat', 'return', 'signed', 'struct', 'task', 'time', 'typedef', 'union',
  'unsigned', 'void', 'while', 'wire', 'xnor', 'xor',
];

const AETHER_KEYWORDS = [
  'actor', 'as', 'async', 'await', 'break', 'case', 'catch', 'const',
  'continue', 'def', 'edge', 'elif', 'else', 'emit', 'enum', 'export',
  'false', 'fn', 'for', 'from', 'func', 'graph', 'if', 'impl', 'import', 'in',
  'interface', 'kernel', 'layer', 'let', 'loop', 'match', 'mod', 'module',
  'mut', 'nil', 'node', 'none', 'null', 'on', 'priv', 'pub', 'recv', 'return',
  'self', 'Self', 'send', 'spawn', 'state', 'struct', 'switch', 'tensor',
  'throw', 'trait', 'true', 'try', 'type', 'use', 'var', 'where', 'while',
  'with', 'yield',
];

const HTML_ATTR_RULES = [
  { pattern: '"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'', token: 'tok-str' },
  { pattern: '[A-Za-z_:][\\w:.-]*(?=[ \\t]*=)', token: 'tok-fn' },
  { pattern: '\\b\\d+(?:\\.\\d+)?\\b', token: 'tok-num' },
];

function renderHtmlTag(tag) {
  const parts = tag.match(/^(<\/?)([A-Za-z][\w:-]*)([\s\S]*?)(\/?>)$/);
  if (!parts) return escapeHtml(tag);
  const [, open, name, attrs, close] = parts;
  return (
    escapeHtml(open) +
    `<span class="tok-kw">${escapeHtml(name)}</span>` +
    runRules(attrs, HTML_ATTR_RULES) +
    escapeHtml(close)
  );
}

const LANGUAGE_SPECS = {
  js: {
    flags: 'g',
    rules: [
      { pattern: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', token: 'tok-com' },
      { pattern: '`(?:\\\\.|[^`\\\\])*`|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'', token: 'tok-str' },
      { pattern: kwPattern(JS_KEYWORDS), token: 'tok-kw' },
      { pattern: '\\b0[xXoObB][0-9a-fA-F_]+n?\\b|\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?n?\\b', token: 'tok-num' },
      { pattern: '[A-Za-z_$][\\w$]*(?=[ \\t]*\\()', token: 'tok-fn' },
    ],
  },
  ts: {
    flags: 'g',
    rules: [
      { pattern: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', token: 'tok-com' },
      { pattern: '`(?:\\\\.|[^`\\\\])*`|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'', token: 'tok-str' },
      { pattern: kwPattern(TS_KEYWORDS), token: 'tok-kw' },
      { pattern: '\\b0[xXoObB][0-9a-fA-F_]+n?\\b|\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?n?\\b', token: 'tok-num' },
      { pattern: '[A-Za-z_$][\\w$]*(?=[ \\t]*\\()', token: 'tok-fn' },
    ],
  },
  py: {
    flags: 'g',
    rules: [
      { pattern: '#[^\\n]*', token: 'tok-com' },
      { pattern: '(?:[fFrRbBuU]{0,2})(?:"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\')', token: 'tok-str' },
      { pattern: '@[A-Za-z_]\\w*(?:\\.[A-Za-z_]\\w*)*', token: 'tok-fn' },
      { pattern: kwPattern(PY_KEYWORDS), token: 'tok-kw' },
      { pattern: '\\b0[xXoObB][0-9a-fA-F_]+\\b|\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?[jJ]?\\b', token: 'tok-num' },
      { pattern: '[A-Za-z_]\\w*(?=[ \\t]*\\()', token: 'tok-fn' },
    ],
  },
  c: {
    flags: 'gm',
    rules: [
      { pattern: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', token: 'tok-com' },
      { pattern: '^[ \\t]*#[ \\t]*[A-Za-z_]\\w*', token: 'tok-kw' },
      { pattern: '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'', token: 'tok-str' },
      { pattern: kwPattern(C_KEYWORDS), token: 'tok-kw' },
      { pattern: '\\b0[xXoObB][0-9a-fA-F\']+[uUlL]*\\b|\\b\\d[\\d\']*(?:\\.\\d[\\d\']*)?(?:[eE][+-]?\\d+)?[fFlLuU]*\\b', token: 'tok-num' },
      { pattern: '[A-Za-z_]\\w*(?=[ \\t]*\\()', token: 'tok-fn' },
    ],
  },
  verilog: {
    flags: 'g',
    rules: [
      { pattern: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', token: 'tok-com' },
      { pattern: '"(?:\\\\.|[^"\\\\\\n])*"', token: 'tok-str' },
      { pattern: '`[A-Za-z_]\\w*', token: 'tok-kw' },
      { pattern: kwPattern(VERILOG_KEYWORDS), token: 'tok-kw' },
      { pattern: '\\b\\d+\'[sS]?[bBoOdDhH][0-9a-fA-F_xXzZ?]+\\b|\'[sS]?[bBoOdDhH][0-9a-fA-F_xXzZ?]+\\b|\\b\\d+(?:\\.\\d+)?\\b', token: 'tok-num' },
      { pattern: '\\$[A-Za-z_]\\w*|[A-Za-z_]\\w*(?=[ \\t]*\\()', token: 'tok-fn' },
    ],
  },
  aether: {
    flags: 'g',
    rules: [
      { pattern: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|#[^\\n]*', token: 'tok-com' },
      { pattern: '`(?:\\\\.|[^`\\\\])*`|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'', token: 'tok-str' },
      { pattern: '@[A-Za-z_]\\w*', token: 'tok-fn' },
      { pattern: kwPattern(AETHER_KEYWORDS), token: 'tok-kw' },
      { pattern: '\\b0[xXoObB][0-9a-fA-F_]+\\b|\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?\\b', token: 'tok-num' },
      { pattern: '[A-Za-z_]\\w*(?=[ \\t]*\\()', token: 'tok-fn' },
    ],
  },
  html: {
    flags: 'gi',
    rules: [
      { pattern: '<!--[\\s\\S]*?-->', token: 'tok-com' },
      { pattern: '<!DOCTYPE[^>]*>', token: 'tok-kw' },
      {
        pattern: '<\\/?[A-Za-z][\\w:-]*(?:\\s+(?:[^>"\']|"[^"]*"|\'[^\']*\')*)?\\s*\\/?>',
        render: renderHtmlTag,
      },
    ],
  },
  css: {
    flags: 'g',
    rules: [
      { pattern: '\\/\\*[\\s\\S]*?\\*\\/', token: 'tok-com' },
      { pattern: '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'', token: 'tok-str' },
      { pattern: '@[a-zA-Z-]+|!important\\b', token: 'tok-kw' },
      { pattern: '[a-zA-Z-]+(?=[ \\t]*:(?!:)[ \\t]*(?:[^a-zA-Z:{]|\\S+[ \\t]*;))', token: 'tok-fn' },
      { pattern: '#[0-9a-fA-F]{3,8}\\b|-?\\b\\d+(?:\\.\\d+)?(?:%|(?:px|em|rem|vh|vw|vmin|vmax|ch|ex|s|ms|deg|rad|turn|fr)\\b)?', token: 'tok-num' },
      { pattern: '[a-zA-Z_-]+(?=[ \\t]*\\()', token: 'tok-fn' },
    ],
  },
  json: {
    flags: 'g',
    rules: [
      { pattern: '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', token: 'tok-com' },
      { pattern: '"(?:\\\\.|[^"\\\\])*"(?=[ \\t]*:)', token: 'tok-fn' },
      { pattern: '"(?:\\\\.|[^"\\\\])*"', token: 'tok-str' },
      { pattern: '\\b(?:true|false|null)\\b', token: 'tok-kw' },
      { pattern: '-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b', token: 'tok-num' },
    ],
  },
  makefile: {
    flags: 'gm',
    rules: [
      { pattern: '#[^\\n]*', token: 'tok-com' },
      { pattern: '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'', token: 'tok-str' },
      { pattern: '\\$\\([^)]+\\)|\\$\\{[^}]+\\}|\\$[@<^?*%]', token: 'tok-num' },
      { pattern: '^[A-Za-z0-9_.-]+(?=[ \\t]*(?::|\\+|\\?)?=)', token: 'tok-kw' },
      { pattern: '^[A-Za-z0-9_./%-]+(?=[ \\t]*:(?!=))', token: 'tok-fn' },
      {
        pattern: '\\.(?:PHONY|DEFAULT_GOAL|SUFFIXES|SILENT)\\b|\\b(?:ifeq|ifneq|ifdef|ifndef|else|endif|include|-include|sinclude|export|unexport|override|define|endef|vpath)\\b',
        token: 'tok-kw',
      },
      { pattern: '\\b\\d+(?:\\.\\d+)?\\b', token: 'tok-num' },
    ],
  },
};

/**
 * Escapes HTML and highlights source code for supported languages.
 * @param {string} code
 * @param {string} filename
 * @returns {string}
 */
export function highlightCode(code = '', filename = '') {
  if (code == null || code === '') return '';
  const src = String(code);
  const lang = detectLanguage(filename);
  const spec = lang ? LANGUAGE_SPECS[lang] : null;
  if (!spec) return escapeHtml(src);
  return runRules(src, spec.rules, spec.flags);
}
