#!/usr/bin/env node
/**
 * ================================================================================
 * Solid# CLI — The CLI, SDK, and MCP tools behind Be There.
 * ================================================================================
 * @solidnumber/cli
 *
 * The command-line interface for building on Solid#.
 * Everything is scoped to your company_id. Safe and isolated.
 *
 * Install:  npm install -g @solidnumber/cli
 * Login:    solid auth login
 * Pull:     solid pull
 * Push:     solid push
 * Train:    solid train chat sarah
 * ================================================================================
 */

import './lib/cwd-guard'; // ⛔ first: says plainly when the current folder cannot be read
import { Command } from 'commander';
import chalk from 'chalk';
import * as fs from 'fs';
import * as path from 'path';

// Single source of truth for version — always reads from package.json
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf-8'));

// T11.2 — activate global --dry-run BEFORE command parsing so the api-client
// interceptor sees the flag on the very first API call.
import { activateDryRunIfRequested, dryRunSummary, isDryRun } from './lib/dry-run';
activateDryRunIfRequested(process.argv);

// A+.6 — activate global --queue (offline mutation queue) for the same
// reason: the api-client request interceptor must see the flag before
// the first command runs.
import { activateQueueModeIfRequested } from './lib/offline-queue';
activateQueueModeIfRequested(process.argv);

// T11.3 — program-level --json flag that cascades to subcommands which
// don't explicitly declare their own --json option.
import { activateProgramJsonIfRequested, isNonTty, printJson } from './lib/json-output';
import { isStale, noticeFor, readCache, refreshCache, shouldPrintStoredNotice } from './lib/update-notice';
activateProgramJsonIfRequested(process.argv);

// AI-first I/O — soft warn when a non-TTY caller (agent / MCP / CI) is
// about to operate on the implicit current company without --company.
// Emitted from a commander `preAction` hook (see `program.hook` below)
// so it fires ONLY when a real command action runs — never ahead of an
// "Unknown command" error, never on `--help` / `--version`. Commander
// short-circuits discovery and unknown-command paths before preAction.
import { authCommand, whoamiCommand } from './commands/auth';
import { statusCommand } from './commands/status';
import { todayCommand } from './commands/today';
import { howToCommand } from './commands/how-to';
import { kbCommand } from './commands/kb';
import { pagesCommand } from './commands/pages';
import { siteCommand } from './commands/site';
import { servicesCommand } from './commands/services';
import { completionCommand } from './commands/completion';
import { integrationsCommand } from './commands/integrations';
import { vibeCommand } from './commands/vibe';
import { healthCommand } from './commands/health';
import { pullCommand } from './commands/pull';
import { pushCommand } from './commands/push';
import { renderCommand } from './commands/render';
import { docsCommand } from './commands/docs';
import { trainCommand } from './commands/train';
import { cloneCommand } from './commands/clone';
import { codeCommand } from './commands/code';
import { devCommand } from './commands/dev';
import { dropletCommand } from './commands/droplet';
import { notesCommand } from './commands/notes';
import { infraCommand } from './commands/infra';
import { companyCommand } from './commands/company';
import { tenantCommand } from './commands/tenant';
import { qchainCommand } from './commands/qchain';
import { switchCommand } from './commands/switch';
import { agentCommand } from './commands/agent';
import { antCommand } from './commands/ant';
import { bidsCommand } from './commands/bids';
import { predictCommand } from './commands/predict';
import { webmcpCommand } from './commands/webmcp';
import { helperCommand } from './commands/helper';
import { ucpCommand } from './commands/ucp';
import { nestCommand } from './commands/nest';
import { adoptCommand } from './commands/adopt';
import { appCommand } from './commands/app';
import { bringCommand } from './commands/bring';
import { connectCommand } from './commands/connect';
import { flowsCommand } from './commands/flows';
import { brandCommand } from './commands/brand';
import { widgetsCommand } from './commands/widgets';
import { crmCommand } from './commands/crm';
import { voiceCommand } from './commands/voice';
import { callCommand } from './commands/call';
import { inboxCommand } from './commands/inbox';
import { scheduleCommand } from './commands/schedule';
import { reportsCommand } from './commands/reports';
import { inventoryCommand } from './commands/inventory';
import { blogCommand } from './commands/blog';
import { exploreCommand } from './commands/explore';
import { designCommand } from './commands/design';
import { visualCommand } from './commands/visual';
import { feedbackCommand } from './commands/feedback';
import { paymentCommand } from './commands/payment';
import { salesCommand } from './commands/sales';
import { contextCommand } from './commands/context';
import { aiCommand } from './commands/ai';
import { installCommand } from './commands/install';
import { setupCommand } from './commands/setup';
import { config } from './lib/config';
import { askOwnerCommand } from './commands/ask_owner';
import { signalCommand } from './commands/signal';
import { PERSONA_ORDER, PERSONA_TITLES, personaFor, type Persona } from './lib/persona-groups';
import { analyticsCommand } from './commands/analytics';
import { seoCommand } from './commands/seo';
import { insightsCommand } from './commands/insights';
import { llmsCommand } from './commands/llms';
import { accountingCommand } from './commands/accounting';
import { booksCommand, invoicesCommand, expensesCommand } from './commands/books';
import { webhooksCommand } from './commands/webhooks';
import { applyCommand } from './commands/apply';
import { supportCommand } from './commands/support';
import { exportCommand } from './commands/export';
import { billingCommand } from './commands/billing';
import { auditCommand } from './commands/audit';
import { notificationsCommand } from './commands/notifications';
import { domainsCommand } from './commands/domains';
import { openCommand } from './commands/open';
import { diffCommand } from './commands/diff';
import { serveCommand } from './commands/serve';
import { importCommand } from './commands/import';
import { watchCommand } from './commands/watch';
import { sandboxCommand } from './commands/sandbox';
import { historyCommand, rollbackCommand } from './commands/history';
import { logsCommand } from './commands/logs';
import { testCommand } from './commands/test';
import { deployCommand } from './commands/deploy';
import { migrateCommand } from './commands/migrate';
import { dashboardCommand } from './commands/dashboard';
import { apiCommand } from './commands/api';
import { proposalCommand } from './commands/proposal';
import { addWebhookListenCommand } from './commands/webhooks-listen';
import { demoCommand } from './commands/demo';
import { initCommand } from './commands/init';
import { leadsCommand } from './commands/leads';
import { productsCommand } from './commands/products';
import { ordersCommand } from './commands/orders';
import { offerCommand } from './commands/offer';
import { promotionsCommand } from './commands/promotions';
import { rewardsCommand } from './commands/rewards';
import { ecommerceCommand } from './commands/ecommerce';
import { marketplaceCommand } from './commands/marketplace';
import { usersCommand } from './commands/users';
import { keysCommand } from './commands/keys';
import { storageCommand } from './commands/storage';
import { assetsCommand } from './commands/assets';
import { onboardingCommand } from './commands/onboarding';
import { chainsCommand } from './commands/chains';
import { draftsCommand } from './commands/drafts';
import { publishCommand } from './commands/publish';
import { inboundCommand } from './commands/inbound';
import { formsCommand } from './commands/forms';
import { productFormsCommand } from './commands/product_forms';
import { embedCommand } from './commands/embed';
import { emailsCommand } from './commands/emails';
import { landingCommand } from './commands/landing';
import { chatWidgetsCommand } from './commands/chat_widgets';
import { paymentLinksCommand } from './commands/payment_links';
import { subscriptionsCommand } from './commands/subscriptions';
import { schemaCommand } from './commands/schema';
import { scopeCommand } from './commands/scope';
import { transactionCommand } from './commands/transaction';
import { manifestCommand } from './commands/manifest';
import { verbsCommand } from './commands/verbs';
import { findCommand } from './commands/find';
import { mapCommand } from './commands/map';
import { whereCommand } from './commands/where';
import { sitesCommand } from './commands/sites';
import { mcpCommand } from './commands/mcp';
import { doctorCommand } from './commands/doctor';
import { updateCommand } from './commands/update';
import { graphCommand } from './commands/graph';
import { ui } from './lib/ui';

