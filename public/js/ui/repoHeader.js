import { api, esc } from '../core/api.js';
import * as iconsMod from '../ui/icons.js';
import * as toastMod from '../ui/toast.js';

const FALLBACK_ICONS = {
  repo: '<path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"/>',
  lock: '<path d="M4 4a4 4 0 0 1 8 0v2h.25c.966 0 1.75.784 1.75 1.75v5.5A1.75 1.75 0 0 1 12.25 15h-8.5A1.75 1.75 0 0 1 2 13.25v-5.5C2 6.784 2.784 6 3.75 6H4Zm8.25 3.5h-8.5a.25.25 0 0 0-.25.25v5.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-5.5a.25.25 0 0 0-.25-.25ZM10.5 6V4a2.5 2.5 0 1 0-5 0v2Z"/>',
  eye: '<path d="M8 2c1.981 0 3.671.992 4.933 2.078 1.27 1.091 2.187 2.345 2.637 3.023a1.62 1.62 0 0 1 0 1.798c-.45.678-1.367 1.932-2.637 3.023C11.67 13.008 9.981 14 8 14c-1.981 0-3.671-.992-4.933-2.078C1.797 10.831.88 9.577.43 8.899a1.62 1.62 0 0 1 0-1.798c.45-.678 1.367-1.932 2.637-3.023C4.33 2.992 6.019 2 8 2ZM1.679 7.932a.12.12 0 0 0 0 .136c.411.622 1.241 1.75 2.366 2.717C5.176 11.758 6.527 12.5 8 12.5c1.473 0 2.825-.742 3.955-1.715 1.124-.967 1.954-2.096 2.366-2.717a.12.12 0 0 0 0-.136c-.412-.621-1.242-1.75-2.366-2.717C10.824 4.242 9.473 3.5 8 3.5c-1.473 0-2.825.742-3.955 1.715-1.124.967-1.954 2.096-2.366 2.717ZM8 10a2 2 0 1 1-.001-3.999A2 2 0 0 1 8 10Z"/>',
  'repo-forked': '<path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/>',
  star: '<path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z"/>',
  'star-fill': '<path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/>',
  code: '<path d="m11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z"/>',
  'issue-opened': '<path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"/><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"/>',
  'git-pull-request': '<path d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"/>',
  'comment-discussion': '<path d="M1.75 1h8.5c.966 0 1.75.784 1.75 1.75v5.5A1.75 1.75 0 0 1 10.25 10H7.061l-2.574 2.573A1.458 1.458 0 0 1 2 11.543V10h-.25A1.75 1.75 0 0 1 0 8.25v-5.5C0 1.784.784 1 1.75 1ZM1.5 2.75v5.5c0 .138.112.25.25.25h1a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h3.5a.25.25 0 0 0 .25-.25v-5.5a.25.25 0 0 0-.25-.25h-8.5a.25.25 0 0 0-.25.25Zm13 2a.25.25 0 0 0-.25-.25h-.5a.75.75 0 0 1 0-1.5h.5c.966 0 1.75.784 1.75 1.75v5.5A1.75 1.75 0 0 1 14.25 12H14v1.543a1.458 1.458 0 0 1-2.487 1.03L9.22 12.28a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215l2.22 2.22v-2.19a.75.75 0 0 1 .75-.75h1a.25.25 0 0 0 .25-.25Z"/>',
  play: '<path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm4.879-2.773 4.264 2.559a.25.25 0 0 1 0 .428l-4.264 2.559A.25.25 0 0 1 6 10.559V5.442a.25.25 0 0 1 .379-.215Z"/>',
  table: '<path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v12.5A1.75 1.75 0 0 1 14.25 16H1.75A1.75 1.75 0 0 1 0 14.25ZM6.5 6.5v8h7.75a.25.25 0 0 0 .25-.25V6.5Zm8-1.5V1.75a.25.25 0 0 0-.25-.25H6.5V5Zm-13 1.5v7.75c0 .138.112.25.25.25H5v-8ZM5 5V1.5H1.75a.25.25 0 0 0-.25.25V5Z"/>',
  book: '<path d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.245a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.507a2.25 2.25 0 0 0-1.591.659l-.622.621a.75.75 0 0 1-1.06 0l-.622-.621A2.25 2.25 0 0 0 5.258 13H.75a.75.75 0 0 1-.75-.75Zm7.251 10.324.004-5.073-.002-2.253A2.25 2.25 0 0 0 5.003 2.5H1.5v9h3.757a3.75 3.75 0 0 1 1.994.574ZM8.755 4.75l-.004 7.322a3.752 3.752 0 0 1 1.992-.572H14.5v-9h-3.495a2.25 2.25 0 0 0-2.25 2.25Z"/>',
  graph: '<path d="M1.5 1.75V13.5h13.75a.75.75 0 0 1 0 1.5H.75a.75.75 0 0 1-.75-.75V1.75a.75.75 0 0 1 1.5 0Zm14.28 2.53-5.25 5.25a.75.75 0 0 1-1.06 0L7 7.06 4.28 9.78a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l3.25-3.25a.75.75 0 0 1 1.06 0L10 7.94l4.72-4.72a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042Z"/>',
  shield: '<path d="M7.467.133a1.748 1.748 0 0 1 1.066 0l5.25 1.68A1.75 1.75 0 0 1 15 3.48V7c0 1.566-.32 3.182-1.303 4.682-.983 1.498-2.585 2.813-5.032 3.855a1.697 1.697 0 0 1-1.33 0c-2.447-1.042-4.049-2.357-5.032-3.855C1.32 10.182 1 8.566 1 7V3.48a1.75 1.75 0 0 1 1.217-1.667Zm.61 1.429a.25.25 0 0 0-.153 0l-5.25 1.68a.25.25 0 0 0-.174.238V7c0 1.358.275 2.666 1.057 3.86.784 1.194 2.121 2.34 4.366 3.298a.196.196 0 0 0 .154 0c2.245-.957 3.582-2.103 4.366-3.297C13.225 9.666 13.5 8.358 13.5 7V3.48a.25.25 0 0 0-.174-.237Z"/>',
  gear: '<path d="M8 0a8.2 8.2 0 0 1 .701.031C9.444.095 9.99.645 10.16 1.29l.288 1.107c.018.066.079.158.212.224.231.114.454.243.668.386.123.082.233.09.299.071l1.103-.303c.644-.176 1.392.021 1.82.63.27.385.506.792.704 1.218.315.675.111 1.422-.364 1.891l-.814.806c-.049.048-.098.147-.088.294.016.257.016.515 0 .772-.01.147.039.246.088.294l.814.806c.475.469.679 1.216.364 1.891a7.977 7.977 0 0 1-.704 1.217c-.428.61-1.176.807-1.82.63l-1.102-.302c-.067-.019-.177-.011-.3.071a5.909 5.909 0 0 1-.668.386c-.133.066-.194.158-.211.224l-.29 1.106c-.168.646-.715 1.196-1.458 1.26a8.006 8.006 0 0 1-1.402 0c-.743-.064-1.289-.614-1.458-1.26l-.289-1.106c-.018-.066-.079-.158-.212-.224a5.738 5.738 0 0 1-.668-.386c-.123-.082-.233-.09-.299-.071l-1.103.303c-.644.176-1.392-.021-1.82-.63a8.12 8.12 0 0 1-.704-1.218c-.315-.675-.111-1.422.363-1.891l.815-.806c.05-.048.098-.147.088-.294a6.214 6.214 0 0 1 0-.772c.01-.147-.039-.246-.088-.294l-.815-.806C.635 6.045.431 5.298.746 4.623a7.92 7.92 0 0 1 .704-1.217c.428-.61 1.176-.807 1.82-.63l1.102.302c.067.019.177.011.3-.071.214-.143.437-.272.668-.386.133-.066.194-.158.211-.224l.29-1.106C6.009.645 6.556.095 7.299.03 7.532.01 7.766 0 8 0Zm-.571 1.525c-.036.003-.108.036-.137.146l-.289 1.105c-.147.561-.549.967-.998 1.189-.173.086-.34.183-.5.29-.417.278-.97.423-1.529.27l-1.103-.303c-.109-.03-.175.016-.195.045-.22.312-.412.644-.573.99-.014.031-.021.11.059.19l.815.806c.411.406.562.957.53 1.456a4.709 4.709 0 0 0 0 .582c.032.499-.119 1.05-.53 1.456l-.815.806c-.081.08-.073.159-.059.19.162.346.353.677.573.989.02.03.085.076.195.046l1.102-.303c.56-.153 1.113-.008 1.53.27.161.107.328.204.501.29.447.222.85.629.997 1.189l.289 1.105c.029.109.101.143.137.146a6.6 6.6 0 0 0 1.142 0c.036-.003.108-.036.137-.146l.289-1.105c.147-.561.549-.967.998-1.189.173-.086.34-.183.5-.29.417-.278.97-.423 1.529-.27l1.103.303c.109.029.175-.016.195-.045.22-.313.411-.644.573-.99.014-.031.021-.11-.059-.19l-.815-.806c-.411-.406-.562-.957-.53-1.456a4.709 4.709 0 0 0 0-.582c-.032-.499.119-1.05.53-1.456l.815-.806c.081-.08.073-.159.059-.19a6.464 6.464 0 0 0-.573-.989c-.02-.03-.085-.076-.195-.046l-1.102.303c-.56.153-1.113.008-1.53-.27a4.44 4.44 0 0 0-.501-.29c-.447-.222-.85-.629-.997-1.189l-.289-1.105c-.029-.11-.101-.143-.137-.146a6.6 6.6 0 0 0-1.142 0ZM11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9.5 8a1.5 1.5 0 1 0-3.001.001A1.5 1.5 0 0 0 9.5 8Z"/>'
};

