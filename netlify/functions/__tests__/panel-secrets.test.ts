import { describe, expect, it, vi } from 'vitest';
import { panelSecret } from '../_panelSecrets';

const db = (answer: object) => {
  const rpc = vi.fn(async () => answer);
  return { rpc, client: { rpc } as never };
};

describe('keys of the panel', () => {
  it('takes a Netlify variable first, without asking the database', async () => {
    const { rpc, client } = db({ data: 'from-vault', error: null });
    expect(await panelSecret(client, 'BUFFER_API_KEY', { BUFFER_API_KEY: 'from-netlify', PANEL_VAULT: 'on' })).toBe('from-netlify');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('reads the Vault under the panel_ name, only where it is switched on', async () => {
    const { rpc, client } = db({ data: ' from-vault\n', error: null });
    expect(await panelSecret(client, 'BUFFER_API_KEY', {})).toBeUndefined();
    expect(rpc).not.toHaveBeenCalled();
    expect(await panelSecret(client, 'BUFFER_API_KEY', { PANEL_VAULT: 'on' })).toBe('from-vault');
    expect(rpc).toHaveBeenCalledWith('panel_secret', { p_name: 'panel_buffer_api_key' });
  });

  it('treats a missing key or a failed read as not configured, logging the code only', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await panelSecret(db({ data: null, error: null }).client, 'BUFFER_API_KEY', { PANEL_VAULT: 'on' })).toBeUndefined();
    const failed = db({ data: null, error: { code: '42501', message: 'secret text' } });
    expect(await panelSecret(failed.client, 'BUFFER_API_KEY', { PANEL_VAULT: 'on' })).toBeUndefined();
    expect(log.mock.calls).toEqual([['panel-secret: BUFFER_API_KEY: 42501']]);
    log.mockRestore();
  });
});
