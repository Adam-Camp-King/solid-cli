const post = jest.fn();
jest.mock('../lib/api-client', () => ({
  apiClient: { post: (...a: unknown[]) => post(...a) },
  handleApiError: (e: any) => ({ message: String(e?.message ?? e) }),
}));

import { nestCommand } from '../commands/nest';
import {
  siteReadArgs, parseChoices, mapArgs, mapLines, promoteBody, promoteOutcome, runPromote,
} from '../commands/nest-helpers';

const refusal = {
  ok: false, reason: 'fidelity_below_threshold',
  summary: 'This conversion scores 62/100 against the site you gave us (needs 80).',
  fidelity: { overall: 62, threshold: 80, dimensions: { typography: 40, layout: 70 } },
};

describe('whole-site argument mapping', () => {
  it('nest site: the address is normalised and the site id is numeric', () => {
    expect(siteReadArgs('old-site.com', { site: '5' })).toEqual({ url: 'https://old-site.com', site_id: 5 });
    expect(siteReadArgs('https://a.com', {})).toEqual({ url: 'https://a.com' });
  });

  it('nest map: choices are import_id=slug, an empty slug leaves a page out', () => {
    expect(parseChoices(['a1=about', 'b2='])).toEqual({ a1: 'about', b2: '' });
    expect(() => parseChoices(['nope'])).toThrow(/import_id=slug/);
    expect(mapArgs({ job: 'j1', site: '3', choice: ['a1=about'] })).toEqual({ job_id: 'j1', site_id: 3, choices: { a1: 'about' } });
  });

  it('nest map prints how much of the plan the old site covers', () => {
    const t = mapLines({ ok: true, covers_line: 'Your old site covers 6 of 8 pages a salon needs.',
      matched: [{ from_slug: 'about-us', to_slug: 'about', import_id: 'i1' }], still_missing: [{ title: 'Pricing' }] }).join('\n');
    expect(t).toContain('6 of 8');
    expect(t).toContain('about-us');
    expect(t).toContain('Pricing');
  });

  it('promote: accept-fidelity is a whole score and travels with the apply switches', () => {
    expect(promoteBody({ site: '2', acceptFidelity: '62', apply: '{"brand":false}' }))
      .toEqual({ destination: { site_id: 2 }, accept_fidelity: 62, apply: { brand: false } });
    expect(promoteBody({ acceptFidelity: true })).toEqual({ destination: {} });
    expect(() => promoteBody({ acceptFidelity: 'abc' })).toThrow(/whole number/);
    expect(() => promoteBody({ apply: '[1]' })).toThrow(/JSON object/);
  });
});

describe('promote refusal', () => {
  it('a 409 is Not promoted, with the scores and the one command to take it on purpose', () => {
    const o = promoteOutcome(409, refusal, 'imp_1');
    expect(o.promoted).toBe(false);
    const text = o.lines.join('\n');
    expect(text).toContain('Not promoted');
    expect(text).toContain('62/100');
    expect(text).toContain('typography 40');
    expect(text).toContain('--accept-fidelity 62');
    expect(text).not.toMatch(/Promoted\.?$/m);
  });

  it('an older server that answers 200 with ok:false is still a refusal', () => {
    expect(promoteOutcome(200, refusal, 'imp_1').promoted).toBe(false);
    expect(promoteOutcome(200, { ok: false, error: 'nothing to promote' }, 'imp_1').promoted).toBe(false);
  });

  it('an answer that names the page is a promotion', () => {
    expect(promoteOutcome(200, { page_id: 9, mode: 'keep' }, 'imp_1').promoted).toBe(true);
  });

  it('runPromote turns an HTTP 409 into a refusal and does not throw', async () => {
    post.mockReset();
    post.mockRejectedValue({ response: { status: 409, data: { detail: refusal } } });
    const r = await runPromote('imp_1', { destination: {} });
    expect(r.outcome.promoted).toBe(false);
    expect(r.outcome.fidelity?.overall).toBe(62);
  });

  it('runPromote still throws on a network failure', async () => {
    post.mockReset();
    post.mockRejectedValue(new Error('network down'));
    await expect(runPromote('imp_1', {})).rejects.toThrow('network down');
  });
});

