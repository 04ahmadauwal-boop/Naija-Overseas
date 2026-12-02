const Notification = require('../models/Notification');
const User = require('../models/User');
const sendEmail = require('./sendEmail');

const CLIENT_URL = process.env.CLIENT_URL || 'https://www.visiteno.com';

// Escape user-supplied text before putting it in email HTML.
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Simple branded email. `paragraphs` must already be escaped/safe HTML; `name` and `note` are escaped here.
function emailHtml({ name, heading, paragraphs = [], note, noteLabel = 'Note from our team', cta }) {
  const noteBlock = note
    ? `<div style="margin:20px 0;padding:14px 16px;background:#f6f3ea;border-left:3px solid #d9a21b;border-radius:4px">
         <p style="margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#6b6b6b">${esc(noteLabel)}</p>
         <p style="margin:0;white-space:pre-wrap">${esc(note)}</p>
       </div>`
    : '';
  const ctaBlock = cta
    ? `<p style="margin:24px 0"><a href="${CLIENT_URL}${cta.path}" style="display:inline-block;padding:12px 20px;background:#1f4d3a;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">${esc(cta.label)}</a></p>`
    : '';
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a;line-height:1.55">
    <h2 style="margin:0 0 16px;color:#1f4d3a">${esc(heading)}</h2>
    <p>Hi ${esc(name || 'there')},</p>
    ${paragraphs.map((p) => `<p>${p}</p>`).join('')}
    ${noteBlock}
    ${ctaBlock}
    <p style="margin-top:28px;color:#6b6b6b;font-size:13px">— Education Naija &amp; Overseas Team</p>
  </div>`;
}

// In-app notification for one user, plus an optional email.
// Never throws: a failed notification must not fail the request that triggered it.
async function notify(userId, { type, title, body, link, tone, email } = {}) {
  if (!userId) return null;
  try {
    const doc = await Notification.create({ user: userId, type, title, body, link, tone });
    if (email) {
      const user = await User.findById(userId).select('email').lean();
      if (user?.email) {
        sendEmail({ to: user.email, subject: email.subject, html: email.html }).catch(() => {});
      }
    }
    return doc;
  } catch (err) {
    console.error('🔔 notify failed:', err.message);
    return null;
  }
}

// In-app notification for every admin.
async function notifyAdmins({ type, title, body, link, tone } = {}) {
  try {
    const admins = await User.find({ role: 'admin' }).select('_id').lean();
    if (!admins.length) return [];
    return await Notification.insertMany(
      admins.map((a) => ({ user: a._id, type, title, body, link, tone }))
    );
  } catch (err) {
    console.error('🔔 notifyAdmins failed:', err.message);
    return [];
  }
}

module.exports = { notify, notifyAdmins, emailHtml, esc };
