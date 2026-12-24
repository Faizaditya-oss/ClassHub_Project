const TELEGRAM_API_BASE = 'https://api.telegram.org';

class TelegramApiError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'TelegramApiError';
    this.statusCode = statusCode;
  }
}

function getConfig() {
  const adminUserIds = (process.env.TELEGRAM_ADMIN_USER_IDS || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  return {
    token: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
    adminChatId: (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim(),
    adminUserIds,
    pollingEnabled: /^true$/i.test(process.env.TELEGRAM_POLLING_ENABLED || 'false')
  };
}

function assertPollingConfig() {
  const { token, adminChatId, adminUserIds } = getConfig();
  const missing = [];
  if (!token) missing.push('TELEGRAM_BOT_TOKEN');
  if (!adminChatId) missing.push('TELEGRAM_ADMIN_CHAT_ID');
  if (adminUserIds.length === 0) missing.push('TELEGRAM_ADMIN_USER_IDS');

  if (missing.length > 0) {
    throw new Error(`Konfigurasi Telegram belum lengkap: ${missing.join(', ')}.`);
  }
}

async function callApi(method, payload, signal) {
  const { token } = getConfig();
  if (!token) {
    throw new TelegramApiError('TELEGRAM_BOT_TOKEN belum diisi.');
  }

  let response;
  try {
    response = await fetch(`${TELEGRAM_API_BASE}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
      signal
    });
  } catch (error) {
    if (error && error.name === 'AbortError') throw error;
    throw new TelegramApiError('Telegram API tidak dapat diakses.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (!response.ok || !data || data.ok !== true) {
    const description = data && typeof data.description === 'string'
      ? data.description
      : `HTTP ${response.status}`;
    throw new TelegramApiError(`Telegram API error: ${description}`, response.status);
  }

  return data.result;
}

function isAdminUser(userId) {
  if (userId === undefined || userId === null) return false;
  return getConfig().adminUserIds.includes(String(userId));
}

async function sendMessage(chatId, text, signal) {
  return callApi('sendMessage', { chat_id: chatId, text }, signal);
}

async function getUpdates(offset, timeout, signal) {
  return callApi('getUpdates', {
    offset,
    timeout,
    allowed_updates: ['message']
  }, signal);
}

async function deleteWebhook(signal) {
  return callApi('deleteWebhook', { drop_pending_updates: false }, signal);
}

function formatActivityNotification(activity) {
  return [
    'NOTIFIKASI KEGIATAN BARU',
    '',
    `Judul    : ${activity.title}`,
    `Kategori : ${activity.category}`,
    `Tanggal  : ${activity.activity_date}`,
    `Waktu    : ${activity.event_time || '-'}`,
    `Lokasi   : ${activity.location || '-'}`,
    `Status   : ${activity.status || 'Mendatang'}`,
    '',
    'Kegiatan berhasil disimpan oleh admin.'
  ].join('\n');
}

async function sendAdminNotification(text) {
  const { token, adminChatId } = getConfig();
  if (!token || !adminChatId) {
    console.error('Notifikasi Telegram dilewati: TELEGRAM_BOT_TOKEN atau TELEGRAM_ADMIN_CHAT_ID belum diisi.');
    return false;
  }

  try {
    await sendMessage(adminChatId, text);
    return true;
  } catch (error) {
    console.error('Notifikasi Telegram gagal dikirim:', error.message);
    return false;
  }
}

async function notifyActivityCreated(activity) {
  try {
    return await sendAdminNotification(formatActivityNotification(activity));
  } catch (error) {
    console.error('Notifikasi Telegram gagal dikirim:', error.message);
    return false;
  }
}

module.exports = {
  TelegramApiError,
  getConfig,
  assertPollingConfig,
  isAdminUser,
  sendMessage,
  getUpdates,
  deleteWebhook,
  formatActivityNotification,
  sendAdminNotification,
  notifyActivityCreated
};
