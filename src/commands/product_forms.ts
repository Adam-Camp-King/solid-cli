/**
 * Product forms: a customer builds what they want to buy, step by step with pictures, and the
 * business gets a lead, a booked visit or an order, a deal and an estimate draft.
 *
 *   solid product-forms list                                       product_form.list
 *   solid product-forms new "<sentence>" [--from site|catalog|starter|blank] [--starter x]
 *                                                                  product_form.create
 *   solid product-forms show <id>                                  product_form.describe
 *   solid product-forms edit <id> "<words>"                        product_form.edit
 *   solid product-forms undo <id>                                  product_form.undo
 *   solid product-forms preview <id>                               product_form.preview
 *   solid product-forms publish <id> [--draft n] [--yes]           product_form.publish
 *   solid product-forms pause <id> | resume <id>                   product_form.set_live
 *   solid product-forms share <id> [--qr <label>]                  product_form.share
 *   solid product-forms new-link <id> [--yes]                      product_form.new_link
 *   solid product-forms designs [--form id] [--status s]           product_design.list
 *   solid product-forms design <did>                               product_design.get
 *   solid product-forms export <id> --csv [--out file]             product_design.export
 *   solid product-forms choices                                    choice_group.list
 *
 * Not the surveys/forms designer (`solid forms`): a product form is its own thing.
 * Every call goes through the same door as the dashboard and ADA (/api/v1/ada/cli-dispatch),
 * so the role gates, refusals and audit are the server's. Nothing here decides any of that.
 */
import { Command } from 'commander';
import chalk from 'chalk';
import * as fs from 'fs';

import { run } from './promotions';
import { confirm } from '../lib/command-kit';

export const FROM = ['site', 'catalog', 'starter', 'blank'];

/** "pf_12" or "12" -> the id the verbs take, unchanged if it is not numeric after the prefix. */
export function formId(raw: string): string | number {
  const m = /^(?:pf_)?(\d+)$/i.exec(raw.trim());
  return m ? Number(m[1]) : raw.trim();
}

export function designId(raw: string): string | number {
  const m = /^(?:pd_)?(\d+)$/i.exec(raw.trim());
  return m ? Number(m[1]) : raw.trim();
}

const say = (r: any, fallback: string) => console.log(chalk.green(r.summary || r.message || fallback));

function line(label: string, value: unknown) {
  if (value !== undefined && value !== null && value !== '') console.log(`${chalk.dim(label.padEnd(9))} ${value}`);
}

export const productFormsCommand = new Command('product-forms')
  .alias('pf')
  .description('Product forms: let a customer build what they want with pictures, then book a visit or order (not the surveys/forms designer)');

productFormsCommand
  .command('list')
  .description('Your product forms, with how many started, finished, booked and won')
  .option('--json', 'Output as JSON')
  .action(async (opts) => {
    const r = await run('product_form.list', {}, opts, 'Reading your product forms...');
    if (!r) return;
    for (const f of r.forms || []) {
      const c = f.counts || {};
      console.log(`${chalk.bold(String(f.id ?? f.form_id).padEnd(8))} ${String(f.status || '').padEnd(7)} ${f.name}  ${chalk.dim(`${c.started ?? 0} started, ${c.finished ?? 0} finished, ${c.booked ?? 0} booked, ${c.won ?? 0} won`)}`);
    }
    console.log(chalk.dim(`\n${r.summary || `${(r.forms || []).length} product forms.`}`));
  });

productFormsCommand
  .command('new <sentence>')
  .description('Make a product form from a sentence, e.g. "design your shower from my site, no prices, book a visit"')
  .option('--from <source>', `Start from: ${FROM.join(', ')}`)
  .option('--starter <name>', "A starter for your kind of business (see --from starter)")
  .option('--json', 'Output as JSON')
  .action(async (sentence: string, opts) => {
    if (opts.from && !FROM.includes(opts.from)) { console.error(chalk.red(`--from is one of ${FROM.join(', ')}`)); process.exit(2); }
    const args: Record<string, unknown> = { say: sentence };
    if (opts.from) args.from = opts.from;
    if (opts.starter) args.starter = opts.starter;
    const r = await run('product_form.create', args, { ...opts, confirm: true }, 'Making your product form...');
    if (!r) return;
    say(r, 'Made it.');
    line('Form', r.id ?? r.form_id);
    line('Draft', r.draft_no);
    line('Code', r.public_code);
    console.log(chalk.dim('It is not live yet. Change it with edit, look with preview, undo any change.'));
  });

