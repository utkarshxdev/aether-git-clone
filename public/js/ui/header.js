import { api, esc, setAuthToken } from '../core/api.js';
import { openAuthModal } from './authModal.js';

const OCTICONS = {
  hamburger: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M1 2.75A.75.75 0 0 1 1.75 2h12.5a.75.75 0 0 1 0 1.5H1.75A.75.75 0 0 1 1 2.75Zm0 5A.75.75 0 0 1 1.75 7h12.5a.75.75 0 0 1 0 1.5H1.75A.75.75 0 0 1 1 7.75ZM1.75 12h12.5a.75.75 0 0 1 0 1.5H1.75a.75.75 0 0 1 0-1.5Z"/></svg>',
  mark: '<svg width="32" height="32" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"/></svg>',
  plus: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M7.75 2a.75.75 0 0 1 .75.75V7h4.25a.75.75 0 0 1 0 1.5H8.5v4.25a.75.75 0 0 1-1.5 0V8.5H2.75a.75.75 0 0 1 0-1.5H7V2.75A.75.75 0 0 1 7.75 2Z"/></svg>',
  caretDown: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="m4.427 7.427 3.396 3.396a.25.25 0 0 0 .354 0l3.396-3.396A.25.25 0 0 0 11.396 7H4.604a.25.25 0 0 0-.177.427Z"/></svg>',
  code: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="m11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z"/></svg>',
  bell: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 16a2 2 0 0 0 1.985-1.75c.017-.137-.097-.25-.235-.25h-3.5c-.138 0-.252.113-.235.25A2 2 0 0 0 8 16ZM3 5a5 5 0 0 1 10 0v2.947c0 .05.015.098.042.139l1.703 2.555A1.519 1.519 0 0 1 13.482 13H2.518a1.516 1.516 0 0 1-1.263-2.36l1.703-2.554A.255.255 0 0 0 3 7.947Zm5-3.5A3.5 3.5 0 0 0 4.5 5v2.947c0 .346-.102.683-.294.97l-1.703 2.556a.017.017 0 0 0-.003.01l.001.006c0 .002.002.004.004.006l.006.004.007.001h10.964l.007-.001.006-.004.004-.006.001-.007a.017.017 0 0 0-.003-.01l-1.703-2.554a1.745 1.745 0 0 1-.294-.97V5A3.5 3.5 0 0 0 8 1.5Z"/></svg>',
  explore: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm9.78-2.22-1.91 4.44a.75.75 0 0 1-.39.39l-4.44 1.91a.5.5 0 0 1-.66-.66l1.91-4.44a.75.75 0 0 1 .39-.39l4.44-1.91a.5.5 0 0 1 .66.66ZM8.77 8.77l.92-2.14-2.14.92 1.22 1.22Z"/></svg>',
  home: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M6.906.664a1.749 1.749 0 0 1 2.187 0l5.25 4.2c.415.332.657.835.657 1.367v7.019A1.75 1.75 0 0 1 13.25 15h-3.5a.75.75 0 0 1-.75-.75V9H7v5.25a.75.75 0 0 1-.75.75h-3.5A1.75 1.75 0 0 1 1 13.25V6.23c0-.531.242-1.034.657-1.366l5.25-4.2Zm1.25 1.171a.25.25 0 0 0-.312 0l-5.25 4.2a.25.25 0 0 0-.094.196v7.019c0 .138.112.25.25.25H5.5V8.25a.75.75 0 0 1 .75-.75h3.5a.75.75 0 0 1 .75.75v5.25h2.75a.25.25 0 0 0 .25-.25V6.23a.25.25 0 0 0-.094-.195Z"/></svg>',
  repo: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"/></svg>',
  person: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M10.561 8.073a6.005 6.005 0 0 1 3.432 5.142.75.75 0 1 1-1.498.07 4.5 4.5 0 0 0-8.99 0 .75.75 0 0 1-1.498-.07 6.004 6.004 0 0 1 3.431-5.142 3.999 3.999 0 1 1 5.123 0ZM10.5 5a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z"/></svg>',
  close: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"/></svg>'
};

let shortcutBound = false;
let drawerCleanupBound = false;

