/**
 * `solid embed` — ready-to-paste snippets that wire any website (hand-built
 * or AI-generated) to this company's real backend: chat widget, lead form,
 * payment-link button. The snippet IS the integration; nothing to install.
 */

import { Command } from 'commander';
import ora from '../lib/spinner';
import chalk from 'chalk';
import { config } from '../lib/config';
import { apiClient, handleApiError } from '../lib/api-client';
import { isJsonOutput, printJson } from '../lib/json-output';
import { fail } from '../lib/command-kit';
import { unwrapVerb } from '../lib/verb-envelope';
import {
  chatEmbedSnippet,
  formEmbedSnippet,
  formEmbedSnippetReact,
  paylinkEmbedSnippet,
  FormConfig,
} from '../lib/embed-snippets';

function requireAuth() {
  if (!config.isLoggedIn()) {
    console.error(chalk.red('Not logged in. Run `solid auth login` first.'));
    process.exit(1);
  }
}

function emit(snippet: string, meta: Record<string, unknown>, options: { json?: boolean }) {
  if (isJsonOutput(options)) {
    printJson({ ...meta, snippet });
    return;
  }
  console.log('');
  console.log(snippet);
  console.log('');
}

export const embedCommand = new Command('embed')
  .description('Embed snippets — wire any website to Solid# (chat, form, paylink)');

embedCommand
  .command('chat <integrationId>')
  .description('Chat widget script tag for an AI chat integration')
  .option('--json', 'Output as JSON')
  .action(async (integrationId: string, options) => {
    const snippet = chatEmbedSnippet(config.apiUrl, integrationId);
    emit(snippet, { type: 'chat', integration_id: integrationId }, options);
    if (!isJsonOutput(options)) {
      console.log(chalk.dim('  Manage integrations: ') + chalk.cyan('solid chat-widgets list'));
      console.log('');
    }
  });

embedCommand
  .command('form <formId>')
  .description('Lead form — submissions create CRM contacts with lead scoring')
  .option('--react', 'Emit a React component instead of HTML + vanilla JS')
  .option('--json', 'Output as JSON')
  .action(async (formId: string, options) => {
    const id = parseInt(formId, 10);
    if (isNaN(id)) {
      console.error(chalk.red('Invalid form ID.'));
      process.exit(1);
    }
    const spinner = ora(`Loading form #${id}...`).start();
    try {
      // Public config endpoint — also proves the form exists and is active.
      const res = await apiClient.get<FormConfig>(`/api/v1/public/forms/${id}`);
      spinner.stop();
      const form = res.data;
      const snippet = options.react
        ? formEmbedSnippetReact(config.apiUrl, form)
        : formEmbedSnippet(config.apiUrl, form);
      emit(snippet, { type: 'form', form_id: id, format: options.react ? 'react' : 'html' }, options);
    } catch (error) {
      spinner.fail(chalk.red('Failed to load form'));
      console.error(chalk.red(`  ${handleApiError(error).message}`));
      console.error(chalk.dim('  List forms: ') + chalk.cyan('solid forms list'));
      process.exit(1);
    }
  });

embedCommand
  .command('paylink <linkId>')
  .description('Payment-link button — checkout on the processor-hosted page')
  .option('--label <label>', 'Button label', 'Pay now')
  .option('--json', 'Output as JSON')
  .action(async (linkId: string, options) => {
    requireAuth();
    const spinner = ora(`Loading payment link ${linkId}...`).start();
    try {
      const res = await apiClient.get<Record<string, unknown>>(`/api/v1/payment-links/${linkId}`);
      spinner.stop();
      const link = (res.data as { payment_link?: Record<string, unknown> }).payment_link || res.data;
      const checkoutUrl = String(link.checkout_url || '');
      if (!checkoutUrl) {
        console.error(chalk.red('Payment link has no checkout_url — is it active?'));
        process.exit(1);
      }
      const snippet = paylinkEmbedSnippet(checkoutUrl, options.label);
      emit(snippet, { type: 'paylink', link_id: linkId, checkout_url: checkoutUrl }, options);
    } catch (error) {
      fail(spinner, 'Failed to load payment link', error);
    }
  });

/** POST one live_embed.* verb; a refusal throws with its own words. Exported for the tests. */
export async function liveEmbedVerb(verb: string, body: Record<string, unknown>): Promise<Record<string, any>> {
  const res = await apiClient.post(`/api/v1/agent/live_embed/${verb.replace(/_/g, '-')}`, body);
  const out = unwrapVerb(res.data) as Record<string, any>;
  if (out && out.ok === false) {
    throw new Error(String(out.error || out.reason || 'refused'));
  }
  return out;
}