describe('nest commands', () => {
  const sub = (name: string) => nestCommand.commands.find((c) => c.name() === name)!;
  let out: string[]; let err: string[];
  beforeEach(() => {
    post.mockReset(); process.exitCode = undefined;
    for (const c of nestCommand.commands) for (const o of c.options) c.setOptionValue(o.attributeName(), undefined);
    out = []; err = [];
    jest.spyOn(console, 'log').mockImplementation((...a) => { out.push(a.join(' ')); });
    jest.spyOn(console, 'error').mockImplementation((...a) => { err.push(a.join(' ')); });
  });
  afterEach(() => jest.restoreAllMocks());

  it('promote on a 409 prints Not promoted, never Promoted, and exits non-zero', async () => {
    post.mockRejectedValue({ response: { status: 409, data: refusal } });
    await sub('promote').parseAsync(['imp_1'], { from: 'user' });
    const all = [...out, ...err].join('\n');
    expect(all).toContain('62/100');
    expect(all).toContain('--accept-fidelity 62');
    expect(all).not.toMatch(/\bPromoted\b/);
    expect(process.exitCode).toBe(1);
    expect(post.mock.calls[0][0]).toBe('/api/v1/cli/ant/imports/imp_1/promote');
  });

  it('promote with the accepted score sends accept_fidelity', async () => {
    post.mockResolvedValue({ status: 200, data: { page_id: 9, page_url: 'https://x/y', site_id: 1, mode: 'keep' } });
    await sub('promote').parseAsync(['imp_1', '--accept-fidelity', '62'], { from: 'user' });
    expect(post.mock.calls[0][1]).toEqual({ destination: {}, accept_fidelity: 62 });
    expect(process.exitCode).toBeUndefined();
  });

  it('rollback-site without --confirm changes nothing', async () => {
    await sub('rollback-site').parseAsync(['a', 'b'], { from: 'user' });
    expect(post).not.toHaveBeenCalled();
    expect(out.join('\n')).toContain('solid nest rollback-site a b --confirm');
  });

  it('rollback-site --confirm runs nest.rollback_site as a confirmed write', async () => {
    post.mockResolvedValue({ data: { result: { ok: true, undone: ['a'], message: 'Undone: 1 page taken back.' } } });
    await sub('rollback-site').parseAsync(['a', '--confirm'], { from: 'user' });
    expect(post).toHaveBeenCalledWith('/api/v1/ada/cli-dispatch',
      { verb: 'nest.rollback_site', args: { import_ids: ['a'] }, confirm: true, require_confirm: true });
  });

  it('map reads (no confirm); map --apply writes apply_map with the choices', async () => {
    post.mockResolvedValue({ data: { result: { ok: true, matched: [], extra: [] } } });
    await sub('map').parseAsync(['--import', 'i1', 'i2'], { from: 'user' });
    expect(post.mock.calls[0][1]).toEqual({ verb: 'nest.map', args: { import_ids: ['i1', 'i2'] } });
    post.mockClear();
    sub('map').setOptionValue('import', undefined);
    await sub('map').parseAsync(['--import', 'i1', '--choice', 'i1=about', '--apply'], { from: 'user' });
    expect(post.mock.calls[0][1]).toMatchObject({ verb: 'nest.apply_map', confirm: true, args: { import_ids: ['i1'], choices: { i1: 'about' } } });
  });

  it('changes reads nest.changes_preview', async () => {
    post.mockResolvedValue({ data: { result: { ok: true, brand: { default_on: false, says: 'Your brand would change' } } } });
    await sub('changes').parseAsync(['i1'], { from: 'user' });
    expect(post.mock.calls[0][1]).toEqual({ verb: 'nest.changes_preview', args: { import_ids: ['i1'] } });
    expect(out.join('\n')).toContain('off unless you turn it on');
  });

  it('site starts the read as a confirmed write and names the next step', async () => {
    post.mockResolvedValue({ data: { result: { ok: true, job_id: 'job1' } } });
    await sub('site').parseAsync(['old.com'], { from: 'user' });
    expect(post.mock.calls[0][1]).toMatchObject({ verb: 'nest.import_site_url', confirm: true, args: { url: 'https://old.com' } });
    expect(out.join('\n')).toContain('solid nest map --job job1');
  });

  it('place sends nest.execute_site and says nothing is live', async () => {
    post.mockResolvedValue({ data: { result: { ok: true, message: 'Placed 2 pages as drafts.' } } });
    await sub('place').parseAsync(['i1', 'i2', '--apply', '{"brand":false}'], { from: 'user' });
    expect(post.mock.calls[0][1]).toMatchObject({ verb: 'nest.execute_site', confirm: true,
      args: { import_ids: ['i1', 'i2'], mode: 'auto', apply: { brand: false } } });
    expect(out.join('\n')).toContain('Nothing is live');
  });
});