// Tell the operator when a newer CLI exists.
//
// ⛔ THIS USED TO CALL update-notifier, AND IT NEVER PRINTED A SINGLE NOTICE.
// Measured 2026-09-17 on a fresh machine: four runs of 2.23.0 under a real TTY
// while 2.24.0 was on npm, no notice, and the cache it left explains it —
// { "optOut": false, "lastUpdateCheck": ... } with no `update` key. It records
// the ATTEMPT in the parent and delegates the lookup to a detached child that
// does not survive a short-lived CLI, so the result is never stored while the
// timestamp is, and the interval then suppresses retries for four hours. A
// check permanently "recently done" and permanently empty.
//
// A client on 2.23.0 therefore could not learn that a fix existed. 2.23.0 is
// the version that promises "any AI agent running in this shell inherits it —
// type claude and go", which is untrue: nothing inherits that token, so their
// agent never reaches their company. Every client hit that, and the CLI's own
// `solid update --json` knew it was behind the whole time.
//
// See lib/update-notice: the stored value is the ANSWER, never the attempt, so
// a failed check cannot silence the next run; the read is a synchronous file
// read before any command, so it costs no latency and cannot be lost to
// process exit; and the refresh only ever helps later runs.
// ⛔ SYNCHRONOUS ON PURPOSE. A first attempt at this fix wrapped the read in
// `await import('./lib/update-notice')` and printed nothing — commander's
// --version handler calls process.exit() before a dynamic import resolves, so
// the notice lost the same race that killed update-notifier. The read is a
// static import and a synchronous file read, which is why it cannot be lost.
// Only the refresh is deferred, and it only ever helps a later run.
try {
  const cached = readCache();
  // pkg.version, never a hardcoded literal — the version lives in package.json.
  const notice = noticeFor(pkg.version, cached);
  // ⛔ Off a terminal too (see shouldPrintStoredNotice): one plain stderr line,
  // never stdout, so JSON output is untouched. Login asks npm live itself.
  if (notice && shouldPrintStoredNotice(process.argv)) {
    process.stderr.write(isNonTty() ? `${notice}\n` : `\n${chalk.yellow(notice)}\n\n`);
  }
  if (isStale(cached)) void refreshCache();
} catch {
  // Never let the update check break a command.
}

const program = new Command();

// Implicit-tenant warning (see note near the top of this file). preAction
// runs only for a matched command action, so this never races ahead of an
// unknown-command error or fires on `--help` / `--version`.
program.hook('preAction', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { maybeWarnImplicitTenant, tenantEnvMismatch } = require('./lib/tenant-warn');

  // ⛔ Stop before doing anything when SOLID_COMPANY_ID disagrees with the
  // session. That variable cannot scope a call — the tenant is derived from the
  // JWT — so a mismatch means every write would land on a company the caller
  // did not name. This used to pass silently AND suppress the implicit-tenant
  // warning, which is the worst of both.
  const mismatch = tenantEnvMismatch(
    process.env,
    // The SESSION's company, never config.companyId — that getter already
    // returns the env pin, so comparing the pin to itself can never mismatch.
    typeof config.sessionCompanyId === 'number' ? config.sessionCompanyId : undefined,
  );
  if (mismatch) {
    process.stderr.write(`\x1b[31m✗ ${mismatch}\x1b[0m\n`);
    process.exit(1);
  }

  maybeWarnImplicitTenant({
    argv: process.argv,
    env: process.env,
    hasCurrentCompany: typeof config.sessionCompanyId === 'number',
    // Report the tenant that calls will ACTUALLY hit.
    companyId: typeof config.sessionCompanyId === 'number' ? config.sessionCompanyId : null,
  });
});

