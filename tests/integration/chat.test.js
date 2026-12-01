const { describe, it, expect, vi, beforeEach } = require('vitest');
const request = require('supertest');
const app = require('../../app');
const ContextService = require('../../services/context.service');
const GeminiService = require('../../services/gemini.service');
const { validMessage, emptyMessage, mockContextReady } = require('../fixtures/chatData');

describe('Integration Test - Chat AI Endpoint (/chat/send)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /chat/send berhasil melewati validasi hingga GeminiService (200 OK)', async () => {
    vi.spyOn(ContextService, 'buildContext').mockResolvedValue(mockContextReady);
    vi.spyOn(GeminiService, 'generateReply').mockResolvedValue('Jadwal rapat hari Jumat.');

    const res = await request(app)
      .post('/chat/send')
      .send({ message: validMessage });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.reply).toBe('Jadwal rapat hari Jumat.');
    expect(res.body.source).toBe('gemini+database');
  });

  it('POST /chat/send ditolak oleh middleware validateChatInput jika kosong (400 Bad Request)', async () => {
    const contextSpy = vi.spyOn(ContextService, 'buildContext');

    const res = await request(app)
      .post('/chat/send')
      .send({ message: emptyMessage });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Pesan tidak boleh kosong.');
    expect(contextSpy).not.toHaveBeenCalled();
  });

  it('GET /halaman-tidak-ada mengembalikan halaman 404', async () => {
    const res = await request(app).get('/halaman-tidak-ada');
    expect(res.status).toBe(404);
  });
});