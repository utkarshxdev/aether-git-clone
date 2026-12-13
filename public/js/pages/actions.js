import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast, emptyState } from '../ui/toast.js';

const STYLE_ID = 'gh-actions-page-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gh-actions-layout {
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      gap: 24px;
      align-items: start;
    }
    .gh-actions-sidebar {
      display: flex;
      flex-direction: column;
      gap: 12px;
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 12px;
    }
    .gh-actions-sidebar-title {
      font-size: 12px;
      font-weight: 600;
      color: #8b949e;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 4px 8px;
    }
    .gh-workflow-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .gh-workflow-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      padding: 7px 10px;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: #e6edf3;
      font-size: 13px;
      text-align: left;
      transition: background-color 0.12s ease, border-color 0.12s ease;
    }
    .gh-workflow-item:hover {
      background-color: rgba(177, 186, 196, 0.1);
    }
    .gh-workflow-item.is-active {
      background-color: rgba(88, 166, 255, 0.12);
      border-color: rgba(88, 166, 255, 0.35);
      font-weight: 600;
      color: #e6edf3;
    }
    .gh-workflow-item-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }
    .gh-actions-main {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
    .gh-dispatch-card {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 14px 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
    }
    .gh-dispatch-fields {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 12px;
      flex: 1 1 auto;
      min-width: 0;
    }
    .gh-dispatch-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 160px;
      flex: 1 1 180px;
      max-width: 260px;
    }
    .gh-dispatch-label {
      font-size: 12px;
      font-weight: 500;
      color: #8b949e;
    }
    .gh-dispatch-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .gh-dispatch-check {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: #8b949e;
      cursor: pointer;
      user-select: none;
    }
    .gh-dispatch-check input {
      accent-color: #f85149;
      cursor: pointer;
    }
    .gh-runs-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px 12px;
      padding: 10px 16px;
      background-color: #161b22;
      border-bottom: 1px solid #30363d;
    }
    .gh-runs-filters {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .gh-filter-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid transparent;
      background: transparent;
      color: #8b949e;
      font-size: 13px;
      font-weight: 500;
    }
    .gh-filter-pill:hover {
      color: #e6edf3;
      background-color: rgba(177, 186, 196, 0.1);
    }
    .gh-filter-pill.is-active {
      color: #e6edf3;
      background-color: #21262d;
      border-color: #30363d;
      font-weight: 600;
    }
    .gh-run-group {
      border-bottom: 1px solid #30363d;
    }
    .gh-run-group:last-child {
      border-bottom: none;
    }
    .gh-run-group .action-run-row {
      border-bottom: none;
      border-radius: 0;
      cursor: pointer;
    }
    .gh-run-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 4px;
      background: transparent;
      color: #8b949e;
      transition: transform 0.15s ease, color 0.12s ease, background-color 0.12s ease;
    }
    .gh-run-toggle:hover {
      color: #e6edf3;
      background-color: rgba(177, 186, 196, 0.12);
    }
    .gh-run-toggle svg {
      transition: transform 0.15s ease;
      transform: rotate(-90deg);
    }
    .gh-run-toggle.is-expanded svg {
      transform: rotate(0deg);
    }
    .gh-run-steps {
      background-color: #0d1117;
      border-top: 1px solid #30363d;
      padding: 12px 16px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .gh-run-steps-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 12px;
      color: #8b949e;
    }
    .gh-step-card {
      border: 1px solid #30363d;
      border-radius: 6px;
      background-color: #161b22;
      overflow: hidden;
    }
    .gh-step-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 12px;
      border: 0;
      background: transparent;
      color: #e6edf3;
      font-size: 13px;
      font-weight: 500;
      text-align: left;
      transition: background-color 0.12s ease;
    }
    .gh-step-trigger:hover {
      background-color: rgba(177, 186, 196, 0.08);
    }
    .gh-step-trigger-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .gh-step-chevron {
      display: inline-flex;
      color: #8b949e;
      transition: transform 0.15s ease;
      transform: rotate(-90deg);
    }
    .gh-step-trigger.is-open .gh-step-chevron {
      transform: rotate(0deg);
    }
    .gh-step-status-icon {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
    }
    .gh-step-status-icon.status-success { color: #3fb950; }
    .gh-step-status-icon.status-failure { color: #f85149; }
    .gh-step-status-icon.status-skipped { color: #8b949e; }
    .gh-step-status-icon.status-pending,
    .gh-step-status-icon.status-running { color: #d29922; }
    .gh-step-log-wrap {
      border-top: 1px solid #30363d;
      padding: 10px;
      background-color: #0d1117;
    }
    .gh-code-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 1px 6px;
      border-radius: 4px;
      background-color: rgba(88, 166, 255, 0.12);
      color: #58a6ff;
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      font-size: 12px;
    }
    .gh-status-dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    @media (max-width: 900px) {
      .gh-actions-layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `;
  document.head.appendChild(style);
}

function normalizeStatus(status) {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'completed' || s === 'passed') return 'success';
  if (s === 'failed' || s === 'error') return 'failure';
  if (s === 'in_progress') return 'running';
  return s;
}

function statusIcon(status) {
  const norm = normalizeStatus(status);
  if (norm === 'success') return icon('check', 16);
  if (norm === 'failure') return icon('x', 16);
  if (norm === 'skipped') {
    return `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm3.25-.75a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5Z"/></svg>`;
  }
  return `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm7-3.25v3.5a.75.75 0 0 1-1.5 0v-3.5a.75.75 0 0 1 1.5 0ZM8 12a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/></svg>`;
}

function statusBadgeClass(status) {
  const norm = normalizeStatus(status);
  if (norm === 'success') return 'badge-success';
  if (norm === 'failure') return 'badge-danger';
  if (norm === 'running' || norm === 'pending') return 'badge-accent';
  return 'badge-muted';
}

function classifyLogLine(line) {
  if (/\b(error|fail|failed|fatal|exception|exit code [1-9])\b/i.test(line)) return ' is-error';
  if (/\b(warn|warning|skipped)\b/i.test(line)) return ' is-warning';
  if (/\b(pass|passed|succeeded|success|completed cleanly|-> ok)\b/i.test(line)) return ' is-success';
  return '';
}

function renderStepLogPanel(runId, stepIdx, step) {
  const rawLog = typeof step.log === 'string' && step.log.length > 0
    ? step.log
    : 'No log output recorded for this step.';
  const lines = rawLog.split('\n');
  const normStatus = normalizeStatus(step.status);

  return `
    <div class="log-panel" data-log-panel="${esc(runId)}:${stepIdx}">
      <div class="log-panel-header">
        <span class="flex items-center gap-2">
          <span class="gh-step-status-icon status-${esc(normStatus)}">${statusIcon(normStatus)}</span>
          <span>${esc(step.name || `Step ${stepIdx + 1}`)}</span>
          <span class="badge ${statusBadgeClass(normStatus)}">${esc(normStatus)}</span>
        </span>
        <button
          type="button"
          class="btn btn-sm"
          data-action="copy-log"
          data-run-id="${esc(runId)}"
          data-step-idx="${stepIdx}"
          title="Copy step log"
        >Copy log</button>
      </div>
      <div class="log-panel-body">
        ${lines.map((line, i) => `
          <div class="log-line${classifyLogLine(line)}">
            <span class="log-line-num">${i + 1}</span>
            <span class="log-line-text">${esc(line)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

export async function renderActions(el, owner, repo) {
  if (!el) return;
  ensureStyles();

  const repoBase = `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  el.innerHTML = `
    <div class="gh-repo-shell">
      <div id="repo-header-mount"></div>
      <div class="gh-container">
        <div class="gh-card" style="padding:24px;color:#8b949e;">Loading workflow runs...</div>
      </div>
    </div>
  `;

  const [repoData, actionsRes] = await Promise.all([
    api(repoBase),
    api(`${repoBase}/actions`)
  ]);

  let runs = Array.isArray(actionsRes)
    ? actionsRes
    : (Array.isArray(actionsRes?.runs) ? actionsRes.runs : (Array.isArray(actionsRes?.actions) ? actionsRes.actions : []));

  const workflowSet = new Set(Array.isArray(actionsRes?.workflows) ? actionsRes.workflows : []);
  for (const r of runs) {
    if (r?.workflow) workflowSet.add(r.workflow);
  }
  if (workflowSet.size === 0) {
    workflowSet.add(`${repoData?.name || repo} CI`);
  }
  let workflows = Array.from(workflowSet);

  const branches = Array.isArray(repoData?.branches) && repoData.branches.length > 0
    ? repoData.branches
    : [repoData?.defaultBranch || 'main'];

  const state = {
    selectedWorkflow: 'all',
    selectedStatus: 'all',
    searchQuery: '',
    dispatchWorkflow: workflows[0] || `${repoData?.name || repo} CI`,
    dispatchBranch: repoData?.defaultBranch || branches[0] || 'main',
    simulateFailure: false,
    dispatching: false,
    expandedRunIds: new Set(runs[0]?.id ? [runs[0].id] : []),
    openStepKeys: new Set()
  };

  function ensureDefaultOpenStep(run) {
    if (!run || !Array.isArray(run.steps) || run.steps.length === 0) return;
    const prefix = `${run.id}:`;
    const alreadyOpen = Array.from(state.openStepKeys).some((k) => k.startsWith(prefix));
    if (alreadyOpen) return;
    const failIdx = run.steps.findIndex((s) => normalizeStatus(s.status) === 'failure');
    const targetIdx = failIdx >= 0 ? failIdx : 0;
    state.openStepKeys.add(`${run.id}:${targetIdx}`);
  }

  if (runs[0]) ensureDefaultOpenStep(runs[0]);

  el.innerHTML = `
    <div class="gh-repo-shell">
      <div id="repo-header-mount"></div>
      <div class="gh-container">
        <div id="actions-content-mount"></div>
      </div>
    </div>
  `;

  const headerMount = el.querySelector('#repo-header-mount');
  const contentMount = el.querySelector('#actions-content-mount');

  function updateHeader() {
    renderRepoHeader(headerMount, repoData, 'actions', { actions: runs.length });
  }

  function getFilteredRuns() {
    const q = state.searchQuery.trim().toLowerCase();
    return runs.filter((run) => {
      if (state.selectedWorkflow !== 'all' && run.workflow !== state.selectedWorkflow) return false;
      if (state.selectedStatus !== 'all' && normalizeStatus(run.status) !== state.selectedStatus) return false;
      if (q) {
        const hay = `${run.workflow || ''} ${run.branch || ''} ${run.commit || ''} ${run.author || ''} ${run.id || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderRunRow(run) {
    const normStatus = normalizeStatus(run.status);
    const isExpanded = state.expandedRunIds.has(run.id);
    const steps = Array.isArray(run.steps) ? run.steps : [];
    const passedSteps = steps.filter((s) => normalizeStatus(s.status) === 'success').length;

    return `
      <div class="gh-run-group" data-run-id="${esc(run.id)}">
        <div class="action-run-row" data-action="toggle-run" data-run-id="${esc(run.id)}" role="button" tabindex="0" aria-expanded="${isExpanded}">
          <div class="action-run-main">
            <span class="action-run-status status-${esc(normStatus)}" title="${esc(normStatus)}">
              ${statusIcon(normStatus)}
            </span>
            <div style="min-width:0;flex:1;">
              <div class="flex items-center gap-2" style="flex-wrap:wrap;">
                <span class="action-run-title">${esc(run.workflow || 'Workflow run')}</span>
                <span class="badge ${statusBadgeClass(normStatus)}">${esc(normStatus)}</span>
              </div>
              <div class="action-run-meta">
                <span>#${esc(run.id)}</span>
                <span>•</span>
                <span>Triggered by <strong>${esc(run.author || owner)}</strong></span>
                <span>•</span>
                <span class="gh-code-pill">${icon('branch', 12)} ${esc(run.branch || 'main')}</span>
                ${run.commit ? `<span class="gh-code-pill">${icon('commit', 12)} ${esc(run.commit)}</span>` : ''}
                ${steps.length ? `<span>• ${passedSteps}/${steps.length} steps passed</span>` : ''}
              </div>
            </div>
          </div>
          <div class="action-run-right">
            <span>${esc(run.duration || '—')}</span>
            <span>${esc(timeAgo(run.createdAt))}</span>
            <button
              type="button"
              class="gh-run-toggle ${isExpanded ? 'is-expanded' : ''}"
              data-action="toggle-run"
              data-run-id="${esc(run.id)}"
              aria-label="${isExpanded ? 'Collapse run logs' : 'Expand run logs'}"
              aria-expanded="${isExpanded}"
            >
              ${icon('chevron', 16)}
            </button>
          </div>
        </div>
        ${isExpanded ? `
          <div class="gh-run-steps">
            <div class="gh-run-steps-bar">
              <span>${steps.length} workflow ${steps.length === 1 ? 'step' : 'steps'}</span>
              ${steps.length > 0 ? `
                <div class="flex items-center gap-2">
                  <button type="button" class="btn btn-sm" data-action="expand-all-steps" data-run-id="${esc(run.id)}">Expand all logs</button>
                  <button type="button" class="btn btn-sm" data-action="collapse-all-steps" data-run-id="${esc(run.id)}">Collapse all</button>
                </div>
              ` : ''}
            </div>
            ${steps.length === 0
              ? `<div class="text-muted text-small">No step logs recorded for this workflow run.</div>`
              : steps.map((step, idx) => {
                  const stepKey = `${run.id}:${idx}`;
                  const isOpen = state.openStepKeys.has(stepKey);
                  const stepStatus = normalizeStatus(step.status);
                  return `
                    <div class="gh-step-card">
                      <button
                        type="button"
                        class="gh-step-trigger ${isOpen ? 'is-open' : ''}"
                        data-action="toggle-step"
                        data-run-id="${esc(run.id)}"
                        data-step-idx="${idx}"
                        aria-expanded="${isOpen}"
                      >
                        <span class="gh-step-trigger-left">
                          <span class="gh-step-chevron">${icon('chevron', 14)}</span>
                          <span class="gh-step-status-icon status-${esc(stepStatus)}">${statusIcon(stepStatus)}</span>
                          <span>${esc(step.name || `Step ${idx + 1}`)}</span>
                        </span>
                        <span class="badge ${statusBadgeClass(stepStatus)}">${esc(stepStatus)}</span>
                      </button>
                      ${isOpen ? `
                        <div class="gh-step-log-wrap">
                          ${renderStepLogPanel(run.id, idx, step)}
                        </div>
                      ` : ''}
                    </div>
                  `;
                }).join('')
            }
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderView() {
    updateHeader();

    const filteredRuns = getFilteredRuns();
    const successCount = runs.filter((r) => normalizeStatus(r.status) === 'success').length;
    const failureCount = runs.filter((r) => normalizeStatus(r.status) === 'failure').length;

    contentMount.innerHTML = `
      <div class="gh-actions-layout">
        <aside class="gh-actions-sidebar" aria-label="Workflows">
          <div class="gh-actions-sidebar-title">Actions</div>
          <div class="gh-workflow-list">
            <button
              type="button"
              class="gh-workflow-item ${state.selectedWorkflow === 'all' ? 'is-active' : ''}"
              data-action="select-workflow"
              data-workflow="all"
            >
              <span class="gh-workflow-item-name">All workflows</span>
              <span class="badge badge-muted">${runs.length}</span>
            </button>
            ${workflows.map((wf) => {
              const count = runs.filter((r) => r.workflow === wf).length;
              return `
                <button
                  type="button"
                  class="gh-workflow-item ${state.selectedWorkflow === wf ? 'is-active' : ''}"
                  data-action="select-workflow"
                  data-workflow="${esc(wf)}"
                  title="${esc(wf)}"
                >
                  <span class="gh-workflow-item-name">${esc(wf)}</span>
                  <span class="badge badge-muted">${count}</span>
                </button>
              `;
            }).join('')}
          </div>
        </aside>

        <section class="gh-actions-main" aria-label="Workflow runs">
          <div class="gh-dispatch-card">
            <div class="gh-dispatch-fields">
              <div class="gh-dispatch-field">
                <label class="gh-dispatch-label" for="actions-dispatch-workflow">Workflow</label>
                <select id="actions-dispatch-workflow" class="select">
                  ${workflows.map((wf) => `
                    <option value="${esc(wf)}" ${state.dispatchWorkflow === wf ? 'selected' : ''}>${esc(wf)}</option>
                  `).join('')}
                </select>
              </div>
              <div class="gh-dispatch-field" style="max-width:200px;">
                <label class="gh-dispatch-label" for="actions-dispatch-branch">Use workflow from</label>
                <select id="actions-dispatch-branch" class="select">
                  ${branches.map((br) => `
                    <option value="${esc(br)}" ${state.dispatchBranch === br ? 'selected' : ''}>${esc(br)}</option>
                  `).join('')}
                </select>
              </div>
            </div>
            <div class="gh-dispatch-actions">
              <label class="gh-dispatch-check">
                <input type="checkbox" id="actions-simulate-failure" ${state.simulateFailure ? 'checked' : ''} />
                <span>Simulate failure</span>
              </label>
              <button
                type="button"
                id="actions-dispatch-btn"
                class="btn btn-primary"
                ${state.dispatching ? 'disabled' : ''}
              >
                ${icon('play', 16)}
                <span>${state.dispatching ? 'Running workflow...' : 'Run workflow'}</span>
              </button>
            </div>
          </div>

          <div class="gh-box">
            <div class="gh-runs-toolbar">
              <div class="gh-runs-filters">
                <button type="button" class="gh-filter-pill ${state.selectedStatus === 'all' ? 'is-active' : ''}" data-action="filter-status" data-status="all">
                  <span>All</span>
                  <span class="badge badge-muted">${runs.length}</span>
                </button>
                <button type="button" class="gh-filter-pill ${state.selectedStatus === 'success' ? 'is-active' : ''}" data-action="filter-status" data-status="success">
                  <span class="gh-status-dot" style="background:#3fb950;"></span>
                  <span>Success</span>
                  <span class="badge badge-muted">${successCount}</span>
                </button>
                <button type="button" class="gh-filter-pill ${state.selectedStatus === 'failure' ? 'is-active' : ''}" data-action="filter-status" data-status="failure">
                  <span class="gh-status-dot" style="background:#f85149;"></span>
                  <span>Failure</span>
                  <span class="badge badge-muted">${failureCount}</span>
                </button>
              </div>
              <div style="min-width:220px;flex:0 1 260px;">
                <input
                  type="search"
                  id="actions-search-input"
                  class="input"
                  value="${esc(state.searchQuery)}"
                  placeholder="Filter workflow runs..."
                  aria-label="Filter workflow runs"
                />
              </div>
            </div>

            ${filteredRuns.length === 0
              ? `<div style="padding:16px;">${emptyState(
                  'No workflow runs found',
                  runs.length === 0
                    ? 'Dispatch a workflow above to execute CI checks and inspect step logs.'
                    : 'No workflow runs match the current filters.',
                  runs.length > 0
                    ? '<button type="button" class="btn btn-sm" data-action="reset-filters">Clear filters</button>'
                    : ''
                )}</div>`
              : filteredRuns.map(renderRunRow).join('')
            }
          </div>
        </section>
      </div>
    `;

    bindEvents();
  }

  async function handleDispatch() {
    if (state.dispatching) return;
    state.dispatching = true;
    renderView();

    try {
      const payload = {
        workflow: state.dispatchWorkflow,
        branch: state.dispatchBranch,
        ...(state.simulateFailure ? { status: 'failure' } : {})
      };
      const res = await api(`${repoBase}/actions/dispatch`, {
        method: 'POST',
        body: payload
      });
      const createdRun = res?.run || res;
      if (createdRun && createdRun.id) {
        runs = [createdRun, ...runs.filter((r) => r.id !== createdRun.id)];
        if (createdRun.workflow && !workflows.includes(createdRun.workflow)) {
          workflows = [...workflows, createdRun.workflow];
        }
        state.selectedWorkflow = 'all';
        state.selectedStatus = 'all';
        state.expandedRunIds.add(createdRun.id);
        ensureDefaultOpenStep(createdRun);
      } else {
        const refreshed = await api(`${repoBase}/actions`);
        runs = Array.isArray(refreshed) ? refreshed : (refreshed?.runs || runs);
      }
      toast(
        `Workflow "${createdRun?.workflow || state.dispatchWorkflow}" dispatched on ${createdRun?.branch || state.dispatchBranch}`,
        normalizeStatus(createdRun?.status) === 'failure' ? 'warning' : 'success'
      );
    } catch (err) {
      toast(err?.message || 'Failed to dispatch workflow', 'error');
    } finally {
      state.dispatching = false;
      renderView();
    }
  }

  function bindEvents() {
    const wfSelect = contentMount.querySelector('#actions-dispatch-workflow');
    if (wfSelect) {
      wfSelect.addEventListener('change', (e) => {
        state.dispatchWorkflow = e.target.value;
      });
    }

    const brSelect = contentMount.querySelector('#actions-dispatch-branch');
    if (brSelect) {
      brSelect.addEventListener('change', (e) => {
        state.dispatchBranch = e.target.value;
      });
    }

    const failCheck = contentMount.querySelector('#actions-simulate-failure');
    if (failCheck) {
      failCheck.addEventListener('change', (e) => {
        state.simulateFailure = Boolean(e.target.checked);
      });
    }

    const dispatchBtn = contentMount.querySelector('#actions-dispatch-btn');
    if (dispatchBtn) {
      dispatchBtn.addEventListener('click', handleDispatch);
    }

    const searchInput = contentMount.querySelector('#actions-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        state.searchQuery = e.target.value;
        renderView();
        const nextInput = contentMount.querySelector('#actions-search-input');
        if (nextInput) {
          nextInput.focus();
          if (typeof pos === 'number') nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    contentMount.querySelectorAll('[data-action="select-workflow"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedWorkflow = btn.getAttribute('data-workflow') || 'all';
        if (state.selectedWorkflow !== 'all') {
          state.dispatchWorkflow = state.selectedWorkflow;
        }
        renderView();
      });
    });

    contentMount.querySelectorAll('[data-action="filter-status"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedStatus = btn.getAttribute('data-status') || 'all';
        renderView();
      });
    });

    contentMount.querySelectorAll('[data-action="reset-filters"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedWorkflow = 'all';
        state.selectedStatus = 'all';
        state.searchQuery = '';
        renderView();
      });
    });

    contentMount.querySelectorAll('.action-run-row[data-action="toggle-run"]').forEach((row) => {
      const toggle = (e) => {
        if (e.target.closest('a')) return;
        const runId = row.getAttribute('data-run-id');
        if (!runId) return;
        if (state.expandedRunIds.has(runId)) {
          state.expandedRunIds.delete(runId);
        } else {
          state.expandedRunIds.add(runId);
          const runObj = runs.find((r) => r.id === runId);
          ensureDefaultOpenStep(runObj);
        }
        renderView();
      };
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', (e) => {
        if (e.target !== row) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle(e);
        }
      });
    });

    contentMount.querySelectorAll('[data-action="toggle-step"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const runId = btn.getAttribute('data-run-id');
        const stepIdx = btn.getAttribute('data-step-idx');
        const key = `${runId}:${stepIdx}`;
        if (state.openStepKeys.has(key)) state.openStepKeys.delete(key);
        else state.openStepKeys.add(key);
        renderView();
      });
    });

    contentMount.querySelectorAll('[data-action="expand-all-steps"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const runId = btn.getAttribute('data-run-id');
        const runObj = runs.find((r) => r.id === runId);
        (runObj?.steps || []).forEach((_, idx) => state.openStepKeys.add(`${runId}:${idx}`));
        renderView();
      });
    });

    contentMount.querySelectorAll('[data-action="collapse-all-steps"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const runId = btn.getAttribute('data-run-id');
        const prefix = `${runId}:`;
        for (const key of Array.from(state.openStepKeys)) {
          if (key.startsWith(prefix)) state.openStepKeys.delete(key);
        }
        renderView();
      });
    });

    contentMount.querySelectorAll('[data-action="copy-log"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const runId = btn.getAttribute('data-run-id');
        const stepIdx = Number(btn.getAttribute('data-step-idx'));
        const runObj = runs.find((r) => r.id === runId);
        const logText = runObj?.steps?.[stepIdx]?.log || '';
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(logText);
            toast('Step log copied to clipboard', 'success');
          } else {
            toast('Clipboard API unavailable', 'warning');
          }
        } catch {
          toast('Failed to copy step log', 'error');
        }
      });
    });
  }

  renderView();
}
