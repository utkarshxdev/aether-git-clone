const crypto = require('crypto');

function pushNotification(db, { repoFullName, title, reason, target, actor, recipients }) {
  if (!db) return;
  if (!Array.isArray(db.notifications)) db.notifications = [];
  const targets = Array.from(new Set((recipients || []).filter(Boolean)))
    .filter(r => !actor || r.toLowerCase() !== String(actor).toLowerCase());
  const now = new Date().toISOString();
  db.notifications.unshift({
    id: 'notif_' + crypto.randomBytes(4).toString('hex'),
    repo: repoFullName || 'system',
    title: String(title || 'Activity'),
    reason: reason || 'subscribed',
    target: target || '#/',
    actor: actor || null,
    recipients: targets,
    unread: true,
    createdAt: now
  });
  if (db.notifications.length > 100) {
    db.notifications = db.notifications.slice(0, 100);
  }
}

module.exports = { pushNotification };