program
  .name('solid')
  .description('Solid# CLI — Be There. The system that answers, books, and takes payment when you can\'t.')
  .version(pkg.version)
  .option('--dry-run', 'Preview every mutation without touching the server (T11). Global. Also: SOLID_DRY_RUN=1')
  .option('--queue', 'Offline mode: write mutations to .solid/queue/ for later replay (A+.6). Global. Also: SOLID_OFFLINE_QUEUE=1')
  .option('--json', 'Prefer JSON output (if the subcommand supports it). Also: SOLID_JSON=1')
  .option('--token <token>', 'Auth token for this invocation only (never persisted). Overrides env/config.')
  .option('--no-spinner', 'Disable the progress spinner (same as --quiet)')
  .option('--raw', 'Clean pipeline output: no spinner, no decoration (alias for --quiet)')
  .option('--no-color', 'Disable all ANSI colors (also: NO_COLOR=1)')
  .option('--output <file>', 'Write JSON output to this file instead of stdout (creates parent dirs)')
  .option('--format <fmt>', 'Output format for lists: json | csv | tsv (subcommand must support it)')
  .option('--sort-by <field>', 'Sort list output by this field (subcommand must support it)')
  .option('--order <asc|desc>', 'Sort direction — asc (default) or desc')
  .option('--timeout <seconds>', 'Per-request HTTP timeout in seconds (default: 30)')
  .option('--debug', 'Append request context (method, url, body) to every error. Also: SOLID_DEBUG=1')
  .configureHelp({
    sortSubcommands: false,
    sortOptions: false,
    // Custom command list: group by persona (common / customer / developer
    // / agency) instead of rendering 91 verbs as a flat alphabetical wall.
    // Every command is still shown — the backend is the authority on what
    // a given token can actually run. This is pure UX organization.
    formatHelp: (cmd, helper) => {
      const termWidth = helper.padWidth(cmd, helper);
      const itemIndentWidth = 2;
      const itemSeparatorWidth = 2;

      // Re-use commander's own helpers for usage/description/options so
      // we don't drift from its look when they upgrade the package.
      const usage = helper.commandUsage(cmd);
      const description = helper.commandDescription(cmd);

      let output: string[] = [`Usage: ${usage}`];
      if (description) output.push('', description);

      const argumentList = helper
        .visibleArguments(cmd)
        .map((argument) => {
          const term = helper.argumentTerm(argument);
          const desc = helper.argumentDescription(argument);
          return formatItem(term, desc, termWidth, helper);
        });
      if (argumentList.length) output.push('', 'Arguments:', ...argumentList);

      const optionList = helper
        .visibleOptions(cmd)
        .map((option) => {
          const term = helper.optionTerm(option);
          const desc = helper.optionDescription(option);
          return formatItem(term, desc, termWidth, helper);
        });
      if (optionList.length) output.push('', 'Options:', ...optionList);

      // --- Grouped command listing -----------------------------------
      const commands = helper.visibleCommands(cmd);
      if (commands.length) {
        const groups: Record<Persona, typeof commands> = {
          common: [],
          customer: [],
          sales: [],
          developer: [],
          agency: [],
        };
        for (const sub of commands) {
          groups[personaFor(sub.name())].push(sub);
        }

        output.push('', 'Commands:');
        for (const persona of PERSONA_ORDER) {
          const list = groups[persona];
          if (!list.length) continue;
          output.push(`  ── ${PERSONA_TITLES[persona]} ───────────────────────────────────`);
          for (const sub of list) {
            const term = helper.subcommandTerm(sub);
            const desc = helper.subcommandDescription(sub);
            output.push(formatItem(term, desc, termWidth, helper));
          }
          output.push('');
        }
      }

      return output.join('\n');

      function formatItem(term: string, description: string, padWidth: number, h: typeof helper): string {
        const indent = ' '.repeat(itemIndentWidth);
        if (description) {
          const fullText = `${term.padEnd(padWidth + itemSeparatorWidth)}${description}`;
          return indent + h.wrap(fullText, h.helpWidth ?? 80, padWidth + itemSeparatorWidth + itemIndentWidth);
        }
        return indent + term;
      }
    },
  });

// Agent-mode guard — when SOLID_AGENT_MODE is set (by `solid ai --mode ...`
// or the human operator explicitly), refuse commands not on that mode's
// allowlist BEFORE commander even parses them. This is the client-side
// safety net; the backend also sees the X-Solid-Agent header and can
// enforce independently.
{
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { parseAgentMode, isModeAllowed, modeDescriptor, requiresHumanConfirmation } = require('./lib/agent-mode');
  const mode = parseAgentMode(process.env.SOLID_AGENT_MODE);
  if (mode && mode !== 'full') {
    // argv[0]=node, argv[1]=entry.js, argv[2]=top-level command
    const topCmd = process.argv[2];
    // Always let --help / --version / empty through — those are discovery.
    const isDiscovery = !topCmd || topCmd.startsWith('-') || topCmd === 'help';
    if (!isDiscovery && !isModeAllowed(mode, topCmd)) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ch = require('chalk');
      process.stderr.write(
        ch.red(`Refused: \`solid ${topCmd}\` is not available in ${modeDescriptor(mode)}.\n`) +
        ch.dim(`  Agent mode caps this session. Unset with: unset SOLID_AGENT_MODE\n`) +
        ch.dim(`  Or switch: solid ai --mode customer | developer | agency | full\n`),
      );
      process.exit(2);
    }
    // Destructive-op gate: require --yes when an agent drives delete/refund/etc.
    const argvRest = process.argv.slice(2).join(' ');
    if (!isDiscovery && requiresHumanConfirmation(argvRest) && !process.argv.includes('--yes')) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ch = require('chalk');
      process.stderr.write(
        ch.red(`Refused: destructive op detected (${topCmd}).\n`) +
        ch.dim(`  Agent-driven sessions require human approval for delete / refund / cancel / revoke.\n`) +
        ch.dim(`  Re-run with --yes if your human operator approves.\n`),
      );
      process.exit(2);
    }
  }
}

