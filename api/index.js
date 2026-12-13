const store = require('../server/store');
const { handleApiRequest } = require('../server/appHandler');
const { handleGitPackHttp } = require('../server/lib/gitPackHttp');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization'
    });
    return res.end();
  }

  const url = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
  const parts = url.pathname.split('/').filter(Boolean);

  try {
    if (await handleGitPackHttp(req, res, url)) return;
    await handleApiRequest(req, res, url, parts);
  } catch (err) {
    try {
      store.sendJSON(res, 500, { error: err.message || 'Internal server error' });
    } catch {}
  }
};
