const crypto = require('crypto');

function getDefaultBranch(repo) {
  return (repo && repo.defaultBranch) || 'main';
}

function ensureBranchTrees(repo) {
  const def = getDefaultBranch(repo);
  if (!repo.branchTrees || typeof repo.branchTrees !== 'object') {
    repo.branchTrees = {};
  }
  if (!repo.branchTrees[def]) {
    repo.branchTrees[def] = { ...(repo.files || {}) };
  }
  if (!Array.isArray(repo.branches) || repo.branches.length === 0) {
    repo.branches = [def];
  }
  for (const b of repo.branches) {
    if (!repo.branchTrees[b]) {
      repo.branchTrees[b] = { ...repo.branchTrees[def] };
    }
  }
  if (!repo.branchBases || typeof repo.branchBases !== 'object') {
    repo.branchBases = {};
  }
  // Keep repo.files mirrored to default branch for backward compatibility
  repo.files = repo.branchTrees[def];
}

function getBranchFiles(repo, branch) {
  ensureBranchTrees(repo);
  const b = branch || getDefaultBranch(repo);
  return repo.branchTrees[b] || repo.branchTrees[getDefaultBranch(repo)] || {};
}

function setBranchFile(repo, branch, filePath, content) {
  ensureBranchTrees(repo);
  const b = branch || getDefaultBranch(repo);
  if (!repo.branchTrees[b]) {
    repo.branchTrees[b] = { ...repo.branchTrees[getDefaultBranch(repo)] };
  }
  if (!repo.branches.includes(b)) {
    repo.branches.push(b);
  }
  repo.branchTrees[b][filePath] = content;
  if (b === getDefaultBranch(repo)) {
    repo.files = repo.branchTrees[b];
  }
}

function deleteBranchFile(repo, branch, filePath) {
  ensureBranchTrees(repo);
  const b = branch || getDefaultBranch(repo);
  if (!repo.branchTrees[b]) return false;
  if (!Object.prototype.hasOwnProperty.call(repo.branchTrees[b], filePath)) return false;
  delete repo.branchTrees[b][filePath];
  if (b === getDefaultBranch(repo)) {
    repo.files = repo.branchTrees[b];
  }
  return true;
}

function deleteBranch(repo, branch) {
  ensureBranchTrees(repo);
  const def = getDefaultBranch(repo);
  if (!branch || branch === def) return false;
  const idx = (repo.branches || []).indexOf(branch);
  if (idx === -1 && !repo.branchTrees[branch]) return false;
  if (idx !== -1) repo.branches.splice(idx, 1);
  delete repo.branchTrees[branch];
  if (repo.branchBases) delete repo.branchBases[branch];
  if (repo.branchHeads) delete repo.branchHeads[branch];
  return true;
}

function createBranchFrom(repo, newBranch, fromBranch) {
  ensureBranchTrees(repo);
  const src = fromBranch || getDefaultBranch(repo);
  const snapshot = { ...getBranchFiles(repo, src) };
  if (!repo.branches.includes(newBranch)) {
    repo.branches.push(newBranch);
  }
  repo.branchTrees[newBranch] = snapshot;
  repo.branchBases[newBranch] = { baseBranch: src, baseFiles: { ...snapshot } };
}

/* Line-by-line LCS diff -> unified patch string + counts */
function computeUnifiedDiff(oldText = '', newText = '') {
  const a = String(oldText).split('\n');
  const b = String(newText).split('\n');
  const m = a.length;
  const n = b.length;

  // Guard huge files with simple line compare
  if (m * n > 250000) {
    const out = [`@@ -1,${m} +1,${n} @@`];
    a.forEach(l => out.push(`-${l}`));
    b.forEach(l => out.push(`+${l}`));
    return { patch: out.join('\n'), additions: n, deletions: m };
  }

  const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
    }
  }

  const ops = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      ops.push({ type: ' ', line: a[i] });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: '-', line: a[i] });
      i++;
    } else {
      ops.push({ type: '+', line: b[j] });
      j++;
    }
  }
  while (i < m) { ops.push({ type: '-', line: a[i++] }); }
  while (j < n) { ops.push({ type: '+', line: b[j++] }); }

  let additions = 0;
  let deletions = 0;
  for (const op of ops) {
    if (op.type === '+') additions++;
    else if (op.type === '-') deletions++;
  }
  if (additions === 0 && deletions === 0) {
    return { patch: '', additions: 0, deletions: 0 };
  }

  // Build compact context hunks (3 lines context)
  const lines = [`@@ -1,${m} +1,${n} @@`];
  const keep = new Uint8Array(ops.length);
  for (let idx = 0; idx < ops.length; idx++) {
    if (ops[idx].type !== ' ') {
      for (let k = Math.max(0, idx - 3); k <= Math.min(ops.length - 1, idx + 3); k++) {
        keep[k] = 1;
      }
    }
  }
  let skipped = false;
  for (let idx = 0; idx < ops.length; idx++) {
    if (keep[idx]) {
      lines.push(`${ops[idx].type}${ops[idx].line}`);
      skipped = false;
    } else if (!skipped) {
      lines.push('@@ ... @@');
      skipped = true;
    }
  }

  return { patch: lines.join('\n'), additions, deletions };
}

