const crypto = require('crypto');
const zlib = require('zlib');
const store = require('../store');
const gitEngine = require('./gitEngine');
const { triggerRepoWebhooks } = require('./webhookEngine');

const ZERO_SHA = '0'.repeat(40);
const FLUSH_PKT = Buffer.from('0000', 'ascii');
const TYPE_TO_NUM = { commit: 1, tree: 2, blob: 3, tag: 4 };
const NUM_TO_TYPE = { 1: 'commit', 2: 'tree', 3: 'blob', 4: 'tag' };

function pktLine(data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
  const len = (buf.length + 4).toString(16).padStart(4, '0');
  return Buffer.concat([Buffer.from(len, 'ascii'), buf]);
}

function wrapSideBand(innerBuf, use64k = true) {
  const maxChunk = use64k ? 65500 : 996;
  const parts = [];
  for (let i = 0; i < innerBuf.length; i += maxChunk) {
    const chunk = innerBuf.subarray(i, Math.min(i + maxChunk, innerBuf.length));
    parts.push(pktLine(Buffer.concat([Buffer.from([1]), chunk])));
  }
  parts.push(FLUSH_PKT);
  return Buffer.concat(parts);
}

function makeGitObject(type, dataBuf) {
  const buf = Buffer.isBuffer(dataBuf) ? dataBuf : Buffer.from(dataBuf, 'utf8');
  const header = Buffer.from(`${type} ${buf.length}\0`, 'utf8');
  const raw = Buffer.concat([header, buf]);
  const sha = crypto.createHash('sha1').update(raw).digest('hex');
  return { sha, type, data: buf };
}

function buildTreeObjectFromFiles(filesMap, objMap) {
  const root = { dirs: new Map(), files: new Map() };
  const paths = Object.keys(filesMap || {});
  for (const p of paths) {
    const clean = String(p).replace(/^\/+/, '');
    if (!clean) continue;
    const parts = clean.split('/').filter(Boolean);
    if (parts.length === 0) continue;
    let node = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const d = parts[i];
      if (!node.dirs.has(d)) node.dirs.set(d, { dirs: new Map(), files: new Map() });
      node = node.dirs.get(d);
    }
    const content = filesMap[p];
    const buf = Buffer.isBuffer(content) ? content : Buffer.from(String(content ?? ''), 'utf8');
    const blobObj = makeGitObject('blob', buf);
    objMap.set(blobObj.sha, blobObj);
    node.files.set(parts[parts.length - 1], blobObj.sha);
  }

  function writeNode(node) {
    const entries = [];
    for (const [name, sha] of node.files.entries()) {
      entries.push({ mode: '100644', name, sha, sortKey: name });
    }
    for (const [name, child] of node.dirs.entries()) {
      const childSha = writeNode(child);
      entries.push({ mode: '40000', name, sha: childSha, sortKey: name + '/' });
    }
    entries.sort((a, b) => Buffer.compare(Buffer.from(a.sortKey, 'utf8'), Buffer.from(b.sortKey, 'utf8')));
    const chunks = [];
    for (const e of entries) {
      chunks.push(Buffer.from(`${e.mode} ${e.name}\0`, 'utf8'));
      chunks.push(Buffer.from(e.sha, 'hex'));
    }
    const treeObj = makeGitObject('tree', Buffer.concat(chunks));
    objMap.set(treeObj.sha, treeObj);
    return treeObj.sha;
  }

  return writeNode(root);
}

function formatCommitTimestamp(dateStr) {
  const ms = Date.parse(dateStr || '');
  const sec = Number.isFinite(ms) ? Math.floor(ms / 1000) : 1700000000;
  return `${sec} +0000`;
}

function findCommitTreeSha(commitDataBuf) {
  const m = commitDataBuf.toString('utf8').match(/^tree ([0-9a-f]{40})/m);
  return m ? m[1] : null;
}

/**
 * Reconstructs the complete Git object graph and branch refs for a repository,
 * preserving real pushed commit history in repo.gitObjects while synthesizing
 * deterministic commits for branches edited via the Web UI or seeded defaults.
 */
