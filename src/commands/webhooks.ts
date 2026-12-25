/**
 * solid webhooks: a business's own events (a lead, a booking, a payment) sent to an address it chose.
 *
 * Backed by /api/v1/business-webhooks, the same list as Settings > Webhooks. Until 2026-12-24 these commands
 * used the partner developer program's webhooks, whose events nothing sends.
 */
import { Command } from 'commander';
import chalk from 'chalk';
import { config } from '../lib/config';
import { apiClient, handleApiError } from '../lib/api-client';
import { ui } from '../lib/ui';
import { isJsonOutput } from '../lib/json-output';
import { requireCompanyContext } from '../lib/command-kit';

const BASE = '/api/v1/business-webhooks';

interface Hook {
  webhook_id: number;
  url: string;
  events: string[];
  description?: string | null;
  is_active: boolean;
  last_error?: string | null;
}

interface CatalogEvent {
  event: string;
  when: string;
  example_body: Record<string, unknown>;
}

interface Tried {
  event: string;
  ok: boolean;
  status_code: number | null;
  error: string | null;
  attempt: number;
  test: boolean;
  at: string | null;
}

interface TestResult {
  webhook_id: number;
  url: string;
  event: string;
  delivered: boolean;
  status_code: number | null;
  error: string | null;
}

const webhookPath = (id: string | number, rest = '') => `${BASE}/${encodeURIComponent(String(id))}${rest}`;
const splitEvents = (s?: string) => (s ?? '').split(',').map((e) => e.trim()).filter(Boolean);

function stop(message: string): never {
  console.error(chalk.red(message));
  process.exit(1);
}

/** One call with a spinner. Prints the answer as JSON when asked, else hands it to `show`. */
async function run<T>(
  opts: { json?: boolean },
  text: string,
  call: () => Promise<{ data: unknown }>,
  show: (data: T) => void,
): Promise<T> {
  if (!config.isLoggedIn()) stop('Not logged in. Run `solid auth login` first.');
  await requireCompanyContext();
  const ora = (await import('../lib/spinner')).default;
  const spinner = ora(text).start();
  try {
    const data = (await call()).data as T;
    spinner.stop();
    if (isJsonOutput(opts)) console.log(JSON.stringify(data, null, 2));
    else show(data);
    return data;
  } catch (e) {
    spinner.fail(chalk.red('Failed'));
    return stop(handleApiError(e).message);
  }
}

export const webhooksCommand = new Command('webhooks')
  .description('Send this business\'s leads, bookings and payments to another system')
  .action(async () => { webhooksCommand.outputHelp(); });

{
  const { withListFlags } = require('../lib/command-kit') as typeof import('../lib/command-kit');
  const listCmd = webhooksCommand.command('list').alias('ls').description('List this business\'s webhooks');
  withListFlags(listCmd);
  listCmd.action(async (opts: import('../lib/command-kit').ListFlags) => {
    if (!config.isLoggedIn()) stop('Not logged in. Run `solid auth login` first.');
    const { runListCommand } = await import('../lib/command-kit');
    await runListCommand(opts, {
      spinnerText: 'Loading webhooks...',
      errorText: 'Failed to load webhooks',
      // The server sends the whole list (a business has at most ten); the page is cut here.
      fetch: async (offset, limit) => {
        const data = (await apiClient.get(BASE)).data as { webhooks?: Hook[] };
        return { ...data, webhooks: (data.webhooks ?? []).slice(offset, offset + limit) };
      },
      extract: (page) => ((page as { webhooks?: Array<Record<string, unknown>> }).webhooks ?? []),
      render: (rows) => {
        const hooks = rows as unknown as Hook[];
        console.log('');
        console.log(ui.header(`Webhooks (${hooks.length})`));
        if (hooks.length === 0) console.log(chalk.dim('  No webhooks. Add one: solid webhooks create <url> --events lead.created'));
        for (const h of hooks) {
          console.log(`  ${h.is_active ? chalk.green('●') : chalk.dim('○')} ${chalk.bold(String(h.webhook_id))}  ${h.url}${h.is_active ? '' : chalk.dim('  paused')}`);
          console.log(chalk.dim(`    ${h.events.join(', ')}${h.description ? `  (${h.description})` : ''}`));
          if (h.last_error) console.log(chalk.red(`    Last try failed: ${h.last_error}`));
        }
        console.log('');
      },
    });
  });
}