productFormsCommand
  .command('show <id>')
  .description('One product form: its steps, rules, price mode, ending and drafts')
  .option('--json', 'Output as JSON')
  .action(async (id: string, opts) => {
    const r = await run('product_form.describe', { form_id: formId(id) }, opts, 'Reading the form...');
    if (!r) return;
    const f = r.form || r;
    console.log(chalk.bold(f.name || `Form ${id}`) + chalk.dim(`  ${f.status || ''}`));
    line('Live draft', f.live_draft_no);
    line('Latest', f.latest_draft_no);
    const spec = r.draft?.spec || r.spec || {};
    (spec.steps || []).forEach((s: any, i: number) => console.log(`  ${i + 1}. ${s.title || s.id}  ${chalk.dim(s.kind || '')}`));
    for (const rule of spec.rules || []) if (rule.words || rule.text) console.log(`  ${chalk.dim('rule')} ${rule.words || rule.text}`);
    if (spec.pricing?.mode) line('Prices', spec.pricing.mode);
    if (r.summary) console.log(chalk.dim(`\n${r.summary}`));
  });

productFormsCommand
  .command('edit <id> <words>')
  .description('Change the form in your own words, e.g. "add a door step". Makes a new draft; undo takes it back')
  .option('--json', 'Output as JSON')
  .action(async (id: string, words: string, opts) => {
    const r = await run('product_form.edit', { form_id: formId(id), say: words }, { ...opts, confirm: true }, 'Changing the form...');
    if (!r) return;
    say(r, 'Changed.');
    line('Draft', r.draft_no);
    console.log(chalk.dim(`Not what you meant? solid product-forms undo ${id}`));
  });

productFormsCommand
  .command('undo <id>')
  .description('Take back the last change (makes a new draft equal to the one before)')
  .option('--json', 'Output as JSON')
  .action(async (id: string, opts) => {
    const r = await run('product_form.undo', { form_id: formId(id) }, { ...opts, confirm: true }, 'Taking it back...');
    if (!r) return;
    say(r, 'Taken back.');
    line('Draft', r.draft_no);
  });

productFormsCommand
  .command('preview <id>')
  .description('A private link to see the form as a customer would, before it is live')
  .option('--json', 'Output as JSON')
  .action(async (id: string, opts) => {
    const r = await run('product_form.preview', { form_id: formId(id) }, opts, 'Making a preview...');
    if (!r) return;
    console.log(r.preview_url || r.url || r.summary);
    console.log(chalk.dim('Private. Only people with this link can see it.'));
  });

productFormsCommand
  .command('publish <id>')
  .description('Put a draft live for customers (asks first; --yes skips the question)')
  .option('--draft <n>', 'Which draft (default: the latest)')
  .option('--yes', 'Do not ask')
  .option('--json', 'Output as JSON')
  .action(async (id: string, opts) => {
    const args: Record<string, unknown> = { form_id: formId(id) };
    if (opts.draft !== undefined) args.draft_no = Number(opts.draft);
    const ok = await confirm(`Put ${args.draft_no ? `draft ${args.draft_no} of ` : 'the latest draft of '}form ${id} live for customers?`, { autoConfirm: Boolean(opts.yes) });
    if (!ok) { console.error(chalk.yellow('Nothing was changed.')); process.exit(2); }
    const r = await run('product_form.publish', args, { ...opts, confirm: true }, 'Publishing...');
    if (!r) return;
    say(r, 'It is live.');
    line('Link', r.url || r.link);
  });

for (const [name, live, what] of [['pause', false, 'Stop taking new designs; customers see your phone number'], ['resume', true, 'Start taking designs again']] as const) {
  productFormsCommand
    .command(`${name} <id>`)
    .description(what)
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts) => {
      const r = await run('product_form.set_live', { form_id: formId(id), live }, { ...opts, confirm: true }, `${live ? 'Resuming' : 'Pausing'}...`);
      if (!r) return;
      say(r, live ? 'It is taking designs again.' : 'It is paused.');
    });
}

productFormsCommand
  .command('share <id>')
  .description('The link, the embed code and a QR code. --qr <label> makes a QR that counts that place (e.g. showroom)')
  .option('--qr <label>', 'A name for where this QR goes, so designs from it are counted')
  .option('--json', 'Output as JSON')
  .action(async (id: string, opts) => {
    const args: Record<string, unknown> = { form_id: formId(id) };
    if (opts.qr) args.qr = opts.qr;
    const r = await run('product_form.share', args, opts, 'Getting the share links...');
    if (!r) return;
    line('Link', r.link || r.url);
    line('Embed', r.embed_code || r.embed);
    // each QR is {label, url, image_url}: print the label and the link it opens, never the picture itself
    for (const q of Array.isArray(r.qr) ? r.qr : []) line(`QR ${q.label}`, q.url);
    if (r.summary) console.log(chalk.dim(`\n${r.summary}`));
  });

