const TelegramService = require('../../../services/telegram.service');

function okResponse(result) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ ok: true, result })
  };
}

describe('Unit Test - TelegramService', () => {
  beforeEach(() => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'TEST_TOKEN');
    vi.stubEnv('TELEGRAM_ADMIN_CHAT_ID', '1001');
    vi.stubEnv('TELEGRAM_ADMIN_USER_IDS', '2002, 3003');
    vi.stubEnv('TELEGRAM_POLLING_ENABLED', 'false');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('memformat notifikasi kegiatan dari data aktual', () => {
    const text = TelegramService.formatActivityNotification({
      title: 'Workshop AI',
      category: 'Akademik & Riset',
      activity_date: '2026-01-10',
      event_time: '09:00 - 12:00 WIB',
      location: 'Lab Komputasi',
      status: 'Mendatang'
    });

    expect(text).toContain('Workshop AI');
    expect(text).toContain('Akademik & Riset');
    expect(text).toContain('2026-01-10');
    expect(text).toContain('Lab Komputasi');
  });

  it('mengirim notifikasi kegiatan ke admin chat setelah dipanggil', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse({ message_id: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    const sent = await TelegramService.notifyActivityCreated({
      title: 'Workshop AI',
      category: 'Akademik & Riset',
      activity_date: '2026-01-10',
      event_time: '09:00 - 12:00 WIB',
      location: 'Lab Komputasi',
      status: 'Mendatang'
    });

    expect(sent).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/sendMessage');
    const body = JSON.parse(options.body);
    expect(body.chat_id).toBe('1001');
    expect(body.text).toContain('Workshop AI');
  });

  it('tidak melempar error dan tidak membocorkan token saat Telegram gagal', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('network down'));
    vi.stubGlobal('fetch', fetchMock);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const sent = await TelegramService.notifyActivityCreated({
      title: 'Workshop AI',
      category: 'Akademik & Riset',
      activity_date: '2026-01-10',
      status: 'Mendatang'
    });

    expect(sent).toBe(false);
    const logged = errorSpy.mock.calls.flat().join(' ');
    expect(logged).not.toContain('TEST_TOKEN');
  });

  it('melewati pengiriman jika konfigurasi admin chat belum diisi', async () => {
    vi.stubEnv('TELEGRAM_ADMIN_CHAT_ID', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const sent = await TelegramService.notifyActivityCreated({
      title: 'Workshop AI',
      category: 'Akademik & Riset',
      activity_date: '2026-01-10'
    });

    expect(sent).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('hanya mengizinkan numeric user ID yang terdaftar sebagai admin', () => {
    expect(TelegramService.isAdminUser(2002)).toBe(true);
    expect(TelegramService.isAdminUser('3003')).toBe(true);
    expect(TelegramService.isAdminUser(9999)).toBe(false);
    expect(TelegramService.isAdminUser(undefined)).toBe(false);
  });

  it('menolak konfigurasi polling yang belum lengkap', () => {
    vi.stubEnv('TELEGRAM_ADMIN_USER_IDS', '');
    expect(() => TelegramService.assertPollingConfig()).toThrow(/TELEGRAM_ADMIN_USER_IDS/);
  });
});