function ensureHeaderStyles() {
  if (document.getElementById('gh-header-styles')) return;
  const style = document.createElement('style');
  style.id = 'gh-header-styles';
  style.textContent = `
    .gh-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 64px;
      padding: 12px 16px;
      background: #0d1117;
      border-bottom: 1px solid #30363d;
      color: #e6edf3;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      box-sizing: border-box;
      position: relative;
      z-index: 40;
    }
    .gh-topbar *, .gh-topbar *::before, .gh-topbar *::after {
      box-sizing: border-box;
    }
    .gh-topbar-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1 1 auto;
    }
    .gh-topbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .gh-hdr-icon-btn, .gh-hdr-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 32px;
      min-width: 32px;
      padding: 0 8px;
      border: 1px solid #30363d;
      border-radius: 6px;
      background: transparent;
      color: #8b949e;
      text-decoration: none;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
      position: relative;
      line-height: 1;
    }
    .gh-hdr-icon-btn {
      padding: 0;
      width: 32px;
    }
    .gh-hdr-icon-btn:hover, .gh-hdr-btn:hover,
    .gh-hdr-icon-btn.is-active, .gh-hdr-btn.is-active {
      background: #161b22;
      border-color: #8b949e;
      color: #e6edf3;
    }
    .gh-hdr-icon-btn:focus-visible, .gh-hdr-btn:focus-visible,
    .gh-hdr-logo:focus-visible, .gh-hdr-search-pill:focus-visible,
    .gh-hdr-avatar-link:focus-visible, .gh-hdr-crumb-link:focus-visible {
      outline: 2px solid #58a6ff;
      outline-offset: 2px;
    }
    .gh-hdr-logo {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #e6edf3;
      text-decoration: none;
      border-radius: 50%;
      flex-shrink: 0;
      transition: opacity 0.12s ease;
    }
    .gh-hdr-logo:hover {
      opacity: 0.82;
    }
    .gh-hdr-breadcrumb {
      display: flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      overflow: hidden;
      font-size: 14px;
      line-height: 20px;
      white-space: nowrap;
    }
    .gh-hdr-crumb-link {
      color: #e6edf3;
      text-decoration: none;
      padding: 4px 6px;
      border-radius: 6px;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 220px;
      font-weight: 400;
      transition: background-color 0.12s ease;
    }
    .gh-hdr-crumb-link:hover {
      background: #161b22;
      color: #e6edf3;
    }
    .gh-hdr-crumb-link.is-strong {
      font-weight: 600;
    }
    .gh-hdr-crumb-sep {
      color: #8b949e;
      user-select: none;
      font-size: 14px;
    }
    .gh-hdr-search-pill {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      height: 32px;
      width: 260px;
      max-width: 34vw;
      padding: 0 8px 0 10px;
      border: 1px solid #30363d;
      border-radius: 6px;
      background: #161b22;
      color: #8b949e;
      font-size: 13px;
      cursor: pointer;
      transition: border-color 0.12s ease, background-color 0.12s ease, color 0.12s ease;
    }
    .gh-hdr-search-pill:hover {
      border-color: #8b949e;
      color: #e6edf3;
    }
    .gh-hdr-search-left {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      overflow: hidden;
    }
    .gh-hdr-search-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .gh-hdr-kbd {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, monospace;
      color: #8b949e;
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 4px;
      flex-shrink: 0;
    }
    .gh-hdr-divider {
      width: 1px;
      height: 20px;
      background: #30363d;
      margin: 0 2px;
      flex-shrink: 0;
    }
    .gh-hdr-notif-dot {
      position: absolute;
      top: 5px;
      right: 5px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #58a6ff;
      box-shadow: 0 0 0 2px #0d1117;
      display: none;
    }
    .gh-hdr-notif-dot.is-visible {
      display: block;
    }
    .gh-hdr-avatar-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      overflow: hidden;
      border: 1px solid #30363d;
      background: #161b22;
      color: #e6edf3;
      text-decoration: none;
      font-size: 12px;
      font-weight: 600;
      flex-shrink: 0;
      transition: border-color 0.12s ease;
    }
    .gh-hdr-avatar-link:hover {
      border-color: #58a6ff;
    }
    .gh-hdr-avatar-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .gh-hdr-drawer-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(1, 4, 9, 0.72);
      z-index: 200;
      display: flex;
      justify-content: flex-start;
    }
    .gh-hdr-drawer {
      width: 312px;
      max-width: 88vw;
      height: 100%;
      background: #161b22;
      border-right: 1px solid #30363d;
      color: #e6edf3;
      display: flex;
      flex-direction: column;
      padding: 16px;
      overflow-y: auto;
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.55);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
    }
    .gh-hdr-drawer-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .gh-hdr-drawer-nav {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .gh-hdr-drawer-link {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 6px;
      color: #e6edf3;
      text-decoration: none;
      font-size: 14px;
      transition: background-color 0.12s ease;
    }
    .gh-hdr-drawer-link:hover {
      background: rgba(177, 186, 196, 0.12);
    }
    .gh-hdr-drawer-link svg {
      color: #8b949e;
      flex-shrink: 0;
    }
    .gh-hdr-drawer-sep {
      height: 1px;
      background: #30363d;
      margin: 12px 0;
    }
    .gh-hdr-drawer-section {
      font-size: 12px;
      font-weight: 600;
      color: #8b949e;
      padding: 4px 10px 6px;
    }
    .gh-hdr-fallback-search-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(1, 4, 9, 0.72);
      z-index: 250;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding-top: 72px;
    }
    .gh-hdr-fallback-search-box {
      width: 600px;
      max-width: 92vw;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6);
      color: #e6edf3;
    }
    .gh-hdr-fallback-search-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-bottom: 1px solid #30363d;
      background: #0d1117;
    }
    .gh-hdr-fallback-search-input {
      flex: 1;
      background: transparent;
      border: 0;
      outline: none;
      color: #e6edf3;
      font-size: 14px;
    }
    .gh-hdr-fallback-search-hint {
      padding: 12px 14px;
      font-size: 12px;
      color: #8b949e;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    @media (max-width: 920px) {
      .gh-hdr-link-label {
        display: none;
      }
      .gh-hdr-btn.gh-hdr-compact-icon {
        width: 32px;
        padding: 0;
      }
      .gh-hdr-search-pill {
        width: 170px;
      }
    }
    @media (max-width: 600px) {
      .gh-hdr-search-text, .gh-hdr-kbd, .gh-hdr-divider {
        display: none;
      }
      .gh-hdr-search-pill {
        width: 32px;
        padding: 0;
        justify-content: center;
      }
      .gh-hdr-crumb-link {
        max-width: 110px;
      }
    }
  `;
  document.head.appendChild(style);
}