/** PURE. The live_embed.place body from the command's options. Exported for the tests. */
export function placeBody(door: string, page: unknown, position?: unknown, screen?: string): Record<string, unknown> {
  const pageId = Number(page);
  if (!Number.isInteger(pageId) || pageId < 1) throw new Error('--page takes a page id, a whole number (solid pages list).');
  const body: Record<string, unknown> = { door, page_id: pageId, confirm: true };
  if (position !== undefined) {
    const at = Number(position);
    if (!Number.isInteger(at) || at < 0) throw new Error('--position takes 0 or more.');
    body.position = at;
  }
  if (screen) body.screen = screen;
  return body;
}

const APPS: Record<string, string> = { ios: 'ios', iphone: 'ios', android: 'android', 'react-native': 'react_native', react_native: 'react_native', expo: 'react_native' };

/** PURE. live_embed.code's mode from the command's options. Exported for the tests. */
export function codeMode(options: { app?: string; inline?: boolean; as?: string }): string {
  if (options.app !== undefined) {
    const mode = APPS[String(options.app).trim().toLowerCase()];
    if (!mode) throw new Error('--app is ios, android or react-native.');
    return mode;
  }
  const as = String(options.as ?? '').trim().toLowerCase();
  if (as && !WAYS.includes(as)) throw new Error(`--as is ${WAYS.join(', ')}.`);
  return as || (options.inline || (options as LookOptions).screen ? 'inline' : 'corner');
}

const WAYS = ['corner', 'side', 'popup', 'full', 'inline'];
type LookOptions = { screen?: string; size?: string; side?: string; label?: string; color?: string; ownButton?: boolean };

/** PURE. The look asked for, as live_embed.code takes it; the verb refuses what does nothing in a mode. Exported for the tests. */
export function lookBody(options: LookOptions): Record<string, unknown> {
  const { screen, size, side, label, color, ownButton } = options;
  const given = { screen, size, side, label, color, own_button: ownButton || undefined };
  return Object.fromEntries(Object.entries(given).filter(([, v]) => v !== undefined));
}

/** PURE. live_door.set_discovery's body, or null when nothing was asked. Exported for the tests. */
export function discoveryBody(door: string, options: { search?: string; agents?: string; about?: string }): Record<string, unknown> | null {
  const onOff = (flag: string, value?: string) => {
    if (value === undefined) return undefined;
    const v = value.trim().toLowerCase();
    if (v !== 'on' && v !== 'off') throw new Error(`${flag} is on or off.`);
    return v === 'on';
  };
  const given = { in_search: onOff('--search', options.search), agents_may_ask: onOff('--agents', options.agents), about: options.about };
  const set = Object.fromEntries(Object.entries(given).filter(([, v]) => v !== undefined));
  return Object.keys(set).length ? { door, ...set, confirm: true } : null;
}

/** PURE. Where the square landed, in plain words. */
export function placedWhere(out: Record<string, any>): string {
  return out.went_to_draft
    ? 'It is in the page draft. It shows to visitors when you publish the page.'
    : 'It shows to visitors now.';
}