function getIcon(name, className = '') {
  const aliases = {
    fork: 'repo-forked',
    issues: 'issue-opened',
    pulls: 'git-pull-request',
    discussions: 'comment-discussion',
    actions: 'play',
    projects: 'table',
    wiki: 'book',
    insights: 'graph',
    settings: 'gear',
    watch: 'eye'
  };
  const resolved = aliases[name] || name;

  if (typeof iconsMod.icon === 'function') {
    const out = iconsMod.icon(name) || iconsMod.icon(resolved);
    if (out) return out;
  }
  if (iconsMod.icons && typeof iconsMod.icons === 'object') {
    const out = iconsMod.icons[name] || iconsMod.icons[resolved];
    if (out) return typeof out === 'function' ? out() : out;
  }

  const path = FALLBACK_ICONS[resolved] || FALLBACK_ICONS[name] || FALLBACK_ICONS.repo;
  return `<svg class="gh-octicon ${esc(className)}" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">${path}</svg>`;
}

function notify(message, type = 'info') {
  const fn = toastMod.showToast || toastMod.toast || toastMod.notify || (typeof toastMod.default === 'function' ? toastMod.default : null);
  if (typeof fn === 'function') {
    fn(message, type);
    return;
  }
  const root = document.getElementById('toast-root') || document.body;
  const item = document.createElement('div');
  const isError = type === 'error' || type === 'danger';
  item.textContent = message;
  item.style.cssText = [
    'position:fixed',
    'bottom:20px',
    'right:20px',
    'z-index:9999',
    'padding:10px 14px',
    'border-radius:6px',
    `background:${isError ? '#2d1215' : '#161b22'}`,
    `border:1px solid ${isError ? '#f85149' : '#30363d'}`,
    'color:#e6edf3',
    'font-size:13px',
    'box-shadow:0 8px 24px rgba(1,4,9,0.85)'
  ].join(';');
  root.appendChild(item);
  setTimeout(() => item.remove(), 3000);
}

