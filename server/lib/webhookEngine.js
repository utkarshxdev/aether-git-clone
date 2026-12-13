const crypto = require('crypto');

function isSafeWebhookUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    // Block loopback / private metadata targets to prevent SSRF
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function deliverWebhook(hook, eventName, payloadObj) {
  const now = new Date().toISOString();
  const body = JSON.stringify(payloadObj);
  const sig = hook.secret
    ? 'sha256=' + crypto.createHmac('sha256', hook.secret).update(body).digest('hex')
    : '';

  const delivery = {
    id: 'del_' + crypto.randomBytes(4).toString('hex'),
    event: eventName,
    url: hook.url,
    timestamp: now,
    status: 0,
    ok: false,
    latencyMs: 0,
    error: ''
  };

  if (!isSafeWebhookUrl(hook.url)) {
    delivery.error = 'Blocked unsafe or private webhook URL';
    hook.deliveries = [delivery, ...(hook.deliveries || [])].slice(0, 20);
    return delivery;
  }

  const t0 = Date.now();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(hook.url, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'AetherGit-Webhook/1.0',
        'X-GitHub-Event': eventName,
        'X-GitHub-Delivery': delivery.id,
        ...(sig ? { 'X-Hub-Signature-256': sig } : {})
      },
      body
    });
    clearTimeout(timer);
    delivery.status = res.status;
    delivery.ok = res.ok;
    delivery.latencyMs = Date.now() - t0;
  } catch (err) {
    delivery.latencyMs = Date.now() - t0;
    delivery.error = err.message || 'Delivery failed';
  }

  hook.deliveries = [delivery, ...(hook.deliveries || [])].slice(0, 20);
  return delivery;
}

async function triggerRepoWebhooks(repo, eventName, payloadObj) {
  if (!repo || !Array.isArray(repo.webhooks) || repo.webhooks.length === 0) return [];
  const matching = repo.webhooks.filter(
    h => h && h.active !== false && (!Array.isArray(h.events) || h.events.includes(eventName) || h.events.includes('*'))
  );
  const results = [];
  for (const h of matching) {
    results.push(await deliverWebhook(h, eventName, payloadObj));
  }
  return results;
}

module.exports = { isSafeWebhookUrl, deliverWebhook, triggerRepoWebhooks };