embedCommand
  .command('live <door>')
  .description('Live square — one of your Live doors on any website (yours on Solid#, or any other)')
  .option('--site <website...>', 'Let this website show it (e.g. acme.com www.acme.com); asked once, kept')
  .option('--remove-site <website...>', 'Stop a website showing it')
  .option('--as <way>', 'How it opens: corner (default), side, popup, full, or inline (where you paste it)')
  .option('--inline', 'Same as --as inline')
  .option('--screen <shape>', 'Inline, or with --page: wide, tall, square or fill (fill: inline only)')
  .option('--size <size>', 'Corner, side and popup: small, medium or large')
  .option('--side <side>', 'Which side the button is on: right or left')
  .option('--label <words>', 'The words on the button')
  .option('--color <hex>', 'The color of the button, like #136b45')
  .option('--own-button', 'No button of ours: anything on the page with data-solid-live-open opens it')
  .option('--sites', 'Only list the websites that may show it')
  .option('--page <page-id>', 'Put the square on one of your pages here on Solid# (page ids: solid pages list); no code to paste')
  .option('--app <platform>', 'The Live page inside your own app: ios, android or react-native')
  .option('--position <n>', 'With --page: where on the page, 0 is first (default: the end)')
  .option('--json', 'Output as JSON')
  .action(async (door: string, options) => {
    requireAuth();
    const spinner = ora(`Live door ${door}...`).start();
    try {
      if (options.page !== undefined) {
        const out = await liveEmbedVerb('place', placeBody(door, options.page, options.position, options.screen));
        spinner.stop();
        if (isJsonOutput(options)) { printJson(out); return; }
        console.log('');
        console.log(chalk.green(`  The ${out.door} square is on page ${out.page_id}.`));
        console.log(chalk.dim('  ') + placedWhere(out));
        if (out.warning) console.log(chalk.yellow(`  ${out.warning}`));
        console.log(chalk.dim(`  To take it off: solid agent dispatch page.revert --args '{"page_id":${out.page_id}}' --confirm`));
        console.log('');
        return;
      }
      for (const site of (options.removeSite || []) as string[]) {
        await liveEmbedVerb('remove_site', { door, site, confirm: true });
      }
      const notes: string[] = [];
      for (const site of (options.site || []) as string[]) {
        const out = await liveEmbedVerb('add_site', { door, site, confirm: true });
        if (out.note) notes.push(String(out.note));
      }
      if (options.sites) {
        const out = await liveEmbedVerb('sites', { door });
        spinner.stop();
        if (isJsonOutput(options)) { printJson(out); return; }
        console.log('');
        console.log(chalk.bold(`  Websites that may show ${out.door}:`));
        for (const h of out.sites || []) console.log(`    ${h}`);
        for (const h of out.own_sites || []) console.log(`    ${h} ${chalk.dim('(yours on Solid#)')}`);
        if (!(out.sites || []).length && !(out.own_sites || []).length) console.log(chalk.yellow('    none yet: add one with --site'));
        console.log('');
        return;
      }
      const out = await liveEmbedVerb('code', { door, mode: codeMode(options), ...lookBody(options) });
      spinner.stop();
      if (isJsonOutput(options)) { printJson({ ...out, notes }); return; }
      if (options.app) {
        console.log('');
        console.log(out.code);
        console.log(chalk.dim('  Where: ') + out.where);
        for (const p of out.permissions || []) console.log(chalk.dim('  Also: ') + p);
        if (out.warning) console.log(chalk.yellow(`  ${out.warning}`));
        console.log('');
        return;
      }
      console.log('');
      console.log(out.code);
      console.log('');
      console.log(chalk.dim('  Where: ') + out.where);
      if ((out.shows_on || []).length) console.log(chalk.dim('  Shows on: ') + out.shows_on.join(', '));
      if (out.warning) console.log(chalk.yellow(`  ${out.warning.replace('live_embed.add_site', 'solid embed live ' + door + ' --site <website>')}`));
      for (const n of notes) console.log(chalk.dim(`  ${n}`));
      console.log('');
    } catch (error) {
      fail(spinner, 'Live square', error);
    }
  });

embedCommand
  .command('live-find <door>')
  .description('Who may find a Live page: search engines, and other AIs that ask its host questions (both off until you turn them on)')
  .option('--search <on|off>', 'Show the page in search engines and AI search')
  .option('--agents <on|off>', 'Let other AIs ask its host questions (MCP, A2A or HTTP); nothing can be changed that way')
  .option('--about <words>', 'One public line that says what the page is for')
  .option('--json', 'Output as JSON')
  .action(async (door: string, options) => {
    requireAuth();
    const spinner = ora(`Live door ${door}...`).start();
    try {
      const body = discoveryBody(door, options);
      const { data } = await apiClient.post(`/api/v1/agent/live_door/${body ? 'set-discovery' : 'discovery'}`, body ?? { door });
      const out = unwrapVerb<Record<string, any>>(data);
      spinner.stop();
      if (isJsonOutput(options)) { printJson(out); return; }
      console.log('');
      console.log(`  Search engines: ${out.in_search ? chalk.green('on') : 'off'}`);
      console.log(`  Other AIs may ask: ${out.agents_may_ask ? chalk.green('on') : 'off'}`);
      if (out.about) console.log(chalk.dim('  About: ') + out.about);
      if (out.address) console.log(chalk.dim('  Page: ') + out.address);
      for (const [k, url] of Object.entries(out.agent_addresses || {})) console.log(chalk.dim(`  ${k}: `) + url);
      console.log('');
    } catch (error) {
      fail(spinner, 'Live page discovery', error);
    }
  });