function buildRepoGitState(repo) {
  gitEngine.ensureBranchTrees(repo);
  const objMap = new Map();

  // Load any stored real git objects (e.g. from prior git pushes / binary blobs)
  if (repo.gitObjects && typeof repo.gitObjects === 'object') {
    for (const [sha, entry] of Object.entries(repo.gitObjects)) {
      if (entry && entry.type && typeof entry.b64 === 'string') {
        objMap.set(sha, {
          sha,
          type: entry.type,
          data: Buffer.from(entry.b64, 'base64')
        });
      }
    }
  }

  const branchList = Array.from(
    new Set([
      repo.defaultBranch || 'main',
      ...(Array.isArray(repo.branches) ? repo.branches : []),
      ...Object.keys(repo.branchTrees || {})
    ])
  ).filter(Boolean);

  const refs = {};
  for (const branch of branchList) {
    const files = gitEngine.getBranchFiles(repo, branch);
    const currentTreeSha = buildTreeObjectFromFiles(files, objMap);

    // If a stored branchHead matches the exact current tree SHA and exists in objMap, reuse it
    const savedHeadSha = repo.branchHeads && repo.branchHeads[branch];
    const savedHeadObj = savedHeadSha && objMap.get(savedHeadSha);
    if (savedHeadObj && savedHeadObj.type === 'commit' && findCommitTreeSha(savedHeadObj.data) === currentTreeSha) {
      refs[`refs/heads/${branch}`] = savedHeadSha;
      continue;
    }

    // Otherwise synthesize a deterministic commit for the current branchTree snapshot
    const commits = Array.isArray(repo.commits) ? repo.commits : [];
    const branchCommit = commits.find(c => !c.branch || c.branch === branch) || commits[0] || {};
    const author = branchCommit.author || repo.owner || 'aethergit';
    const email = `${String(author).replace(/[^a-zA-Z0-9._-]/g, '_')}@users.aethergit.local`;
    const when = formatCommitTimestamp(branchCommit.date || repo.updatedAt || repo.createdAt);
    const message = String(branchCommit.message || 'Initial commit').trim();

    const lines = [`tree ${currentTreeSha}`];
    if (savedHeadObj && savedHeadObj.type === 'commit') {
      lines.push(`parent ${savedHeadSha}`);
    }
    lines.push(`author ${author} <${email}> ${when}`);
    lines.push(`committer ${author} <${email}> ${when}`);
    const commitText = `${lines.join('\n')}\n\n${message}\n`;
    const commitObj = makeGitObject('commit', Buffer.from(commitText, 'utf8'));
    objMap.set(commitObj.sha, commitObj);
    refs[`refs/heads/${branch}`] = commitObj.sha;
  }

  return { objMap, refs, defaultBranch: repo.defaultBranch || 'main' };
}

function parseTreeEntries(treeBuf) {
  const entries = [];
  let p = 0;
  while (p < treeBuf.length) {
    const spaceIdx = treeBuf.indexOf(0x20, p);
    if (spaceIdx === -1) break;
    const mode = treeBuf.subarray(p, spaceIdx).toString('ascii');
    const nulIdx = treeBuf.indexOf(0x00, spaceIdx + 1);
    if (nulIdx === -1 || nulIdx + 21 > treeBuf.length) break;
    const name = treeBuf.subarray(spaceIdx + 1, nulIdx).toString('utf8');
    const sha = treeBuf.subarray(nulIdx + 1, nulIdx + 21).toString('hex');
    entries.push({ mode, name, sha });
    p = nulIdx + 21;
  }
  return entries;
}

function parseCommitObject(commitBuf) {
  const text = commitBuf.toString('utf8');
  const sepIdx = text.indexOf('\n\n');
  const headerPart = sepIdx >= 0 ? text.slice(0, sepIdx) : text;
  const message = sepIdx >= 0 ? text.slice(sepIdx + 2).trim() : '';
  let tree = null;
  const parents = [];
  let authorName = 'unknown';
  let dateIso = new Date().toISOString();

  for (const line of headerPart.split('\n')) {
    if (line.startsWith('tree ')) {
      tree = line.slice(5).trim();
    } else if (line.startsWith('parent ')) {
      parents.push(line.slice(7).trim());
    } else if (line.startsWith('author ')) {
      const m = line.match(/^author (.+?) <([^>]*)> (\d+) ([+-]\d{4})$/);
      if (m) {
        authorName = m[1].trim();
        dateIso = new Date(Number(m[3]) * 1000).toISOString();
      }
    }
  }
  return { tree, parents, author: authorName, date: dateIso, message };
}