// Honor --no-color / NO_COLOR by disabling chalk globally BEFORE any
// command runs. chalk already honors NO_COLOR env var, but the --no-color
// flag needs this explicit hook since we consume it before parsing.
if (process.argv.includes('--no-color') || process.env.NO_COLOR) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const chalkMod = require('chalk');
  if (chalkMod && typeof chalkMod === 'object') {
    // chalk v4: set level on the default export; chalk v5: same API.
    if ('level' in chalkMod) chalkMod.level = 0;
    if (chalkMod.default && 'level' in chalkMod.default) chalkMod.default.level = 0;
  }
}

// Pre-capture --output so command-kit run() can stream JSON payloads to
// a file instead of stdout. Per-subcommand --output also works when the
// subcommand wires it explicitly.
{
  const outIdx = process.argv.findIndex((a) => a === '--output' || a.startsWith('--output='));
  if (outIdx !== -1) {
    const val = process.argv[outIdx].includes('=')
      ? process.argv[outIdx].split('=')[1]
      : process.argv[outIdx + 1];
    if (val) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ck = require('./lib/command-kit');
      if (ck && typeof ck.setOutputFile === 'function') ck.setOutputFile(val);
    }
  }
}

// --timeout <seconds> — pre-captured so api-client's interceptor sees it
// on the first request. Env var SOLID_TIMEOUT_MS is honored directly in
// the interceptor without needing pre-capture.
{
  const i = process.argv.findIndex((a) => a === '--timeout' || a.startsWith('--timeout='));
  if (i !== -1) {
    const val = process.argv[i].includes('=') ? process.argv[i].split('=')[1] : process.argv[i + 1];
    const secs = Number(val);
    if (Number.isFinite(secs) && secs > 0) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { setOverrideTimeoutMs } = require('./lib/api-client');
      setOverrideTimeoutMs(secs * 1000);
    }
  }
}

// Same for --format / --sort-by / --order (list-UX hints; subcommands
// opt in via helpers in command-kit).
{
  const grab = (flag: string): string | null => {
    const i = process.argv.findIndex((a) => a === flag || a.startsWith(flag + '='));
    if (i === -1) return null;
    return process.argv[i].includes('=') ? process.argv[i].split('=')[1] : process.argv[i + 1] ?? null;
  };
  const format = grab('--format');
  const sortBy = grab('--sort-by');
  const order = grab('--order');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const ck = require('./lib/command-kit');
  if (format && typeof ck.setListFormat === 'function') ck.setListFormat(format);
  if (sortBy && typeof ck.setListSortBy === 'function') ck.setListSortBy(sortBy);
  if (order && typeof ck.setListOrder === 'function') ck.setListOrder(order);
}

// Pre-parse --token before any subcommand runs so the api-client sees it
// on the first request. Same trick as --dry-run / --json above.
{
  const i = process.argv.findIndex((a) => a === '--token' || a.startsWith('--token='));
  if (i !== -1) {
    const val = process.argv[i].includes('=')
      ? process.argv[i].split('=')[1]
      : process.argv[i + 1];
    if (val) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { setOverrideToken } = require('./lib/api-client');
      setOverrideToken(val);
    }
  }
}

// Register commands — grouped by purpose
// Onboarding (programmatic client provisioning)
program.addCommand(onboardingCommand);

// Core workflow
program.addCommand(authCommand);
program.addCommand(whoamiCommand);
program.addCommand(updateCommand);
program.addCommand(statusCommand);
program.addCommand(todayCommand);
program.addCommand(howToCommand);
program.addCommand(pullCommand);
program.addCommand(pushCommand);
program.addCommand(renderCommand);
program.addCommand(diffCommand);
program.addCommand(serveCommand);
program.addCommand(openCommand);
program.addCommand(importCommand);
program.addCommand(watchCommand);
program.addCommand(sandboxCommand);
program.addCommand(historyCommand);
program.addCommand(rollbackCommand);
program.addCommand(deployCommand);
program.addCommand(migrateCommand);
program.addCommand(logsCommand);
program.addCommand(testCommand);

// Business data
program.addCommand(kbCommand);
program.addCommand(pagesCommand);
program.addCommand(siteCommand);
program.addCommand(servicesCommand);
program.addCommand(schemaCommand);
program.addCommand(scopeCommand);
program.addCommand(transactionCommand);
program.addCommand(manifestCommand);
program.addCommand(verbsCommand);
program.addCommand(findCommand);
program.addCommand(mapCommand);
program.addCommand(whereCommand);
program.addCommand(sitesCommand);
program.addCommand(mcpCommand);
import { versionCommand } from './commands/version';
program.addCommand(versionCommand);

// CRM
program.addCommand(crmCommand);
program.addCommand(leadsCommand);
program.addCommand(inboxCommand);
program.addCommand(scheduleCommand);

// Team & access
program.addCommand(usersCommand);
program.addCommand(keysCommand);

// Storage / files
program.addCommand(storageCommand);
program.addCommand(assetsCommand);

// AI
program.addCommand(vibeCommand);
program.addCommand(trainCommand);
program.addCommand(agentCommand);
program.addCommand(chainsCommand);
program.addCommand(draftsCommand);
program.addCommand(publishCommand);
program.addCommand(inboundCommand);

// Voice
program.addCommand(voiceCommand);
program.addCommand(callCommand);

