const TelegramService = require('./telegram.service');
const ActivityModel = require('../models/activityModel');
const MemberModel = require('../models/memberModel');
const ClassModel = require('../models/classModel');

const HELP_TEXT = [
  'CLASSHUB Telegram Bot',
  '',
  'Command tersedia:',
  '/start - tampilkan bantuan',
  '/profil - tampilkan profil kelas',
  '/kegiatan - tampilkan 5 kegiatan terbaru (khusus admin)',
  '/anggota - tampilkan daftar anggota (khusus admin)',
  '/status - tampilkan ringkasan jumlah data (khusus admin)'
].join('\n');

const state = {
  loopPromise: null,
  stopping: false,
  abortController: null
};

let offset = 0;

async function reply(chatId, text) {
  try {
    await TelegramService.sendMessage(chatId, text);
  } catch (error) {
    console.error('Gagal mengirim respons command Telegram:', error.message);
  }
}

async function handleActivityCommand(chatId) {
  try {
    const activities = await ActivityModel.getRecent(5);
    if (activities.length === 0) {
      await reply(chatId, 'Belum ada data kegiatan di database.');
      return;
    }

    const lines = activities.map((activity, index) => {
      return `${index + 1}. ${activity.title}\n   ${activity.category} | ${activity.date} | ${activity.status}`;
    });

    await reply(chatId, ['5 KEGIATAN TERBARU:', ...lines].join('\n'));
  } catch (error) {
    console.error('Gagal mengambil data kegiatan untuk command Telegram:', error.message);
    await reply(chatId, 'Gagal mengambil data kegiatan. Silakan coba beberapa saat lagi.');
  }
}

async function handleProfileCommand(chatId) {
  try {
    const profile = await ClassModel.getInfo();
    if (!profile) {
      await reply(chatId, 'Data profil kelas belum tersedia di database.');
      return;
    }

    const text = [
      'PROFIL KELAS',
      '',
      `Nama     : ${profile.name}`,
      `Singkat  : ${profile.shortName || '-'}`,
      `Tagline  : ${profile.tagline || '-'}`,
      `Tahun    : ${profile.academicYear || '-'}`,
      `Semester : ${profile.semester || '-'}`,
      `Ketua    : ${profile.leader || '-'}`,
      `Wakil    : ${profile.viceLeader || '-'}`,
      `Mahasiswa: ${profile.totalStudents ?? 0}`
    ].join('\n');

    await reply(chatId, text);
  } catch (error) {
    console.error('Gagal mengambil profil kelas untuk command Telegram:', error.message);
    await reply(chatId, 'Gagal mengambil data profil kelas. Silakan coba beberapa saat lagi.');
  }
}

async function handleMemberCommand(chatId) {
  try {
    const members = await MemberModel.getAll();
    if (members.length === 0) {
      await reply(chatId, 'Belum ada data anggota di database.');
      return;
    }

    const shown = members.slice(0, 10);
    const lines = shown.map((member, index) => {
      return `${index + 1}. ${member.name} (${member.nim}) - ${member.role}${member.department ? ` | ${member.department}` : ''}`;
    });
    const header = `ANGGOTA KELAS (${shown.length} dari ${members.length}):`;
    await reply(chatId, [header, ...lines].join('\n'));
  } catch (error) {
    console.error('Gagal mengambil data anggota untuk command Telegram:', error.message);
    await reply(chatId, 'Gagal mengambil data anggota. Silakan coba beberapa saat lagi.');
  }
}

async function handleStatusCommand(chatId) {
  try {
    const [memberCount, activityCount, profile] = await Promise.all([
      MemberModel.getCount(),
      ActivityModel.getCount(),
      ClassModel.getInfo()
    ]);

    const text = [
      'RINGKASAN DATA CLASSHUB',
      '',
      `Kelas         : ${profile ? profile.name : '-'}`,
      `Anggota       : ${memberCount}`,
      `Kegiatan      : ${activityCount}`,
      `Total mahasiswa: ${profile ? profile.totalStudents ?? 0 : 0}`
    ].join('\n');

    await reply(chatId, text);
  } catch (error) {
    console.error('Gagal mengambil ringkasan data untuk command Telegram:', error.message);
    await reply(chatId, 'Gagal mengambil ringkasan data. Silakan coba beberapa saat lagi.');
  }
}