function compareBranches(repo, baseBranch, headBranch) {
  const baseFiles = getBranchFiles(repo, baseBranch);
  const headFiles = getBranchFiles(repo, headBranch);
  const allPaths = Array.from(new Set([...Object.keys(baseFiles), ...Object.keys(headFiles)])).sort();

  const filesChanged = [];
  let totalAdd = 0;
  let totalDel = 0;

  for (const p of allPaths) {
    const oldVal = Object.prototype.hasOwnProperty.call(baseFiles, p) ? String(baseFiles[p]) : null;
    const newVal = Object.prototype.hasOwnProperty.call(headFiles, p) ? String(headFiles[p]) : null;
    if (oldVal === newVal) continue;
    const { patch, additions, deletions } = computeUnifiedDiff(oldVal || '', newVal || '');
    filesChanged.push({
      path: p,
      status: oldVal === null ? 'added' : newVal === null ? 'deleted' : 'modified',
      additions,
      deletions,
      patch
    });
    totalAdd += additions;
    totalDel += deletions;
  }

  return { filesChanged, additions: totalAdd, deletions: totalDel };
}

function threeWayMerge(repo, baseBranch, headBranch) {
  ensureBranchTrees(repo);
  const target = { ...getBranchFiles(repo, baseBranch) };
  const source = { ...getBranchFiles(repo, headBranch) };
  const baseInfo = repo.branchBases && repo.branchBases[headBranch];
  const ancestor = (baseInfo && baseInfo.baseBranch === baseBranch && baseInfo.baseFiles)
    ? baseInfo.baseFiles
    : target;

  const allPaths = Array.from(new Set([
    ...Object.keys(ancestor),
    ...Object.keys(target),
    ...Object.keys(source)
  ])).sort();

  const merged = {};
  const conflicts = [];

  for (const p of allPaths) {
    const a = Object.prototype.hasOwnProperty.call(ancestor, p) ? String(ancestor[p]) : null;
    const t = Object.prototype.hasOwnProperty.call(target, p) ? String(target[p]) : null;
    const s = Object.prototype.hasOwnProperty.call(source, p) ? String(source[p]) : null;

    if (t === s) {
      if (t !== null) merged[p] = t;
    } else if (t === a) {
      // Unchanged on base -> take head change
      if (s !== null) merged[p] = s;
    } else if (s === a) {
      // Unchanged on head -> keep base change
      if (t !== null) merged[p] = t;
    } else {
      // Both branches modified the same file differently -> conflict!
      conflicts.push({
        path: p,
        conflictText: `<<<<<<< ${baseBranch}\n${t ?? ''}\n=======\n${s ?? ''}\n>>>>>>> ${headBranch}`
      });
    }
  }

  if (conflicts.length > 0) {
    return { ok: false, conflicts };
  }

  repo.branchTrees[baseBranch] = merged;
  if (baseBranch === getDefaultBranch(repo)) {
    repo.files = merged;
  }
  return { ok: true, mergedFiles: merged };
}

function makeSha() {
  return crypto.randomBytes(4).toString('hex').slice(0, 7);
}

module.exports = {
  ensureBranchTrees,
  getBranchFiles,
  setBranchFile,
  deleteBranchFile,
  deleteBranch,
  createBranchFrom,
  computeUnifiedDiff,
  compareBranches,
  threeWayMerge,
  makeSha
};
