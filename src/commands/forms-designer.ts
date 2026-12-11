/**
 * `solid forms` — the survey / form DESIGNER from a terminal.
 *
 * Everything the web designer does, one verb call each: starters, questions (add, edit,
 * move, remove), branching, look, share film, share, send, schedule, remind, recipients,
 * preview, publish, new link, export. Same verbs the dashboard, ADA and the MCP use, so
 * validation, consent and tenant scoping are the backend's, never reimplemented here.
 *
 * ⛔ NEVER SEND company_id. The backend binds the tenant from the signed-in principal.
 * ⛔ A GROUP SEND SHOWS THE COUNT FIRST and sends only with --confirm.
 * ⛔ survey.update takes the WHOLE question list. A question we are not changing goes as
 *    `{id}` alone: the backend fills in everything stored for that id (type, options,
 *    branching), so nothing is lost by a reorder or a reword.
 */

import { Command } from 'commander';
import ora from '../lib/spinner';
import chalk from 'chalk';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { isJsonOutput, printJson } from '../lib/json-output';
import { frontendUrlFor } from '../lib/url-utils';
import { config } from '../lib/config';
import { fail, confirm } from '../lib/command-kit';

type Row = Record<string, unknown>;
interface Deps {
  callVerb: (name: string, payload?: Row) => Promise<Row>;
  callVerbConfirmed: (name: string, payload?: Row) => Promise<Row>;
  requireAuth: () => void;
  lifecycleTag: (state: string) => string;
}
interface Q { id: string; prompt: string; kind: string; required: boolean; choices: string[] }

const PRE_MOMENTS = new Set(['lead_captured', 'onboarding_started', 'appointment_booked', 'appointment_upcoming']);
const THEMES: Record<string, string> = { follow: 'auto', auto: 'auto', day: 'day', night: 'night' };

// ── undo memory ────────────────────────────────────────────────────────────
// survey.update answers with `previous` (the fields as they were). `edit --undo` puts them back,
// so the CLI keeps the last one per form, on this machine, in the user's own ~/.solid.
function undoFile(id: string): string {
  return path.join(os.homedir(), '.solid', 'forms-undo', `${String(id).replace(/[^0-9A-Za-z_-]/g, '_')}.json`);
}
function rememberUndo(id: string, previous: unknown): void {
  try {
    const f = undoFile(id);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify({ at: new Date().toISOString(), previous }));
  } catch { /* undo memory is a convenience; the save already happened */ }
}
function recalledUndo(id: string): Row | null {
  try { return JSON.parse(fs.readFileSync(undoFile(id), 'utf-8')).previous as Row; } catch { return null; }
}

// ── small helpers ──────────────────────────────────────────────────────────
function collect(value: string, previous: string[]): string[] { return [...previous, value]; }

function refused(out: Row): string | null {
  const st = String(out.status ?? '');
  if (st === 'error' || st === 'invalid' || st === 'not_found' || out.ok === false) {
    const err = out.error as Row | undefined;
    return String(out.summary ?? out.message ?? err?.message ?? out.reason ?? 'The server refused it');
  }
  return null;
}

/** The server's refusal text from a thrown axios-style error, or null. */
function refusalOf(e: unknown): Row | null {
  const d = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  return d && typeof d === 'object' ? (d as Row) : null;
}

function resolveQ(qs: Q[], ref: string): Q {
  const r = String(ref).trim();
  if (/^\d+$/.test(r)) {
    const n = Number(r);
    if (n >= 1 && n <= qs.length) return qs[n - 1];
  }
  const byId = qs.find((q) => q.id === r);
  if (byId) return byId;
  throw new Error(`No question "${ref}". It has ${qs.length}: use a number 1-${qs.length} or an id (solid forms questions <id>).`);
}

function toTarget(qs: Q[], go: string): string {
  const g = String(go).trim();
  if (/^(end|__end__|finish)$/i.test(g)) return '__end__';
  return resolveQ(qs, g).id;
}

/** "0-6" -> ["0","1",...,"6"]; "yes" -> ["yes"]; "*" stays. */
function expandWhen(when: string): string[] {
  const m = /^(-?\d+)\s*-\s*(-?\d+)$/.exec(when.trim());
  if (!m) return [when.trim()];
  const lo = Number(m[1]); const hi = Number(m[2]);
  if (hi < lo || hi - lo > 100) throw new Error(`"${when}" is not a range a question can be answered with.`);
  return Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i));
}

function asQs(out: Row): Q[] {
  return ((out.questions ?? []) as Row[]).map((q) => ({
    id: String(q.id), prompt: String(q.prompt ?? ''), kind: String(q.kind ?? 'text'),
    required: Boolean(q.required), choices: ((q.choices ?? []) as unknown[]).map(String),
  }));
}