function buildBreadcrumbs(parts) {
  if (!parts || parts.length === 0) {
    return `<a href="#/" class="gh-hdr-crumb-link is-strong">Dashboard</a>`;
  }

  const first = parts[0];
  const fixedLabels = {
    explore: { label: 'Explore', href: '#/explore' },
    search: { label: 'Search', href: '#/explore' },
    notifications: { label: 'Notifications', href: '#/notifications' },
    new: { label: 'New repository', href: '#/new' },
    gists: { label: 'Gists', href: '#/gists' }
  };

  if (fixedLabels[first]) {
    const item = fixedLabels[first];
    return `<a href="${item.href}" class="gh-hdr-crumb-link is-strong">${esc(item.label)}</a>`;
  }

  if (first === 'orgs' && parts[1]) {
    const org = parts[1];
    return `<a href="#/orgs/${encodeURIComponent(org)}" class="gh-hdr-crumb-link is-strong">${esc(org)}</a>`;
  }

  if (parts.length === 1) {
    return `<a href="#/${encodeURIComponent(first)}" class="gh-hdr-crumb-link is-strong">${esc(first)}</a>`;
  }

  const owner = parts[0];
  const repo = parts[1];
  const crumbs = [
    `<a href="#/${encodeURIComponent(owner)}" class="gh-hdr-crumb-link">${esc(owner)}</a>`,
    `<span class="gh-hdr-crumb-sep" aria-hidden="true">/</span>`,
    `<a href="#/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}" class="gh-hdr-crumb-link is-strong">${esc(repo)}</a>`
  ];

  const section = parts[2];
  if (section && section !== 'code') {
    const sectionHref = `#/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(section === 'pull' ? 'pulls' : section)}`;
    crumbs.push(
      `<span class="gh-hdr-crumb-sep" aria-hidden="true">/</span>`,
      `<a href="${sectionHref}" class="gh-hdr-crumb-link">${esc(section)}</a>`
    );
  }

  return crumbs.join('');
}

