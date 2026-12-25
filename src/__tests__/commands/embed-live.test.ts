jest.mock('../../lib/api-client', () => ({ apiClient: { post: jest.fn() }, handleApiError: (e: any) => e }));
import { apiClient } from '../../lib/api-client';
import { codeMode, discoveryBody, liveEmbedVerb, lookBody, placeBody, placedWhere } from '../../commands/embed';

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

  it('--page places the square through live_embed.place', async () => {
    expect(placeBody('help', '12', '0')).toEqual({ door: 'help', page_id: 12, position: 0, confirm: true });
    expect(placeBody('help', 12)).toEqual({ door: 'help', page_id: 12, confirm: true });
    expect(() => placeBody('help', 'home')).toThrow('--page');
    expect(() => placeBody('help', 12, -1)).toThrow('--position');
    post.mockResolvedValue({ data: { ok: true, verb: 'live_embed.place', result: { ok: true, door: 'help', page_id: 12, went_to_draft: true } } });
    const out = await liveEmbedVerb('place', placeBody('help', 12));
    expect(post).toHaveBeenCalledWith('/api/v1/agent/live_embed/place', { door: 'help', page_id: 12, confirm: true });
    expect(placedWhere(out)).toContain('publish');
  });

  it('--app asks for the app kit', () => {
    expect(codeMode({ app: 'iPhone' })).toBe('ios');
    expect(codeMode({ app: 'react-native' })).toBe('react_native');
    expect(codeMode({ inline: true })).toBe('inline');
    expect(codeMode({})).toBe('corner');
    expect(() => codeMode({ app: 'windows' })).toThrow('--app');
  });

  it('--as, --screen and the rest say how it looks', () => {
    for (const way of ['corner', 'side', 'popup', 'full', 'inline']) expect(codeMode({ as: way })).toBe(way);
    expect(codeMode({ screen: 'wide' } as any)).toBe('inline');
    expect(() => codeMode({ as: 'round' })).toThrow('--as');
    expect(lookBody({})).toEqual({});
    expect(lookBody({ size: 'large', side: 'left', label: 'Ask', color: '#136b45', ownButton: true }))
      .toEqual({ size: 'large', side: 'left', label: 'Ask', color: '#136b45', own_button: true });
    expect(placeBody('help', 12, undefined, 'tall')).toEqual({ door: 'help', page_id: 12, screen: 'tall', confirm: true });
  });

  it('live-find reads with nothing asked, and sets only what was', () => {
    expect(discoveryBody('help', {})).toBeNull();
    expect(discoveryBody('help', { search: 'On' })).toEqual({ door: 'help', in_search: true, confirm: true });
    expect(discoveryBody('help', { agents: 'off', about: '' })).toEqual({ door: 'help', agents_may_ask: false, about: '', confirm: true });
    expect(() => discoveryBody('help', { search: 'yes' })).toThrow('--search');
  });
});