function printQs(qs: Q[]): void {
  qs.forEach((q, i) => {
    const req = q.required ? chalk.dim(' (required)') : '';
    const ch = q.choices.length ? chalk.dim(`  [${q.choices.join(' | ')}]`) : '';
    console.log(`  ${String(i + 1).padStart(2)}  ${chalk.dim(q.id.padEnd(8))} ${chalk.dim(q.kind.padEnd(8))} ${q.prompt}${req}${ch}`);
  });
}

export function registerDesigner(forms: Command, d: Deps): void {
  const { callVerb, callVerbConfirmed, requireAuth, lifecycleTag } = d;

  const read = async (id: string): Promise<Row> => callVerb('form.describe', { form_id: String(id), provider: 'native' });

  /** One survey.update with the given field list; remembers the way back. */
  async function saveFields(id: string, fields: Row[], force = false): Promise<Row> {
    const out = await callVerbConfirmed('survey.update', { survey_id: Number(id), fields, ...(force ? { force: true } : {}) });
    const bad = refused(out);
    if (bad) throw new Error(bad);
    if ((out.previous as Row | undefined)?.fields) rememberUndo(id, (out.previous as Row).fields);
    return out;
  }
  const idsOf = (qs: Q[]): Row[] => qs.map((q) => ({ id: q.id }));

  // ── starters ─────────────────────────────────────────────────────────────
  forms.command('starters')
    .description('Ready-made forms to start from (before or after a purchase)')
    .option('--pre', 'Only forms that go out before a purchase (quiz, application, sign-up)')
    .option('--post', 'Only forms that go out after a visit or purchase (feedback, survey)')
    .option('--json', 'Output as JSON')
    .action(async (opts: { pre?: boolean; post?: boolean; json?: boolean }) => {
      requireAuth();
      const s = ora('Loading starters...').start();
      try {
        const out = await callVerb('form.starters');
        let items = (out.starters ?? []) as Row[];
        if (opts.pre) items = items.filter((x) => PRE_MOMENTS.has(String(x.moment)));
        if (opts.post) items = items.filter((x) => !PRE_MOMENTS.has(String(x.moment)));
        if (isJsonOutput(opts)) { s.stop(); printJson({ ...out, starters: items, count: items.length }); return; }
        s.stop();
        for (const x of items) {
          const mark = x.suits_you ? chalk.green('suits you') : '';
          console.log(`  ${chalk.bold(String(x.key).padEnd(18))} ${String(x.title).slice(0, 36).padEnd(36)} ${chalk.dim(`${x.question_count} questions`)} ${mark}`);
          if (x.does) console.log(chalk.dim(`    ${x.does}`));
        }
        console.log(chalk.dim('  Make one:  solid forms new --starter <key>'));
      } catch (e) { fail(s, 'Failed to load starters', e); }
    });

  // ── new ──────────────────────────────────────────────────────────────────
  forms.command('new')
    .description('Make a draft form from a starter, or from a sentence. Nothing is sent')
    .option('--starter <key>', 'A starter key (solid forms starters)')
    .option('--from <sentence>', 'Describe what you want to learn; the AI drafts the questions')
    .option('--title <title>', 'Name the form (starter only)')
    .option('--lang <code>', 'Language of a starter', 'en')
    .option('--json', 'Output as JSON')
    .action(async (opts: { starter?: string; from?: string; title?: string; lang?: string; json?: boolean }) => {
      requireAuth();
      if (!opts.starter === !opts.from) {
        console.error(chalk.red('Give --starter <key> or --from "<sentence>", one of them.'));
        process.exitCode = 1;
        return;
      }
      const s = ora('Making the draft...').start();
      try {
        const out = opts.starter
          ? await callVerbConfirmed('form.create_from_starter', {
            starter: opts.starter, ...(opts.title ? { title: opts.title } : {}), lang: opts.lang ?? 'en' })
          : await callVerbConfirmed('survey.generate', { prompt: opts.from });
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        const id = out.survey_id ?? out.id;
        const n = out.question_count ?? ((out.questions as unknown[] | undefined)?.length ?? 0);
        s.succeed(`Draft made: "${String(out.title ?? '')}" (${n} questions). Nothing sent.`);
        console.log(chalk.dim(`  Look at it:  solid forms questions ${id}`));
        console.log(chalk.dim(`  Undo:        solid forms delete ${id}`));
      } catch (e) { fail(s, 'Could not make the draft', e); }
    });

  // ── questions ────────────────────────────────────────────────────────────
  forms.command('questions <id>')
    .description('The questions, numbered, with their ids and types')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: { json?: boolean }) => {
      requireAuth();
      const s = ora('Reading...').start();
      try {
        const out = await read(id);
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        s.stop();
        console.log(`  ${chalk.bold(String(out.title ?? id))}  ${lifecycleTag(String(out.lifecycle ?? ''))}`);
        printQs(asQs(out));
      } catch (e) { fail(s, 'Failed to read the form', e); }
    });

  // ── add ──────────────────────────────────────────────────────────────────
  forms.command('add <id>')
    .description('Add a question')
    .requiredOption('--type <type>', 'text, textarea, email, phone, number, rating, nps, scale, select, checkbox, boolean')
    .requiredOption('--text <text>', 'What the person is asked')
    .option('--options <a,b,c>', 'The choices (select, checkbox)')
    .option('--required', 'The question must be answered')
    .option('--at <n>', 'Position (1 = first); default last')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: { type: string; text: string; options?: string; required?: boolean; at?: string; json?: boolean }) => {
      requireAuth();
      const s = ora('Adding...').start();
      try {
        const qs = asQs(await read(id));
        const fresh: Row = {
          label: opts.text, type: opts.type, required: Boolean(opts.required),
          ...(opts.options ? { options: opts.options.split(',').map((x) => x.trim()).filter(Boolean) } : {}),
        };
        const at = opts.at ? Math.min(Math.max(Number(opts.at), 1), qs.length + 1) : qs.length + 1;
        const fields = idsOf(qs);
        fields.splice(at - 1, 0, fresh);
        const out = await saveFields(id, fields);
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        s.succeed(chalk.green(`Added as question ${at}. Undo: solid forms edit ${id} 1 --undo`));
      } catch (e) { fail(s, 'Could not add the question', e); }
    });

  // ── edit ─────────────────────────────────────────────────────────────────
  forms.command('edit <id> <question>')
    .description('Change a question (number or id): its wording, type, choices or whether it is required')
    .option('--text <text>', 'New wording')
    .option('--type <type>', 'New type (refused once the form has answers, unless --force)')
    .option('--options <a,b,c>', 'New choices')
    .option('--required', 'Make it required')
    .option('--optional', 'Make it optional')
    .option('--undo', 'Put the questions back the way they were before the last change')
    .option('--force', 'Allow a type change or drop on a form that already has answers')
    .option('--json', 'Output as JSON')
    .action(async (id: string, question: string, opts: Row) => {
      requireAuth();
      const s = ora('Saving...').start();
      try {
        if (opts.undo) {
          const prev = recalledUndo(id);
          if (!Array.isArray(prev)) { s.fail(chalk.yellow('Nothing to undo for this form on this machine.')); process.exitCode = 1; return; }
          const out = await saveFields(id, prev as Row[], Boolean(opts.force));
          if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
          s.succeed(chalk.green('Put back the way it was.'));
          return;
        }
        const qs = asQs(await read(id));
        const q = resolveQ(qs, question);
        const change: Row = { id: q.id };
        if (opts.text !== undefined) change.label = opts.text;
        if (opts.type !== undefined) change.type = opts.type;
        if (opts.options !== undefined) change.options = String(opts.options).split(',').map((x) => x.trim()).filter(Boolean);
        if (opts.required) change.required = true;
        if (opts.optional) change.required = false;
        if (Object.keys(change).length === 1) { s.fail(chalk.red('Nothing to change: give --text, --type, --options, --required or --optional.')); process.exitCode = 1; return; }
        const out = await saveFields(id, qs.map((x) => (x.id === q.id ? change : { id: x.id })), Boolean(opts.force));
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        s.succeed(chalk.green(`Saved. Undo: solid forms edit ${id} ${question} --undo`));
      } catch (e) { fail(s, 'Could not save the change', e); }
    });

  // ── move ─────────────────────────────────────────────────────────────────
  forms.command('move <id> <question>')
    .description('Move a question to another place')
    .requiredOption('--to <n>', 'New position (1 = first)')
    .option('--json', 'Output as JSON')
    .action(async (id: string, question: string, opts: { to: string; json?: boolean }) => {
      requireAuth();
      const s = ora('Moving...').start();
      try {
        const qs = asQs(await read(id));
        const q = resolveQ(qs, question);
        const to = Math.min(Math.max(Number(opts.to), 1), qs.length);
        const rest = qs.filter((x) => x.id !== q.id);
        rest.splice(to - 1, 0, q);
        const out = await saveFields(id, idsOf(rest));
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        s.succeed(chalk.green(`Moved to ${to}. Undo: solid forms edit ${id} 1 --undo`));
      } catch (e) { fail(s, 'Could not move it', e); }
    });

  // ── remove ───────────────────────────────────────────────────────────────
  forms.command('remove <id> <question>')
    .description('Take a question out (refused once it has answers, unless --force)')
    .option('--force', 'Drop it even though people already answered it (asks first)')
    .option('-y, --yes', 'Skip the confirmation prompt for --force')
    .option('--json', 'Output as JSON')
    .action(async (id: string, question: string, opts: { force?: boolean; yes?: boolean; json?: boolean }) => {
      requireAuth();
      const s = ora('Removing...').start();
      try {
        const qs = asQs(await read(id));
        const q = resolveQ(qs, question);
        if (opts.force) {
          s.stop();
          const ok = await confirm(`Drop "${q.prompt}" even though people already answered it?`, { autoConfirm: Boolean(opts.yes) });
          if (!ok) { console.error(chalk.dim('  Cancelled.')); process.exitCode = 1; return; }
          s.start();
        }
        const out = await saveFields(id, idsOf(qs.filter((x) => x.id !== q.id)), Boolean(opts.force));
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        s.succeed(chalk.green(`Removed. Undo: solid forms edit ${id} 1 --undo`));
      } catch (e) { fail(s, 'Could not remove it', e); }
    });

  // ── branch ───────────────────────────────────────────────────────────────
  forms.command('branch <id> <question>')
    .description('Send people where their answer says. Reads what the question already does and MERGES: your --when/--go pairs override the same answers, every other rule is kept, --else overrides the catch-all. --clear takes all branching off')
    .option('--when <answer>', 'An answer, or a range for a scale/NPS like 0-6 (repeat with --go)', collect, [] as string[])
    .option('--go <target>', 'Question number or id, or "end" (pairs with --when, in order)', collect, [] as string[])
    .option('--else <target>', 'Where every other answer goes (a question, or "end")')
    .option('--clear', 'Take the branching off this question')
    .option('--json', 'Output as JSON')
    .action(async (id: string, question: string, opts: { when: string[]; go: string[]; else?: string; clear?: boolean; json?: boolean }) => {
      requireAuth();
      const s = ora('Saving the branching...').start();
      try {
        if (!opts.clear && (opts.when.length !== opts.go.length || (!opts.when.length && !opts.else))) {
          s.fail(chalk.red('Give each --when its own --go, or --else, or --clear to take branching off.'));
          process.exitCode = 1;
          return;
        }
        const qs = asQs(await read(id));
        const q = resolveQ(qs, question);
        // What the question does now (form.branches), so a new rule never wipes the ones already there.
        let branches: Record<string, string> = {};
        let next = '';
        if (!opts.clear) {
          const now = ((await callVerb('form.branches', { survey_id: Number(id) })).questions ?? []) as Row[];
          const mine = now.find((x) => String(x.id) === q.id);
          branches = { ...((mine?.branches as Record<string, string> | undefined) ?? {}) };
          next = String(mine?.next_id ?? '');
          opts.when.forEach((w, i) => {
            const target = toTarget(qs, opts.go[i]);
            for (const a of expandWhen(w)) {
              for (const k of Object.keys(branches)) if (k.trim().toLowerCase() === a.trim().toLowerCase()) delete branches[k];
              branches[a] = target;
            }
          });
          if (opts.else) next = toTarget(qs, opts.else);
        }
        const out = await callVerbConfirmed('form.set_branch', {
          form_id: String(id), question_id: q.id, branches, next_id: next,
        });
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        s.succeed(chalk.green(String(out.summary ?? 'Branching saved.')));
      } catch (e) { fail(s, 'Could not save the branching', e); }
    });

  // ── look ─────────────────────────────────────────────────────────────────
  forms.command('look <id>')
    .description('How the form looks. With no options, shows the current look')
    .option('--theme <t>', 'day | night | follow (follow the phone)')
    .option('--accent <hex>', 'Accent colour, like #38BDF8 (hard-to-read colours are refused with the nearest good one)')
    .option('--layout <l>', 'steps (one at a time) | cards (all on one page)')
    .option('--hero <text>', 'Headline, up to 80 characters')
    .option('--logo <on|off>', 'Show the business logo')
    .option('--reset', "Back to the business's brand")
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: Row) => {
      requireAuth();
      const s = ora('Looking...').start();
      try {
        const payload: Row = { survey_id: Number(id) };
        if (opts.theme !== undefined) {
          const t = THEMES[String(opts.theme).toLowerCase()];
          if (!t) { s.fail(chalk.red('--theme is day, night or follow.')); process.exitCode = 1; return; }
          payload.theme = t;
        }
        if (opts.accent !== undefined) payload.accent = String(opts.accent);
        if (opts.layout !== undefined) payload.layout = String(opts.layout);
        if (opts.hero !== undefined) payload.hero = String(opts.hero);
        if (opts.logo !== undefined) {
          const l = String(opts.logo).toLowerCase();
          if (!['on', 'off', 'true', 'false'].includes(l)) { s.fail(chalk.red('--logo is on or off.')); process.exitCode = 1; return; }
          payload.logo = l === 'on' || l === 'true';
        }
        if (opts.reset) payload.reset = true;
        const writing = Object.keys(payload).length > 1;
        const out = writing ? await callVerbConfirmed('form.look_set', payload) : await callVerb('form.look_get', payload);
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        if (writing) {
          s.succeed(chalk.green('Look saved. Readable in day and night.'));
          console.log(chalk.dim(`  Undo: solid forms look ${id} with the values it shows under "before" (--json)`));
        } else {
          s.stop();
          for (const k of ['theme', 'accent', 'layout', 'hero', 'logo']) console.log(`  ${chalk.dim(k.padEnd(7))} ${String(out[k] ?? '')}`);
        }
      } catch (e) { fail(s, 'Could not change the look', e); }
    });

  // ── film ─────────────────────────────────────────────────────────────────
  forms.command('film <id> <action> [words...]')
    .description('The share film (plays when the link is texted): make | words | look | status | remove')
    .option('--cta <text>', 'A closing line, up to 60 characters')
    .option('--json', 'Output as JSON')
    .action(async (id: string, action: string, words: string[], opts: { cta?: string; json?: boolean }) => {
      requireAuth();
      const s = ora(`Film ${action}...`).start();
      try {
        const sid = Number(id);
        let out: Row;
        switch (action) {
          case 'status': out = await callVerb('form.film_status', { survey_id: sid }); break;
          case 'make':
            out = await callVerbConfirmed('form.film_make', {
              survey_id: sid, ...(words.length ? { lines: words } : {}), ...(opts.cta ? { cta: opts.cta } : {}) });
            break;
          case 'words':
            if (!words.length) { s.fail(chalk.red('Give 1 to 3 short lines: solid forms film <id> words "Line one" "Line two"')); process.exitCode = 1; return; }
            out = await callVerbConfirmed('form.film_words', { survey_id: sid, lines: words, ...(opts.cta ? { cta: opts.cta } : {}) });
            break;
          case 'look':
            if (!['brand', 'night', 'forest', 'ember'].includes(words[0])) { s.fail(chalk.red('The look is brand, night, forest or ember.')); process.exitCode = 1; return; }
            out = await callVerbConfirmed('form.film_look', { survey_id: sid, look: words[0] });
            break;
          case 'remove': out = await callVerbConfirmed('form.film_remove', { survey_id: sid }); break;
          default:
            s.fail(chalk.red('The action is make, words, look, status or remove.'));
            process.exitCode = 1;
            return;
        }
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        s.succeed(chalk.green(String(out.summary ?? `Film ${action}: ${String(out.status ?? 'ok')}`)));
      } catch (e) { fail(s, `Film ${action} failed`, e); }
    });

  // ── share ────────────────────────────────────────────────────────────────
  forms.command('share <id>')
    .description('The link, a QR code for print and the embed code')
    .option('--qr <file>', 'Save the QR code (SVG) to this file')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: { qr?: string; json?: boolean }) => {
      requireAuth();
      const s = ora('Reading...').start();
      try {
        const out = await callVerb('form.share_info', { survey_id: Number(id) });
        if (isJsonOutput(opts)) {
          s.stop();
          if (opts.qr && typeof out.qr_svg === 'string') fs.writeFileSync(opts.qr, out.qr_svg);
          printJson(out);
          return;
        }
        s.stop();
        if (out.note) console.log(chalk.yellow(`  ${String(out.note)}`));
        console.log(`  ${chalk.dim('Link ')}   ${chalk.cyan(String(out.link ?? ''))}`);
        if (opts.qr && typeof out.qr_svg === 'string') {
          fs.writeFileSync(opts.qr, out.qr_svg);
          console.log(`  ${chalk.dim('QR   ')}   saved to ${opts.qr}`);
        } else console.log(`  ${chalk.dim('QR   ')}   add --qr qr.svg to save it`);
        console.log(`  ${chalk.dim('Embed')}   ${String(out.embed_code ?? '')}`);
      } catch (e) { fail(s, 'Failed to read the share details', e); }
    });

  // ── preview ──────────────────────────────────────────────────────────────
  forms.command('preview <id>')
    .description('The designer, with the live preview (works on a draft). Prints the link; --open opens the browser')
    .option('--open', 'Open it in the browser')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: { open?: boolean; json?: boolean }) => {
      requireAuth();
      // The designer: the questions, the live preview of the real page, and Publish (same address the backend prints).
      const url = `${frontendUrlFor(config.apiUrl).replace(/\/$/, '')}/dashboard/forms/design/${encodeURIComponent(id)}`;
      if (isJsonOutput(opts)) { printJson({ survey_id: Number(id), preview_url: url }); return; }
      console.log(url);
      if (opts.open) {
        const { exec } = await import('child_process');
        const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
        exec(`${cmd} "${url}"`);
      }
    });

  // ── send ─────────────────────────────────────────────────────────────────
  async function contactId(who: string): Promise<number> {
    if (/^\d+$/.test(who)) return Number(who);
    const out = await callVerb('crm.contacts.search', { query: who, limit: 5 });
    const rows = (out.contacts ?? out.results ?? out.items ?? []) as Row[];
    if (rows.length !== 1) {
      throw new Error(rows.length ? `"${who}" matches ${rows.length} contacts; use the contact's id.` : `No contact matches "${who}".`);
    }
    return Number(rows[0].id);
  }

  /** An unconfirmed write is refused by the door with what it WOULD do; that is the preview. */
  async function previewOf(verb: string, payload: Row): Promise<Row | null> {
    try {
      const out = await callVerb(verb, payload);
      return out.status === 'preview' ? out : null;
    } catch (e) {
      const would = (refusalOf(e)?.preview as Row | undefined)?.would as Row | undefined;
      if (!would) throw e;
      return would;
    }
  }

  function printGroupPreview(out: Row): void {
    const will = Number(out.will_send ?? 0); const all = Number(out.count ?? will);
    console.log(`  Would send to ${will} of ${all} people. ${Number(out.no_channel ?? 0)} cannot be reached, ${Number(out.already_sent ?? 0)} already got it. Quiet hours respected.`);
    console.log(chalk.dim('  Nothing sent. Add --confirm to send.'));
  }

  forms.command('send <id>')
    .description('Send a live form to one contact (--to) or a group (--group); a group shows the count first')
    .option('--to <contact>', "A contact's id, phone or email")
    .option('--group <tag>', 'Everyone with this tag')
    .option('--bucket <b>', 'Everyone in customer | lead | contact | vendor')
    .option('--channel <c>', 'auto | sms | email', 'auto')
    .option('--message <text>', 'Your own words; {first_name} and {link} are filled in')
    .option('--resend', 'Send again to someone who already got it')
    .option('--confirm', 'Really send the group (without it you only see the count)')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: Row) => {
      requireAuth();
      if (!opts.to === !(opts.group || opts.bucket)) {
        console.error(chalk.red('Give --to <contact>, or --group <tag> / --bucket <b>. One of them.'));
        process.exitCode = 1;
        return;
      }
      const s = ora('Working...').start();
      try {
        const base: Row = { survey_id: Number(id), channel: opts.channel, ...(opts.message ? { message: opts.message } : {}) };
        if (opts.to) {
          const out = await callVerbConfirmed('form.send_link', {
            ...base, contact_id: await contactId(String(opts.to)), ...(opts.resend ? { resend: true } : {}) });
          if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
          const bad = refused(out);
          if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
          s.succeed(chalk.green(String(out.summary ?? `Sent: ${String(out.status ?? 'ok')}`)));
          return;
        }
        const audience: Row = opts.group ? { tag: opts.group } : { bucket: opts.bucket };
        if (opts.confirm) {
          const out = await callVerbConfirmed('form.send_group', { ...base, audience });
          if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
          const bad = refused(out);
          if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
          if (out.status === 'preview') {
            s.stop();
            console.error(chalk.yellow('  The server only previewed it; nothing was queued.'));
            printGroupPreview(out);
            process.exitCode = 1;
            return;
          }
          s.succeed(chalk.green(String(out.summary ?? 'Queued.')));
          console.log(chalk.dim(`  Who got it:  solid forms recipients ${id}`));
          return;
        }
        // No --confirm: the door refuses an unconfirmed write and hands back what it WOULD do.
        const preview = await previewOf('form.send_group', { ...base, audience });
        if (isJsonOutput(opts)) { s.stop(); printJson({ confirmed: false, preview }); return; }
        s.stop();
        if (preview) printGroupPreview(preview);
      } catch (e) { fail(s, 'Could not send', e); }
    });

  // ── schedule ─────────────────────────────────────────────────────────────
  forms.command('schedule <id>')
    .description('Send a live form later: to one contact (--to) or a group (--group, shows the count first)')
    .option('--to <contact>', "A contact's id, phone or email")
    .option('--group <tag>', 'Everyone with this tag')
    .option('--bucket <b>', 'Everyone in customer | lead | contact | vendor')
    .requiredOption('--at <when>', 'ISO date-time in the future, like 2026-12-20T09:00:00-07:00')
    .option('--channel <c>', 'auto | sms | email', 'auto')
    .option('--message <text>', 'Your own words')
    .option('--confirm', 'Really schedule the group (without it you only see the count)')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: Row) => {
      requireAuth();
      if (!opts.to === !(opts.group || opts.bucket)) {
        console.error(chalk.red('Give --to <contact>, or --group <tag> / --bucket <b>. One of them.'));
        process.exitCode = 1;
        return;
      }
      const s = ora('Scheduling...').start();
      try {
        const base: Row = { survey_id: Number(id), send_at: opts.at, channel: opts.channel,
          ...(opts.message ? { message: opts.message } : {}) };
        if (opts.to) {
          const out = await callVerbConfirmed('form.schedule_send', { ...base, contact_id: await contactId(String(opts.to)) });
          if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
          const bad = refused(out);
          if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
          s.succeed(chalk.green(String(out.summary ?? 'Scheduled.')));
          return;
        }
        const payload = { ...base, audience: opts.group ? { tag: opts.group } : { bucket: opts.bucket } };
        if (opts.confirm) {
          const out = await callVerbConfirmed('form.schedule_send', payload);
          if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
          const bad = refused(out);
          if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
          if (out.status === 'preview') {
            s.stop();
            console.error(chalk.yellow('  The server only previewed it; nothing was scheduled.'));
            printGroupPreview(out);
            process.exitCode = 1;
            return;
          }
          s.succeed(chalk.green(String(out.summary ?? 'Scheduled.')));
          return;
        }
        const preview = await previewOf('form.schedule_send', payload);
        if (isJsonOutput(opts)) { s.stop(); printJson({ confirmed: false, preview }); return; }
        s.stop();
        if (preview) printGroupPreview(preview);
      } catch (e) { fail(s, 'Could not schedule it', e); }
    });

  // ── remind ───────────────────────────────────────────────────────────────
  forms.command('remind <id>')
    .description('Remind people who started a form and did not finish. Shows the count; sends only with --confirm')
    .option('--after-hours <n>', 'Hours since they started', '24')
    .option('--confirm', 'Really send the reminders')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: { afterHours: string; confirm?: boolean; json?: boolean }) => {
      requireAuth();
      const s = ora('Counting...').start();
      try {
        const out = await callVerbConfirmed('form.remind_unfinished', {
          survey_id: Number(id), after_hours: Number(opts.afterHours), preview: !opts.confirm });
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        s.stop();
        console.log(`  ${String(out.summary ?? out.status ?? 'ok')}`);
        if (!opts.confirm) console.log(chalk.dim('  Nothing sent. Add --confirm to send.'));
      } catch (e) { fail(s, 'Could not remind', e); }
    });

  // ── recipients ───────────────────────────────────────────────────────────
  forms.command('recipients <id>')
    .description('Who the form was sent to, and where each person is')
    .option('--status <s>', 'queued | scheduled | sent | started | finished | failed | skipped')
    .option('--batch <id>', 'One group send')
    .option('--limit <n>', 'How many', '100')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: { status?: string; batch?: string; limit: string; json?: boolean }) => {
      requireAuth();
      const s = ora('Loading...').start();
      try {
        const out = await callVerb('form.recipients', {
          survey_id: Number(id), limit: Number(opts.limit),
          ...(opts.status ? { status: opts.status } : {}), ...(opts.batch ? { batch_id: opts.batch } : {}) });
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        s.stop();
        const rows = (out.recipients ?? out.rows ?? out.items ?? []) as Row[];
        if (!rows.length) console.log(chalk.dim('  Nobody yet.'));
        for (const r of rows) console.log(`  ${String(r.name ?? r.contact_id ?? '').toString().padEnd(24)} ${String(r.status ?? '').padEnd(10)} ${chalk.dim(String(r.channel ?? ''))} ${chalk.dim(String(r.reason ?? r.detail ?? ''))}`);
      } catch (e) { fail(s, 'Failed to load recipients', e); }
    });

  // ── new-link ─────────────────────────────────────────────────────────────
  forms.command('new-link <id>')
    .description('Give the form a NEW public link. The old link stops working at once and cannot come back')
    .option('-y, --yes', 'Skip the confirmation prompt')
    .option('--json', 'Output as JSON')
    .action(async (id: string, opts: { yes?: boolean; json?: boolean }) => {
      requireAuth();
      const ok = await confirm('The old link stops working at once and every place it was shared needs the new one. Continue?', { autoConfirm: Boolean(opts.yes) });
      if (!ok) { console.error(chalk.dim('  Cancelled. The link is unchanged.')); process.exitCode = 1; return; }
      const s = ora('Making a new link...').start();
      try {
        const out = await callVerbConfirmed('survey.new_link', { survey_id: Number(id) });
        if (isJsonOutput(opts)) { s.stop(); printJson(out); return; }
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        s.succeed(chalk.green('New link made. The old one is dead.'));
        const link = out.public_url ?? out.link ?? out.form_link;
        if (link) console.log(`  ${chalk.cyan(String(link))}`);
      } catch (e) { fail(s, 'Could not make a new link', e); }
    });

  // ── update / delete / export (through verbs) ─────────────────────────────
  forms.command('update <id>')
    .description('Change a form from a JSON file: title, description, thank_you_message, questions')
    .requiredOption('--file <path>', 'JSON file')
    .option('--force', 'Allow a type change or drop on a form that already has answers')
    .action(async (id: string, opts: { file: string; force?: boolean }) => {
      requireAuth();
      const body = JSON.parse(fs.readFileSync(opts.file, 'utf-8')) as Row;
      const s = ora('Updating...').start();
      try {
        const out = await callVerbConfirmed('survey.update', {
          survey_id: Number(id),
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.thank_you_message !== undefined ? { thank_you_message: body.thank_you_message } : {}),
          ...((body.questions ?? body.fields) ? { fields: body.questions ?? body.fields } : {}),
          ...(opts.force ? { force: true } : {}),
        });
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        if ((out.previous as Row | undefined)?.fields) rememberUndo(id, (out.previous as Row).fields);
        s.succeed(chalk.green('Updated'));
      } catch (e) { fail(s, 'Failed to update', e); }
    });

  forms.command('delete <id>')
    .description('Delete a form for good (asks first). Refused while it has answers unless --delete-answers')
    .option('-y, --yes', 'Skip the confirmation prompt')
    .option('--delete-answers', 'Also delete every answer, for good')
    .action(async (id: string, opts: { yes?: boolean; deleteAnswers?: boolean }) => {
      requireAuth();
      const ok = await confirm(
        opts.deleteAnswers ? `Delete form ${id} AND every answer, for good?` : `Delete form ${id}?`,
        { autoConfirm: Boolean(opts.yes) });
      if (!ok) { console.error(chalk.dim('  Cancelled.')); process.exit(1); }
      const s = ora({ text: 'Deleting...', stream: process.stderr }).start();
      try {
        const out = await callVerbConfirmed('survey.delete', {
          survey_id: Number(id), ...(opts.deleteAnswers ? { delete_answers: true } : {}) });
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        s.succeed(chalk.green('Deleted'));
      } catch (e) { fail(s, 'Failed to delete', e); }
    });

  forms.command('export <id>')
    .description("The form's answers as a file (csv, xlsx, pdf)")
    .option('-f, --format <fmt>', 'csv | xlsx | excel | pdf', 'csv')
    .option('-o, --output <path>', 'Write to a file (csv may go to stdout)')
    .action(async (id: string, opts: { format: string; output?: string }) => {
      requireAuth();
      const fmt = String(opts.format).toLowerCase() === 'excel' ? 'xlsx' : String(opts.format).toLowerCase();
      if (!['csv', 'xlsx', 'pdf'].includes(fmt)) { console.error(chalk.red('--format must be csv, xlsx or pdf')); process.exit(1); }
      if (fmt !== 'csv' && !opts.output) { console.error(chalk.red(`A ${fmt} file needs -o <path>.`)); process.exit(1); }
      const s = ora(`Exporting ${fmt}...`).start();
      try {
        const out = await callVerb('survey.export', { survey_id: Number(id), format: fmt });
        const bad = refused(out);
        if (bad) { s.fail(chalk.red(bad)); process.exitCode = 1; return; }
        const bytes = Buffer.from(String(out.content_base64 ?? ''), 'base64');
        if (opts.output) { fs.writeFileSync(opts.output, bytes); s.succeed(chalk.green(`Saved to ${opts.output}`)); }
        else { s.stop(); process.stdout.write(bytes); }
      } catch (e) { fail(s, 'Failed to export', e); }
    });

  // ── design (interactive) ─────────────────────────────────────────────────
  forms.command('design <id>')
    .description('Step by step: add, edit, move, branch, look, publish (asks as you go)')
    .action(async (id: string) => {
      requireAuth();
      if (!process.stdin.isTTY) {
        console.error(chalk.red('design is interactive and needs a terminal. Use the commands: solid forms --help'));
        process.exitCode = 1;
        return;
      }
      const inquirer = (await import('inquirer')).default;
      const self = (args: string[]) => forms.parseAsync(['node', 'solid', ...args]);
      for (;;) {
        const out = await read(id);
        console.log(`\n  ${chalk.bold(String(out.title ?? id))}  ${lifecycleTag(String(out.lifecycle ?? ''))}`);
        printQs(asQs(out));
        const { step } = await inquirer.prompt([{
          type: 'list', name: 'step', message: 'What next?',
          choices: ['Add a question', 'Edit a question', 'Move a question', 'Branch a question', 'Look', 'Preview', 'Publish', 'Done'],
        }]);
        if (step === 'Done') return;
        const ask = async (message: string, def?: string) => String((await inquirer.prompt([{ type: 'input', name: 'v', message, default: def }])).v);
        try {
          if (step === 'Add a question') {
            const type = await ask('Type (text, rating, nps, select, ...)', 'text');
            const text = await ask('What is asked?');
            const options = ['select', 'checkbox'].includes(type) ? await ask('Choices, comma separated') : '';
            await self(['add', id, '--type', type, '--text', text, ...(options ? ['--options', options] : [])]);
          } else if (step === 'Edit a question') {
            const q = await ask('Which question (number)?'); const text = await ask('New wording');
            await self(['edit', id, q, '--text', text]);
          } else if (step === 'Move a question') {
            const q = await ask('Which question (number)?'); const to = await ask('Move to position');
            await self(['move', id, q, '--to', to]);
          } else if (step === 'Branch a question') {
            const q = await ask('Which question (number)?'); const when = await ask('When the answer is (a value or a range like 0-6)');
            const go = await ask('Go to (question number, or end)');
            await self(['branch', id, q, '--when', when, '--go', go]);
          } else if (step === 'Look') {
            const theme = await ask('Theme (day, night, follow)', 'follow'); const accent = await ask('Accent colour, like #38BDF8 (blank to keep)');
            await self(['look', id, '--theme', theme, ...(accent ? ['--accent', accent] : [])]);
          } else if (step === 'Preview') await self(['preview', id]);
          else if (step === 'Publish') await self(['publish', id]);
        } catch { /* the command already said what went wrong; go back to the menu */ }
      }
    });
}
