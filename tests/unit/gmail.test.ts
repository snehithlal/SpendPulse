import { describe, expect, it, vi } from 'vitest';
import { syncGmail } from '../../src/lib/gmail';

const search = { from: '2026-12-01', to: '2026-12-04', query: '', useAI: false };
const page = (id: string, nextPageToken: string | null) => ({
  drafts: [{ source: 'gmail', sourceKey: `gmail:${id}` }],
  processed: 10,
  unresolved: 1,
  nextPageToken,
});

describe('Gmail sync paging', () => {
  it('follows page tokens until the range is done', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(page('a', 'next'))
      .mockResolvedValueOnce(page('b', null));
    const result = await syncGmail(search, null, () => {}, request);
    expect(result).toMatchObject({ processed: 20, unresolved: 2, cursor: null, error: null });
    expect(result.drafts).toHaveLength(2);
    expect(request).toHaveBeenLastCalledWith('gmail-sync', { ...search, cursor: 'next' });
  });
  it('keeps earlier pages and the retry cursor when a later page fails', async () => {
    const failure = new Error('quota');
    const request = vi.fn().mockResolvedValueOnce(page('a', 'next')).mockRejectedValueOnce(failure);
    const result = await syncGmail(search, null, () => {}, request);
    expect(result).toMatchObject({ processed: 10, cursor: 'next', error: failure });
  });
  it('fails outright when the first page fails', async () => {
    const request = vi.fn().mockRejectedValue(new Error('expired'));
    await expect(syncGmail(search, null, () => {}, request)).rejects.toThrow('expired');
  });
  it('stops after thirty pages', async () => {
    const request = vi.fn().mockResolvedValue(page('a', 'next'));
    const result = await syncGmail(search, null, () => {}, request);
    expect(request).toHaveBeenCalledTimes(30);
    expect(result.cursor).toBe('next');
  });
});
