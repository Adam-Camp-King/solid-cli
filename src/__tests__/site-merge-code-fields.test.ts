import { fileOf, mineOf, WorkingPage, isBroughtIn, replacesWholeSections, pushEntry, classifyPushResult, staleLines, confirmLines, pageStatusRows } from '../lib/site-merge';

const pulled: WorkingPage = {
  page_id: 12, slug: 'contact', is_published: true, title: 'Contact', description: null, version: 7,
  custom_head: '<style>body{font-family:"Inter Tight"}</style>',
  custom_body_start: '<noscript>x</noscript>',
  custom_body_end: '<script>window.configurator=1</script>',
  origin: 'mcp', design_mode: 'brought_in_kept', last_changed_via: 'mcp',
  layout: { sections: [
    { id: 's1', type: 'raw_html', props: { kept_document: true, html: '<h1 data-slot="a">Hi</h1>' } },
    { id: 's2', type: 'contact', props: {} },
  ] },
};

describe('code fields survive pull -> push', () => {
  it('the file carries the three code fields, origin, mode and version', () => {
    const f = fileOf(pulled);
    expect(f.custom_head).toBe(pulled.custom_head);
    expect(f.custom_body_start).toBe(pulled.custom_body_start);
    expect(f.custom_body_end).toBe(pulled.custom_body_end);
    expect(f.origin).toBe('mcp');
    expect(f.design_mode).toBe('brought_in_kept');
    expect(f.version).toBe(7);
  });

  it('a file read straight back with no edit gives the pulled page again', () => {
    const mine = mineOf(pulled, JSON.parse(JSON.stringify(fileOf(pulled))));
    expect(mine.custom_head).toBe(pulled.custom_head);
    expect(mine.custom_body_start).toBe(pulled.custom_body_start);
    expect(mine.custom_body_end).toBe(pulled.custom_body_end);
    expect(mine.origin).toBe('mcp');
    expect(mine.design_mode).toBe('brought_in_kept');
    expect(mine.layout).toEqual(pulled.layout);
    expect(mine).toEqual(pulled);
  });

  it('a file from before the code fields existed leaves them as pulled', () => {
    const old = { _id: 12, title: 'Contact', layout_json: pulled.layout };
    expect(mineOf(pulled, old).custom_head).toBe(pulled.custom_head);
  });

  it('an edited code field is sent, and an emptied one is sent empty', () => {
    const f = fileOf(pulled);
    f.custom_head = '<style>b{}</style>';
    f.custom_body_end = '';
    const mine = mineOf(pulled, f);
    expect(mine.custom_head).toBe('<style>b{}</style>');
    expect(mine.custom_body_end).toBe('');
  });

  it('a file cannot change origin or mode: they stay what the site said', () => {
    const f = fileOf(pulled);
    f.origin = 'built_here';
    f.design_mode = 'made_here';
    const mine = mineOf(pulled, f);
    expect(mine.origin).toBe('mcp');
    expect(mine.design_mode).toBe('brought_in_kept');
  });
});

describe('brought-in pages and whole-section replacement', () => {
  it('knows a brought-in page by its mode, then by its origin', () => {
    expect(isBroughtIn(pulled)).toBe(true);
    expect(isBroughtIn({ origin: 'cli', design_mode: null })).toBe(true);
    expect(isBroughtIn({ origin: 'mcp', design_mode: 'converted' })).toBe(false);
    expect(isBroughtIn({ origin: 'built_here', design_mode: 'made_here' })).toBe(false);
    expect(isBroughtIn({})).toBe(false);
  });

  it('an edit inside a section is not a replacement', () => {
    const mine = JSON.parse(JSON.stringify(pulled));
    mine.layout.sections[0].props.html = '<h1 data-slot="a">Hello</h1>';
    expect(replacesWholeSections(pulled, mine)).toBe(false);
  });

  it('removing, retyping or reordering sections is a replacement', () => {
    const removed = { ...pulled, layout: { sections: [pulled.layout.sections![0]] } };
    expect(replacesWholeSections(pulled, removed)).toBe(true);
    const retyped = { ...pulled, layout: { sections: [pulled.layout.sections![0], { id: 's2', type: 'hero', props: {} }] } };
    expect(replacesWholeSections(pulled, retyped)).toBe(true);
    const reordered = { ...pulled, layout: { sections: [pulled.layout.sections![1], pulled.layout.sections![0]] } };
    expect(replacesWholeSections(pulled, reordered)).toBe(true);
  });
});

