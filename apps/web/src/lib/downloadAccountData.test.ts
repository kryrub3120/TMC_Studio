import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  getSession: vi.fn(),
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.unmock('./supabase');
vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.createClient }));
vi.mock('./logger', () => ({ logger: mocks.logger }));

function stubDownloadDom() {
  const link = { href: '', download: '', click: vi.fn(), remove: vi.fn() };
  const append = vi.fn();
  vi.stubGlobal('document', {
    createElement: vi.fn().mockReturnValue(link),
    body: { append },
  });
  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:data');
  const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  return { link, append, createObjectURL, revokeObjectURL };
}

describe('downloadAccountData', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'jwt-secret-1' } } });
    mocks.createClient.mockReturnValue({ auth: { getSession: mocks.getSession } });
  });

  it('requests the export with the session token and downloads tmc-account-data.json', async () => {
    const dom = stubDownloadDom();
    const blob = new Blob(['{"projects":[]}'], { type: 'application/json' });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, blob: async () => blob });
    vi.stubGlobal('fetch', fetchMock);
    const { downloadAccountData } = await import('./supabase');

    await downloadAccountData();

    expect(fetchMock).toHaveBeenCalledWith('/api/export-account-data', expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ Authorization: 'Bearer jwt-secret-1', 'Content-Type': 'application/json' }),
      body: JSON.stringify({}),
    }));
    expect(dom.createObjectURL).toHaveBeenCalledWith(blob);
    expect(dom.append).toHaveBeenCalledWith(dom.link);
    expect(dom.link.download).toBe('tmc-account-data.json');
    expect(dom.link.click).toHaveBeenCalledTimes(1);
    expect(dom.link.remove).toHaveBeenCalledTimes(1);
    expect(mocks.logger.error).not.toHaveBeenCalled();
    expect(mocks.logger.warn).not.toHaveBeenCalled();
    expect(mocks.logger.info).not.toHaveBeenCalled();
    expect(mocks.logger.debug).not.toHaveBeenCalled();
  });

  it.each([401, 429, 500])('rejects with status %i and downloads nothing', async (status) => {
    const dom = stubDownloadDom();
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status, blob: vi.fn() });
    vi.stubGlobal('fetch', fetchMock);
    const { downloadAccountData } = await import('./supabase');

    await expect(downloadAccountData()).rejects.toMatchObject({ status });
    expect(dom.createObjectURL).not.toHaveBeenCalled();
    expect(dom.link.click).not.toHaveBeenCalled();
    expect(mocks.logger.error).not.toHaveBeenCalled();
  });

  it('rejects without a session and sends no request', async () => {
    stubDownloadDom();
    mocks.getSession.mockResolvedValue({ data: { session: null } });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { downloadAccountData } = await import('./supabase');

    await expect(downloadAccountData()).rejects.toThrow('Not authenticated');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
