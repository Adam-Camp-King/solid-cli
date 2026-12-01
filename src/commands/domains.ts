import { Command } from 'commander';
import chalk from 'chalk';
import { config } from '../lib/config';
import { apiClient, handleApiError } from '../lib/api-client';
import { ui } from '../lib/ui';
import { isJsonOutput, printJson } from '../lib/json-output';
import { hasDnsInstructions, renderDnsInstructions, renderVerifyDetails } from '../lib/dns-instructions';

export const domainsCommand = new Command('domains')
  .description('Per-site domain management — list, add, verify, set canonical')
  .addHelpText('after', `
Examples:
  $ solid domains list                            # every site + every address
  $ solid domains add acme.com                    # attach to primary site
  $ solid domains add shop.acme.com --site shop   # attach to specific site
  $ solid domains dns <id>                        # the DNS records still required
  $ solid domains verify <id>                     # re-check DNS (canonical
                                                  # flips to this domain
                                                  # automatically when verified)
  $ solid domains set-canonical <site> <address>  # force canonical override
  $ solid domains remove <id>

Canonical: exactly one address per site is the URL customers see. Non-
canonical addresses 301-redirect to canonical. The solidnumber.com
subdomain ALWAYS stays active as a failover — never deleted.

The whole journey to a live site:  solid how-to publish
Reference:                         https://solidnumber.com/docs/cli`)
  .action(async () => { domainsCommand.outputHelp(); });

/**
 * PURE. One site as `domains list --json` gives it: the site and its addresses.
 *
 * ⛔ It printed every site row whole — theme, feature switches, journey maps — 130 KB for
 * four sites, the addresses buried inside (clean-room run, 2026-11-30). `--full` keeps that.
 * `reachable` is the one question a builder asks: does this site answer anywhere?
 */
export function siteAddressSummary(site: Record<string, any>): Record<string, unknown> {
  const addresses = (Array.isArray(site.addresses) ? site.addresses : []).map((a: Record<string, any>) => ({
    value: a.value ?? null, kind: a.kind ?? null, is_canonical: Boolean(a.is_canonical),
    is_active: a.is_active !== false, is_verified: Boolean(a.is_verified), ssl_status: a.ssl_status ?? null,
    ...(a.id != null || a.row_id != null ? { id: a.id ?? a.row_id } : {}),
  }));
  return {
    id: site.id, slug: site.slug ?? null, name: site.name ?? null, site_type: site.site_type ?? null,
    is_live: Boolean(site.is_live),
    canonical_url: site.canonical_url ?? null,
    reachable: addresses.some((a: Record<string, any>) => a.is_active),
    addresses,
  };
}