function formatCount(n) {
  const num = Number(n) || 0;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(num);
}

function ensureStyles() {
  if (document.getElementById('gh-repo-header-styles')) return;
  const style = document.createElement('style');
  style.id = 'gh-repo-header-styles';
  style.textContent = `
    .gh-repo-header {
      background-color: var(--bg-subtle, #161b22);
      border-bottom: 1px solid var(--border-default, #30363d);
      color: var(--fg-default, #e6edf3);
      padding-top: 16px;
    }
    .gh-repo-header-inner {
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 24px;
    }
    .gh-repo-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px 16px;
      margin-bottom: 16px;
    }
    .gh-repo-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .gh-repo-breadcrumb {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 20px;
      line-height: 1.35;
      min-width: 0;
    }
    .gh-repo-breadcrumb .gh-octicon,
    .gh-repo-breadcrumb svg {
      color: var(--fg-muted, #8b949e);
      flex-shrink: 0;
    }
    .gh-repo-owner-link {
      color: var(--accent-fg, #58a6ff);
      font-weight: 400;
      text-decoration: none;
    }
    .gh-repo-owner-link:hover {
      text-decoration: underline;
    }
    .gh-repo-slash {
      color: var(--fg-muted, #8b949e);
      font-weight: 400;
      user-select: none;
    }
    .gh-repo-name-link {
      color: var(--accent-fg, #58a6ff);
      font-weight: 600;
      text-decoration: none;
      word-break: break-word;
    }
    .gh-repo-name-link:hover {
      text-decoration: underline;
    }
    .gh-repo-visibility {
      display: inline-flex;
      align-items: center;
      margin-left: 4px;
      padding: 0 7px;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      color: var(--fg-muted, #8b949e);
      border: 1px solid var(--border-default, #30363d);
      border-radius: 2em;
    }
    .gh-repo-forked-from {
      font-size: 12px;
      color: var(--fg-muted, #8b949e);
      padding-left: 22px;
    }
    .gh-repo-forked-from a {
      color: var(--accent-fg, #58a6ff);
    }
    .gh-repo-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .gh-action-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 28px;
      padding: 0 12px;
      background-color: #21262d;
      color: var(--fg-default, #e6edf3);
      border: 1px solid var(--border-default, #30363d);
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
      transition: background-color 0.12s ease, border-color 0.12s ease;
    }
    .gh-action-btn:hover:not(:disabled) {
      background-color: #30363d;
      border-color: #8b949e;
    }
    .gh-action-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .gh-action-btn .gh-octicon,
    .gh-action-btn svg {
      color: var(--fg-muted, #8b949e);
      flex-shrink: 0;
    }
    .gh-action-btn.is-active .gh-octicon-star,
    .gh-action-btn.is-active svg {
      color: #e3b341;
    }
    .gh-action-btn.is-watching .gh-octicon-watch,
    .gh-action-btn.is-watching svg {
      color: var(--accent-fg, #58a6ff);
    }
    .gh-action-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      padding: 0 6px;
      margin-left: 2px;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      color: var(--fg-default, #e6edf3);
      background-color: rgba(110, 118, 129, 0.28);
      border-radius: 2em;
    }
    .gh-repo-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      overflow-x: auto;
      scrollbar-width: none;
      margin-bottom: -1px;
    }
    .gh-repo-tabs::-webkit-scrollbar {
      display: none;
    }
    .gh-repo-tab {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      font-size: 14px;
      font-weight: 400;
      line-height: 22px;
      color: var(--fg-default, #e6edf3);
      text-decoration: none;
      white-space: nowrap;
      border-bottom: 2px solid transparent;
      border-radius: 6px 6px 0 0;
      transition: background-color 0.12s ease;
    }
    .gh-repo-tab:hover {
      text-decoration: none;
      background-color: rgba(177, 186, 196, 0.12);
    }
    .gh-repo-tab .gh-octicon,
    .gh-repo-tab svg {
      color: var(--fg-muted, #8b949e);
      flex-shrink: 0;
    }
    .gh-repo-tab.is-active {
      font-weight: 600;
      border-bottom-color: #f78166;
    }
    .gh-repo-tab.is-active .gh-octicon,
    .gh-repo-tab.is-active svg {
      color: var(--fg-default, #e6edf3);
    }
    .gh-tab-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      padding: 0 6px;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      color: var(--fg-default, #e6edf3);
      background-color: rgba(110, 118, 129, 0.35);
      border-radius: 2em;
    }
    @media (max-width: 768px) {
      .gh-repo-header-inner {
        padding: 0 16px;
      }
      .gh-repo-breadcrumb {
        font-size: 18px;
      }
    }
  `;
  document.head.appendChild(style);
}

