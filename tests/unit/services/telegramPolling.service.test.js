const TelegramService = require('../../../services/telegram.service');
const TelegramPollingService = require('../../../services/telegramPolling.service');
const ActivityModel = require('../../../models/activityModel');
const MemberModel = require('../../../models/memberModel');
const ClassModel = require('../../../models/classModel');

describe('Unit Test - TelegramPollingService', () => {
  beforeEach(() => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'TEST_TOKEN');
    vi.stubEnv('TELEGRAM_ADMIN_CHAT_ID', '1001');
    vi.stubEnv('TELEGRAM_ADMIN_USER_IDS', '2002');
    vi.stubEnv('TELEGRAM_POLLING_ENABLED', 'false');
    vi.spyOn(TelegramService, 'sendMessage').mockResolvedValue({ message_id: 1 });
  });

  afterEach(async () => {
    await TelegramPollingService.stopPolling();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('mengirim bantuan untuk command /start', async () => {
    await TelegramPollingService.processUpdate({
      update_id: 1,
      message: { chat: { id: 1001 }, from: { id: 9999 }, text: '/start' }
    });

    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('/kegiatan'));
  });

  it('menolak /kegiatan dari pengguna non-admin tanpa mengambil data', async () => {
    const getRecentSpy = vi.spyOn(ActivityModel, 'getRecent');

    await TelegramPollingService.processUpdate({
      update_id: 2,
      message: { chat: { id: 1001 }, from: { id: 9999 }, text: '/kegiatan' }
    });

    expect(getRecentSpy).not.toHaveBeenCalled();
    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('Akses ditolak'));
  });

  it('mengirim data kegiatan aktual untuk admin', async () => {
    vi.spyOn(ActivityModel, 'getRecent').mockResolvedValue([
      { title: 'Workshop AI', category: 'Akademik', date: '10 Januari 2026', status: 'Mendatang' }
    ]);

    await TelegramPollingService.processUpdate({
      update_id: 3,
      message: { chat: { id: 1001 }, from: { id: 2002 }, text: '/kegiatan' }
    });

    expect(ActivityModel.getRecent).toHaveBeenCalledWith(5);
    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('Workshop AI'));
  });

  it('memberi informasi ketika data kegiatan kosong', async () => {
    vi.spyOn(ActivityModel, 'getRecent').mockResolvedValue([]);

    await TelegramPollingService.processUpdate({
      update_id: 4,
      message: { chat: { id: 1001 }, from: { id: 2002 }, text: '/kegiatan' }
    });

    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('Belum ada data kegiatan'));
  });

  it('menolak format /kegiatan dengan argumen', async () => {
    await TelegramPollingService.processUpdate({
      update_id: 5,
      message: { chat: { id: 1001 }, from: { id: 2002 }, text: '/kegiatan 3' }
    });

    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('Format salah'));
  });

  it('menangani command tidak dikenal dan mengabaikan pesan biasa', async () => {
    await TelegramPollingService.processUpdate({
      update_id: 6,
      message: { chat: { id: 1001 }, from: { id: 2002 }, text: '/tidakada' }
    });
    await TelegramPollingService.processUpdate({
      update_id: 7,
      message: { chat: { id: 1001 }, from: { id: 2002 }, text: 'halo biasa' }
    });

    expect(TelegramService.sendMessage).toHaveBeenCalledTimes(1);
    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('tidak dikenal'));
  });

  it('menampilkan profil kelas untuk semua pengguna', async () => {
    vi.spyOn(ClassModel, 'getInfo').mockResolvedValue({
      name: 'Teknik Informatika 2024 - Kelas A',
      shortName: 'TI-24A',
      tagline: 'Kelas AI',
      academicYear: '2024 / 2025',
      semester: 'Semester 4',
      leader: 'Arya Pratama',
      viceLeader: 'Nabila Putri',
      totalStudents: 36
    });

    await TelegramPollingService.processUpdate({
      update_id: 9,
      message: { chat: { id: 1001 }, from: { id: 9999 }, text: '/profil' }
    });

    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('TI-24A'));
  });

  it('menolak /anggota dan /status dari pengguna non-admin', async () => {
    const memberSpy = vi.spyOn(MemberModel, 'getAll');
    const countSpy = vi.spyOn(MemberModel, 'getCount');

    await TelegramPollingService.processUpdate({
      update_id: 10,
      message: { chat: { id: 1001 }, from: { id: 9999 }, text: '/anggota' }
    });
    await TelegramPollingService.processUpdate({
      update_id: 11,
      message: { chat: { id: 1001 }, from: { id: 9999 }, text: '/status' }
    });

    expect(memberSpy).not.toHaveBeenCalled();
    expect(countSpy).not.toHaveBeenCalled();
    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('Akses ditolak'));
  });

  it('menampilkan daftar anggota aktual untuk admin', async () => {
    vi.spyOn(MemberModel, 'getAll').mockResolvedValue([
      { name: 'Arya Pratama', nim: '240101001', role: 'Ketua Kelas', department: 'Organisasi' }
    ]);

    await TelegramPollingService.processUpdate({
      update_id: 12,
      message: { chat: { id: 1001 }, from: { id: 2002 }, text: '/anggota' }
    });

    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('Arya Pratama'));
  });

  it('menampilkan ringkasan data aktual untuk admin', async () => {
    vi.spyOn(MemberModel, 'getCount').mockResolvedValue(8);
    vi.spyOn(ActivityModel, 'getCount').mockResolvedValue(4);
    vi.spyOn(ClassModel, 'getInfo').mockResolvedValue({
      name: 'Teknik Informatika 2024 - Kelas A',
      totalStudents: 36
    });

    await TelegramPollingService.processUpdate({
      update_id: 13,
      message: { chat: { id: 1001 }, from: { id: 2002 }, text: '/status' }
    });

    const replyText = TelegramService.sendMessage.mock.calls[0][1];
    expect(replyText).toContain('Anggota       : 8');
    expect(replyText).toContain('Kegiatan      : 4');
  });

  it('menangani kegagalan database saat mengambil data command', async () => {
    vi.spyOn(ActivityModel, 'getRecent').mockRejectedValue(new Error('DB error'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await TelegramPollingService.processUpdate({
      update_id: 8,
      message: { chat: { id: 1001 }, from: { id: 2002 }, text: '/kegiatan' }
    });

    expect(TelegramService.sendMessage).toHaveBeenCalledWith(1001, expect.stringContaining('Gagal mengambil data kegiatan'));
  });

  it('hanya menjalankan satu polling worker walau start dipanggil berulang', async () => {
    vi.stubEnv('TELEGRAM_POLLING_ENABLED', 'true');
    const fetchMock = vi.fn((url, options) => {
      if (url.endsWith('/deleteWebhook')) {
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ ok: true, result: true }) });
      }
      return new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        });
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    expect(TelegramPollingService.startPolling()).toBe(true);
    expect(TelegramPollingService.startPolling()).toBe(false);
    expect(TelegramPollingService.isRunning()).toBe(true);

    await vi.waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/getUpdates'))).toBe(true);
    });

    await TelegramPollingService.stopPolling();
    expect(TelegramPollingService.isRunning()).toBe(false);
    expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/deleteWebhook'))).toHaveLength(1);
  });
});
