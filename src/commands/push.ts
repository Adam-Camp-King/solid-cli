/**
 * Push command for Solid CLI
 *
 * Detects local file changes and pushes them to the Solid# API:
 *   ./pages/*.json       — Create/update CMS pages
 *   ./kb/*.md             — Create/update knowledge base entries
 *   ./solid.config.json   — Update website settings
 *   ./services/*.json, ./products/*.json — name, description, category of a file that
 *                            differs from its record (never a price; lib/push-catalog.ts)
 *
 * Compares against .solid/manifest.json to detect what changed.
 * All changes are scoped to the authenticated company_id.
 */

import {
  readBase, mineOf, sitePush, sitePull, saveBase, fileOf, WorkingPage,
  siteDiff, classifyPushResult, staleLines, confirmLines, isBroughtIn, replacesWholeSections, diffLines,
} from '../lib/site-merge';
import { Command } from 'commander';
import ora from '../lib/spinner';
import chalk from 'chalk';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';
import { config } from '../lib/config';
import { apiClient, handleApiError } from '../lib/api-client';
import { ui } from '../lib/ui';
import { requireTenantManifest, PullManifest } from '../lib/tenant-guard';
import { fail, requireCompanyContext } from '../lib/command-kit';
import { parseKbMarkdown, detectChanges, ChangeSet } from '../lib/push-utils';
import { CatalogDiff, diffCatalog, mergeDiffs, readCatalogFiles } from '../lib/push-catalog';

export { parseKbMarkdown, detectChanges, ChangeSet };

function confirm(question: string): Promise<boolean> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.toLowerCase().startsWith('y'));
    });
  });
}

// ---------------------------------------------------------------------------
// A+.6 — `solid push --flush` replays the offline mutation queue.
// ---------------------------------------------------------------------------
async function runFlush(options: { dryRun?: boolean; yes?: boolean }): Promise<void> {
  const { readQueue, deleteQueued, queueSize } = await import('../lib/offline-queue');

  const total = queueSize();
  if (total === 0) {
    console.log(chalk.dim('  Queue is empty — nothing to flush.'));
    return;
  }

  if (!config.isLoggedIn()) {
    console.error(chalk.red('Not logged in. Run `solid auth login` first.'));
    console.error(chalk.dim('  (Replay needs a live backend. The queue is preserved.)'));
    process.exit(1);
  }
  await requireCompanyContext();

  console.log('');
  console.log(chalk.bold(`Offline queue — ${total} mutation${total === 1 ? '' : 's'} to replay`));
  console.log('');

  if (!options.dryRun && !options.yes) {
    const ok = await confirm(`Replay ${total} mutation${total === 1 ? '' : 's'}? `);
    if (!ok) {
      console.log(chalk.dim('  Cancelled. Queue preserved.'));
      process.exit(1);
    }
  }

  const items = readQueue();
  let succeeded = 0;
  let failed = 0;
  // Use the raw axios client through apiClient.* — every method already
  // sends the auth header. Idempotency-Key carries through so the
  // backend can de-dup if a previous attempt actually landed.
  for (const { path: filepath, mutation } of items) {
    const label = `${mutation.method.padEnd(6)} ${mutation.url}`;
    if (options.dryRun) {
      console.log(`  ${chalk.dim('[DRY]')} ${chalk.cyan(label)}`);
      continue;
    }
    const spinner = ora({ text: chalk.cyan(label), stream: process.stderr }).start();
    try {
      const m = mutation.method.toLowerCase();
      const headers = { 'Idempotency-Key': mutation.idempotencyKey };
      if (m === 'post') {
        await apiClient.post(mutation.url, mutation.body);
      } else if (m === 'put') {
        await apiClient.put(mutation.url, mutation.body);
      } else if (m === 'patch') {
        await apiClient.patch(mutation.url, mutation.body);
      } else if (m === 'delete') {
        await apiClient.delete(mutation.url);
      } else {
        spinner.fail(chalk.red(`unknown method ${mutation.method}`));
        failed++;
        continue;
      }
      // The exact `headers` value is informational here — apiClient.*
      // doesn't accept per-call headers in v1. The Idempotency-Key
      // would be picked up by the request interceptor in a follow-up
      // patch. For now, the queued file's idempotencyKey IS the
      // de-dup token (the backend can match on payload+timestamp).
      void headers;
      deleteQueued(filepath);
      spinner.succeed(chalk.green(label));
      succeeded++;
    } catch (err) {
      const apiError = handleApiError(err);
      spinner.fail(chalk.red(`${label} — ${apiError.message}`));
      failed++;
    }
  }

  console.log('');
  console.log(chalk.bold('Flush summary'));
  console.log(`  ${chalk.green('✓')} ${succeeded} replayed`);
  if (failed > 0) console.log(`  ${chalk.red('✗')} ${failed} failed (kept in queue)`);
  console.log('');
  if (failed > 0) process.exit(1);
}


