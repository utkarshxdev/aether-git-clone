const gitEngine = require('./gitEngine');

const RULES = [
  {
    id: 'secret-aws-key',
    category: 'Secret scanning',
    severity: 'critical',
    title: 'Potential AWS Access Key ID',
    regex: /\bAKIA[0-9A-Z]{16}\b/,
    remediation: 'Revoke this key in AWS IAM and move credentials into environment secrets.'
  },
  {
    id: 'secret-pat-token',
    category: 'Secret scanning',
    severity: 'critical',
    title: 'Exposed Personal Access Token (ghp_/sk-)',
    regex: /\b(?:ghp_[a-zA-Z0-9]{20,}|sk-[a-zA-Z0-9]{20,}|sb_secret_[a-zA-Z0-9_-]{12,})\b/,
    remediation: 'Rotate the leaked token immediately and never commit tokens to Git history.'
  },
  {
    id: 'secret-private-key',
    category: 'Secret scanning',
    severity: 'critical',
    title: 'Hardcoded Private Key Material',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    remediation: 'Remove the private key from the repository and use a secret manager.'
  },
  {
    id: 'code-eval-sink',
    category: 'Code scanning',
    severity: 'high',
    title: 'Dynamic code execution via eval() / new Function()',
    regex: /\b(?:eval\s*\(|new\s+Function\s*\()/,
    remediation: 'Avoid evaluating dynamic strings; use structured parsing or safe dispatch.'
  },
  {
    id: 'code-dom-xss',
    category: 'Code scanning',
    severity: 'medium',
    title: 'Potential DOM XSS sink (.innerHTML)',
    regex: /\.innerHTML\s*=[^=]/,
    remediation: 'Escape untrusted values before inserting HTML or prefer textContent.'
  },
  {
    id: 'code-shell-exec',
    category: 'Code scanning',
    severity: 'medium',
    title: 'Command execution sink (exec / system)',
    regex: /\b(?:child_process\.exec\s*\(|execSync\s*\(|os\.system\s*\()/,
    remediation: 'Prefer parameterized APIs such as execFile with argument arrays.'
  }
];

function scanRepository(repo) {
  gitEngine.ensureBranchTrees(repo);
  const def = repo.defaultBranch || 'main';
  const files = gitEngine.getBranchFiles(repo, def);
  const alerts = [];

  const filePaths = Object.keys(files).sort();
  const hasSecurityPolicy = filePaths.some(p => p.toLowerCase() === 'security.md' || p.toLowerCase() === '.github/security.md');
  const hasPkgJson = filePaths.find(p => p.toLowerCase() === 'package.json');

  for (const filePath of filePaths) {
    const content = String(files[filePath] ?? '');
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const rule of RULES) {
        if (rule.regex.test(line)) {
          alerts.push({
            id: `${rule.id}:${filePath}:${i + 1}`,
            ruleId: rule.id,
            category: rule.category,
            severity: rule.severity,
            title: rule.title,
            path: filePath,
            line: i + 1,
            snippet: line.trim().slice(0, 140),
            remediation: rule.remediation
          });
        }
      }
    }
  }

  let dependabotAlerts = [];
  if (hasPkgJson) {
    try {
      const pkg = JSON.parse(String(files[hasPkgJson]));
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      for (const [pkgName, ver] of Object.entries(deps)) {
        if (String(ver).includes('*') || String(ver).startsWith('http://')) {
          dependabotAlerts.push({
            package: pkgName,
            version: String(ver),
            severity: 'medium',
            title: `Unpinned or insecure dependency specifier (${ver})`
          });
        }
      }
    } catch {}
  }

  const dismissed = new Set(Array.isArray(repo.dismissedSecurityAlerts) ? repo.dismissedSecurityAlerts : []);
  const activeAlerts = alerts.map(a => ({ ...a, dismissed: dismissed.has(a.id) }));

  return {
    branch: def,
    filesScanned: filePaths.length,
    hasSecurityPolicy,
    alerts: activeAlerts,
    dependabotAlerts,
    openAlertCount: activeAlerts.filter(a => !a.dismissed).length + dependabotAlerts.length
  };
}

module.exports = { scanRepository };