productFormsCommand
  .command('new-link <id>')
  .description('Make a new public link. The old link stops working (asks first; --yes skips the question)')
  .option('--yes', 'Do not ask')
  .option('--json', 'Output as JSON')
  .action(async (id: string, opts) => {
    const ok = await confirm(`Make a new link for form ${id}? The old link stops working.`, { autoConfirm: Boolean(opts.yes) });
    if (!ok) { console.error(chalk.yellow('Nothing was changed.')); process.exit(2); }
    const r = await run('product_form.new_link', { form_id: formId(id) }, { ...opts, confirm: true }, 'Making a new link...');
    if (!r) return;
    say(r, 'New link made.');
    line('Link', r.link || r.url);
  });

productFormsCommand
  .command('designs')
  .description('What customers have built')
  .option('--form <id>', 'Only this form')
  .option('--status <status>', 'started, half_done, finished, visit_booked, estimate_sent, won, lost, call_back')
  .option('--json', 'Output as JSON')
  .action(async (opts) => {
    const args: Record<string, unknown> = {};
    if (opts.form) args.form_id = formId(opts.form);
    if (opts.status) args.status = opts.status;
    const r = await run('product_design.list', args, opts, 'Reading designs...');
    if (!r) return;
    for (const d of r.designs || []) {
      console.log(`${chalk.bold(String(d.id ?? d.design_id).padEnd(8))} ${String(d.status || '').padEnd(14)} ${(d.person?.name || d.customer || d.name || 'Someone').padEnd(20)} ${chalk.dim(`${d.form_name || d.form || ''} ${d.source || ''} ${d.updated_at || d.created_at || ''}`.trim())}`);
    }
    console.log(chalk.dim(`\n${r.summary || `${(r.designs || []).length} designs.`}`));
  });

productFormsCommand
  .command('design <did>')
  .description('One customer\'s design: what they picked, who they are, the visit, deal and estimate')
  .option('--json', 'Output as JSON')
  .action(async (did: string, opts) => {
    const r = await run('product_design.get', { design_id: designId(did) }, opts, 'Reading the design...');
    if (!r) return;
    const d = r.design || r;
    console.log(chalk.bold(`Design ${did}`) + chalk.dim(`  ${d.status || ''}`));
    line('Person', r.person?.name || d.customer);
    line('Source', d.source);
    line('Zip', d.zip);
    // picks are [{step, step_id, choices:[{label}]}]
    for (const p of Array.isArray(d.picks) ? d.picks : []) console.log(`  ${p.step}: ${(p.choices || []).map((c: any) => c.label).join(', ')}`);
    for (const e of r.events || []) console.log(`  ${chalk.dim(e.at || '')} ${e.kind}`);
    if (r.summary) console.log(chalk.dim(`\n${r.summary}`));
  });

productFormsCommand
  .command('export <id>')
  .description("A form's designs as a CSV (prints it, or --out writes a file)")
  .option('--csv', 'CSV (the only format today)')
  .option('--out <file>', 'Write to this file')
  .option('--json', 'Output as JSON')
  .action(async (id: string, opts) => {
    const r = await run('product_design.export', { form_id: formId(id), format: 'csv' }, opts, 'Exporting...');
    if (!r) return;
    const csv: string | undefined = typeof r === 'string' ? r : r.csv;
    if (!csv) { console.log(chalk.green(r.summary || 'Nothing to export.')); return; }
    if (opts.out) { fs.writeFileSync(opts.out, csv); console.log(chalk.green(`Wrote ${opts.out}.`)); }
    else process.stdout.write(csv.endsWith('\n') ? csv : `${csv}\n`);
  });

productFormsCommand
  .command('choices')
  .description('Your reusable sets of choices (wall looks, finishes, add-ons)')
  .option('--json', 'Output as JSON')
  .action(async (opts) => {
    const r = await run('choice_group.list', {}, opts, 'Reading choices...');
    if (!r) return;
    for (const g of r.groups || []) console.log(`${chalk.bold(String(g.id).padEnd(6))} ${g.name}  ${chalk.dim(`${g.kind || ''} ${g.items_count ?? (g.items || []).length ?? ''} choices`)}`);
    if (r.summary) console.log(chalk.dim(`\n${r.summary}`));
  });