function collectReachableObjects(wantShas, haveShas, objMap) {
  const excluded = new Set();
  const excludeQueue = [...haveShas];
  while (excludeQueue.length > 0) {
    const sha = excludeQueue.pop();
    if (!sha || excluded.has(sha)) continue;
    const obj = objMap.get(sha);
    if (!obj) continue;
    excluded.add(sha);
    if (obj.type === 'commit') {
      const parsed = parseCommitObject(obj.data);
      if (parsed.tree) excludeQueue.push(parsed.tree);
      for (const p of parsed.parents) excludeQueue.push(p);
    } else if (obj.type === 'tree') {
      for (const e of parseTreeEntries(obj.data)) {
        excludeQueue.push(e.sha);
      }
    }
  }

  const visited = new Set();
  const out = [];
  const queue = [...wantShas];
  while (queue.length > 0) {
    const sha = queue.pop();
    if (!sha || visited.has(sha) || excluded.has(sha)) continue;
    const obj = objMap.get(sha);
    if (!obj) continue;
    visited.add(sha);
    out.push(obj);
    if (obj.type === 'commit') {
      const parsed = parseCommitObject(obj.data);
      if (parsed.tree) queue.push(parsed.tree);
      for (const p of parsed.parents) queue.push(p);
    } else if (obj.type === 'tree') {
      for (const e of parseTreeEntries(obj.data)) {
        queue.push(e.sha);
      }
    }
  }
  return out;
}

function encodePackObjHeader(typeNum, len) {
  const bytes = [];
  let n = len;
  let first = (typeNum << 4) | (n & 0x0f);
  n = Math.floor(n / 16);
  if (n > 0) first |= 0x80;
  bytes.push(first);
  while (n > 0) {
    let b = n & 0x7f;
    n = Math.floor(n / 128);
    if (n > 0) b |= 0x80;
    bytes.push(b);
  }
  return Buffer.from(bytes);
}

function buildPackfile(objects) {
  const header = Buffer.alloc(12);
  header.write('PACK', 0, 4, 'ascii');
  header.writeUInt32BE(2, 4);
  header.writeUInt32BE(objects.length, 8);

  const chunks = [header];
  for (const obj of objects) {
    const typeNum = TYPE_TO_NUM[obj.type];
    if (!typeNum) continue;
    chunks.push(encodePackObjHeader(typeNum, obj.data.length));
    chunks.push(zlib.deflateSync(obj.data));
  }

  const body = Buffer.concat(chunks);
  const checksum = crypto.createHash('sha1').update(body).digest();
  return Buffer.concat([body, checksum]);
}

function parsePktStream(buf) {
  const packets = [];
  let p = 0;
  while (p + 4 <= buf.length) {
    const hex = buf.subarray(p, p + 4).toString('ascii');
    if (!/^[0-9a-f]{4}$/i.test(hex)) break;
    const len = parseInt(hex, 16);
    if (len === 0) {
      packets.push(null); // flush-pkt
      p += 4;
      // If a PACK immediately follows flush, stop reading pkt-lines
      if (p + 4 <= buf.length && buf.subarray(p, p + 4).toString('ascii') === 'PACK') {
        break;
      }
      continue;
    }
    if (len < 4 || p + len > buf.length) break;
    packets.push(buf.subarray(p + 4, p + len));
    p += len;
  }
  return { packets, restOffset: p };
}

function readDeltaVarint(buf, state) {
  let val = 0;
  let shift = 0;
  while (state.pos < buf.length) {
    const b = buf[state.pos++];
    val += (b & 0x7f) * Math.pow(2, shift);
    shift += 7;
    if ((b & 0x80) === 0) break;
  }
  return val;
}

function applyGitDelta(baseBuf, deltaBuf) {
  const state = { pos: 0 };
  const expectedSrc = readDeltaVarint(deltaBuf, state);
  const targetSize = readDeltaVarint(deltaBuf, state);
  if (expectedSrc !== baseBuf.length) {
    throw new Error(`Delta base size mismatch: expected ${expectedSrc}, got ${baseBuf.length}`);
  }

  const out = Buffer.allocUnsafe(targetSize);
  let outPos = 0;
  while (state.pos < deltaBuf.length) {
    const cmd = deltaBuf[state.pos++];
    if (cmd & 0x80) {
      let copyOffset = 0;
      let copySize = 0;
      if (cmd & 0x01) copyOffset |= deltaBuf[state.pos++];
      if (cmd & 0x02) copyOffset |= deltaBuf[state.pos++] << 8;
      if (cmd & 0x04) copyOffset |= deltaBuf[state.pos++] << 16;
      if (cmd & 0x08) copyOffset |= deltaBuf[state.pos++] << 24;
      if (cmd & 0x10) copySize |= deltaBuf[state.pos++];
      if (cmd & 0x20) copySize |= deltaBuf[state.pos++] << 8;
      if (cmd & 0x40) copySize |= deltaBuf[state.pos++] << 16;
      if (copySize === 0) copySize = 0x10000;
      baseBuf.copy(out, outPos, copyOffset, copyOffset + copySize);
      outPos += copySize;
    } else if (cmd > 0) {
      deltaBuf.copy(out, outPos, state.pos, state.pos + cmd);
      state.pos += cmd;
      outPos += cmd;
    } else {
      throw new Error('Invalid reserved delta instruction 0x00');
    }
  }
  if (outPos !== targetSize) {
    throw new Error(`Delta target size mismatch: expected ${targetSize}, got ${outPos}`);
  }
  return out;
}