domainsCommand.command('list').alias('ls').description('List every site + every address (canonical first)')
  .option('--json', 'JSON output')
  .option('--show-fallback', 'Always show the {slug}.solidnumber.com fallback (overrides per-site config.show_vanilla_address)')
  .option('--full', 'JSON: every field of every site row, not just its addresses')
  .action(async (options) => {
    if (!config.isLoggedIn()) { console.error(chalk.red('Not logged in.')); process.exit(1); }
    const ora = (await import('../lib/spinner')).default;
    const spinner = ora({ text: 'Loading sites and addresses...', isSilent: isJsonOutput(options) }).start();
    try {
      // /api/sites already returns enriched canonical_url + addresses[] per
      // site (backend P A1). One call, everything on screen.
      const res = await apiClient.get('/api/v1/sites');
      spinner.stop();

      const body = res.data as Record<string, any>;
      const sites: any[] = body.sites || [];

      if (isJsonOutput(options)) {
        printJson({ sites: options.full ? sites : sites.map(siteAddressSummary) });
        return;
      }

      console.log('');
      console.log(ui.header('Your sites and domains'));

      if (sites.length === 0) {
        console.log(chalk.dim('  No sites provisioned yet.'));
        console.log('');
        return;
      }

      for (const site of sites) {
        const liveBadge = site.is_live ? chalk.green('● LIVE') : chalk.dim('○ draft');
        console.log('');
        console.log(`  ${chalk.bold(site.name)} ${liveBadge} ${chalk.hex('#818cf8')(`[${site.site_type}]`)}`);

        // Canonical first
        if (site.canonical_host) {
          console.log(`    ${chalk.green('★')} ${chalk.bold(site.canonical_host)} ${chalk.dim('(canonical)')}`);
        } else {
          const any = Array.isArray(site.addresses) && site.addresses.length > 0;
          console.log(any
            ? `    ${chalk.yellow('no working address — every address this site has is switched off')}`
            : `    ${chalk.dim('no canonical — site has no addresses yet')}`);
        }

        // Alternates — apply the same vanilla visibility rule the
        // Settings UI uses (SPRINT-DNS-UNIFICATION). When the canonical
        // is a verified custom domain, hide the solidnumber.com fallback
        // unless --show-fallback is passed OR the site has flipped
        // `Site.config.show_vanilla_address=true`.
        const allAlts = (site.addresses || []).filter((a: any) => !a.is_canonical && a.is_active);
        const hasCustomCanonical =
          site.addresses?.some((a: any) =>
            (a.kind === 'custom_domain' || a.kind === 'custom_subdomain') && a.is_canonical && a.is_verified,
          );
        const showFallback = options.showFallback === true || site.config?.show_vanilla_address === true;
        const alts = hasCustomCanonical && !showFallback
          ? allAlts.filter((a: any) => a.kind !== 'solidnumber_subdomain')
          : allAlts;
        const hiddenFallbacks = allAlts.length - alts.length;

        for (const addr of alts) {
          const status = addr.is_verified
            ? chalk.green('● verified')
            : chalk.yellow('○ pending');
          const kindLabel = addr.kind === 'solidnumber_subdomain'
            ? chalk.dim('[solidnumber fallback]')
            : addr.kind === 'custom_subdomain'
              ? chalk.dim('[custom subdomain]')
              : chalk.dim('[custom domain]');
          console.log(`    ${chalk.dim('└')} ${addr.value} ${status} ${kindLabel}`);
        }
        if (hiddenFallbacks > 0) {
          console.log(chalk.dim(`    └ ${hiddenFallbacks} solidnumber.com fallback${hiddenFallbacks === 1 ? '' : 's'} hidden — use --show-fallback to display`));
        }
      }
      console.log('');
      console.log(chalk.dim('  ★ = canonical. Non-canonical addresses 301-redirect to canonical.'));
      console.log('');
    } catch (e) { spinner.fail(chalk.red('Failed')); console.error(handleApiError(e).message); process.exit(1); }
  });

domainsCommand.command('add <domain>').description('Attach a custom domain to a site (defaults to primary) and print the DNS records the backend requires')
  .option('--site <slug>', 'Site slug to attach domain to (defaults to primary)')
  .option('--type <type>', 'Domain type: website, landing, survey', 'website')
  .option('--json', 'JSON output (the backend response, including dns_instructions, verbatim)')
  .action(async (domain, options) => {
    if (!config.isLoggedIn()) { console.error(chalk.red('Not logged in.')); process.exit(1); }
    const ora = (await import('../lib/spinner')).default;
    const json = isJsonOutput(options);
    const spinner = ora({ text: `Resolving target site...`, isSilent: json }).start();
    try {
      // Resolve site_id from --site slug (or leave undefined → backend defaults to primary)
      let siteId: number | undefined;
      if (options.site) {
        const siteRes = await apiClient.get(`/api/v1/sites/by-slug/${encodeURIComponent(options.site)}`);
        siteId = (siteRes.data as any)?.site?.id;
        if (!siteId) {
          spinner.fail(chalk.red(`Site "${options.site}" not found`));
          process.exit(1);
        }
      }
      spinner.text = `Attaching ${domain}...`;
      const res = await apiClient.post('/api/v1/domains/custom', {
        domain,
        type: options.type || 'website',
        ...(siteId ? { site_id: siteId } : {}),
      });
      spinner.stop();
      const d = res.data as Record<string, any>;

      if (json) {
        printJson(d);
        return;
      }

      // Records come from the backend (models/domain.py::dns_instructions_for):
      // apex → A @ + TXT _solid-verify; subdomain → CNAME + TXT. Never guess.
      const dnsLines = hasDnsInstructions(d.dns_instructions)
        ? renderDnsInstructions(d.dns_instructions)
        : [chalk.yellow('The backend returned no DNS instructions for this domain.'),
           chalk.yellow(`Run \`solid domains dns ${d.id ?? '<id>'}\` or check CMS Settings → Domains.`)];
      console.log('');
      console.log(ui.successBox('Domain Attached', [
        `${chalk.dim('Domain:')} ${d.domain || domain}`,
        `${chalk.dim('ID:')}     ${d.id ?? '(unknown)'}`,
        `${chalk.dim('Site:')}   ${options.site || 'primary (default)'}`,
        '',
        ...dnsLines,
        '',
        chalk.dim('Then verify: solid domains verify ' + (d.id ?? '<id>')),
        chalk.dim('Canonical flips to this domain automatically on verify.'),
      ]));
      console.log('');
    } catch (e) { spinner.fail(chalk.red('Failed')); console.error(handleApiError(e).message); process.exit(1); }
  });

