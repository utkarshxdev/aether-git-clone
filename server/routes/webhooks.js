const defaultStore = require('../store');
const { isSafeWebhookUrl, deliverWebhook } = require('../lib/webhookEngine');

async function handle(req, res, url, parts, store) {
  const s = store || defaultStore;
  const { loadDB, saveDB, sendJSON, readBody, id } = s;
  const segs = Array.isArray(parts) ? parts : url.pathname.split('/').filter(Boolean);

  if (segs[0] !== 'api' || segs[1] !== 'repos' || segs[4] !== 'webhooks') {
    return false;
  }

  const owner = decodeURIComponent(segs[2] || '');
  const repoName = decodeURIComponent(segs[3] || '');
  const method = (req.method || 'GET').toUpperCase();
  const db = loadDB();

  const repo = (db.repos || []).find(
    r => r.owner.toLowerCase() === owner.toLowerCase() && r.name.toLowerCase() === repoName.toLowerCase()
  );
  if (!repo) {
    sendJSON(res, 404, { error: 'Repository not found' });
    return true;
  }
  if (!Array.isArray(repo.webhooks)) repo.webhooks = [];

  if (segs.length === 5 && method === 'GET') {
    const safe = repo.webhooks.map(h => ({ ...h, secret: h.secret ? '••••••••' : '' }));
    sendJSON(res, 200, safe);
    return true;
  }

  if (segs.length === 5 && method === 'POST') {
    const body = await readBody(req);
    const targetUrl = String(body.url || '').trim();
    if (!isSafeWebhookUrl(targetUrl)) {
      sendJSON(res, 400, { error: 'Must be a valid public http:// or https:// URL' });
      return true;
    }
    const events = Array.isArray(body.events) && body.events.length
      ? body.events
      : ['push', 'issues', 'pull_request', 'release'];
    const hook = {
      id: id('hook'),
      url: targetUrl,
      secret: typeof body.secret === 'string' ? body.secret : '',
      events,
      active: true,
      deliveries: [],
      createdAt: new Date().toISOString()
    };
    repo.webhooks.push(hook);
    saveDB(db);
    sendJSON(res, 201, { ...hook, secret: hook.secret ? '••••••••' : '' });
    return true;
  }

  if (segs.length === 6 && method === 'DELETE') {
    const hookId = decodeURIComponent(segs[5] || '');
    const before = repo.webhooks.length;
    repo.webhooks = repo.webhooks.filter(h => h.id !== hookId);
    if (repo.webhooks.length === before) {
      sendJSON(res, 404, { error: 'Webhook not found' });
      return true;
    }
    saveDB(db);
    sendJSON(res, 200, { deleted: true, id: hookId });
    return true;
  }

  if (segs.length === 7 && segs[6] === 'test' && method === 'POST') {
    const hookId = decodeURIComponent(segs[5] || '');
    const hook = repo.webhooks.find(h => h.id === hookId);
    if (!hook) {
      sendJSON(res, 404, { error: 'Webhook not found' });
      return true;
    }
    const delivery = await deliverWebhook(hook, 'ping', {
      zen: 'Keep it logically awesome.',
      hook_id: hook.id,
      repository: { full_name: repo.fullName, owner: repo.owner, name: repo.name }
    });
    saveDB(db);
    sendJSON(res, 200, delivery);
    return true;
  }

  return false;
}

module.exports = { handle };