// Sales
program.addCommand(salesCommand);

// Commerce
program.addCommand(flowsCommand);
program.addCommand(brandCommand);
program.addCommand(widgetsCommand);
program.addCommand(inventoryCommand);
program.addCommand(productsCommand);
program.addCommand(ordersCommand);
program.addCommand(offerCommand);
promotionsCommand.addCommand(rewardsCommand); // a reward is a one-time promotion code
program.addCommand(promotionsCommand);
program.addCommand(ecommerceCommand);
program.addCommand(marketplaceCommand);
program.addCommand(paymentCommand);

// Content
program.addCommand(blogCommand);
program.addCommand(landingCommand);
program.addCommand(chatWidgetsCommand);
program.addCommand(formsCommand);
program.addCommand(productFormsCommand);
program.addCommand(embedCommand);

// Email
program.addCommand(emailsCommand);

// Billing / payments
program.addCommand(paymentLinksCommand);
program.addCommand(subscriptionsCommand);

// Design
program.addCommand(designCommand);
program.addCommand(visualCommand);
program.addCommand(feedbackCommand);

// Platform
program.addCommand(cloneCommand);
program.addCommand(integrationsCommand);
program.addCommand(connectCommand);
program.addCommand(antCommand);
program.addCommand(bidsCommand);
program.addCommand(predictCommand);
program.addCommand(nestCommand);
program.addCommand(adoptCommand);
program.addCommand(appCommand);
program.addCommand(bringCommand);
program.addCommand(reportsCommand);
program.addCommand(docsCommand);
program.addCommand(healthCommand);
program.addCommand(completionCommand);
program.addCommand(doctorCommand);
program.addCommand(graphCommand);

// Multi-company
program.addCommand(companyCommand);
program.addCommand(switchCommand);
program.addCommand(tenantCommand);
program.addCommand(qchainCommand);
program.addCommand(webmcpCommand);
program.addCommand(helperCommand);
program.addCommand(ucpCommand);

// Discovery
program.addCommand(exploreCommand);

// AI Context & Discovery
program.addCommand(contextCommand);
program.addCommand(aiCommand);
program.addCommand(installCommand);
program.addCommand(setupCommand);
program.addCommand(askOwnerCommand);
program.addCommand(signalCommand);
program.addCommand(llmsCommand);

// Analytics & Insights
program.addCommand(analyticsCommand);
program.addCommand(seoCommand);
program.addCommand(insightsCommand);

// Integrations & Operations
// The books — AR/AP from Solid#'s own records (commands/books.ts); `accounting` is the optional mirror.
program.addCommand(booksCommand);
program.addCommand(invoicesCommand);
program.addCommand(expensesCommand);
program.addCommand(accountingCommand);
program.addCommand(webhooksCommand);
program.addCommand(applyCommand);
program.addCommand(supportCommand);
program.addCommand(exportCommand);
program.addCommand(billingCommand);
program.addCommand(auditCommand);
program.addCommand(notificationsCommand);
program.addCommand(domainsCommand);

// Dev tools
program.addCommand(codeCommand);
program.addCommand(devCommand);
program.addCommand(dropletCommand, { hidden: true });  // Solid# staff only (super-admin); see droplet.ts
program.addCommand(notesCommand);
program.addCommand(infraCommand);

// Agency & developer tools
program.addCommand(dashboardCommand);
program.addCommand(apiCommand);
program.addCommand(proposalCommand);

program.addCommand(demoCommand);
program.addCommand(initCommand);

// Per-domain dispatch shortcuts — thin wrappers over `solid agent
// dispatch <verb>` for the most-common write verbs. See
// commands/dispatch_shortcuts.ts.
import {
  dealCommand,
  calendarCommand,
  leadDispatchCommand,
  customerContextCommand,
  dealNextCommand,
  contactMapCommand,
  customerUpsellCommand,
  inventoryReorderCommand,
} from './commands/dispatch_shortcuts';
program.addCommand(dealCommand);
program.addCommand(calendarCommand);
program.addCommand(leadDispatchCommand);
// v2.11.1 — agent-attraction verb shortcuts (intelligence reads, no --confirm)
program.addCommand(customerContextCommand);
program.addCommand(dealNextCommand);
program.addCommand(contactMapCommand);
program.addCommand(customerUpsellCommand);
program.addCommand(inventoryReorderCommand);

// Wire webhook listen/test into existing webhooks command
addWebhookListenCommand(webhooksCommand);

// ── Custom help screen ──────────────────────────────────────────────
program.addHelpText('before', () => {
  return ui.banner();
});