async function processUpdate(update) {
  const message = update && update.message;
  if (!message || typeof message.text !== 'string') return;

  const chatId = message.chat && message.chat.id;
  if (chatId === undefined || chatId === null) return;

  const text = message.text.trim();
  if (!text.startsWith('/')) return;

  const match = text.match(/^\/([A-Za-z0-9_]+)(?:@[A-Za-z0-9_]+)?(?:\s+([\s\S]*))?$/);
  if (!match) {
    await reply(chatId, 'Format command tidak dikenali. Gunakan /start untuk melihat daftar command.');
    return;
  }

  const command = match[1].toLowerCase();
  const args = (match[2] || '').trim();

  if (command === 'start') {
    await reply(chatId, HELP_TEXT);
    return;
  }

  if (command === 'profil') {
    if (args) {
      await reply(chatId, 'Format salah. Gunakan: /profil');
      return;
    }
    await handleProfileCommand(chatId);
    return;
  }

  if (command === 'kegiatan' || command === 'anggota' || command === 'status') {
    if (args) {
      await reply(chatId, `Format salah. Gunakan: /${command}`);
      return;
    }

    if (!TelegramService.isAdminUser(message.from && message.from.id)) {
      await reply(chatId, 'Akses ditolak. Command ini hanya untuk admin.');
      return;
    }

    if (command === 'kegiatan') await handleActivityCommand(chatId);
    if (command === 'anggota') await handleMemberCommand(chatId);
    if (command === 'status') await handleStatusCommand(chatId);
    return;
  }

  await reply(chatId, 'Command tidak dikenal. Gunakan /start untuk melihat daftar command.');
}

async function waitBeforeRetry(ms) {
  const end = Date.now() + ms;
  while (!state.stopping && Date.now() < end) {
    await new Promise((resolve) => setTimeout(resolve, Math.min(250, end - Date.now())));
  }
}

async function runLoop() {
  let backoff = 1000;

  state.abortController = new AbortController();
  try {
    await TelegramService.deleteWebhook(state.abortController.signal);
  } catch (error) {
    if (!state.stopping && error.name !== 'AbortError') {
      console.error('Gagal menonaktifkan webhook Telegram:', error.message);
    }
  } finally {
    state.abortController = null;
  }

  while (!state.stopping) {
    state.abortController = new AbortController();

    try {
      const updates = await TelegramService.getUpdates(offset, 25, state.abortController.signal);
      backoff = 1000;

      for (const update of updates) {
        if (typeof update.update_id === 'number') {
          offset = Math.max(offset, update.update_id + 1);
        }
        await processUpdate(update);
      }
    } catch (error) {
      if (state.stopping || error.name === 'AbortError') break;
      if (error.statusCode === 409) {
        console.error('Polling Telegram berhenti sementara: konflik getUpdates/webhook (409).');
      } else {
        console.error('Polling Telegram gagal:', error.message);
      }
      await waitBeforeRetry(backoff);
      backoff = Math.min(backoff * 2, 30000);
    } finally {
      state.abortController = null;
    }
  }
}

function startPolling() {
  if (state.loopPromise) return false;
  if (!TelegramService.getConfig().pollingEnabled) return false;

  try {
    TelegramService.assertPollingConfig();
  } catch (error) {
    console.error(`Polling Telegram tidak dijalankan: ${error.message}`);
    return false;
  }

  state.stopping = false;
  console.log('Polling Telegram aktif (Long Polling).');
  state.loopPromise = runLoop()
    .catch((error) => {
      console.error('Polling Telegram berhenti karena error:', error.message);
    })
    .finally(() => {
      state.loopPromise = null;
      state.abortController = null;
    });

  return true;
}

async function stopPolling() {
  if (!state.loopPromise) return;
  state.stopping = true;
  if (state.abortController) state.abortController.abort();
  await state.loopPromise;
}

function isRunning() {
  return Boolean(state.loopPromise);
}

module.exports = {
  HELP_TEXT,
  processUpdate,
  startPolling,
  stopPolling,
  isRunning
};
