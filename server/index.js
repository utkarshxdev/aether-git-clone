const http = require('http');
const fs = require('fs');
const path = require('path');
const store = require('./store');
const { handleApiRequest } = require('./appHandler');
const { handleGitSmartHttp } = require('./lib/gitSmartHttp');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const PORT = Number(process.env.PORT || 3030);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function serveStatic(res, reqPath) {
  let rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const full = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!full.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  const target = fs.existsSync(full) && fs.statSync(full).isFile()
    ? full
    : path.join(PUBLIC_DIR, 'index.html');
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization'
    });
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const parts = url.pathname.split('/').filter(Boolean);

  try {
    if (await handleGitSmartHttp(req, res, url)) return;
  } catch (err) {
    res.writeHead(500);
    return res.end(err.message || 'Git error');
  }

  if (parts[0] === 'api') {
    try {
      await handleApiRequest(req, res, url, parts);
    } catch (err) {
      store.sendJSON(res, 500, { error: err.message || 'Internal error' });
    }
    return;
  }

  serveStatic(res, url.pathname);
});

server.listen(PORT, () => {
  console.log(`GitHub Clone running at http://localhost:${PORT}`);
});