program.addHelpText('after', () => {
  const sections = [
    '',
    ui.divider('Quick Start'),
    '',
    ui.commandHelp([
      { cmd: 'solid auth login', desc: 'Login to your company' },
      { cmd: 'solid bring [folder]', desc: 'START HERE to build or bring a website or app — says what it is and what to run' },
      { cmd: 'solid map', desc: 'Everything the platform can do, by class and noun (verbs = actions you call)' },
      { cmd: 'solid clone plumber', desc: 'Scaffold from 52 industry templates' },
      { cmd: 'solid pull', desc: 'Download business data as local files' },
      { cmd: 'solid push', desc: 'Upload local changes (drafts / unpublished)' },
      { cmd: 'solid publish --all', desc: 'Make pending drafts + unpublished pages live' },
      { cmd: 'solid history', desc: 'View version history for pages & KB' },
      { cmd: 'solid rollback', desc: 'Rollback to a previous version' },
      { cmd: 'solid deploy', desc: 'Shareable preview snapshot (does NOT publish)' },
      { cmd: 'solid migrate', desc: 'Copy pages/KB between companies' },
      { cmd: 'solid train chat', desc: 'Chat with your AI agent' },
      { cmd: 'solid switch', desc: 'Switch between companies (agencies)' },
    ]),
    '',
    ui.divider('Run Your Business'),
    '',
    ui.commandHelp([
      { cmd: 'solid crm contacts', desc: 'Contacts, deals, tasks, pipeline' },
      { cmd: 'solid inbox', desc: 'Unified inbox (email, SMS, all channels)' },
      { cmd: 'solid schedule list', desc: 'Appointments and calendar' },
      { cmd: 'solid voice calls', desc: 'Call logs, voicemail, voice AI config' },
      { cmd: 'solid inventory list', desc: 'Inventory and stock management' },
      { cmd: 'solid reports revenue', desc: 'Revenue, analytics, CSV export' },
    ]),
    '',
    ui.divider('Agent Management'),
    '',
    ui.commandHelp([
      { cmd: 'solid agent dashboard', desc: 'Agent overview + telemetry' },
      { cmd: 'solid agent soul sarah', desc: 'View identity, config, performance' },
      { cmd: 'solid agent chat sarah "Hi"', desc: 'Chat with any agent' },
      { cmd: 'solid agent mission "..."', desc: 'Multi-agent mission (ADA coordinates)' },
    ]),
    '',
    ui.divider('Commerce & Content'),
    '',
    ui.commandHelp([
      { cmd: 'solid flow list', desc: 'Commerce flows' },
      { cmd: 'solid brand get', desc: 'Brand identity' },
      { cmd: 'solid widget list', desc: 'Embeddable widgets' },
      { cmd: 'solid blog list', desc: 'Blog posts + SEO audit' },
      { cmd: 'solid connect figma <url>', desc: 'Import external content' },
      { cmd: 'solid ant import <code>', desc: 'Code import via Ant Farm' },
    ]),
    '',
    ui.divider('AI Integration'),
    '',
    ui.commandHelp([
      { cmd: 'solid context --claude', desc: 'Give Claude full company knowledge' },
      { cmd: 'solid context --cursor', desc: 'Give Cursor full company knowledge' },
      { cmd: 'solid llms preview', desc: 'Preview what AI shopping agents see' },
      { cmd: 'solid llms check', desc: 'AI commerce readiness score' },
    ]),
    '',
    ui.divider('Analytics & SEO'),
    '',
    ui.commandHelp([
      { cmd: 'solid analytics dashboard', desc: 'Revenue, customers, transactions' },
      { cmd: 'solid analytics mcp-traffic', desc: 'Who is crawling your site (AI bots)' },
      { cmd: 'solid seo audit', desc: 'Full local SEO audit' },
      { cmd: 'solid seo rank', desc: 'Search rankings' },
      { cmd: 'solid insights list', desc: 'AI-generated conversation insights' },
    ]),
    '',
    ui.divider(),
    '',
    `  ${chalk.dim('Docs:')}    ${chalk.cyan('solid docs')}      ${chalk.dim('Pull developer documentation')}`,
    `  ${chalk.dim('Help:')}    ${chalk.cyan('solid <cmd> -h')} ${chalk.dim('Help for any command')}`,
    `  ${chalk.dim('Portal:')}  ${chalk.hex('#818cf8')('https://developers.solidnumber.com')}`,
    `  ${chalk.dim('API:')}     ${chalk.hex('#818cf8')('https://solidnumber.com/docs/api')}`,
    `  ${chalk.dim('SDK:')}     ${chalk.hex('#818cf8')('https://solidnumber.com/docs/sdks')}`,
    '',
  ];

  return sections.join('\n');
});

// ── Unknown command handler: "did you mean ...?" ───────────────────
// Fires when the user types a command that commander doesn't recognize.
// Suggests the nearest known command at THAT level (top-level or
// subcommand), exits 1. Without this, commander silently exits 0 on
// unknown subcommands like `solid kb xyzzy` — which breaks pipelines
// that rely on exit codes to detect typos. (Phase 0.7 of
// SPRINT-JSONLD-GRAPH-MOAT.md / I-8 every-advertised-command-exists.)
import { flattenCommandTree, suggestPath } from './lib/suggest';

/**
 * Sprint VNP 2.4 — one error contract.
 *
 * Two things were wrong here. The suggestion only ever searched siblings at
 * the level that failed, so `solid contacts` was matched against the top-level
 * list and offered `connect` and `context`, while `crm contacts` — which
 * exists and is what was meant — could never be a candidate. And the whole
 * thing was prose on stderr with nothing on stdout, so an agent running with
 * --json got an empty stdout and a non-zero exit and no way to tell a typo
 * from an outage.
 *
 * Now: suggestions come from the flattened command tree, and in JSON mode the
 * failure is a normal error envelope on stdout with `did_you_mean` and `fix`,
 * the same shape every API error uses.
 *
 * ⛔ And a correction never leaves the namespace the caller was in. `solid
 * verbs call` was answered with `solid call` — phone routing, an unrelated
 * command that does something, offered as the fix for a verbs typo. When the
 * group holds nothing that resembles what they typed we say so and print the
 * group's real subcommands; guessing across namespaces is worse than silence,
 * because an agent will run the guess.
 */