webhooksCommand.command('create <url>').description('Add a webhook (the signing secret is shown once)')
  .requiredOption('-e, --events <events>', 'Comma-separated events (see `solid webhooks events`)')
  .option('-n, --name <name>', 'A note to tell it apart').option('--json', 'JSON output')
  .action(async (url: string, options: { events: string; name?: string; json?: boolean }) => {
    const events = splitEvents(options.events);
    await run<Hook & { signing_secret?: string }>(options, 'Creating...',
      () => apiClient.post(BASE, { url, events, ...(options.name ? { description: options.name } : {}) }),
      (d) => {
        console.log('');
        console.log(ui.successBox('Webhook created', [
          `${chalk.dim('ID:')}     ${d.webhook_id}`,
          `${chalk.dim('URL:')}    ${d.url}`,
          `${chalk.dim('Events:')} ${d.events.join(', ')}`,
          `${chalk.dim('Secret:')} ${d.signing_secret}`,
        ]));
        console.log(chalk.dim('  Save the secret now. It is not shown again.'));
        console.log('');
      });
  });

for (const [name, active, done] of [['pause', false, 'paused'], ['resume', true, 'on']] as const) {
  webhooksCommand.command(`${name} <id>`).description(active ? 'Turn a paused webhook back on' : 'Stop sending to a webhook, and keep it')
    .option('--json', 'JSON output')
    .action(async (id: string, options: { json?: boolean }) => {
      await run<Hook>(options, 'Saving...', () => apiClient.patch(webhookPath(id), { is_active: active }),
        () => console.log(chalk.green(`Webhook ${id} is ${done}.`)));
    });
}

webhooksCommand.command('delete <id>').description('Delete a webhook').option('--json', 'JSON output')
  .action(async (id: string, options: { json?: boolean }) => {
    await run(options, 'Deleting...', () => apiClient.delete(webhookPath(id)),
      () => console.log(chalk.green(`Webhook ${id} deleted.`)));
  });

webhooksCommand.command('deliveries <id>').description('What was sent, and what the other system answered')
  .option('--limit <n>', 'How many, newest first', '25').option('--json', 'JSON output')
  .action(async (id: string, options: { limit: string; json?: boolean }) => {
    await run<{ deliveries: Tried[] }>(options, 'Loading...',
      () => apiClient.get(webhookPath(id, '/deliveries'), { params: { limit: options.limit } }),
      ({ deliveries }) => {
        if (deliveries.length === 0) console.log(chalk.dim('  Nothing sent yet.'));
        for (const d of deliveries) {
          const answer = d.ok ? chalk.green(String(d.status_code)) : chalk.red(d.error || String(d.status_code ?? 'no answer'));
          console.log(`  ${chalk.dim(d.at ? new Date(d.at).toLocaleString() : '')}  ${d.event}${d.test ? chalk.dim(' (test)') : ''}  ${answer}${d.attempt > 1 ? chalk.dim(`  try ${d.attempt}`) : ''}`);
        }
      });
  });

webhooksCommand.command('rotate-secret <id>').description('Make a new signing secret; the old one stops at once')
  .option('--json', 'JSON output')
  .action(async (id: string, options: { json?: boolean }) => {
    await run<{ signing_secret?: string }>(options, 'Making a new secret...', () => apiClient.post(webhookPath(id, '/rotate-secret')),
      (d) => {
        console.log(`  ${chalk.dim('Secret:')} ${d.signing_secret}`);
        console.log(chalk.dim('  Save it now. It is not shown again.'));
      });
  });