function parsePackfile(packBuf, existingMap) {
  if (!packBuf || packBuf.length === 0) return new Map();
  if (packBuf.length < 32 || packBuf.subarray(0, 4).toString('ascii') !== 'PACK') {
    throw new Error('Invalid packfile header');
  }
  const version = packBuf.readUInt32BE(4);
  if (version !== 2 && version !== 3) {
    throw new Error(`Unsupported packfile version ${version}`);
  }
  const count = packBuf.readUInt32BE(8);
  const expectedSum = packBuf.subarray(packBuf.length - 20);
  const actualSum = crypto.createHash('sha1').update(packBuf.subarray(0, packBuf.length - 20)).digest();
  if (!expectedSum.equals(actualSum)) {
    throw new Error('Packfile checksum mismatch');
  }

  let pos = 12;
  const byOffset = new Map();
  const unpacked = new Map();
  const pendingRefDeltas = [];

  for (let i = 0; i < count; i++) {
    const entryStart = pos;
    let b = packBuf[pos++];
    const typeNum = (b >> 4) & 7;
    let size = b & 0x0f;
    let shift = 4;
    while (b & 0x80) {
      b = packBuf[pos++];
      size += (b & 0x7f) * Math.pow(2, shift);
      shift += 7;
    }

    let baseOffset = null;
    let baseSha = null;
    if (typeNum === 6) {
      let c = packBuf[pos++];
      let back = c & 0x7f;
      while (c & 0x80) {
        c = packBuf[pos++];
        back = ((back + 1) * 128) + (c & 0x7f);
      }
      baseOffset = entryStart - back;
    } else if (typeNum === 7) {
      baseSha = packBuf.subarray(pos, pos + 20).toString('hex');
      pos += 20;
    }

    const inflated = zlib.inflateSync(packBuf.subarray(pos), { info: true });
    pos += inflated.engine.bytesWritten;
    const payload = inflated.buffer;
    if (payload.length !== size) {
      throw new Error(`Inflated object size mismatch at index ${i}`);
    }

    if (NUM_TO_TYPE[typeNum]) {
      const obj = makeGitObject(NUM_TO_TYPE[typeNum], payload);
      byOffset.set(entryStart, obj);
      unpacked.set(obj.sha, obj);
    } else if (typeNum === 6) {
      const base = byOffset.get(baseOffset);
      if (!base) throw new Error(`Missing OFS_DELTA base at offset ${baseOffset}`);
      const fullData = applyGitDelta(base.data, payload);
      const obj = makeGitObject(base.type, fullData);
      byOffset.set(entryStart, obj);
      unpacked.set(obj.sha, obj);
    } else if (typeNum === 7) {
      const base = unpacked.get(baseSha) || (existingMap && existingMap.get(baseSha));
      if (base) {
        const fullData = applyGitDelta(base.data, payload);
        const obj = makeGitObject(base.type, fullData);
        byOffset.set(entryStart, obj);
        unpacked.set(obj.sha, obj);
      } else {
        pendingRefDeltas.push({ entryStart, baseSha, payload });
      }
    } else {
      throw new Error(`Unsupported pack object type ${typeNum}`);
    }
  }

  let progress = true;
  while (pendingRefDeltas.length > 0 && progress) {
    progress = false;
    for (let i = pendingRefDeltas.length - 1; i >= 0; i--) {
      const item = pendingRefDeltas[i];
      const base = unpacked.get(item.baseSha) || (existingMap && existingMap.get(item.baseSha));
      if (base) {
        const fullData = applyGitDelta(base.data, item.payload);
        const obj = makeGitObject(base.type, fullData);
        byOffset.set(item.entryStart, obj);
        unpacked.set(obj.sha, obj);
        pendingRefDeltas.splice(i, 1);
        progress = true;
      }
    }
  }
  if (pendingRefDeltas.length > 0) {
    throw new Error(`Missing REF_DELTA base ${pendingRefDeltas[0].baseSha}`);
  }

  return unpacked;
}

