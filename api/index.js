const store = require('../server/store');

const routes = [
  require('../server/routes/auth'),
  require('../server/routes/repos'),
  require('../server/routes/git'),
  require('../server/routes/issues'),
  require('../server/routes/pulls'),
  require('../server/routes/actions'),
  require('../server/routes/releases'),
  require('../server/routes/discussions'),
  require('../server/routes/search'),
  require('../server/routes/users')
];

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  const url = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
  const parts = url.pathname.split('/').filter(Boolean);

  try {
    await store.syncFromSupabase();

    // Capture response end so we flush any writes to Supabase before completing the serverless call
    const origEnd = res.end.bind(res);
    let ended = false;
    let capturedArgs = null;
    res.end = (...args) => {
      ended = true;
      capturedArgs = args;
      return res;
    };

    let handled = false;
    for (const r of routes) {
      handled = await r.handle(req, res, url, parts, store);
      if (handled) break;
    }

    if (!handled) {
      res.end = origEnd;
      return store.sendJSON(res, 404, { error: `API route not found: ${url.pathname}` });
    }

    await store.flushPending();
    res.end = origEnd;
    if (ended) {
      return origEnd(...(capturedArgs || []));
    }
    return origEnd();
  } catch (err) {
    try {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: err.message || 'Internal server error' }));
    } catch {}
  }
};