function renderAvatarContent(user) {
  const login = user?.login || 'octocat';
  const avatarUrl = user?.avatar_url || user?.avatar || '';
  const initials = (user?.name || login).trim().slice(0, 2).toUpperCase() || 'GH';

  if (avatarUrl) {
    return `<img src="${esc(avatarUrl)}" alt="${esc(login)}" class="gh-hdr-avatar-img" data-initials="${esc(initials)}" />`;
  }
  return `<span>${esc(initials)}</span>`;
}

function closeHeaderDrawer() {
  const existing = document.getElementById('gh-hdr-drawer-backdrop');
  if (existing) existing.remove();
  const btn = document.getElementById('gh-hdr-menu-btn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function openFallbackSearchModal() {
  const existing = document.getElementById('gh-hdr-fallback-search');
  if (existing) return;

  const backdrop = document.createElement('div');
  backdrop.id = 'gh-hdr-fallback-search';
  backdrop.className = 'gh-hdr-fallback-search-backdrop';
  backdrop.innerHTML = `
    <div class="gh-hdr-fallback-search-box" role="dialog" aria-modal="true" aria-label="Search GitHub">
      <form class="gh-hdr-fallback-search-row" id="gh-hdr-fallback-search-form">
        <span style="color:#8b949e;display:inline-flex">${OCTICONS.search}</span>
        <input
          type="search"
          class="gh-hdr-fallback-search-input"
          id="gh-hdr-fallback-search-input"
          placeholder="Search repositories, issues, code, or jump to..."
          autocomplete="off"
        />
        <button type="button" class="gh-hdr-icon-btn" id="gh-hdr-fallback-search-close" aria-label="Close search">
          ${OCTICONS.close}
        </button>
      </form>
      <div class="gh-hdr-fallback-search-hint">
        <span>Press Enter to search across repositories</span>
        <a href="#/explore" style="color:#58a6ff;text-decoration:none" id="gh-hdr-fallback-explore">Browse Explore</a>
      </div>
    </div>
  `;

  const close = () => backdrop.remove();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('#gh-hdr-fallback-search-close')?.addEventListener('click', close);
  backdrop.querySelector('#gh-hdr-fallback-explore')?.addEventListener('click', close);
  backdrop.querySelector('#gh-hdr-fallback-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = backdrop.querySelector('#gh-hdr-fallback-search-input')?.value?.trim() || '';
    close();
    window.location.hash = q ? `#/explore?q=${encodeURIComponent(q)}` : '#/explore';
  });
  backdrop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  document.body.appendChild(backdrop);
  backdrop.querySelector('#gh-hdr-fallback-search-input')?.focus();
}

export async function triggerSearchModal() {
  if (typeof window.openSearchModal === 'function') {
    return window.openSearchModal();
  }
  try {
    const modalMod = await import('./modal.js');
    if (typeof modalMod.openSearchModal === 'function') {
      return modalMod.openSearchModal();
    }
  } catch {
    // Fall through to searchModal.js or built-in search modal
  }
  try {
    const searchMod = await import('./searchModal.js');
    if (typeof searchMod.openSearchModal === 'function') {
      return searchMod.openSearchModal();
    }
  } catch {
    // Fall through to built-in search modal
  }
  openFallbackSearchModal();
}

