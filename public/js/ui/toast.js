const STYLE_ID = 'gh-ui-toast-styles';

const TYPE_META = {
  info: {
    accent: '#58a6ff',
    bg: 'rgba(56, 139, 253, 0.12)',
    border: 'rgba(88, 166, 255, 0.4)',
    role: 'status',
    icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>',
  },
  success: {
    accent: '#3fb950',
    bg: 'rgba(35, 134, 54, 0.18)',
    border: 'rgba(35, 134, 54, 0.55)',
    role: 'status',
    icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 16A8 8 0 1 1 8 0a8 8 0 0 1 0 16Zm3.78-9.72a.751.751 0 0 0-.018-1.042.751.751 0 0 0-1.042-.018L6.75 9.19 5.28 7.72a.751.751 0 0 0-1.042.018.751.751 0 0 0-.018 1.042l2 2a.75.75 0 0 0 1.06 0Z"/></svg>',
  },
  warning: {
    accent: '#d29922',
    bg: 'rgba(210, 153, 34, 0.14)',
    border: 'rgba(210, 153, 34, 0.45)',
    role: 'status',
    icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"/></svg>',
  },
  error: {
    accent: '#f85149',
    bg: 'rgba(248, 81, 73, 0.14)',
    border: 'rgba(248, 81, 73, 0.45)',
    role: 'alert',
    icon: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2.343 13.657A8 8 0 1 1 13.658 2.343 8 8 0 0 1 2.343 13.657ZM6.03 4.97a.751.751 0 0 0-1.042.018.751.751 0 0 0-.018 1.042L6.94 8 4.97 9.97a.749.749 0 0 0 .326 1.275.749.749 0 0 0 .734-.215L8 9.06l1.97 1.97a.749.749 0 0 0 1.275-.326.749.749 0 0 0-.215-.734L9.06 8l1.97-1.97a.749.749 0 0 0-.326-1.275.749.749 0 0 0-.734.215L8 6.94Z"/></svg>',
  },
};

function normalizeType(type) {
  const key = String(type || 'info').toLowerCase();
  if (key === 'danger') return 'error';
  if (key === 'warn') return 'warning';
  return TYPE_META[key] ? key : 'info';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #toast-root {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: min(400px, calc(100vw - 32px));
      pointer-events: none;
    }
    .gh-toast {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px 14px;
      background: #161b22;
      color: #e6edf3;
      border: 1px solid #30363d;
      border-left-width: 3px;
      border-radius: 6px;
      box-shadow: 0 8px 24px rgba(1, 4, 9, 0.75);
      font-size: 13px;
      line-height: 1.45;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.18s ease, transform 0.18s ease;
    }
    .gh-toast.is-visible {
      opacity: 1;
      transform: translateY(0);
    }
    .gh-toast.is-leaving {
      opacity: 0;
      transform: translateY(6px);
    }
    .gh-toast-icon {
      flex-shrink: 0;
      display: inline-flex;
      margin-top: 1px;
    }
    .gh-toast-msg {
      flex: 1;
      word-break: break-word;
    }
    .gh-toast-close {
      background: transparent;
      border: 0;
      color: #8b949e;
      cursor: pointer;
      padding: 0 2px;
      font-size: 16px;
      line-height: 1;
      border-radius: 4px;
      transition: color 0.15s ease, background 0.15s ease;
    }
    .gh-toast-close:hover {
      color: #e6edf3;
      background: rgba(177, 186, 196, 0.12);
    }
    .gh-empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 48px 24px;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      color: #e6edf3;
    }
    .gh-empty-state-icon {
      color: #8b949e;
      margin-bottom: 12px;
      display: inline-flex;
    }
    .gh-empty-state-title {
      margin: 0 0 6px;
      font-size: 18px;
      font-weight: 600;
      color: #e6edf3;
    }
    .gh-empty-state-desc {
      margin: 0;
      max-width: 440px;
      font-size: 14px;
      line-height: 1.5;
      color: #8b949e;
    }
    .gh-empty-state-cta {
      margin-top: 16px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
    }
  `;
  document.head.appendChild(style);
}

function getToastRoot() {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    document.body.appendChild(root);
  }
  return root;
}

/**
 * Show an auto-dismissing notification in #toast-root.
 * @param {string} msg
 * @param {'info'|'success'|'warning'|'error'|'danger'} [type='info']
 * @returns {HTMLElement|null}
 */
export function toast(msg, type = 'info') {
  if (typeof document === 'undefined') return null;
  ensureStyles();

  const kind = normalizeType(type);
  const meta = TYPE_META[kind];
  const root = getToastRoot();

  const item = document.createElement('div');
  item.className = `gh-toast toast toast-${kind}`;
  item.setAttribute('role', meta.role);
  item.setAttribute('aria-live', kind === 'error' ? 'assertive' : 'polite');
  item.style.borderColor = meta.border;
  item.style.borderLeftColor = meta.accent;
  item.style.backgroundImage = `linear-gradient(90deg, ${meta.bg}, transparent 65%)`;

  const iconWrap = document.createElement('span');
  iconWrap.className = 'gh-toast-icon';
  iconWrap.style.color = meta.accent;
  iconWrap.innerHTML = meta.icon;

  const textWrap = document.createElement('span');
  textWrap.className = 'gh-toast-msg';
  textWrap.textContent = String(msg ?? '');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'gh-toast-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.textContent = '\u00d7';

  item.append(iconWrap, textWrap, closeBtn);
  root.appendChild(item);

  let dismissed = false;
  let autoTimer = null;

  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    if (autoTimer) clearTimeout(autoTimer);
    item.classList.remove('is-visible');
    item.classList.add('is-leaving');
    setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 180);
  };

  closeBtn.addEventListener('click', dismiss);

  requestAnimationFrame(() => {
    item.classList.add('is-visible');
  });

  const duration = kind === 'error' ? 4500 : 3500;
  autoTimer = setTimeout(dismiss, duration);

  return item;
}

/**
 * Render a GitHub Dark Default empty-state block.
 * @param {string} title
 * @param {string} desc
 * @param {string} [ctaHtml='']
 * @returns {string}
 */
export function emptyState(title, desc, ctaHtml = '') {
  const safeTitle = escapeHtml(title);
  const safeDesc = desc ? `<p class="gh-empty-state-desc">${escapeHtml(desc)}</p>` : '';
  const ctaBlock = ctaHtml ? `<div class="gh-empty-state-cta">${ctaHtml}</div>` : '';

  return `
    <div class="gh-empty-state empty-state blankslate">
      <span class="gh-empty-state-icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M1.75 2.5a.25.25 0 0 0-.25.25v18.5c0 .138.112.25.25.25h20.5a.25.25 0 0 0 .25-.25V2.75a.25.25 0 0 0-.25-.25ZM0 2.75C0 1.784.784 1 1.75 1h20.5c.966 0 1.75.784 1.75 1.75v18.5A1.75 1.75 0 0 1 22.25 23H1.75A1.75 1.75 0 0 1 0 21.25Zm8.5 7a.75.75 0 0 1 .75-.75h5.5a.75.75 0 0 1 0 1.5h-5.5a.75.75 0 0 1-.75-.75Zm0 4a.75.75 0 0 1 .75-.75h5.5a.75.75 0 0 1 0 1.5h-5.5a.75.75 0 0 1-.75-.75Z"/>
        </svg>
      </span>
      <h3 class="gh-empty-state-title">${safeTitle}</h3>
      ${safeDesc}
      ${ctaBlock}
    </div>
  `.trim();
}
