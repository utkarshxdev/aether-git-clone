const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_KEY || process.env.SUPABASE_ANON_KEY || '';
const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

function id(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function defaultDB() {
  const now = new Date().toISOString();
  return {
    currentUser: 'utkarsh',
    users: [
      {
        login: 'utkarsh',
        name: 'Utkarsh Bhatnagar',
        avatar: 'https://api.dicebear.com/9.x/identicon/svg?seed=utkarsh',
        bio: 'Building systems from silicon to autonomous civilizations.',
        location: 'India',
        company: 'Aether Labs',
        followers: 128,
        following: 24,
        website: 'https://github.com/utkarsh',
        pinned: ['aether-zero', 'civ-2030']
      },
      {
        login: 'octocat',
        name: 'The Octocat',
        avatar: 'https://api.dicebear.com/9.x/identicon/svg?seed=octocat',
        bio: 'Mascot & code reviewer.',
        location: 'San Francisco',
        company: 'GitHub',
        followers: 9999,
        following: 9,
        website: 'https://github.com',
        pinned: ['hello-world']
      },
      {
        login: 'linus',
        name: 'Linus Torvalds',
        avatar: 'https://api.dicebear.com/9.x/identicon/svg?seed=linus',
        bio: 'Kernel maintainer.',
        location: 'Portland, OR',
        company: 'Linux Foundation',
        followers: 180000,
        following: 0,
        website: 'https://kernel.org',
        pinned: []
      }
    ],
    orgs: [
      {
        login: 'aether-labs',
        name: 'Aether Labs',
        description: 'Open-source silicon, compilers, and autonomous agent worlds.',
        members: ['utkarsh', 'octocat'],
        repos: ['aether-zero', 'civ-2030']
      }
    ],
    repos: [
      {
        id: 'repo_1',
        owner: 'utkarsh',
        name: 'aether-zero',
        fullName: 'utkarsh/aether-zero',
        description: 'From-scratch 64-bit Verilog CPU, 5-stage pipeline, Aether compiler, verifier & multitasking OS.',
        language: 'Verilog',
        languageColor: '#b2b7f8',
        visibility: 'public',
        defaultBranch: 'main',
        branches: ['main', 'pipeline-l1-cache', 'self-host-jit'],
        stars: 1420,
        forks: 189,
        watchers: 64,
        starredBy: ['octocat'],
        topics: ['verilog', 'osdev', 'compiler', 'risc', 'cpu'],
        updatedAt: now,
        license: 'MIT',
        files: {
          'README.md': '# AETHER-ZERO\n\nA 5-layer computing stack built from scratch:\n\n- **Silicon**: 64-bit Verilog CPU + 5-stage pipeline & L1 I$/D$ caches\n- **Verifier**: Static CFG & privilege isolation checker\n- **Compiler**: Custom `.ae` language compiler + in-OS self-hosting JIT\n- **OS**: Preemptive multitasking kernel + native macOS GPU window\n- **World**: 100 autonomous citizens (2026 -> 2030) with Q8 neural brains\n\n```bash\nmake gui\nmake test-all\n```\n',
          'Makefile': 'all: run\n\nrun:\n\tvvp build/aether_sim.vvp +HEX=build/universe.hex\n\ngui:\n\t./build/aether_gui build/aether_shm.bin\n',
          'rtl/aether_cpu.v': 'module aether_cpu(\n    input wire clk,\n    input wire rst,\n    output reg halted\n);\n    reg [63:0] regs [0:31];\n    reg [63:0] pc;\n    always @(posedge clk) begin\n        if (rst) begin pc <= 0; halted <= 0; end\n    end\nendmodule\n',
          'compiler/aetherc.c': '#include <stdio.h>\nint main(int argc, char **argv) {\n    printf("[aetherc] Compiling %s\\n", argc > 1 ? argv[1] : "");\n    return 0;\n}\n',
          'os/universe.ae': 'fn kmain() {\n    kputs("AETHER-ZERO Booted\\n");\n    return 0;\n}\n'
        },
        commits: [
          { sha: '9f8e7d6', message: 'feat: integrate in-OS self-hosting JIT into kali-sh', author: 'utkarsh', date: now },
          { sha: '4c3b2a1', message: 'feat: add 5-stage pipelined CPU with L1 I$/D$ caches', author: 'utkarsh', date: now },
          { sha: '1a2b3c4', message: 'init: custom AETHER-64 ISA, verifier, and microkernel', author: 'utkarsh', date: now }
        ],
        languages: { Verilog: 42, C: 33, Aether: 20, Swift: 5 },
        releases: [
          { tag: 'v2.0.0', name: 'Milestone 5: Neural Brains + Pipeline', body: 'Adds 5-stage pipelined CPU, self-hosting compiler, and 100 Q8 neural citizens.', author: 'utkarsh', date: now }
        ],
        wiki: [
          { slug: 'Home', title: 'Home', content: '# AETHER-ZERO Wiki\n\nWelcome to the architecture reference for AETHER-64.' },
          { slug: 'ISA-Spec', title: 'ISA Spec', content: '## Register Set\n\n`x0` hardwired to 0, `x1` link register, `x2` stack pointer, `x10..x17` args.' }
        ]
      },
      {
        id: 'repo_2',
        owner: 'utkarsh',
        name: 'civ-2030',
        fullName: 'utkarsh/civ-2030',
        description: 'Autonomous 100-citizen civilization simulation from 2026 to 2030 with emergent businesses & policies.',
        language: 'Python',
        languageColor: '#3572A5',
        visibility: 'public',
        defaultBranch: 'main',
        branches: ['main', 'neural-policy'],
        stars: 642,
        forks: 73,
        watchers: 31,
        starredBy: [],
        topics: ['abm', 'ai', 'simulation', 'economics'],
        updatedAt: now,
        license: 'Apache-2.0',
        files: {
          'README.md': '# Civ 2030\n\n100 autonomous citizens navigating AI automation from 2026 to 2030.\n',
          'sim/engine.py': 'class Citizen:\n    def __init__(self, cid, wealth, tech):\n        self.cid = cid\n        self.wealth = wealth\n        self.tech = tech\n'
        },
        commits: [
          { sha: 'b7e4102', message: 'feat: combinatorial discovery engine', author: 'utkarsh', date: now }
        ],
        languages: { Python: 78, JavaScript: 22 },
        releases: [],
        wiki: []
      },
      {
        id: 'repo_3',
        owner: 'octocat',
        name: 'hello-world',
        fullName: 'octocat/hello-world',
        description: 'My first repository on GitHub Clone!',
        language: 'JavaScript',
        languageColor: '#f1e05a',
        visibility: 'public',
        defaultBranch: 'main',
        branches: ['main'],
        stars: 2450,
        forks: 1920,
        watchers: 112,
        starredBy: ['utkarsh'],
        topics: ['demo', 'starter'],
        updatedAt: now,
        license: 'MIT',
        files: {
          'README.md': '# Hello World!\n\nThis is a sample repository running live on Vercel + Supabase.\n',
          'index.js': 'console.log("Hello, GitHub Clone!");\n'
        },
        commits: [
          { sha: '7fd1a60', message: 'Merge pull request #6 from Spaceghost/patch-1', author: 'octocat', date: now }
        ],
        languages: { JavaScript: 100 },
        releases: [],
        wiki: []
      }
    ],
    issues: [
      {
        id: 'iss_1',
        number: 1,
        repo: 'utkarsh/aether-zero',
        title: 'Add branch predictor to 5-stage pipelined CPU',
        body: 'Right now taken branches flush IF/ID and ID/EX unconditionally. A 2-bit saturating BTB should cut stall cycles significantly.',
        author: 'octocat',
        state: 'open',
        labels: [{ name: 'enhancement', color: '#a2eeef' }, { name: 'rtl', color: '#b2b7f8' }],
        comments: [
          { id: 'c1', author: 'utkarsh', body: 'Good call! Let us benchmark CPI before and after adding a 64-entry BHT.', createdAt: now }
        ],
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'iss_2',
        number: 2,
        repo: 'utkarsh/aether-zero',
        title: 'Document CSR_TIMECMP and MPU fault trap codes',
        body: 'Add a table for `scause` values (`1=syscall`, `2=exec_mpu`, `3=data_mpu`, `4=priv`, `16=timer_irq`).',
        author: 'utkarsh',
        state: 'closed',
        labels: [{ name: 'documentation', color: '#0075ca' }],
        comments: [],
        createdAt: now,
        updatedAt: now
      }
    ],
    pulls: [
      {
        id: 'pr_1',
        number: 3,
        repo: 'utkarsh/aether-zero',
        title: 'Invalidate L1 I$ line on store for JIT coherence',
        body: 'Ensures self-hosting code emitted into User RAM is immediately visible to the instruction fetch stage on the pipelined CPU.',
        author: 'utkarsh',
        state: 'open',
        head: 'self-host-jit',
        base: 'main',
        additions: 14,
        deletions: 2,
        filesChanged: [
          {
            path: 'rtl/aether_pipe_cpu.v',
            patch: '@@ -295,6 +295,9 @@\n mem[mem_ea[18:2]] <= ex_mem_store_val[31:0];\n mem[mem_ea[18:2] + 17\'d1] <= ex_mem_store_val[63:32];\n+// Keep L1 I$ coherent with JIT writes\n+ic_valid[mem_ea[7:2]] <= 1\'b0;\n+ic_valid[mem_ea[7:2] + 6\'d1] <= 1\'b0;\n if (mem_ea[2] == 1\'b0) begin'
          }
        ],
        comments: [
          { id: 'pc1', author: 'octocat', body: 'LGTM! Verified with `make selfhost` on `aether_pipe.vvp`.', createdAt: now }
        ],
        createdAt: now,
        updatedAt: now
      }
    ],
    actions: [
      {
        id: 'run_1',
        repo: 'utkarsh/aether-zero',
        workflow: 'AETHER-ZERO Full Verification',
        branch: 'main',
        commit: '9f8e7d6',
        status: 'success',
        duration: '24s',
        author: 'utkarsh',
        createdAt: now,
        steps: [
          { name: 'Compile Verilog RTL & VPI', status: 'success', log: 'iverilog -g2012 -Wall rtl/aether_cpu.v rtl/aether_pipe_cpu.v -> OK' },
          { name: 'Run Hardware MPU Fault Test', status: 'success', log: '[TEST PASS] Hardware MPU blocked user read from Kernel RAM (scause=3)' },
          { name: 'Run In-OS Self-Hosting Compiler', status: 'success', log: '[TEST PASS] fib(12)=144, sum_sq(10)=385' },
          { name: 'Run 100 Q8 Neural Brains', status: 'success', log: 'SynapticUpdates=897 CulturalImitations=153 FinalFirms=67' }
        ]
      }
    ],
    discussions: [
      {
        id: 'disc_1',
        repo: 'utkarsh/aether-zero',
        category: 'Ideas',
        title: 'Should we add a 2-core SMP memory bus?',
        author: 'utkarsh',
        body: 'Thinking about adding a second Verilog core and MESI cache coherence protocol next.',
        upvotes: 18,
        replies: [
          { id: 'dr1', author: 'linus', body: 'Start with a simple snooping write-invalidate bus before scaling.', createdAt: now }
        ],
        createdAt: now
      }
    ],
    notifications: [
      { id: 'n1', repo: 'utkarsh/aether-zero', title: 'Add branch predictor to 5-stage pipelined CPU', reason: 'comment', unread: true, target: '#/utkarsh/aether-zero/issues/1', createdAt: now },
      { id: 'n2', repo: 'utkarsh/aether-zero', title: 'Invalidate L1 I$ line on store for JIT coherence', reason: 'review_requested', unread: true, target: '#/utkarsh/aether-zero/pull/3', createdAt: now }
    ],
    gists: [
      {
        id: 'gist_1',
        owner: 'utkarsh',
        filename: 'fnv1a.ae',
        description: '64-bit FNV-1a hash in Aether language',
        language: 'Aether',
        content: 'fn hash64(ptr, len) {\n    let h = 1469598103;\n    let i = 0;\n    while (i < len) {\n        h = (h ^ mem8[ptr + i]) * 16777619;\n        i = i + 1;\n    }\n    return h;\n}\n',
        createdAt: now
      }
    ]
  };
}

let cache = null;
let dirty = false;

async function supabaseHeaders(extra = {}) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

async function syncFromSupabase() {
  if (!HAS_SUPABASE) return loadDB();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/app_state?id=eq.main&select=data`, {
    headers: await supabaseHeaders()
  });
  if (!res.ok) {
    throw new Error(`Supabase read failed: HTTP ${res.status}`);
  }
  const rows = await res.json();
  if (Array.isArray(rows) && rows.length > 0 && rows[0].data) {
    cache = rows[0].data;
    dirty = false;
    return cache;
  }
  cache = defaultDB();
  dirty = true;
  await flushPending();
  return cache;
}

async function flushPending() {
  if (!HAS_SUPABASE || !dirty || !cache) return;
  const payload = [{ id: 'main', data: cache, updated_at: new Date().toISOString() }];
  const res = await fetch(`${SUPABASE_URL}/rest/v1/app_state`, {
    method: 'POST',
    headers: await supabaseHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Supabase write failed: HTTP ${res.status} ${txt}`);
  }
  dirty = false;
}

function loadDB() {
  if (cache) return cache;
  if (HAS_SUPABASE) {
    cache = defaultDB();
    return cache;
  }
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    cache = defaultDB();
    saveDB(cache);
    return cache;
  }
  cache = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  return cache;
}

function saveDB(db) {
  cache = db || cache || defaultDB();
  dirty = true;
  if (HAS_SUPABASE) return;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(cache, null, 2));
}

function sendJSON(res, code, data) {
  const body = JSON.stringify(data);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch (e) { resolve({}); }
    });
    req.on('error', reject);
  });
}

module.exports = {
  loadDB,
  saveDB,
  sendJSON,
  readBody,
  id,
  defaultDB,
  syncFromSupabase,
  flushPending,
  HAS_SUPABASE
};