describe('what goes to the site', () => {
  it('every page carries expected_version from the pulled copy', () => {
    const e = pushEntry({ page_id: 12, base: pulled, mine: pulled });
    expect(e.expected_version).toBe(7);
    expect(e.replace_theirs).toBeUndefined();
    expect(pushEntry({ page_id: 12, base: pulled, mine: pulled }, { replaceTheirs: true }).replace_theirs).toBe(true);
  });

  it('a copy pulled from an older server (no version) sends none', () => {
    const { version, ...noVersion } = pulled;
    expect(pushEntry({ page_id: 12, base: noVersion as WorkingPage, mine: noVersion as WorkingPage }).expected_version).toBeUndefined();
  });

  it('reads each kind of answer', () => {
    expect(classifyPushResult({ page_id: 1, result: 'saved' })).toBe('saved');
    expect(classifyPushResult({ page_id: 1, result: 'refused', reason: 'stale_version' })).toBe('stale');
    expect(classifyPushResult({ page_id: 1, result: 'stale' })).toBe('stale');
    expect(classifyPushResult({ page_id: 1, result: 'refused', reason: 'owner_confirm_required' })).toBe('needs_confirm');
    expect(classifyPushResult({ page_id: 1, result: 'refused', reason: 'page_not_found' })).toBe('refused');
  });

  it('a stale push says plainly that nothing was overwritten', () => {
    const lines = staleLines('pages/contact.json', { current_version: 9, expected_version: 7 }).join('\n');
    expect(lines).toContain('Not saved');
    expect(lines).toContain('version 7');
    expect(lines).toContain('version 9');
    expect(lines).toContain('Nothing on the site was overwritten');
  });

  it('a replacement names the one step', () => {
    expect(confirmLines('pages/x.json', { confirm_token: 'abc' }).join('\n')).toContain('--replace-theirs --owner-confirm abc');
    expect(confirmLines('pages/x.json', {}).join('\n')).toContain('<token>');
  });

  it('status rows say when nothing was recorded', () => {
    const rows = pageStatusRows([{ ...pulled }, { page_id: 1, slug: 'old', layout: {} }]);
    expect(rows[0]).toMatchObject({ origin: 'mcp', brought_in: true, version: 7, last_changed_by: 'mcp' });
    expect(rows[1]).toMatchObject({ origin: 'not recorded', brought_in: false, version: null });
  });

  it('reads the site.status answer field for field', () => {
    const rows = pageStatusRows([{ page_id: 4, slug: 'home', origin: 'mcp', design_mode: 'brought_in_kept', brought_in: true, inferred: false,
      version: 3, digest: 'abc123', has_draft: true, drafts: 1, open_conflicts: 2, is_published: true,
      last_changed_via: 'mcp', last_changed_by: { kind: 'mcp', name: 'Your Claude (MCP)' } }]);
    expect(rows[0]).toMatchObject({ page_id: 4, brought_in: true, digest: 'abc123', has_draft: true, open_conflicts: 2,
      last_changed_by: 'Your Claude (MCP)', version: 3, published: true });
  });

  it('a push answer that names owner_token_required or stale_version with current_version is understood', () => {
    expect(classifyPushResult({ page_id: 1, result: 'refused', reason: 'owner_token_required' })).toBe('needs_confirm');
    expect(classifyPushResult({ page_id: 1, result: 'conflicts_only', reason: 'stale_version' })).toBe('stale');
    expect(staleLines('pages/x.json', { current_version: 9, expected_version: 7 }).join('\n')).toContain('version 9');
  });
});