function normalizeActiveTab(activeTab) {
  const raw = String(activeTab || 'code').trim().toLowerCase();
  if (raw === 'pull requests' || raw === 'pull' || raw === 'prs') return 'pulls';
  if (raw === 'blob' || raw === 'commits' || raw === 'branches' || raw === 'releases') return 'code';
  return raw;
}

export function renderRepoHeader(el, repo, activeTab, counts = {}) {
  if (!el || !repo) return;
  ensureStyles();

  const owner = typeof repo.owner === 'string'
    ? repo.owner
    : (repo.owner?.login || repo.ownerName || 'unknown');
  const name = repo.name || repo.repo || 'repository';
  const isPrivate = Boolean(repo.private || repo.visibility === 'private');
  const visibilityLabel = isPrivate ? 'Private' : 'Public';
  const currentTab = normalizeActiveTab(activeTab);

  let starred = Boolean(repo.starred);
  let watching = Boolean(repo.watching || repo.watched);
  let starCount = Number(repo.stars ?? repo.stargazers_count ?? repo.starsCount ?? 0);
  let forkCount = Number(repo.forks ?? repo.forks_count ?? repo.forksCount ?? 0);
  let watchCount = Number(repo.watchers ?? repo.watchers_count ?? repo.watchersCount ?? 1);

  const safeCounts = counts || {};
  const tabs = [
    { id: 'code', label: 'Code', icon: 'code', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}` },
    { id: 'issues', label: 'Issues', icon: 'issue-opened', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/issues`, count: safeCounts.issues ?? safeCounts.openIssues ?? repo.openIssues },
    { id: 'pulls', label: 'Pull requests', icon: 'git-pull-request', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls`, count: safeCounts.pulls ?? safeCounts.pullRequests ?? safeCounts.prs ?? repo.openPulls },
    { id: 'discussions', label: 'Discussions', icon: 'comment-discussion', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/discussions`, count: safeCounts.discussions },
    { id: 'actions', label: 'Actions', icon: 'play', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/actions`, count: safeCounts.actions ?? safeCounts.runs },
    { id: 'projects', label: 'Projects', icon: 'table', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/projects`, count: safeCounts.projects },
    { id: 'wiki', label: 'Wiki', icon: 'book', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/wiki` },
    { id: 'security', label: 'Security', icon: 'shield', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/security`, count: safeCounts.security },
    { id: 'insights', label: 'Insights', icon: 'graph', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/insights` },
    { id: 'settings', label: 'Settings', icon: 'gear', href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/settings` }
  ];

  const forkedFrom = repo.forkedFrom || (repo.parent ? `${repo.parent.owner}/${repo.parent.name}` : '');
  const archivedBadge = repo.archived ? `<span class="gh-repo-visibility" style="border-color:#d29922;color:#d29922">Archived</span>` : '';

  el.innerHTML = `
    <header class="gh-repo-header" aria-label="Repository header">
      <div class="gh-repo-header-inner">
        <div class="gh-repo-top">
          <div class="gh-repo-title-wrap">
            <div class="gh-repo-breadcrumb">
              ${getIcon(isPrivate ? 'lock' : 'repo')}
              <a class="gh-repo-owner-link" href="#/${esc(encodeURIComponent(owner))}">${esc(owner)}</a>
              <span class="gh-repo-slash">/</span>
              <a class="gh-repo-name-link" href="#/${esc(encodeURIComponent(owner))}/${esc(encodeURIComponent(name))}">${esc(name)}</a>
              <span class="gh-repo-visibility">${esc(visibilityLabel)}</span>
              ${archivedBadge}
            </div>
            ${forkedFrom ? `<div class="gh-repo-forked-from">forked from <a href="#/${esc(forkedFrom)}">${esc(forkedFrom)}</a></div>` : ''}
          </div>

          <div class="gh-repo-actions">
            <button type="button" class="gh-action-btn ${watching ? 'is-watching' : ''}" data-action="watch" aria-pressed="${watching}">
              ${getIcon('eye', 'gh-octicon-watch')}
              <span class="gh-action-label">${watching ? 'Watching' : 'Watch'}</span>
              <span class="gh-action-count" data-count="watch">${formatCount(watchCount)}</span>
            </button>

            <button type="button" class="gh-action-btn" data-action="fork">
              ${getIcon('repo-forked', 'gh-octicon-fork')}
              <span class="gh-action-label">Fork</span>
              <span class="gh-action-count" data-count="fork">${formatCount(forkCount)}</span>
            </button>

            <button type="button" class="gh-action-btn ${starred ? 'is-active' : ''}" data-action="star" aria-pressed="${starred}">
              ${getIcon(starred ? 'star-fill' : 'star', 'gh-octicon-star')}
              <span class="gh-action-label">${starred ? 'Starred' : 'Star'}</span>
              <span class="gh-action-count" data-count="star">${formatCount(starCount)}</span>
            </button>
          </div>
        </div>

        <nav class="gh-repo-tabs" aria-label="Repository navigation">
          ${tabs.map((tab) => {
            const isActive = currentTab === tab.id;
            const hasCount = tab.count !== undefined && tab.count !== null;
            return `
              <a
                href="${esc(tab.href)}"
                class="gh-repo-tab ${isActive ? 'is-active' : ''}"
                data-tab="${esc(tab.id)}"
                ${isActive ? 'aria-current="page"' : ''}
              >
                ${getIcon(tab.icon)}
                <span>${esc(tab.label)}</span>
                ${hasCount ? `<span class="gh-tab-count">${formatCount(tab.count)}</span>` : ''}
              </a>
            `;
          }).join('')}
        </nav>
      </div>
    </header>
  `;

  const repoApiBase = `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const watchBtn = el.querySelector('[data-action="watch"]');
  const forkBtn = el.querySelector('[data-action="fork"]');
  const starBtn = el.querySelector('[data-action="star"]');

  if (watchBtn) {
    watchBtn.addEventListener('click', async () => {
      watchBtn.disabled = true;
      const nextWatching = !watching;
      let nextCount = Math.max(0, watchCount + (nextWatching ? 1 : -1));
      try {
        const res = await api(`${repoApiBase}/watch`, { method: 'POST' });
        watching = typeof res?.watching === 'boolean' ? res.watching : nextWatching;
        nextCount = Number(res?.watchers ?? res?.watchers_count ?? nextCount);
      } catch (err) {
        if (/404|405/.test(err.message || '')) {
          watching = nextWatching;
        } else {
          notify(err.message || 'Failed to update watch status', 'error');
          watchBtn.disabled = false;
          return;
        }
      }
      watchCount = nextCount;
      repo.watching = watching;
      repo.watchers = watchCount;
      watchBtn.classList.toggle('is-watching', watching);
      watchBtn.setAttribute('aria-pressed', String(watching));
      watchBtn.querySelector('.gh-action-label').textContent = watching ? 'Watching' : 'Watch';
      watchBtn.querySelector('[data-count="watch"]').textContent = formatCount(watchCount);
      notify(watching ? `Watching ${owner}/${name}` : `Unwatched ${owner}/${name}`, 'success');
      watchBtn.disabled = false;
    });
  }

  if (forkBtn) {
    forkBtn.addEventListener('click', async () => {
      forkBtn.disabled = true;
      try {
        const res = await api(`${repoApiBase}/fork`, { method: 'POST' });
        const updatedForks = res?.forks ?? res?.forks_count ?? res?.source?.forks;
        forkCount = updatedForks !== undefined ? Number(updatedForks) : forkCount + 1;
        repo.forks = forkCount;
        forkBtn.querySelector('[data-count="fork"]').textContent = formatCount(forkCount);
        const forkedRepo = res?.fork || res?.repo || (res?.owner && res?.name ? res : null);
        const forkedLabel = forkedRepo
          ? `${typeof forkedRepo.owner === 'string' ? forkedRepo.owner : forkedRepo.owner?.login || owner}/${forkedRepo.name}`
          : `${owner}/${name}`;
        notify(`Forked to ${forkedLabel}`, 'success');
      } catch (err) {
        notify(err.message || 'Failed to fork repository', 'error');
      } finally {
        forkBtn.disabled = false;
      }
    });
  }

  if (starBtn) {
    starBtn.addEventListener('click', async () => {
      starBtn.disabled = true;
      try {
        const res = await api(`${repoApiBase}/star`, { method: 'POST' });
        starred = typeof res?.starred === 'boolean' ? res.starred : !starred;
        const nextStars = res?.stars ?? res?.stargazers_count;
        starCount = nextStars !== undefined
          ? Number(nextStars)
          : Math.max(0, starCount + (starred ? 1 : -1));
        repo.starred = starred;
        repo.stars = starCount;
        starBtn.classList.toggle('is-active', starred);
        starBtn.setAttribute('aria-pressed', String(starred));
        const oldIcon = starBtn.querySelector('svg');
        if (oldIcon) {
          oldIcon.outerHTML = getIcon(starred ? 'star-fill' : 'star', 'gh-octicon-star');
        }
        starBtn.querySelector('.gh-action-label').textContent = starred ? 'Starred' : 'Star';
        starBtn.querySelector('[data-count="star"]').textContent = formatCount(starCount);
        notify(starred ? `Starred ${owner}/${name}` : `Unstarred ${owner}/${name}`, 'success');
      } catch (err) {
        notify(err.message || 'Failed to update star status', 'error');
      } finally {
        starBtn.disabled = false;
      }
    });
  }
}
