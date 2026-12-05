jest.mock('../../lib/api-client', () => ({ apiClient: { post: jest.fn() }, handleApiError: (e: any) => e }));
import { apiClient } from '../../lib/api-client';
import { liveEmbedVerb } from '../../commands/embed';

const post = apiClient.post as jest.Mock;

describe('solid embed live', () => {
  beforeEach(() => post.mockReset());

  it('calls the verb at its address and reads the dispatched answer', async () => {
    post.mockResolvedValue({ data: { ok: true, verb: 'live_embed.code', result: { door: 'help', code: '<script>' } } });
    const out = await liveEmbedVerb('code', { door: 'help', mode: 'corner' });
    expect(post).toHaveBeenCalledWith('/api/v1/agent/live_embed/code', { door: 'help', mode: 'corner' });
    expect(out.code).toBe('<script>');
  });

  it('names a write with hyphens and passes confirm', async () => {
    post.mockResolvedValue({ data: { ok: true, verb: 'live_embed.add_site', result: { added: true } } });
    await liveEmbedVerb('add_site', { door: 'help', site: 'acme.com', confirm: true });
    expect(post).toHaveBeenCalledWith('/api/v1/agent/live_embed/add-site', { door: 'help', site: 'acme.com', confirm: true });
  });

  it('a refusal stops it with the refusal words', async () => {
    post.mockResolvedValue({ data: { ok: false, verb: 'live_embed.code', error: { reason: 'door_not_found', message: 'no door' } } });
    await expect(liveEmbedVerb('code', { door: 'x' })).rejects.toThrow();
  });
});