domainsCommand.command('dns <id>').description('Show the DNS records an unverified custom domain still needs (from the backend)')
  .option('--json', 'JSON output')
  .action(async (id, options) => {
    if (!config.isLoggedIn()) { console.error(chalk.red('Not logged in.')); process.exit(1); }
    const domainId = parseInt(id, 10);
    if (isNaN(domainId)) { console.error(chalk.red('Invalid domain ID.')); process.exit(1); }
    try {
      const res = await apiClient.get('/api/v1/domains/custom');
      const rows = (Array.isArray(res.data) ? res.data : []) as Record<string, any>[];
      const row = rows.find((r) => r.id === domainId);
      if (!row) { console.error(chalk.red(`Domain #${domainId} not found.`)); process.exit(1); }
      if (isJsonOutput(options)) {
        printJson({ id: row.id, domain: row.domain, is_verified: row.is_verified, dns_instructions: row.dns_instructions ?? null });
        return;
      }
      console.log('');
      if (row.is_verified) {
        console.log(chalk.green(`  ✓ ${row.domain} is verified — no DNS records pending.`));
      } else if (hasDnsInstructions(row.dns_instructions)) {
        console.log(chalk.bold(`  ${row.domain}`));
        for (const l of renderDnsInstructions(row.dns_instructions)) console.log(`  ${l}`);
      } else {
        console.log(chalk.yellow(`  The backend returned no DNS instructions for ${row.domain}.`));
      }
      console.log('');
    } catch (e) { console.error(handleApiError(e).message); process.exit(1); }
  });

domainsCommand.command('set-canonical <site> <address>')
  .description('Force canonical to a specific address (e.g. solid domains set-canonical main-site example.com)')
  .action(async (siteSlug, address) => {
    if (!config.isLoggedIn()) { console.error(chalk.red('Not logged in.')); process.exit(1); }
    const ora = (await import('../lib/spinner')).default;
    const spinner = ora(`Looking up site ${siteSlug}...`).start();
    try {
      const siteRes = await apiClient.get(`/api/v1/sites/by-slug/${encodeURIComponent(siteSlug)}`);
      const site = (siteRes.data as any)?.site;
      if (!site) {
        spinner.fail(chalk.red(`Site "${siteSlug}" not found`));
        process.exit(1);
      }
      const match = (site.addresses || []).find(
        (a: any) => a.value === address || a.url === address,
      );
      if (!match) {
        spinner.fail(chalk.red(`Address "${address}" not found on site ${siteSlug}`));
        console.log(chalk.dim('Available addresses:'));
        for (const a of site.addresses || []) {
          console.log(`  ${chalk.bold(a.value)} ${chalk.dim(`[${a.kind}]`)}`);
        }
        process.exit(1);
      }
      spinner.text = `Setting canonical to ${address}...`;
      // set_canonical endpoint: POST /api/v1/sites/{id}/canonical
      // (small new route — keep the logic on backend so we don't duplicate
      // validation here)
      await apiClient.post(`/api/v1/sites/${site.id}/canonical`, {
        table: match.table,
        row_id: match.row_id,
      });
      spinner.succeed(chalk.green(`Canonical for ${siteSlug} is now ${address}`));
    } catch (e) { spinner.fail(chalk.red('Failed')); console.error(handleApiError(e).message); process.exit(1); }
  });