function attachUnknownCommandHandler(cmd: Command, displayPath: string): void {
  cmd.on('command:*', (operands: string[]) => {
    const unknown = operands[0];
    const fullCmd = `${displayPath} ${unknown}`.trim();

    // The namespace already typed correctly ('' at the root, 'verbs',
    // 'crm contacts'). At the root the whole tree is fair game — that is how
    // `solid contacts` reaches `crm contacts`. Inside a group it is not.
    const group = displayPath.replace(/^solid\b/, '').trim();
    const suggestions = suggestPath(unknown, flattenCommandTree(program), { group }).map(
      (p) => `solid ${p}`,
    );

    // What this group actually accepts — the honest answer when nothing in it
    // is close. Direct children only, and the same `accepts` key the
    // unknown-option envelope uses. Empty at the root, where "everything" is
    // not an answer and `solid --help` already is.
    const depth = displayPath.split(/\s+/).length;
    const accepts = group
      ? flattenCommandTree(cmd, displayPath).filter((p) => p.split(' ').length === depth + 1)
      : [];

    try {
      emitTelemetry('unknown_command', { command: fullCmd, extra: { suggestions } });
    } catch { /* noop */ }

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { isJsonOutput } = require('./lib/json-output');
    if (isJsonOutput()) {
      // Same envelope as every other failure, on stdout, so one parser
      // handles both. BAD_REQUEST because a typo is the caller's to fix, and
      // retryable:false because re-running it unchanged cannot help.
      process.stdout.write(
        JSON.stringify({
          error: {
            code: 'UNKNOWN_COMMAND',
            status: 404,
            message: `Unknown command: ${fullCmd}`,
            retryable: false,
            did_you_mean: suggestions,
            fix: suggestions[0] ?? `${displayPath} --help`,
            accepts,
          },
        }) + '\n',
      );
      process.exit(1);
    }

    const line = (s: string) => process.stderr.write(s + '\n');
    line('');
    line(`  ${chalk.red('✗')} Unknown command: ${chalk.bold(fullCmd)}`);
    line('');
    if (suggestions.length === 1) {
      line(`  ${chalk.dim('Did you mean')} ${chalk.cyan(suggestions[0])}${chalk.dim('?')}`);
    } else if (suggestions.length > 1) {
      line(`  ${chalk.dim('Did you mean one of these?')}`);
      for (const s of suggestions) line(`    ${chalk.cyan(s)}`);
    } else if (accepts.length) {
      // Nothing in this namespace is close. List what is here rather than
      // point at a similar-looking command from somewhere else.
      const shown = accepts.slice(0, 12);
      line(`  ${chalk.bold(displayPath)} ${chalk.dim('accepts:')}`);
      for (const s of shown) line(`    ${chalk.cyan(s)}`);
      if (accepts.length > shown.length) {
        line(`    ${chalk.dim(`+${accepts.length - shown.length} more`)}`);
      }
      line('');
      line(`  ${chalk.dim('Run')} ${chalk.cyan(`${displayPath} --help`)} ${chalk.dim('for details.')}`);
    } else {
      line(`  ${chalk.dim('Run')} ${chalk.cyan(`${displayPath} --help`)} ${chalk.dim('to see all subcommands.')}`);
    }
    line('');
    process.exit(1);
  });

  // Recursively wire the same behaviour into every subcommand that has
  // its own subcommands. `solid kb xyzzy`, `solid agent foo bar`, etc.
  for (const sub of cmd.commands) {
    if (sub.commands.length > 0) {
      attachUnknownCommandHandler(sub, `${displayPath} ${sub.name()}`.trim());
    }
  }
}

attachUnknownCommandHandler(program, 'solid');

/**
 * Unknown / malformed OPTIONS get the same envelope as unknown commands.
 *
 * `command:*` covers a bad command word. A bad FLAG never reached it:
 * commander printed "error: unknown option '--nonsense'" to stderr, wrote
 * nothing to stdout and exited 1 — so a caller parsing --json got an empty
 * body, no code, and no fix. A typoed flag is the likeliest mistake an agent
 * makes, and it was the one failure with nothing to act on.
 *
 * exitOverride turns commander's internal exit into a throw we can shape.
 * Only the argument-level codes are handled; `commander.helpDisplayed` and
 * `commander.version` are successful outcomes and must keep exiting 0.
 */
function attachOptionErrorHandler(cmd: Command, displayPath: string): void {
  cmd.exitOverride((err) => {
    const OK = new Set(['commander.helpDisplayed', 'commander.help', 'commander.version']);
    if (OK.has(err.code)) process.exit(err.exitCode ?? 0);

    const CODES: Record<string, string> = {
      'commander.unknownOption': 'UNKNOWN_OPTION',
      'commander.missingArgument': 'MISSING_ARGUMENT',
      'commander.excessArguments': 'TOO_MANY_ARGUMENTS',
      'commander.optionMissingArgument': 'OPTION_MISSING_VALUE',
      'commander.missingMandatoryOptionValue': 'MISSING_REQUIRED_OPTION',
      'commander.invalidArgument': 'INVALID_ARGUMENT',
      'commander.conflictingOption': 'CONFLICTING_OPTIONS',
    };
    const code = CODES[err.code];
    if (!code) throw err; // not ours to shape — let commander behave normally

    // The flag the caller typed, recovered from commander's message: it is the
    // only place the offending token survives.
    const typed = /'([^']+)'/.exec(err.message)?.[1] ?? '';
    // What this command actually accepts, so a near-miss can be named.
    const known = cmd.options.map((o) => o.long || o.short).filter(Boolean) as string[];
    const suggestions = typed.startsWith('-')
      ? suggestPath(typed.replace(/^-+/, ''), known.map((k) => k.replace(/^-+/, '')))
          .map((k) => `--${k}`)
      : [];

    try {
      emitTelemetry('option_error', { command: displayPath, extra: { code, typed } });
    } catch { /* noop */ }

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { isJsonOutput } = require('./lib/json-output');
    if (isJsonOutput()) {
      process.stdout.write(
        JSON.stringify({
          error: {
            code,
            status: 400,
            message: err.message.replace(/^error:\s*/i, ''),
            retryable: false,
            command: displayPath,
            did_you_mean: suggestions,
            // Always actionable: a near-miss if there is one, otherwise the
            // help for THIS command — never the root help, which is 171 lines
            // and does not list this command's flags.
            fix: suggestions.length ? `${displayPath} ${suggestions[0]}` : `${displayPath} --help`,
            accepts: known,
          },
        }) + '\n',
      );
      process.exit(1);
    }

    const line = (t: string) => process.stderr.write(t + '\n');
    line('');
    line(`  ${chalk.red('✗')} ${err.message.replace(/^error:\s*/i, '')}`);
    if (suggestions.length) {
      line('');
      line(`  ${chalk.dim('Did you mean')} ${chalk.cyan(suggestions[0])}${chalk.dim('?')}`);
    }
    line('');
    line(`  ${chalk.dim('Run')} ${chalk.cyan(`${displayPath} --help`)}`);
    line('');
    process.exit(1);
  });

  for (const sub of cmd.commands) {
    attachOptionErrorHandler(sub, `${displayPath} ${sub.name()}`.trim());
  }
}