function extractTreeFiles(treeSha, allObjs, prefix = '', files = {}, binaryShas = []) {
  const treeObj = allObjs.get(treeSha);
  if (!treeObj || treeObj.type !== 'tree') {
    throw new Error(`Missing tree object ${treeSha}`);
  }
  for (const e of parseTreeEntries(treeObj.data)) {
    const fullPath = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.mode === '40000' || e.mode === '040000') {
      extractTreeFiles(e.sha, allObjs, fullPath, files, binaryShas);
    } else if (e.mode === '160000') {
      continue;
    } else {
      const blobObj = allObjs.get(e.sha);
      if (!blobObj) throw new Error(`Missing blob object ${e.sha}`);
      const isBinary = blobObj.data.includes(0);
      if (isBinary) {
        binaryShas.push(blobObj.sha);
        files[fullPath] = `[binary file: ${blobObj.data.length} bytes]`;
      } else {
        files[fullPath] = blobObj.data.toString('utf8');
      }
    }
  }
  return { files, binaryShas };
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      let buf = Buffer.concat(chunks);
      const enc = String(req.headers['content-encoding'] || '').toLowerCase();
      if (enc === 'gzip' && buf.length > 0) {
        try {
          buf = zlib.gunzipSync(buf);
        } catch (err) {
          return reject(err);
        }
      }
      resolve(buf);
    });
    req.on('error', reject);
  });
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password || '')).digest('hex');
}

function parseBasicAuth(req) {
  const hdr = req.headers.authorization || '';
  if (hdr.startsWith('Basic ')) {
    const decoded = Buffer.from(hdr.slice(6).trim(), 'base64').toString('utf8');
    const colon = decoded.indexOf(':');
    if (colon >= 0) {
      return {
        scheme: 'Basic',
        user: decoded.slice(0, colon),
        pass: decoded.slice(colon + 1)
      };
    }
  } else if (hdr.startsWith('Bearer ')) {
    return { scheme: 'Bearer', token: hdr.slice(7).trim() };
  }
  return null;
}