domainsCommand.command('remove <id>').description('Remove a custom domain by ID')
  .action(async (id) => {
    if (!config.isLoggedIn()) { console.error(chalk.red('Not logged in.')); process.exit(1); }
    const ora = (await import('../lib/spinner')).default;
    const domainId = parseInt(id, 10);
    if (isNaN(domainId)) { console.error(chalk.red('Invalid domain ID. Use `solid domains list` to find IDs.')); process.exit(1); }
    const spinner = ora(`Removing domain #${domainId}...`).start();
    try {
      await apiClient.delete(`/api/v1/domains/custom/${domainId}`);
      spinner.succeed(chalk.green(`Domain #${domainId} removed`));
    } catch (e) { spinner.fail(chalk.red('Failed')); console.error(handleApiError(e).message); process.exit(1); }
  });

domainsCommand.command('verify <id>').description('Verify DNS for a custom domain (prints every check the backend ran)')
  .option('--json', 'JSON output (the backend verify response verbatim)')
  .action(async (id, options) => {
    if (!config.isLoggedIn()) { console.error(chalk.red('Not logged in.')); process.exit(1); }
    const ora = (await import('../lib/spinner')).default;
    const domainId = parseInt(id, 10);
    if (isNaN(domainId)) { console.error(chalk.red('Invalid domain ID.')); process.exit(1); }
    const json = isJsonOutput(options);
    const spinner = ora({ text: `Verifying domain #${domainId}...`, isSilent: json }).start();
    try {
      const res = await apiClient.post(`/api/v1/domains/custom/${domainId}/verify`);
      spinner.stop();
      const d = res.data as Record<string, any>;
      if (json) {
        printJson(d);
        if (!d.verified) process.exitCode = 1;
        return;
      }
      if (d.verified) {
        console.log(chalk.green(`  ✓ ${d.message || 'Domain verified and active'}`));
        if (d.ssl_status) console.log(chalk.dim(`    SSL: ${d.ssl_status}`));
        return;
      }
      console.log(chalk.yellow(`  ○ ${d.message || 'DNS verification failed.'}`));
      const detailLines = renderVerifyDetails(d.details);
      if (detailLines.length > 0) {
        console.log('');
        console.log(chalk.bold('  What the backend checked:'));
        for (const l of detailLines) console.log(`    ${l}`);
      }
      // Re-show the records this domain needs, from the backend — best-effort.
      try {
        const list = await apiClient.get('/api/v1/domains/custom');
        const row = (Array.isArray(list.data) ? list.data : []).find((r: any) => r.id === domainId);
        if (row && hasDnsInstructions(row.dns_instructions)) {
          console.log('');
          for (const l of renderDnsInstructions(row.dns_instructions)) console.log(`  ${l}`);
        }
      } catch { /* records are a convenience; the verify result above stands */ }
      console.log('');
      process.exitCode = 1;
    } catch (e) { spinner.fail(chalk.red('Failed')); console.error(handleApiError(e).message); process.exit(1); }
  });

import { appendExamples as __appendExamplesDomains } from '../lib/command-kit';
__appendExamplesDomains(domainsCommand, [
  { cmd: 'solid domains list', why: 'All attached domains + status' },
  { cmd: 'solid domains add acme.com', why: 'Attach a custom domain' },
  { cmd: 'solid domains dns <id>', why: 'DNS records the domain still needs (from the backend)' },
  { cmd: 'solid domains verify <id>', why: 'Re-check DNS; prints every check that failed' },
  { cmd: 'solid domains remove <id>', why: 'Detach' },
]);