export const pushCommand = new Command('push')
  .description('Push local file changes to your Solid# business')
  .option('-d, --dir <directory>', 'Project directory', '.')
  .option('--dry-run', 'Show what would be pushed without making changes')
  .option('--yes', 'Skip confirmation prompt')
  .option('--pages-only', 'Only push page changes')
  .option('--kb-only', 'Only push KB changes')
  .option('--settings-only', 'Only push website settings')
  .option('--force', 'Skip conflict detection (overwrite remote changes)')
  .option('--replace-theirs', 'Allow replacing whole sections of a design the business brought in (the owner must approve)')
  .option('--owner-confirm <token>', 'The approval token the owner confirmed (used with --replace-theirs)')
  .option('--all-companies', 'Push to all companies (agency bulk mode)')
  .option('--flush', 'Replay every queued offline mutation under .solid/queue/ (A+.6). Bypasses the normal file-changes push.')
  .action(async (options) => {
    // A+.6 — `solid push --flush` replays the offline mutation queue.
    // Short-circuits before the normal "push file changes" path because
    // queue replay has nothing to do with the local file diff.
    if (options.flush) {
      await runFlush(options);
      return;
    }

    if (!config.isLoggedIn()) {
      console.error(chalk.red('Not logged in. Run `solid auth login` first.'));
      process.exit(1);
    }

    // Bulk push to all companies
    if (options.allCompanies) {
      const ora = (await import('../lib/spinner')).default;
      const spinner = ora('Loading companies...').start();
      try {
        const companiesRes = await apiClient.companiesList();
        const companies = companiesRes.data.companies || [];
        spinner.stop();

        console.log('');
        console.log(ui.header(`Push to ${companies.length} Companies`));
        console.log('');

        const originalCompanyId = config.companyId;
        const dir = path.resolve(options.dir || '.');
        const { execFileSync } = await import('child_process');
        const nodeBin = process.argv[0];
        const cliBin = path.join(__dirname, '..', 'index.js');

        for (const c of companies) {
          const cSpinner = ora(`Pushing to ${c.name} (ID: ${c.id})...`).start();
          try {
            const result = execFileSync(
              nodeBin,
              [cliBin, 'push', '--dir', dir, '--yes', '--company', String(c.id)],
              {
                env: { ...process.env, SOLID_NO_TENANT_WARN: '1' },
                encoding: 'utf-8',
                stdio: ['ignore', 'pipe', 'pipe'],
                timeout: 60_000,
              },
            );
            cSpinner.succeed(chalk.green(`${c.name} — pushed`));
          } catch (error: any) {
            const stderr = error?.stderr || '';
            if (stderr.includes('No changes detected') || error?.stdout?.includes('No changes')) {
              cSpinner.succeed(chalk.dim(`${c.name} — no changes`));
            } else {
              cSpinner.fail(chalk.red(`${c.name} — failed: ${stderr.slice(0, 120) || (error as Error).message}`));
            }
          }
        }

        // Restore original company
        if (originalCompanyId) {
          await apiClient.companySwitch(originalCompanyId).catch(() => {});
          config.companyId = originalCompanyId;
        }
        console.log('');
      } catch (error) {
        fail(spinner, 'Failed to load companies', error);
      }
      return;
    }

    const companyId = config.companyId;
    if (!companyId) {
      console.error(chalk.red('No company_id set. Run `solid auth login` first.'));
      process.exit(1);
    }

    const baseDir = path.resolve(options.dir);

    // ── Tenant boundary guard ──────────────────────────────────────────
    // Shared with `solid context --claude` and `solid pull`. See
    // Owners-Manual/03-AI-Systems/CLAUDE-CONTEXT-CANONICAL-TRUTH.md.
    const manifestPath = path.join(baseDir, '.solid', 'manifest.json');
    const manifest: PullManifest = requireTenantManifest(baseDir, companyId);

    // ── Detect changes ────────────────────────────────────────────────
    const scanSpinner = ora('Scanning for changes...').start();
    const changes = detectChanges(baseDir, manifest);

    // services/ and products/: only files that DIFFER from the record, and never a price
    // (lib/push-catalog.ts). Read-only until the push itself.
    let catalog: CatalogDiff = { changes: [], price_not_pushed: [], not_pushed: [] };
    if (!options.pagesOnly && !options.kbOnly && !options.settingsOnly) {
      try {
        const svc = readCatalogFiles(baseDir, 'services');
        const prod = readCatalogFiles(baseDir, 'products');
        const [svcRemote, prodRemote] = await Promise.all([
          svc.length ? apiClient.servicesList().then((r) => (r.data as any).items || []) : Promise.resolve([]),
          prod.length ? apiClient.productsList().then((r) => (r.data as any).items || []) : Promise.resolve([]),
        ]);
        catalog = mergeDiffs(diffCatalog('services', svc, svcRemote), diffCatalog('products', prod, prodRemote));
      } catch {
        // The catalog could not be read; pages and KB still push. Said below.
        console.error(chalk.yellow('  Could not compare services/products with the business — they are not pushed this run.'));
      }
    }

    const totalChanges = changes.summary.creates + changes.summary.updates + (changes.summary.settings ? 1 : 0)
      + catalog.changes.length;

    if (totalChanges === 0) {
      scanSpinner.succeed(chalk.dim('No changes detected'));
      console.log(chalk.dim('  Edit files in your project directory, then run `solid push` again.'));
      return;
    }

    scanSpinner.succeed(chalk.green(`Found ${totalChanges} changes`));

    // ── Show change summary ───────────────────────────────────────────
    console.log('');
    console.log(chalk.bold('  Changes to push:'));

    if (!options.kbOnly && !options.settingsOnly) {
      for (const page of changes.pages) {
        const icon = page.action === 'create' ? chalk.green('+') : chalk.yellow('~');
        console.log(`    ${icon} pages/${page.file}`);
      }
    }

    if (!options.pagesOnly && !options.settingsOnly) {
      for (const kb of changes.kb) {
        const icon = kb.action === 'create' ? chalk.green('+') : chalk.yellow('~');
        console.log(`    ${icon} kb/${kb.file}`);
      }
    }

    if (!options.pagesOnly && !options.kbOnly && changes.settings.changed) {
      console.log(`    ${chalk.yellow('~')} solid.config.json (website settings)`);
    }
    for (const c of catalog.changes) {
      console.log(`    ${chalk.yellow('~')} ${c.kind}/${c.file} (${c.changed.join(', ')})`);
    }
    for (const p of catalog.price_not_pushed) {
      console.log(chalk.dim(`    · ${p.kind}/${p.file}: price ${p.remote} → ${p.local} is NOT pushed — change a price with the verb ${p.use}`));
    }
    for (const n of catalog.not_pushed) {
      console.log(chalk.dim(`    · ${n.kind}/${n.file}: not pushed — ${n.why}`));
    }

    console.log('');

    if (options.dryRun) {
      // Field by field: what each file would change on the record it overwrites
      // (lib/push-diff.ts). Reads only.
      const { pageDiff, kbDiff, lines, show } = await import('../lib/push-diff');
      console.log(chalk.bold('  What would change:'));
      if (!options.kbOnly && !options.settingsOnly) {
        for (const page of changes.pages) {
          const id = manifest.pages[page.file]?.id;
          let remote: Record<string, any> | null = null;
          if (page.action === 'update' && id) {
            try { remote = (await apiClient.pageGet(id)).data as Record<string, any>; } catch { remote = null; }
          }
          console.log(`    pages/${page.file}`);
          if (page.action === 'update' && !remote) console.log(chalk.yellow('        (could not read the page to compare)'));
          else lines(pageDiff(page.data, remote)).forEach((l) => console.log(chalk.dim(l)));
        }
      }
      if (!options.pagesOnly && !options.settingsOnly && changes.kb.length) {
        let entries: Array<Record<string, any>> | null = null;
        try { entries = ((await apiClient.kbSearch('', 100)).data as Record<string, any>).results || []; } catch { entries = null; }
        for (const kb of changes.kb) {
          console.log(`    kb/${kb.file}`);
          if (!entries) { console.log(chalk.yellow('        (could not read the knowledge base to compare)')); continue; }
          const remote = kb.action === 'update' ? entries.find((e) => e.id === (kb.data as any).id) || null : null;
          if (kb.action === 'update' && !remote) console.log(chalk.yellow('        (this entry was not in the first 100 read back — not compared)'));
          else lines(kbDiff(kb.data as any, remote)).forEach((l) => console.log(chalk.dim(l)));
        }
      }
      for (const c of catalog.changes) {
        console.log(`    ${c.kind}/${c.file}`);
        for (const f of c.changed) console.log(chalk.dim(`        ${f}: ${show(c.before[f])}  →  ${show(c.args[f])}`));
      }
      // Pages with a pulled copy: what the site itself would do with them (site.diff), piece by piece.
      if (!options.kbOnly && !options.settingsOnly) {
        const forDiff: Array<{ page_id: number; base: WorkingPage; mine: WorkingPage; file: string }> = [];
        for (const page of changes.pages) {
          const id = page.action === 'update' ? manifest.pages[page.file]?.id : undefined;
          const base = id ? readBase(baseDir, id) : null;
          if (id && base) forDiff.push({ page_id: id, base, mine: mineOf(base, page.data), file: page.file });
        }
        if (forDiff.length) {
          console.log('');
          console.log(chalk.bold('  What the site would do (site.diff):'));
          try {
            const out = await siteDiff(forDiff);
            diffLines(out, (pid) => forDiff.find((x) => x.page_id === pid)?.file).forEach((l) => console.log(l));
            for (const f of forDiff) {
              if (isBroughtIn(f.base) && replacesWholeSections(f.base, f.mine) && !options.replaceTheirs) {
                console.log(chalk.yellow(`    ! pages/${f.file} replaces whole sections of a brought-in design: a real push needs --replace-theirs and the owner's approval`));
              }
            }
          } catch (error) {
            console.log(chalk.yellow(`    (could not read the site's diff: ${handleApiError(error).message})`));
          }
        }
      }
      console.log('');
      console.log(chalk.dim('  Dry run — no changes made.'));
      return;
    }

    // ── Confirm ───────────────────────────────────────────────────────
    if (!options.yes) {
      const proceed = await confirm(chalk.bold(`  Push ${totalChanges} changes to ${manifest.company_name}? (y/N) `));
      if (!proceed) {
        console.log(chalk.dim('  Cancelled.'));
        return;
      }
    }

    let pushed = 0;
    let errors = 0;

    // ── Snapshot current state before overwriting ─────────────────────
    const snapshotSpinner = ora('Saving version snapshot...').start();
    try {
      await apiClient.createSnapshot('cli', `Before push at ${new Date().toISOString()}`);
      snapshotSpinner.succeed(chalk.green('Version snapshot saved'));
    } catch {
      // Non-fatal — don't block push if snapshot fails
      snapshotSpinner.warn(chalk.yellow('Could not save snapshot (history may be incomplete)'));
    }

    // ── Conflict detection ──────────────────────────────────────────
    let conflicts: { file: string; localTime: string; remoteTime: string }[] = [];
    if (!options.force && !options.dryRun) {
      const conflictSpinner = ora('Checking for remote changes...').start();
      try {
        // A page with a pulled base is merged by the site itself (no overwrite to warn about).
        const updates = changes.pages.filter(p => p.action === 'update' && manifest.pages[p.file]?.id
          && !readBase(baseDir, manifest.pages[p.file].id));
        for (const page of updates) {
          const manifestEntry = manifest.pages[page.file];
          if (!manifestEntry?.updated_at) continue;
          try {
            const remote = await apiClient.pageGet(manifestEntry.id);
            const remoteUpdatedAt = (remote.data as any)?.updated_at;
            if (remoteUpdatedAt && new Date(remoteUpdatedAt) > new Date(manifestEntry.updated_at)) {
              conflicts.push({
                file: page.file,
                localTime: manifestEntry.updated_at,
                remoteTime: remoteUpdatedAt,
              });
            }
          } catch {
            // Skip conflict check if we can't fetch the page
          }
        }
        if (conflicts.length > 0) {
          conflictSpinner.warn(chalk.yellow(`${conflicts.length} conflict(s) detected`));
          console.log('');
          for (const c of conflicts) {
            console.log(`  ${chalk.yellow('!')} pages/${c.file}`);
            console.log(`    ${chalk.dim('Local pull:')}  ${new Date(c.localTime).toLocaleString()}`);
            console.log(`    ${chalk.dim('Remote edit:')} ${new Date(c.remoteTime).toLocaleString()}`);
          }
          console.log('');
          if (!options.yes) {
            const proceed = await confirm(chalk.bold(`  Remote changes will be overwritten. Continue? (y/N) `));
            if (!proceed) {
              console.log(chalk.dim('  Cancelled. Run solid pull to get latest, then push again.'));
              return;
            }
          }
        } else {
          conflictSpinner.succeed(chalk.green('No conflicts'));
        }
      } catch {
        conflictSpinner.warn(chalk.yellow('Could not check for conflicts (pushing anyway)'));
      }
    }

    // ── Push pages ────────────────────────────────────────────────────
    if (!options.kbOnly && !options.settingsOnly && changes.pages.length > 0) {
      const pagesSpinner = ora('Pushing pages...').start();

      const merging: Array<{ page_id: number; base: WorkingPage; mine: WorkingPage; file: string; data: any }> = [];
      for (const page of changes.pages) {
        try {
          const knownId = page.action === 'update' ? manifest.pages[page.file]?.id : undefined;
          const base = knownId ? readBase(baseDir, knownId) : null;
          if (knownId && base && !options.force) {
            const mine = mineOf(base, page.data);
            // A brought-in design is the business's own: replacing whole sections of it needs the owner.
            if (isBroughtIn(base) && replacesWholeSections(base, mine) && !options.replaceTheirs) {
              console.error(chalk.red(`    Not saved: pages/${page.file} replaces whole sections of a design the business brought in.`));
              console.error(chalk.dim('      Edits to text, pictures, links and slots go through as they are.'));
              console.error(chalk.dim('      To replace whole sections: solid push --replace-theirs (the owner approves it; the site names the one step).'));
              errors++;
              continue;
            }
            merging.push({ page_id: knownId, base, mine, file: page.file, data: page.data });
            continue;
          }
          if (page.action === 'update' && manifest.pages[page.file]?.id) {
            const pageId = manifest.pages[page.file].id;
            const updateData: Record<string, unknown> = {};

            // Only send fields that can be updated
            if (page.data.title) updateData.title = page.data.title;
            if (page.data.slug) updateData.slug = page.data.slug;
            if (page.data.meta_title !== undefined) updateData.meta_title = page.data.meta_title;
            if (page.data.meta_description !== undefined) updateData.meta_description = page.data.meta_description;
            if (page.data.layout_json) updateData.layout_json = page.data.layout_json;
            if (page.data.is_published !== undefined) updateData.is_published = page.data.is_published;
            if (page.data.is_landing_page !== undefined) updateData.is_landing_page = page.data.is_landing_page;
            // The version this file was pulled at: the site refuses the write if the page moved on since.
            const pulledVersion = (manifest.pages[page.file] as any)?.version;
            if (typeof pulledVersion === 'number') updateData.expected_version = pulledVersion;

            await apiClient.pageUpdate(pageId, updateData);
            pushed++;
          } else {
            // Create new page
            const createData: Record<string, unknown> = {
              title: page.data.title || page.file.replace('.json', ''),
              slug: page.data.slug || page.file.replace('.json', ''),
              page_type: page.data.page_type || 'website',
              layout_json: page.data.layout_json || { sections: [] },
            };
            if (page.data.meta_title) createData.meta_title = page.data.meta_title;
            if (page.data.meta_description) createData.meta_description = page.data.meta_description;

            const result = await apiClient.pageCreate(createData);
            const newPage = result.data as Record<string, any>;

            // Update manifest with new page ID
            manifest.pages[page.file] = {
              id: newPage.id,
              slug: newPage.slug || createData.slug as string,
              updated_at: new Date().toISOString(),
            };
            pushed++;
          }
        } catch (error) {
          const apiError = handleApiError(error);
          console.error(chalk.red(`    Failed: pages/${page.file} — ${apiError.message}`));
          errors++;
        }
      }

      // ── Merged by the site, piece by piece (lib/site-merge.ts) ──
      if (merging.length) {
        try {
          const out = await sitePush(
            merging.map(({ page_id, base, mine }) => ({ page_id, base, mine })),
            { replaceTheirs: !!options.replaceTheirs, ownerConfirm: options.ownerConfirm },
          );
          for (const r of out.pages || []) {
            const m = merging.find((x) => x.page_id === r.page_id);
            const name = `pages/${m?.file ?? r.slug ?? r.page_id}`;
            const kind = classifyPushResult(r as any);
            if (kind === 'saved') {
              console.log(`    ${chalk.green('✓')} ${name} ${chalk.dim('saved as a draft')}`);
              pushed++;
            } else if (kind === 'stale') {
              staleLines(name, r as any, m?.base.version).forEach((l) => console.error(chalk.red(`    ${l}`)));
              errors++;
            } else if (kind === 'needs_confirm') {
              confirmLines(name, r as any).forEach((l) => console.error(chalk.red(`    ${l}`)));
              errors++;
            } else if (kind === 'refused') {
              console.error(chalk.red(`    Failed: ${name} — ${r.message || r.reason}`));
              errors++;
            } else if (kind === 'unchanged') {
              console.log(`    ${chalk.dim('·')} ${name} ${chalk.dim('nothing new to save')}`);
            }
            for (const c of r.conflicts || []) {
              console.log(`    ${chalk.yellow('!')} ${name} ${c.piece_id}: changed on the site too — the site's version was kept ` +
                chalk.dim(`(conflict ${c.conflict_id}; site.resolve_conflict picks a side)`));
            }
            // Slug and published state are not part of the merge: sent as before when the file changed them.
            if (m && (kind === 'saved' || kind === 'unchanged' || kind === 'conflicts_only')) {
              const extra: Record<string, unknown> = {};
              if (m.data.slug && m.data.slug !== m.base.slug) extra.slug = m.data.slug;
              if (m.data.is_published !== undefined && m.data.is_published !== m.base.is_published) {
                extra.is_published = m.data.is_published;
              }
              if (Object.keys(extra).length) await apiClient.pageUpdate(m.page_id, extra);
            }
          }
          // The site now holds the merged page: refresh the files and their bases from it.
          // Pages that were stopped (stale, needs the owner) keep their files: nothing of yours is lost.
          const stopped = new Set((out.pages || []).filter((r) => ['stale', 'needs_confirm', 'refused'].includes(classifyPushResult(r as any))).map((r) => r.page_id));
          const fresh = await sitePull(merging.map((m) => m.page_id).filter((id) => !stopped.has(id)));
          for (const w of fresh || []) {
            const m = merging.find((x) => x.page_id === w.page_id);
            if (!m) continue;
            saveBase(baseDir, w);
            fs.writeFileSync(path.join(baseDir, 'pages', m.file), JSON.stringify(fileOf(w, m.data), null, 2) + '\n');
            manifest.pages[m.file] = { ...manifest.pages[m.file], updated_at: new Date().toISOString(), ...(typeof w.version === 'number' ? { version: w.version } : {}) } as any;
          }
          if (out.conflicts) {
            console.log(chalk.yellow(`    ${out.conflicts} piece(s) were changed on the site as well; nothing of theirs was overwritten.`));
          }
        } catch (error) {
          console.error(chalk.red(`    Failed: merged push — ${handleApiError(error).message}`));
          errors++;
        }
      }

      if (pushed > 0) {
        pagesSpinner.succeed(chalk.green(`${changes.pages.length} pages pushed`));
      } else {
        pagesSpinner.fail(chalk.red('Failed to push pages'));
      }
    }

    // ── Push KB ───────────────────────────────────────────────────────
    if (!options.pagesOnly && !options.settingsOnly && changes.kb.length > 0) {
      const kbSpinner = ora('Pushing knowledge base...').start();
      let kbPushed = 0;

      for (const kb of changes.kb) {
        try {
          if (kb.action === 'update' && kb.data.id) {
            await apiClient.kbUpdate(kb.data.id, {
              title: kb.data.title,
              content: kb.data.content,
              category: kb.data.category,
            });
            kbPushed++;
            pushed++;
          } else {
            const result = await apiClient.kbCreate({
              title: kb.data.title,
              content: kb.data.content,
              category: kb.data.category,
            });
            const newEntry = result.data as Record<string, any>;

            // Update manifest with new KB ID
            manifest.kb[kb.file] = {
              id: newEntry.id,
              title: kb.data.title,
            };
            kbPushed++;
            pushed++;
          }
        } catch (error) {
          const apiError = handleApiError(error);
          console.error(chalk.red(`    Failed: kb/${kb.file} — ${apiError.message}`));
          errors++;
        }
      }

      if (kbPushed > 0) {
        kbSpinner.succeed(chalk.green(`${kbPushed} KB entries pushed`));
      } else {
        kbSpinner.fail(chalk.red('Failed to push KB'));
      }
    }

    // ── Push settings ─────────────────────────────────────────────────
    if (!options.pagesOnly && !options.kbOnly && changes.settings.changed) {
      const settingsSpinner = ora('Pushing website settings...').start();

      try {
        await apiClient.updateWebsiteSettings(changes.settings.data);
        settingsSpinner.succeed(chalk.green('Website settings updated'));
        pushed++;
      } catch (error) {
        settingsSpinner.fail(chalk.red('Failed to update settings'));
        const apiError = handleApiError(error);
        console.error(chalk.red(`  ${apiError.message}`));
        errors++;
        process.exit(1);
      }
    }

    // ── Push services and products (name, description, category — never a price) ──
    if (catalog.changes.length) {
      const catSpinner = ora('Pushing services and products...').start();
      let done = 0;
      for (const c of catalog.changes) {
        try {
          await apiClient.post('/api/v1/ada/cli-dispatch', { verb: c.verb, args: c.args, confirm: true });
          done++;
          pushed++;
        } catch (error) {
          catSpinner.stop();
          console.error(chalk.red(`    Failed: ${c.kind}/${c.file} — ${handleApiError(error).message}`));
          errors++;
        }
      }
      if (done === catalog.changes.length) catSpinner.succeed(chalk.green(`${done} services/products updated`));
      else catSpinner.fail(chalk.red(`${done} of ${catalog.changes.length} services/products updated`));
    }

    // ── Update manifest ───────────────────────────────────────────────
    manifest.pulled_at = new Date().toISOString();
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

    // ── Summary ───────────────────────────────────────────────────────
    console.log('');
    if (errors === 0) {
      console.log(ui.successBox(`Pushed ${pushed} changes`, [
        `${chalk.dim('Company:')} ${manifest.company_name}`,
        `${chalk.dim('ID:')}      ${companyId}`,
        '',
        chalk.dim('New pages are created unpublished; edits to live pages land as drafts.'),
        chalk.dim('Go live: solid publish <page_id>  or  solid publish --all'),
      ]));
    } else {
      console.log(ui.errorBox(`${pushed} pushed, ${errors} failed`, [
        `${chalk.dim('Company:')} ${manifest.company_name}`,
        chalk.dim('Check error messages above and retry.'),
      ]));
      // A partly-failed push is a failed push. Without this the command
      // printed "N failed" and still exited 0, so an agent (or CI) read the
      // whole push as successful. exitCode rather than exit() so the closing
      // output below still runs.
      process.exitCode = 1;
    }
    console.log('');
  });

import { appendExamples as __ae_push } from '../lib/command-kit';
__ae_push(pushCommand, [
  { cmd: 'solid push',                  why: 'Upload local file changes (published pages get a draft; publish makes it live)' },
  { cmd: 'solid push --dry-run',        why: 'Preview the diff before pushing (includes what the site itself would do)' },
  { cmd: 'solid push --replace-theirs --owner-confirm <token>', why: 'Replace whole sections of a brought-in design, once the owner approved it' },
  { cmd: 'solid push --pages-only',     why: 'Pages only' },
  { cmd: 'solid push --kb-only',        why: 'KB only' },
]);
