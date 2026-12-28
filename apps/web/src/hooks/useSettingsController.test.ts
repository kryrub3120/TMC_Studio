import { describe, expect, it, vi } from 'vitest';
import { createSingleFlight } from './useSettingsController';

describe('createSingleFlight', () => {
  it('sends one request for a double click while the first is pending', async () => {
    let resolveTask: () => void = () => {};
    const task = vi.fn()
      .mockImplementationOnce(() => new Promise<void>((resolve) => { resolveTask = resolve; }))
      .mockResolvedValueOnce(undefined);
    const run = createSingleFlight(task);

    const first = run();
    const second = run();

    expect(task).toHaveBeenCalledTimes(1);
    expect(second).toBe(first);
    resolveTask();
    await expect(Promise.all([first, second])).resolves.toBeDefined();

    await run();
    expect(task).toHaveBeenCalledTimes(2);
  });

  it('allows another try after an error', async () => {
    const task = vi.fn()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce('ok');
    const run = createSingleFlight(task);

    await expect(run()).rejects.toThrow('network');
    await expect(run()).resolves.toBe('ok');
    expect(task).toHaveBeenCalledTimes(2);
  });
});