async function openNavigationDrawer(user) {
  closeHeaderDrawer();
  const login = user?.login || 'octocat';
  const menuBtn = document.getElementById('gh-hdr-menu-btn');
  if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');

  const backdrop = document.createElement('div');
  backdrop.id = 'gh-hdr-drawer-backdrop';
  backdrop.className = 'gh-hdr-drawer-backdrop';
  backdrop.innerHTML = `
    <aside class="gh-hdr-drawer" role="dialog" aria-modal="true" aria-label="Global navigation">
      <div class="gh-hdr-drawer-top">
        <a href="#/" class="gh-hdr-logo" aria-label="Homepage">${OCTICONS.mark}</a>
        <button type="button" class="gh-hdr-icon-btn" id="gh-hdr-drawer-close" aria-label="Close navigation menu">
          ${OCTICONS.close}
        </button>
      </div>
      <nav class="gh-hdr-drawer-nav">
        <a href="#/" class="gh-hdr-drawer-link">${OCTICONS.home}<span>Home</span></a>
        <a href="#/explore" class="gh-hdr-drawer-link">${OCTICONS.explore}<span>Explore</span></a>
        <a href="#/gists" class="gh-hdr-drawer-link">${OCTICONS.code}<span>Gists</span></a>
        <a href="#/notifications" class="gh-hdr-drawer-link">${OCTICONS.bell}<span>Notifications</span></a>
        <a href="#/new" class="gh-hdr-drawer-link">${OCTICONS.plus}<span>New repository</span></a>
        <a href="#/${encodeURIComponent(login)}" class="gh-hdr-drawer-link">${OCTICONS.person}<span>Your profile</span></a>
      </nav>
      <div class="gh-hdr-drawer-sep"></div>
      <div class="gh-hdr-drawer-section">Top repositories</div>
      <div class="gh-hdr-drawer-nav" id="gh-hdr-drawer-repos">
        <span style="padding:6px 10px;font-size:12px;color:#8b949e">Loading repositories...</span>
      </div>
    </aside>
  `;

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeHeaderDrawer();
  });
  backdrop.querySelector('#gh-hdr-drawer-close')?.addEventListener('click', closeHeaderDrawer);
  backdrop.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeHeaderDrawer);
  });

  document.body.appendChild(backdrop);

  const repoListEl = backdrop.querySelector('#gh-hdr-drawer-repos');
  try {
    const res = await api('/api/repos');
    const repos = Array.isArray(res) ? res : (Array.isArray(res?.repos) ? res.repos : []);
    if (!repoListEl || !document.body.contains(backdrop)) return;
    if (repos.length === 0) {
      repoListEl.innerHTML = `<span style="padding:6px 10px;font-size:12px;color:#8b949e">No repositories yet</span>`;
      return;
    }
    repoListEl.innerHTML = repos.slice(0, 8).map((r) => {
      const owner = r.owner?.login || r.owner || login;
      const name = r.name || 'repo';
      return `<a href="#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}" class="gh-hdr-drawer-link">${OCTICONS.repo}<span>${esc(owner)}/${esc(name)}</span></a>`;
    }).join('');
    repoListEl.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeHeaderDrawer);
    });
  } catch {
    if (repoListEl && document.body.contains(backdrop)) {
      repoListEl.innerHTML = `<a href="#/new" class="gh-hdr-drawer-link">${OCTICONS.plus}<span>Create a repository</span></a>`;
    }
  }
}

function bindGlobalListeners() {
  if (!shortcutBound) {
    shortcutBound = true;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeHeaderDrawer();
        return;
      }
      const target = e.target;
      const inEditable = target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      );
      if (inEditable) return;
      if ((e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        triggerSearchModal();
      }
    });
  }

  if (!drawerCleanupBound) {
    drawerCleanupBound = true;
    window.addEventListener('hashchange', closeHeaderDrawer);
  }
}

async function syncNotificationIndicator(el) {
  const dot = el.querySelector('#gh-hdr-notif-dot');
  if (!dot) return;
  try {
    const data = await api('/api/notifications');
    const items = Array.isArray(data) ? data : (Array.isArray(data?.notifications) ? data.notifications : []);
    const hasUnread = items.some((n) => n && (n.unread === true || n.read === false));
    dot.classList.toggle('is-visible', hasUnread);
  } catch {
    // Ignore when notifications endpoint is unavailable
  }
}