async function authenticateGitUser(req, db) {
  const creds = parseBasicAuth(req);
  if (!creds) return null;

  if (store.HAS_SUPABASE) {
    if (creds.scheme === 'Bearer') {
      const verified = await store.verifyJwt(creds.token);
      if (!verified) return null;
      store.setRequestAuth(creds.token, verified);
      const login = (db.users || []).find(u => u.id === verified.id)?.login
        || store.sanitizeLogin((verified.email || '').split('@')[0]);
      return { login, jwt: creds.token, authUser: verified };
    }

    // Basic auth with Supabase: resolve username or email -> email, exchange for JWT
    let email = creds.user.includes('@') ? creds.user : '';
    if (!email) {
      const u = (db.users || []).find(
        x => x.login && x.login.toLowerCase() === creds.user.toLowerCase()
      );
      if (u && u.email) email = u.email;
    }
    if (!email || !creds.pass || creds.pass.startsWith('ghp_')) {
      return null;
    }
    try {
      const resp = await fetch(`${store.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: store.SUPABASE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password: creds.pass })
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      if (!data.access_token || !data.user) return null;
      store.setRequestAuth(data.access_token, data.user);
      const userRec = (db.users || []).find(u => u.id === data.user.id);
      const login = userRec?.login
        || store.sanitizeLogin(data.user.user_metadata?.login || email.split('@')[0]);
      return { login, jwt: data.access_token, authUser: data.user };
    } catch {
      return null;
    }
  }

  // Local file store authentication (tokens, passwords, or Bearer JWT)
  if (creds.scheme === 'Bearer' || (creds.pass && creds.pass.startsWith('ghp_'))) {
    const verified = await store.verifyJwt(creds.scheme === 'Bearer' ? creds.token : creds.pass);
    if (verified) return { login: verified.login || creds.user };
    return null;
  }

  const secret = creds.pass;
  const user = (db.users || []).find(
    u =>
      u.login.toLowerCase() === creds.user.toLowerCase() ||
      (u.email && u.email.toLowerCase() === creds.user.toLowerCase())
  );
  if (!user) return null;
  if (
    user.password === secret ||
    user.passwordHash === hashPassword(secret) ||
    user.passwordHash === secret
  ) {
    return { login: user.login };
  }
  return null;
}

function sendUnauthorized(res, message) {
  res.writeHead(401, {
    'WWW-Authenticate': 'Basic realm="AetherGit (use your account email & password)"',
    'Content-Type': 'text/plain; charset=utf-8'
  });
  res.end(message || 'Authentication required\n');
}

function canPushToRepo(repo, login) {
  if (!repo || !login) return false;
  if (repo.owner && repo.owner.toLowerCase() === login.toLowerCase()) return true;
  if (Array.isArray(repo.collaborators)) {
    return repo.collaborators.some(c => String(c).toLowerCase() === login.toLowerCase());
  }
  return false;
}

function sendPktResponse(res, contentType, bodyBuf) {
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-cache'
  });
  res.end(bodyBuf);
}

async function handleGitPackHttp(req, res, url) {
  const m = url.pathname.match(/^\/([^/]+)\/([^/]+?)(?:\.git)?\/(info\/refs|git-upload-pack|git-receive-pack)$/);
  if (!m) return false;

  const owner = decodeURIComponent(m[1]);
  const repoName = decodeURIComponent(m[2]);
  const endpoint = m[3];
  if (owner === 'api') return false;

  const syncedDb = await store.syncFromSupabase();
  const db = syncedDb || store.loadDB();
  const repo = (db.repos || []).find(
    r =>
      r.owner &&
      r.name &&
      r.owner.toLowerCase() === owner.toLowerCase() &&
      r.name.toLowerCase() === repoName.toLowerCase()
  );

  if (!repo) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Repository not found\n');
    return true;
  }

  // 1. GET /info/refs?service=git-upload-pack | git-receive-pack
  if (req.method === 'GET' && endpoint === 'info/refs') {
    const service = url.searchParams.get('service');
    if (service !== 'git-upload-pack' && service !== 'git-receive-pack') {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Unsupported service\n');
      return true;
    }

    if (service === 'git-receive-pack' || repo.private) {
      const authed = await authenticateGitUser(req, db);
      if (!authed) {
        sendUnauthorized(
          res,
          store.HAS_SUPABASE
            ? 'Authenticate with your Supabase account email and password\n'
            : 'Authentication required\n'
        );
        return true;
      }
      if (!canPushToRepo(repo, authed.login)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Permission denied for this repository\n');
        return true;
      }
    }

    const { refs, defaultBranch } = buildRepoGitState(repo);
    const refNames = Object.keys(refs).sort();
    const parts = [pktLine(`# service=${service}\n`), FLUSH_PKT];

    if (service === 'git-upload-pack') {
      const caps = `multi_ack_detailed side-band side-band-64k ofs-delta no-progress include-tag symref=HEAD:refs/heads/${defaultBranch} agent=aether-git/1.0`;
      const headSha = refs[`refs/heads/${defaultBranch}`] || refs[refNames[0]];
      if (!headSha) {
        parts.push(pktLine(`${ZERO_SHA} capabilities^{}\0${caps}\n`));
      } else {
        parts.push(pktLine(`${headSha} HEAD\0${caps}\n`));
        for (const r of refNames) {
          parts.push(pktLine(`${refs[r]} ${r}\n`));
        }
      }
    } else {
      const caps = 'report-status delete-refs ofs-delta side-band-64k quiet atomic agent=aether-git/1.0';
      if (refNames.length === 0) {
        parts.push(pktLine(`${ZERO_SHA} capabilities^{}\0${caps}\n`));
      } else {
        refNames.forEach((r, idx) => {
          const line = idx === 0 ? `${refs[r]} ${r}\0${caps}\n` : `${refs[r]} ${r}\n`;
          parts.push(pktLine(line));
        });
      }
    }

    parts.push(FLUSH_PKT);
    sendPktResponse(res, `application/x-${service}-advertisement`, Buffer.concat(parts));
    return true;
  }

  // 2. POST /git-upload-pack (clone / fetch / pull)
  if (req.method === 'POST' && endpoint === 'git-upload-pack') {
    if (repo.private) {
      const authed = await authenticateGitUser(req, db);
      if (!authed || !canPushToRepo(repo, authed.login)) {
        return sendUnauthorized(res);
      }
    }

    const body = await readRawBody(req);
    const { packets } = parsePktStream(body);
    const wants = [];
    const haves = [];
    const clientCaps = new Set();
    let sawDone = false;

    for (const pkt of packets) {
      if (!pkt) continue;
      const line = pkt.toString('utf8').replace(/\n$/, '');
      if (line.startsWith('want ')) {
        const parts = line.slice(5).split(' ');
        if (/^[0-9a-f]{40}$/i.test(parts[0])) wants.push(parts[0]);
        for (let i = 1; i < parts.length; i++) {
          if (parts[i]) clientCaps.add(parts[i]);
        }
      } else if (line.startsWith('have ')) {
        const sha = line.slice(5).trim();
        if (/^[0-9a-f]{40}$/i.test(sha)) haves.push(sha);
      } else if (line === 'done') {
        sawDone = true;
      }
    }

    const { objMap } = buildRepoGitState(repo);
    const common = haves.filter(h => objMap.has(h));

    if (!sawDone && haves.length > 0) {
      if (common.length === 0) {
        sendPktResponse(res, 'application/x-git-upload-pack-result', pktLine('NAK\n'));
        return true;
      }
      if (clientCaps.has('multi_ack_detailed')) {
        const resp = Buffer.concat([
          ...common.map(h => pktLine(`ACK ${h} common\n`)),
          pktLine('NAK\n')
        ]);
        sendPktResponse(res, 'application/x-git-upload-pack-result', resp);
        return true;
      }
      if (clientCaps.has('multi_ack')) {
        const resp = Buffer.concat([
          ...common.map(h => pktLine(`ACK ${h} continue\n`)),
          pktLine('NAK\n')
        ]);
        sendPktResponse(res, 'application/x-git-upload-pack-result', resp);
        return true;
      }
    }

    const packObjects = collectReachableObjects(wants, common, objMap);
    const packBuf = buildPackfile(packObjects);
    const ackPrefix = common.length > 0 && !clientCaps.has('multi_ack_detailed') && !clientCaps.has('multi_ack')
      ? pktLine(`ACK ${common[0]}\n`)
      : pktLine('NAK\n');

    const payload = clientCaps.has('side-band-64k')
      ? Buffer.concat([ackPrefix, wrapSideBand(packBuf, true)])
      : clientCaps.has('side-band')
        ? Buffer.concat([ackPrefix, wrapSideBand(packBuf, false)])
        : Buffer.concat([ackPrefix, packBuf]);

    sendPktResponse(res, 'application/x-git-upload-pack-result', payload);
    return true;
  }

  // 3. POST /git-receive-pack (push)
  if (req.method === 'POST' && endpoint === 'git-receive-pack') {
    const authed = await authenticateGitUser(req, db);
    if (!authed) {
      return sendUnauthorized(
        res,
        store.HAS_SUPABASE
          ? 'Authenticate with your Supabase account email and password\n'
          : 'Authentication required\n'
      );
    }
    if (!canPushToRepo(repo, authed.login)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Permission denied: you do not have push access to this repository\n');
      return true;
    }

    const body = await readRawBody(req);
    const { packets, restOffset } = parsePktStream(body);
    const updates = [];
    const clientCaps = new Set();

    for (const pkt of packets) {
      if (!pkt) continue;
      let line = pkt.toString('utf8').replace(/\n$/, '');
      const nulIdx = line.indexOf('\0');
      if (nulIdx >= 0) {
        for (const c of line.slice(nulIdx + 1).split(' ')) {
          if (c) clientCaps.add(c);
        }
        line = line.slice(0, nulIdx);
      }
      const mUpdate = line.match(/^([0-9a-f]{40}) ([0-9a-f]{40}) (.+)$/);
      if (mUpdate) {
        updates.push({ oldSha: mUpdate[1], newSha: mUpdate[2], ref: mUpdate[3] });
      }
    }

    const preState = buildRepoGitState(repo);
    const packBuf = body.subarray(restOffset);
    let unpacked = new Map();
    let unpackStatus = 'unpack ok\n';

    try {
      unpacked = parsePackfile(packBuf, preState.objMap);
    } catch (err) {
      unpackStatus = `unpack ${err.message || 'failed'}\n`;
    }

    const allObjs = new Map([...preState.objMap, ...unpacked]);
    const refResults = [];
    const pushedEvents = [];

    if (unpackStatus === 'unpack ok\n') {
      repo.gitObjects = repo.gitObjects || {};
      repo.branchHeads = repo.branchHeads || {};
      repo.branches = Array.isArray(repo.branches) ? repo.branches : [repo.defaultBranch || 'main'];
      repo.branchTrees = repo.branchTrees || {};
      repo.commits = Array.isArray(repo.commits) ? repo.commits : [];

      for (const u of updates) {
        if (!u.ref.startsWith('refs/heads/')) {
          refResults.push({ ref: u.ref, ok: true });
          continue;
        }
        const branch = u.ref.slice('refs/heads/'.length);

        if (repo.archived) {
          refResults.push({ ref: u.ref, ok: false, msg: 'repository is archived and read-only' });
          continue;
        }
        const prot = repo.branchProtection && repo.branchProtection[branch];
        if (prot && prot.requirePullRequest) {
          refResults.push({ ref: u.ref, ok: false, msg: `protected branch hook declined: ${branch} requires a pull request` });
          continue;
        }

        if (u.newSha === ZERO_SHA) {
          if (branch === (repo.defaultBranch || 'main')) {
            refResults.push({ ref: u.ref, ok: false, msg: 'cannot delete default branch' });
            continue;
          }
          repo.branches = repo.branches.filter(b => b !== branch);
          delete repo.branchTrees[branch];
          delete repo.branchHeads[branch];
          refResults.push({ ref: u.ref, ok: true });
          continue;
        }

        const headObj = allObjs.get(u.newSha);
        if (!headObj || headObj.type !== 'commit') {
          refResults.push({ ref: u.ref, ok: false, msg: `missing commit ${u.newSha}` });
          continue;
        }

        const parsedHead = parseCommitObject(headObj.data);
        const binaryShas = [];
        let filesMap;
        try {
          filesMap = extractTreeFiles(parsedHead.tree, allObjs, '', {}, binaryShas).files;
        } catch (err) {
          refResults.push({ ref: u.ref, ok: false, msg: err.message });
          continue;
        }

        // Preserve any pre-push objects for branches not deleted so history clones remain self-contained
        for (const [sha, obj] of preState.objMap.entries()) {
          if (obj.type === 'commit' || obj.type === 'tree' || u.oldSha !== ZERO_SHA) {
            if (!repo.gitObjects[sha] && (obj.type !== 'blob' || binaryShas.includes(sha))) {
              repo.gitObjects[sha] = { type: obj.type, b64: obj.data.toString('base64') };
            }
          }
        }
        // Save pushed objects (always store commits/trees/binary blobs + any pushed text blobs needed for old revisions)
        for (const [sha, obj] of unpacked.entries()) {
          repo.gitObjects[sha] = { type: obj.type, b64: obj.data.toString('base64') };
        }
        // Ensure every object reachable from u.oldSha's pre-push tree stays restorable if overwritten
        if (u.oldSha !== ZERO_SHA && preState.objMap.has(u.oldSha)) {
          const oldChain = collectReachableObjects([u.oldSha], [], preState.objMap);
          for (const obj of oldChain) {
            if (!repo.gitObjects[obj.sha]) {
              repo.gitObjects[obj.sha] = { type: obj.type, b64: obj.data.toString('base64') };
            }
          }
        }

        if (!repo.branches.includes(branch)) repo.branches.push(branch);
        repo.branchTrees[branch] = filesMap;
        repo.branchHeads[branch] = u.newSha;

        // Collect new commits in topological push order (newest first)
        const existingShort = new Set(repo.commits.map(c => c.gitSha || c.sha));
        const newCommits = [];
        let cursor = u.newSha;
        let steps = 0;
        while (cursor && cursor !== u.oldSha && !existingShort.has(cursor) && steps < 25) {
          const cObj = allObjs.get(cursor);
          if (!cObj || cObj.type !== 'commit') break;
          const info = parseCommitObject(cObj.data);
          newCommits.push({
            sha: cursor.slice(0, 7),
            gitSha: cursor,
            message: info.message || 'Commit pushed via git',
            author: authed.login || info.author,
            date: info.date,
            branch
          });
          cursor = info.parents[0] || null;
          steps++;
        }
        if (newCommits.length > 0) {
          repo.commits = [...newCommits, ...repo.commits].slice(0, 200);
        }
        repo.updatedAt = new Date().toISOString();
        refResults.push({ ref: u.ref, ok: true });
        pushedEvents.push({ ref: u.ref, before: u.oldSha, after: u.newSha, commits: newCommits });
      }

      if (pushedEvents.length > 0) {
        await triggerRepoWebhooks(repo, 'push', {
          ref: pushedEvents[0].ref,
          before: pushedEvents[0].before,
          after: pushedEvents[0].after,
          repository: { full_name: `${repo.owner}/${repo.name}` },
          pusher: { name: authed.login },
          commits: pushedEvents.flatMap(e => e.commits)
        });
      }

      store.saveDB(db);
      await store.flushPending();
    }

    const reportParts = [pktLine(unpackStatus)];
    for (const r of refResults) {
      reportParts.push(pktLine(r.ok ? `ok ${r.ref}\n` : `ng ${r.ref} ${r.msg || 'rejected'}\n`));
    }
    reportParts.push(FLUSH_PKT);
    const reportBuf = Buffer.concat(reportParts);

    const finalBody = clientCaps.has('side-band-64k')
      ? wrapSideBand(reportBuf, true)
      : clientCaps.has('side-band')
        ? wrapSideBand(reportBuf, false)
        : reportBuf;

    sendPktResponse(res, 'application/x-git-receive-pack-result', finalBody);
    return true;
  }

  return false;
}

module.exports = { handleGitPackHttp, buildRepoGitState, buildPackfile, parsePackfile };
