import { designId, formId, FROM, productFormsCommand } from '../../commands/product_forms';

const cmd = (name: string) => productFormsCommand.commands.find((c) => c.name() === name)!;
const flags = (name: string) => cmd(name).options.map((o) => o.long);

describe('solid product-forms', () => {
  it('has every subcommand the contract lists', () => {
    expect(productFormsCommand.commands.map((c) => c.name()).sort()).toEqual(
      ['choices', 'design', 'designs', 'edit', 'export', 'list', 'new', 'new-link', 'pause', 'preview', 'publish', 'resume', 'share', 'show', 'undo'].sort(),
    );
  });

  it('new takes --from and --starter; publish takes --draft and --yes', () => {
    expect(flags('new')).toEqual(expect.arrayContaining(['--from', '--starter']));
    expect(flags('publish')).toEqual(expect.arrayContaining(['--draft', '--yes']));
    expect(FROM).toEqual(['site', 'catalog', 'starter', 'blank']);
  });

  it('share takes --qr, designs takes --form and --status, export takes --csv and --out', () => {
    expect(flags('share')).toContain('--qr');
    expect(flags('designs')).toEqual(expect.arrayContaining(['--form', '--status']));
    expect(flags('export')).toEqual(expect.arrayContaining(['--csv', '--out']));
  });

  it('every subcommand can print JSON', () => {
    for (const c of productFormsCommand.commands) expect(flags(c.name())).toContain('--json');
  });

  it('reads pf_12 and 12 as the same form, leaves other ids alone', () => {
    expect(formId('pf_12')).toBe(12);
    expect(formId('12')).toBe(12);
    expect(formId('abc')).toBe('abc');
    expect(designId('pd_7')).toBe(7);
  });
});
