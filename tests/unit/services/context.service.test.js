const ContextService = require('../../../services/context.service');
const db = require('../../../config/database');

describe('Unit Test - ContextService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('mengembalikan isEmpty: true jika database tidak memiliki data', async () => {
    vi.spyOn(db, 'query').mockResolvedValue({ rows: [] });

    const result = await ContextService.buildContext();

    expect(result).toHaveProperty('isEmpty', true);
  });
});