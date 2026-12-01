const { describe, it, expect, vi, beforeEach } = require('vitest');
const chatController = require('../../../controllers/chatController');
const ContextService = require('../../../services/context.service');
const GeminiService = require('../../../services/gemini.service');
const { validMessage, mockContextReady, mockContextEmpty } = require('../../fixtures/chatData');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test - chatController.sendMessage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('mengembalikan balasan AI jika konteks database tersedia', async () => {
    vi.spyOn(ContextService, 'buildContext').mockResolvedValue(mockContextReady);
    vi.spyOn(GeminiService, 'generateReply').mockResolvedValue('Rapat kelas hari Jumat pukul 15.00.');

    const req = { body: { message: validMessage } };
    const res = createMockRes();

    await chatController.sendMessage(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        reply: 'Rapat kelas hari Jumat pukul 15.00.',
        source: 'gemini+database',
      })
    );
  });

  it('mengembalikan pesan fallback database jika context kosong', async () => {
    vi.spyOn(ContextService, 'buildContext').mockResolvedValue(mockContextEmpty);
    const geminiSpy = vi.spyOn(GeminiService, 'generateReply');

    const req = { body: { message: validMessage } };
    const res = createMockRes();

    await chatController.sendMessage(req, res);

    expect(geminiSpy).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ source: 'database' })
    );
  });
});