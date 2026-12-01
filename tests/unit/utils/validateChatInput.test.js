const { describe, it, expect, vi } = require('vitest');
const validateChatInput = require('../../../middleware/validateChatInput');
const { validMessage, emptyMessage, tooLongMessage } = require('../../fixtures/chatData');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test - validateChatInput Middleware', () => {
  it('meneruskan request dan men-trim pesan jika input valid', () => {
    const req = { body: { message: `  ${validMessage}  ` } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(req.body.message).toBe(validMessage);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('mengembalikan status 400 jika pesan kosong atau hanya spasi', () => {
    const req = { body: { message: emptyMessage } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Pesan tidak boleh kosong.' })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('mengembalikan status 400 jika pesan melebihi 500 karakter', () => {
    const req = { body: { message: tooLongMessage } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Pesan terlalu panjang. Maksimal 500 karakter.',
      })
    );
    expect(next).not.toHaveBeenCalled();
  });
});