attachOptionErrorHandler(program, 'solid');


// First-run — silent identity + install ping. No prompt, no banner, no pitch.
// Matches gh/vercel/stripe behavior: the tool just works. Email is captured
// later at value-exchange moments (demo/feedback/auth), not as a greeting.
// Fire-and-forget network; never blocks CI / non-TTY / Docker / SOLID_DISABLE_TELEMETRY.
import { runFirstRunIfNeeded } from './lib/first-run';
import { emit as emitTelemetry, recordCommand } from './lib/telemetry';
runFirstRunIfNeeded();
// Record this invocation for `solid feedback` context + emit funnel event.
try {
  const invocation = process.argv.slice(2).join(' ') || '<bare>';
  recordCommand(invocation);
  if (!process.argv[2]) {
    emitTelemetry('bare_invocation');
  } else if (['--help', '-h', 'help', '--version', '-v'].includes(process.argv[2])) {
    emitTelemetry('help_shown', { command: process.argv[2] });
  } else {
    emitTelemetry('first_command', { command: process.argv[2] });
  }
} catch {
  /* noop */
}

// T1.3 — publish the root program to the registry so any command (today
// `solid schema verbs`, tomorrow `solid doctor`) can introspect the full
// verb tree without creating an import cycle.
import { setProgram as __setProgramForRegistry } from './lib/program-registry';
__setProgramForRegistry(program);

// Reject unknown POSITIONAL arguments, the way unknown --flags are already
// rejected. Commander 12 defaults to permissive (v13 flips it), so a
// hallucinated subcommand like `solid crm contacts export` silently parsed
// as `solid crm contacts` and returned the full list with exit 0 — an agent
// then reports "exported" having exported nothing. Commander still allows
// declared variadic (`<items...>`) and optional (`[file]`) arguments, so
// this only fires on genuinely excess input.
(function forbidExcessArgs(cmd: Command): void {
  cmd.allowExcessArguments(false);
  cmd.commands.forEach((c) => forbidExcessArgs(c as Command));
})(program);

// VNP 3.4 — a compact index for the caller that is not a person.
//
// Bare `solid` emitted 19,041 bytes (~4,760 tokens) of formatted help — box
// rules, a quick-start tour — to STDERR, and it is the first thing an agent
// runs, paid every session. Everywhere else this CLI switches to JSON on a
// non-TTY; help was the exception.
//
// This has to run BEFORE parse. The post-parse no-args block further down
// never sees this case: with subcommands registered and no arguments,
// commander errors during parse, prints help to stderr and exits 1, so
// anything after parse is unreachable here.
//
// Names only. Orientation is now `solid find` and `solid map` rather than
// reading a catalogue; descriptions would triple the payload to buy an agent
// nothing it cannot get better from find.
if (!process.argv.slice(2).length && isNonTty()) {
  const names = program.commands
    .map((c) => c.name())
    .filter((n) => n && n !== '*')
    .sort();
  printJson({
    schema: 'solid:command-index/v1',
    version: pkg.version,
    commands: names.length,
    names,
    next: [
      'solid find "<what you want to do>"   intent -> a callable verb',
      'solid map                            every noun and its address',
      'solid <command> --help               one command in detail',
    ],
  });
  // Exit 0: an index is an answer, not a failure.
  process.exit(0);
}

program.parse(process.argv);

// T11.2 — on exit, print a dry-run summary if any mutations were intercepted.
process.on('beforeExit', () => {
  if (isDryRun()) {
    const summary = dryRunSummary();
    if (summary) process.stderr.write(summary);
  }
});

// Bare `solid` (no args):
//   - First run AND TTY → drop into the `solid setup` wizard (Phase 2 of
//     SPRINT-CLI-ONE-COMMAND-ONBOARDING.md). Same UX as `gh auth login` on
//     first run. Detected by absence of `~/.solid/config.json` AND no
//     SOLID_API_KEY env var (CI / scripted callers stay on the help screen).
//   - Otherwise → branded help (existing behavior).
//
// SOLID_SKIP_FIRST_RUN_WIZARD=1 forces the help path even on first run —
// useful for tests, CI, and users who explicitly don't want the wizard.
if (!process.argv.slice(2).length) {
  const looksLikeFirstRun =
    !config.isLoggedIn() &&
    process.stdin.isTTY &&
    process.stdout.isTTY &&
    !process.env.SOLID_API_KEY &&
    !process.env.SOLID_SKIP_FIRST_RUN_WIZARD &&
    !process.env.CI;

  if (looksLikeFirstRun) {
    // Re-invoke ourselves as `solid setup`. Cleaner than calling the action
    // directly — re-uses the registered command's option parsing, telemetry,
    // and error handling. Sync exec so the parent doesn't double-print help.
    const { spawnSync } = require('child_process');
    spawnSync(process.execPath, [process.argv[1], 'setup'], {
      stdio: 'inherit',
      env: { ...process.env, SOLID_SKIP_FIRST_RUN_WIZARD: '1' },
    });
  } else {
    program.outputHelp();
  }
}