export function renderHeader(el, user, parts = []) {
  if (!el) return;
  ensureHeaderStyles();
  bindGlobalListeners();

  const currentUser = user || { authenticated: false, login: null, name: 'Guest' };
  const isAuthed = Boolean(currentUser.authenticated && currentUser.login);
  const login = currentUser.login || 'utkarsh';
  const routeParts = Array.isArray(parts) ? parts : [];
  const section = routeParts[0] || '';

  el.innerHTML = `
    <header class="gh-topbar" role="banner">
      <div class="gh-topbar-left">
        <button
          type="button"
          class="gh-hdr-icon-btn"
          id="gh-hdr-menu-btn"
          aria-label="Open navigation menu"
          aria-expanded="false"
          title="Open navigation menu"
        >
          ${OCTICONS.hamburger}
        </button>
        <a href="#/" class="gh-hdr-logo" aria-label="Homepage" title="GitHub Home">
          ${OCTICONS.mark}
        </a>
        <nav class="gh-hdr-breadcrumb" aria-label="Breadcrumb">
          ${buildBreadcrumbs(routeParts)}
        </nav>
      </div>

      <div class="gh-topbar-right">
        <button
          type="button"
          class="gh-hdr-search-pill"
          id="gh-hdr-search-btn"
          aria-label="Search or jump to"
          title="Type / to search"
        >
          <span class="gh-hdr-search-left">
            ${OCTICONS.search}
            <span class="gh-hdr-search-text">Search or jump to...</span>
          </span>
          <kbd class="gh-hdr-kbd">/</kbd>
        </button>

        <span class="gh-hdr-divider" aria-hidden="true"></span>

        <a
          href="#/new"
          class="gh-hdr-btn ${section === 'new' ? 'is-active' : ''}"
          title="Create new repository"
          aria-label="Create new repository"
          ${section === 'new' ? 'aria-current="page"' : ''}
        >
          ${OCTICONS.plus}
          ${OCTICONS.caretDown}
        </a>

        <a
          href="#/gists"
          class="gh-hdr-btn gh-hdr-compact-icon ${section === 'gists' ? 'is-active' : ''}"
          title="Gists"
          aria-label="Gists"
          ${section === 'gists' ? 'aria-current="page"' : ''}
        >
          ${OCTICONS.code}
          <span class="gh-hdr-link-label">Gists</span>
        </a>

        <a
          href="#/notifications"
          class="gh-hdr-icon-btn ${section === 'notifications' ? 'is-active' : ''}"
          title="Notifications"
          aria-label="Notifications"
          ${section === 'notifications' ? 'aria-current="page"' : ''}
        >
          ${OCTICONS.bell}
          <span class="gh-hdr-notif-dot" id="gh-hdr-notif-dot" aria-hidden="true"></span>
        </a>

        <a
          href="#/explore"
          class="gh-hdr-btn gh-hdr-compact-icon ${section === 'explore' || section === 'search' ? 'is-active' : ''}"
          title="Explore"
          aria-label="Explore"
          ${section === 'explore' || section === 'search' ? 'aria-current="page"' : ''}
        >
          ${OCTICONS.explore}
          <span class="gh-hdr-link-label">Explore</span>
        </a>

        ${isAuthed ? `
          <a
            href="#/${encodeURIComponent(login)}"
            class="gh-hdr-avatar-link"
            title="Signed in as @${esc(login)}"
            aria-label="${esc(login)} profile"
          >
            ${renderAvatarContent(currentUser)}
          </a>
          <button type="button" class="gh-hdr-btn" id="gh-hdr-logout-btn" title="Sign out">Sign out</button>
        ` : `
          <button type="button" class="gh-hdr-btn" id="gh-hdr-login-btn">Sign in</button>
          <button type="button" class="gh-hdr-btn" style="background:#238636;border-color:#238636;color:#fff" id="gh-hdr-signup-btn">Sign up</button>
        `}
      </div>
    </header>
  `;

  el.querySelector('#gh-hdr-login-btn')?.addEventListener('click', () => openAuthModal('login'));
  el.querySelector('#gh-hdr-signup-btn')?.addEventListener('click', () => openAuthModal('signup'));
  el.querySelector('#gh-hdr-logout-btn')?.addEventListener('click', () => {
    setAuthToken('');
  });

  const menuBtn = el.querySelector('#gh-hdr-menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => openNavigationDrawer(currentUser));
  }

  const searchBtn = el.querySelector('#gh-hdr-search-btn');
  if (searchBtn) {
    searchBtn.addEventListener('click', () => triggerSearchModal());
  }

  const avatarImg = el.querySelector('.gh-hdr-avatar-img');
  if (avatarImg) {
    avatarImg.addEventListener('error', () => {
      const initials = avatarImg.getAttribute('data-initials') || 'GH';
      const span = document.createElement('span');
      span.textContent = initials;
      avatarImg.replaceWith(span);
    });
  }

  syncNotificationIndicator(el);
}
