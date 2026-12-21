/**
 * solid adopt — take a site the business brought in (its own Claude, an agency, a template)
 * under the CMS without touching how it looks.
 *
 *   solid adopt            what the site holds: pages, kept designs, code fields, scripts, forms (reads only)
 *   solid adopt --plan     the same, stated
 *   solid adopt --apply    record each page's origin and mark its editable spots by attribute only.
 *                          Drafts first, and refused if a page would render any differently. Undoable.
 *
 * Verbs: site.adopt_plan (read), site.adopt (write).
 */

import { Command } from 'commander';
import chalk from 'chalk';
import ora from '../lib/spinner';

import { config } from '../lib/config';
import { isJsonOutput } from '../lib/json-output';
import { dispatchVerb } from './nest-helpers';
import { appendExamples, emitErrorAndExit } from '../lib/command-kit';

export interface AdoptFlags { plan?: boolean; apply?: boolean; page?: string[]; json?: boolean }

/** PURE. The verb and its args for the flags. --plan and --apply together is a mistake, not a guess. */
export function adoptCall(flags: AdoptFlags): { verb: 'site.adopt_plan' | 'site.adopt'; args: Record<string, unknown>; write: boolean } {
  if (flags.plan && flags.apply) throw new Error('Choose one: --plan (look) or --apply (do it).');
  const args: Record<string, unknown> = {};
  const ids = (flags.page || []).map((p) => Number(p));
  if (ids.some((n) => !Number.isInteger(n) || n <= 0)) throw new Error('--page takes page ids (whole numbers).');
  if (ids.length) args.page_ids = ids;
  return flags.apply
    ? { verb: 'site.adopt', args, write: true }
    : { verb: 'site.adopt_plan', args, write: false };
}

/** PURE. The printable lines of a site.adopt_plan or site.adopt answer. */
export function adoptLines(out: Record<string, any>, applied: boolean): string[] {
  if (out.ok === false) return [out.message || out.error || 'Nothing was adopted.'];
  const lines: string[] = [];
  const pages: any[] = Array.isArray(out.pages) ? out.pages : [];
  for (const p of pages) {
    const bits: string[] = [];
    if (p.origin) bits.push(`origin ${p.origin}`);
    if (p.design_mode) bits.push(String(p.design_mode).replace(/_/g, ' '));
    // site.adopt_plan rows: kept_designs (a count), code_fields ({field: characters}), script_count, form_count, outside_links.
    if (p.kept_designs || p.kept_design) bits.push('kept design');
    const code = Array.isArray(p.code_fields) ? p.code_fields : Object.entries(p.code_fields || {}).filter(([, n]) => Number(n) > 0).map(([k]) => k);
    if (code.length) bits.push(`code: ${code.join(', ')}`);
    const scripts = p.script_count ?? p.scripts;
    if (scripts) bits.push(`${scripts} script${scripts === 1 ? '' : 's'}`);
    const forms = p.form_count ?? p.forms;
    if (forms) bits.push(`${forms} form${forms === 1 ? '' : 's'}`);
    const out = (p.outside_links || p.external_embeds || []).map((l: any) => (typeof l === 'string' ? l : l.tool_hint || l.host || l.url)).filter(Boolean);
    if (out.length) bits.push(`links out: ${out.join(', ')}`);
    if (applied && p.result) bits.push(String(p.result));
    if (applied && (p.render_changed || p.reason === 'render_changed')) bits.push(chalk.red('would render differently: refused'));
    lines.push(`  ${String(p.slug ?? p.page_id).padEnd(24)} ${bits.join(' · ')}`);
  }
  if (!pages.length) lines.push('  No pages to adopt.');
  if (out.message) lines.push('', `  ${out.message}`);
  return lines;
}

export const adoptCommand = new Command('adopt')
  .description("Take a brought-in site under the CMS without changing how it looks: record where each page came from and mark its editable spots")
  .option('--plan', 'Show what is there and what adopting would do (the default). Reads only.')
  .option('--apply', 'Adopt: record each page\'s origin and mark editable spots by attribute only. Refused for any page that would render differently. Undoable.')
  .option('--page <id...>', 'Only these page ids')
  .option('--json', 'machine-readable output')
  .action(async (flags: AdoptFlags) => {
    if (!config.isLoggedIn()) {
      console.error(chalk.red('Not logged in. Run `solid auth login` first.'));
      process.exit(1);
    }
    const json = isJsonOutput(flags);
    let call;
    try { call = adoptCall(flags); } catch (e) { console.error(chalk.red(`  ${(e as Error).message}`)); process.exit(1); }
    const spinner = json ? null : ora(call.write ? 'Adopting…' : 'Reading your site…').start();
    try {
      const out = await dispatchVerb(call.verb, call.args, { write: call.write });
      if (spinner) spinner.stop();
      if (json) { console.log(JSON.stringify(out)); if (out.ok === false) process.exitCode = 1; return; }
      console.log('');
      adoptLines(out, call.write).forEach((l) => console.log(l));
      console.log('');
      if (out.ok === false) { process.exitCode = 1; return; }
      if (call.write) {
        console.log(chalk.dim('  Nothing was reworded or moved. Pages are drafts until published.'));
        if (out.undo) console.log(chalk.dim('  To undo it, run: solid adopt --apply --json and use the undo call in the answer, or restore the pages from their history.'));
      } else {
        console.log(chalk.dim('  Nothing was changed. To adopt: solid adopt --apply'));
      }
    } catch (error) {
      if (spinner) spinner.fail(chalk.red('Failed'));
      emitErrorAndExit(error);
    }
  });

appendExamples(adoptCommand, [
  { cmd: 'solid adopt', why: 'See what the site holds: pages, kept designs, code, scripts, forms' },
  { cmd: 'solid adopt --apply', why: 'Adopt it without changing how it looks' },
  { cmd: 'solid adopt --apply --page 12 14', why: 'Adopt only some pages' },
]);