webhooksCommand.command('simulate <event>').description('Send an example event to a webhook, marked as a test')
  .option('-w, --webhook <id>', 'Webhook ID (default: the first one that is on)').option('--json', 'JSON output')
  .action(async (event: string, options: { webhook?: string; json?: boolean }) => {
    const out = await run<TestResult>(options, `Sending ${event}...`, async () => {
      let id: string | number | undefined = options.webhook;
      if (!id) {
        const { webhooks } = (await apiClient.get(BASE)).data as { webhooks: Hook[] };
        id = webhooks.find((h) => h.is_active)?.webhook_id;
        if (!id) throw new Error('No webhook is on. Add one: solid webhooks create <url> --events lead.created');
      }
      return apiClient.post(webhookPath(id, `/test?event=${encodeURIComponent(event)}`));
    }, (d) => {
      if (d.delivered) console.log(chalk.green(`  Sent ${d.event} to ${d.url}. It answered ${d.status_code}.`));
      else console.error(chalk.red(`  ${d.url} did not take ${d.event}: ${d.error || d.status_code}`));
    });
    if (!out.delivered) process.exitCode = 1;
  });

webhooksCommand.command('events').description('What can be sent, and when').option('--json', 'JSON output, with an example of each')
  .action(async (options: { json?: boolean }) => {
    await run<{ events: CatalogEvent[] }>(options, 'Loading...', () => apiClient.get(`${BASE}/events`), ({ events }) => {
      console.log('');
      for (const e of events) {
        console.log(`  ${chalk.cyan(e.event)}`);
        console.log(chalk.dim(`    ${e.when}`));
      }
      console.log('');
    });
  });

webhooksCommand.command('test <event>').description('Post an example event to a server on this computer')
  .option('-p, --port <port>', 'Local port', '3000').option('--path <path>', 'Local path', '/webhook').option('--json', 'JSON output')
  .action(async (event: string, options: { port: string; path: string; json?: boolean }) => {
    const url = `http://localhost:${options.port}${options.path.startsWith('/') ? '' : '/'}${options.path}`;
    let sent: { url: string; event: string; status_code: number | null; error?: string } | undefined;
    await run<{ url: string; event: string; status_code: number | null; error?: string }>(options, `Sending ${event} to ${url}...`, async () => {
      const { events } = (await apiClient.get(`${BASE}/events`)).data as { events: CatalogEvent[] };
      const found = events.find((e) => e.event === event);
      if (!found) throw new Error(`${event} is not an event. Events: ${events.map((e) => e.event).join(', ')}`);
      const body = JSON.stringify({ ...found.example_body, test: true });
      const { status, error } = await postLocal(url, event, body);
      sent = { url, event, status_code: status, ...(error ? { error } : {}) };
      return { data: sent };
    }, (d) => {
      if (d.error) console.error(chalk.red(`  Nothing answered at ${d.url}. Is your server running?`));
      else console.log(`  ${d.url} answered ${(d.status_code ?? 500) < 400 ? chalk.green(String(d.status_code)) : chalk.red(String(d.status_code))}`);
    });
    if (!sent || sent.error || (sent.status_code ?? 500) >= 400) process.exitCode = 1;
  });

/** The example, straight to this computer. It is not signed: the signing secret never leaves Solid#. */
async function postLocal(url: string, event: string, body: string): Promise<{ status: number | null; error?: string }> {
  const http = await import('http');
  return new Promise((resolve) => {
    const req = http.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), 'X-Solid-Event': event },
    }, (res) => {
      res.resume();
      resolve({ status: res.statusCode ?? null });
    });
    req.on('error', (e) => resolve({ status: null, error: e.message }));
    req.end(body);
  });
}

webhooksCommand.addHelpText('after', `
Examples:
  $ solid webhooks events                                             # What can be sent
  $ solid webhooks create https://example.com/hook -e lead.created    # Add one; save the secret it prints
  $ solid webhooks simulate lead.created                              # Send an example to it
  $ solid webhooks deliveries <id>                                    # What was sent and what came back
  $ solid webhooks test lead.created --port 8080                      # Post an example to your own computer
  $ solid webhooks pause <id>

Only the owner or an admin of the business can use these.
`);
