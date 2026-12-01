const request = require('supertest');
const app = require('../../app');
const ClassModel = require('../../models/classModel');
const MemberModel = require('../../models/memberModel');
const ActivityModel = require('../../models/activityModel');
const GeminiService = require('../../services/gemini.service');

describe('Integration Test - Halaman & Endpoint Publik CLASSHUB', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET / berhasil merender halaman beranda (200 OK)', async () => {
    vi.spyOn(ClassModel, 'getInfo').mockResolvedValue({
      name: 'TI-2024',
      tagline: 'Kelas AI',
      description: 'Deskripsi kelas',
    });
    vi.spyOn(ClassModel, 'getStatistics').mockResolvedValue({
      totalMembers: 30,
      totalActivities: 5,
    });
    vi.spyOn(MemberModel, 'getFeatured').mockResolvedValue([]);
    vi.spyOn(ActivityModel, 'getRecent').mockResolvedValue([]);

    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Kelas AI');
  });

  it('GET /profile berhasil merender halaman profil kelas (200 OK)', async () => {
    vi.spyOn(ClassModel, 'getInfo').mockResolvedValue({
      name: 'TI-2024',
      tagline: 'Kelas AI',
      description: 'Deskripsi kelas',
      vision: 'Menjadi kelas unggulan.',
      missions: ['Belajar bersama'],
      socials: {
        instagram: '@ti24a.official',
        github: 'Faizaditya-oss',
        email: 'ti24a@example.com',
      },
    });

    const res = await request(app).get('/profile');
    expect(res.status).toBe(200);
    expect(res.text).toContain('@ti24a.official');
  });


  it('GET /members berhasil merender halaman daftar anggota (200 OK)', async () => {
    vi.spyOn(MemberModel, 'getAll').mockResolvedValue([]);
    vi.spyOn(MemberModel, 'getCount').mockResolvedValue(0);

    const res = await request(app).get('/members');
    expect(res.status).toBe(200);
  });

  it('GET /activities berhasil merender halaman kegiatan kelas (200 OK)', async () => {
    vi.spyOn(ActivityModel, 'getAll').mockResolvedValue([]);
    vi.spyOn(ActivityModel, 'getCount').mockResolvedValue(0);

    const res = await request(app).get('/activities');
    expect(res.status).toBe(200);
  });

  it('GET /chat berhasil merender halaman AI Assistant (200 OK)', async () => {
    vi.spyOn(GeminiService, 'isConfigured').mockReturnValue(true);

    const res = await request(app).get('/chat');
    expect(res.status).toBe(200);
  });

  it('POST /chat/send tanpa field message mengembalikan 400 Bad Request', async () => {
    const res = await request(app).post('/chat/send').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Pesan tidak boleh kosong.');
  });

  it('GET /members mengembalikan status 500 jika query database gagal', async () => {
    vi.spyOn(MemberModel, 'getAll').mockRejectedValue(new Error('DB error'));

    const res = await request(app).get('/members');
    expect(res.status).toBe(500);
  });
});