const pool = require('../../../config/database');
const TelegramService = require('../../../services/telegram.service');
const adminActivityController = require('../../../controllers/adminActivityController');

function mockResponse() {
  return {
    redirect: vi.fn(),
    render: vi.fn(),
    status: vi.fn().mockReturnThis()
  };
}

describe('Unit Test - Notifikasi Telegram pada pembuatan kegiatan', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('tidak mengirim notifikasi saat validasi gagal', async () => {
    const querySpy = vi.spyOn(pool, 'query');
    const notifySpy = vi.spyOn(TelegramService, 'notifyActivityCreated');
    const res = mockResponse();

    await adminActivityController.postCreateActivity({ body: { title: '' } }, res);

    expect(querySpy).not.toHaveBeenCalled();
    expect(notifySpy).not.toHaveBeenCalled();
    expect(res.render).toHaveBeenCalled();
  });

  it('tidak mengirim notifikasi saat penyimpanan database gagal', async () => {
    vi.spyOn(pool, 'query').mockRejectedValue(new Error('DB error'));
    const notifySpy = vi.spyOn(TelegramService, 'notifyActivityCreated');
    const res = mockResponse();

    await adminActivityController.postCreateActivity({
      body: {
        title: 'Workshop AI',
        category: 'Akademik',
        activity_date: '2026-01-10',
        status: 'Mendatang'
      }
    }, res);

    expect(notifySpy).not.toHaveBeenCalled();
    expect(res.redirect).not.toHaveBeenCalled();
  });

  it('mengirim notifikasi setelah penyimpanan kegiatan berhasil', async () => {
    const calls = [];
    vi.spyOn(pool, 'query').mockImplementation(async () => {
      calls.push('insert');
      return { rows: [] };
    });
    const notifySpy = vi.spyOn(TelegramService, 'notifyActivityCreated').mockImplementation(async () => {
      calls.push('notify');
      return true;
    });
    const res = mockResponse();

    await adminActivityController.postCreateActivity({
      body: {
        title: 'Workshop AI',
        category: 'Akademik',
        activity_date: '2026-01-10',
        event_time: '09:00 WIB',
        location: 'Lab Komputasi',
        status: 'Mendatang'
      }
    }, res);

    expect(calls).toEqual(['insert', 'notify']);
    expect(notifySpy).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Workshop AI',
      category: 'Akademik',
      activity_date: '2026-01-10'
    }));
    expect(res.redirect).toHaveBeenCalledWith('/admin/activities?success=Kegiatan berhasil ditambahkan.');
  });

  it('proses bisnis tetap berhasil saat pengiriman notifikasi Telegram gagal', async () => {
    vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] });
    vi.spyOn(TelegramService, 'notifyActivityCreated').mockResolvedValue(false);
    const res = mockResponse();

    await adminActivityController.postCreateActivity({
      body: {
        title: 'Workshop AI',
        category: 'Akademik',
        activity_date: '2026-01-10'
      }
    }, res);

    expect(res.redirect).toHaveBeenCalledWith('/admin/activities?success=Kegiatan berhasil ditambahkan.');
  });
});
