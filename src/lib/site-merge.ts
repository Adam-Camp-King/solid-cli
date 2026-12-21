/**
 * Pages pulled and pushed through the site's own merge (site.pull / site.push, backend
 * services/site_two_way.py). Before 2026-12-05 `solid push` wrote a whole page over whatever
 * the site held, warned on a newer `updated_at` and overwrote it on "y": an edit made in the
 * app, by the AI or by another person was lost without trace.
 *
 * Now `solid pull` keeps the copy it pulled (the BASE) under .solid/base/pages/<id>.json and
 * `solid push` sends base + your file to site.push, which merges piece by piece with what the
 * site holds NOW. A piece only you changed is taken; a piece both sides changed keeps the
 * site's version and is listed as a conflict (`solid site conflicts`, site.resolve_conflict).
 * Saved pages are drafts until published.
 */
import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';
import { apiClient } from './api-client';

export const BASE_DIR = path.join('.solid', 'base', 'pages');

export interface WorkingPage {
  page_id: number;
  slug: string;
  is_published?: boolean;
  title?: string | null;
  description?: string | null;
  layout: { sections?: unknown[]; [k: string]: unknown };
  /** The page's version when it was pulled; sent back as expected_version on every write. */
  version?: number | null;
  /** The three code fields of the page (site.pull / site.export carry them). */
  custom_head?: string | null;
  custom_body_start?: string | null;
  custom_body_end?: string | null;
  /** Where the page came from and how its design is held (server-owned; never changed by a push). */
  origin?: string | null;
  design_mode?: string | null;
  last_changed_via?: string | null;
  last_changed_by?: string | null;
  [k: string]: unknown;
}

/** The code a page carries beside its layout. They must survive pull -> push untouched. */
export const CODE_FIELDS = ['custom_head', 'custom_body_start', 'custom_body_end'] as const;

/** Origins that mean the design was made outside the editor. */
const BROUGHT_IN_ORIGINS = new Set(['mcp', 'cli', 'nest', 'agency']);

/** True when the page's design is the business's own (brought in), so a push must not replace it wholesale. */
export function isBroughtIn(page: { origin?: unknown; design_mode?: unknown } | null | undefined): boolean {
  if (!page) return false;
  const mode = typeof page.design_mode === 'string' ? page.design_mode : '';
  if (mode.startsWith('brought_in')) return true;
  if (mode === 'made_here' || mode === 'converted') return false;
  return typeof page.origin === 'string' && BROUGHT_IN_ORIGINS.has(page.origin);
}

type Sec = Record<string, any>;
const sectionsOf = (p: { layout?: any } | null | undefined): Sec[] =>
  Array.isArray(p?.layout?.sections) ? (p!.layout.sections as unknown[]).filter((s): s is Sec => !!s && typeof s === 'object') : [];

/**
 * True when "mine" replaces whole sections that "base" had: a section removed, its type
 * changed, or the shared sections put in a different order. Edits to text, pictures,
 * links and slots are not this. PURE.
 */
export function replacesWholeSections(base: WorkingPage, mine: WorkingPage): boolean {
  const b = sectionsOf(base);
  const m = sectionsOf(mine);
  const mById = new Map(m.filter((s) => s.id).map((s) => [String(s.id), s]));
  for (const s of b) {
    if (!s.id) continue;
    const next = mById.get(String(s.id));
    if (!next) return true;
    if (next.type !== s.type) return true;
  }
  const baseOrder = b.filter((s) => s.id && mById.has(String(s.id))).map((s) => String(s.id));
  const mineOrder = m.filter((s) => s.id && baseOrder.includes(String(s.id))).map((s) => String(s.id));
  return baseOrder.join('|') !== mineOrder.join('|');
}

export interface PushedPage {
  page_id: number;
  slug?: string;
  result: string;
  taken?: string[];
  conflicts?: Array<{ conflict_id: number; piece_id: string; kind: string }>;
  reason?: string;
  message?: string;
}

export async function sitePull(pageIds?: number[]): Promise<WorkingPage[] | null> {
  try {
    const res = await apiClient.post('/api/v1/agent/site/pull', pageIds?.length ? { page_ids: pageIds } : {});
    const pages = (res.data as Record<string, any>)?.pages;
    return Array.isArray(pages) ? (pages as WorkingPage[]) : null;
  } catch {
    return null; // an older server without site.pull: the caller uses the per-page path
  }
}

export function saveBase(projectDir: string, page: WorkingPage): void {
  const dir = path.join(projectDir, BASE_DIR);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${page.page_id}.json`), JSON.stringify(page, null, 2) + '\n');
}

export function readBase(projectDir: string, pageId: number): WorkingPage | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(projectDir, BASE_DIR, `${pageId}.json`), 'utf8'));
  } catch {
    return null;
  }
}

/** The page file as a pulled-format copy: the base, with what the file says on top. */
export function mineOf(base: WorkingPage, file: Record<string, any>): WorkingPage {
  const mine: WorkingPage = {
    ...base,
    title: file.title ?? base.title,
    layout: file.layout_json && typeof file.layout_json === 'object' ? file.layout_json : base.layout,
  };
  // The code fields: what the file says (even an emptied field), else exactly what was pulled.
  for (const f of CODE_FIELDS) {
    if (file[f] !== undefined) mine[f] = file[f];
  }
  // origin and design_mode belong to the site: they ride along from the base, a file never changes them.
  mine.origin = base.origin;
  mine.design_mode = base.design_mode;
  return mine;
}

/** The file written for a pulled page (the format `solid push` reads). */
export function fileOf(page: WorkingPage, extra: Record<string, any> = {}): Record<string, any> {
  return {
    _id: page.page_id,
    title: page.title,
    slug: page.slug,
    page_type: extra.page_type || 'website',
    is_published: page.is_published,
    is_landing_page: extra.is_landing_page || false,
    meta_title: extra.meta_title,
    meta_description: extra.meta_description,
    layout_json: page.layout,
    // The code fields, as the site holds them (site.export's shape). Edit them here and push.
    custom_head: page.custom_head ?? null,
    custom_body_start: page.custom_body_start ?? null,
    custom_body_end: page.custom_body_end ?? null,
    // Read-only facts about the page: shown so the file says what it is. A push never changes them.
    origin: page.origin ?? null,
    design_mode: page.design_mode ?? null,
    version: page.version ?? null,
  };
}

export interface SitePushOptions {
  /** Replace whole sections of a brought-in design. Needs the owner's confirm token. */
  replaceTheirs?: boolean;
  /** The token the owner confirmed with (the site hands it out when it refuses a replacement). */
  ownerConfirm?: string;
}

/** One page of a push body: the base, mine, and the version the file was pulled at. */
export function pushEntry(p: { page_id: number; base: WorkingPage; mine: WorkingPage }, opts: SitePushOptions = {}): Record<string, unknown> {
  const e: Record<string, unknown> = { page_id: p.page_id, base: p.base, mine: p.mine };
  if (p.base.version !== undefined && p.base.version !== null) e.expected_version = p.base.version;
  if (opts.replaceTheirs) e.replace_theirs = true;
  return e;
}

function answerOf(error: any): Record<string, any> | null {
  const data = error?.response?.data;
  const body = data && typeof data === 'object' ? (data.detail && typeof data.detail === 'object' ? data.detail : data) : null;
  return body as Record<string, any> | null;
}

export async function sitePush(
  pages: Array<{ page_id: number; base: WorkingPage; mine: WorkingPage }>,
  opts: SitePushOptions = {},
): Promise<{ pages: PushedPage[]; saved: number; conflicts: number; unchanged: number; refused: number }> {
  const body: Record<string, unknown> = { pages: pages.map((p) => pushEntry(p, opts)), confirm: true };
  if (opts.replaceTheirs) {
    body.replace_theirs = true;
    if (opts.ownerConfirm) body.owner_token = opts.ownerConfirm; // site.push's argument is owner_token
  }
  try {
    const res = await apiClient.post('/api/v1/agent/site/push', body);
    return res.data as any;
  } catch (error: any) {
    // A stale version or a missing confirm comes back as a 409 that still names each page: report it, never hide it.
    const ans = answerOf(error);
    if (error?.response?.status === 409 && ans && Array.isArray(ans.pages)) return ans as any;
    throw error;
  }
}

/** site.diff: what a push of these pages would change on the site now. Writes nothing. */
export async function siteDiff(
  pages: Array<{ page_id: number; base: WorkingPage; mine: WorkingPage }>,
): Promise<Record<string, any>> {
  const res = await apiClient.post('/api/v1/agent/site/diff', { pages: pages.map((p) => pushEntry(p)) });
  return res.data as Record<string, any>;
}

const STALE = new Set(['stale', 'stale_version', 'newer_version', 'version_conflict', 'page_changed', 'changed_since']);
// owner_token_required / brought_in_page / needs_replace_theirs are what site.push and site.diff answer.
const NEEDS_CONFIRM = new Set(['owner_token_required', 'brought_in_page', 'needs_replace_theirs', 'owner_confirm_required', 'owner_confirm', 'confirm_required', 'replace_theirs_required',
  'needs_owner_confirm', 'owner_confirmation_required']);

export type PushKind = 'saved' | 'unchanged' | 'conflicts_only' | 'stale' | 'needs_confirm' | 'refused';

/** PURE. What one page of a push answer means. */
export function classifyPushResult(r: PushedPage & Record<string, any>): PushKind {
  if (r.result === 'saved') return 'saved';
  if (r.result === 'unchanged') return 'unchanged';
  if (STALE.has(String(r.result)) || STALE.has(String(r.reason))) return 'stale'; // site.push: conflicts_only + reason stale_version
  if (r.result === 'conflicts_only') return 'conflicts_only';
  if (NEEDS_CONFIRM.has(String(r.result)) || NEEDS_CONFIRM.has(String(r.reason))) return 'needs_confirm';
  return 'refused';
}

/** PURE. The plain lines for a push that was stopped because the site moved on. */
export function staleLines(name: string, r: Record<string, any>, pulledVersion?: number | null): string[] {
  const now = r.current_version ?? r.version ?? null;
  const was = r.expected_version ?? pulledVersion ?? null;
  const versions = now !== null && was !== null ? ` (you pulled version ${was}; the site is at version ${now})` : '';
  return [
    `Not saved: ${name} changed on the site after you pulled it${versions}.`,
    'Nothing on the site was overwritten.',
    'Run solid pull, make your edit again on the new copy, then solid push.',
  ];
}

/** PURE. The one-step instruction when a whole-section replacement needs the owner. */
export function confirmLines(name: string, r: Record<string, any>): string[] {
  const token = r.confirm_token || r.owner_confirm_token || null;
  const lines = [
    `Not saved: ${name} replaces whole sections of a design the business brought in. Only the owner can approve that.`,
  ];
  if (r.confirm_url || r.consent_url) lines.push(`The owner approves it here: ${r.confirm_url || r.consent_url}`);
  lines.push(token
    ? `Once approved, run: solid push --replace-theirs --owner-confirm ${token}`
    : 'Once the owner has approved it, run: solid push --replace-theirs --owner-confirm <token>');
  return lines;
}

/** PURE. The printable lines of a site.diff answer, tolerant of the shape it grows into. */
export function diffLines(out: Record<string, any> | null | undefined, nameOf: (pageId: number) => string | undefined = () => undefined): string[] {
  const lines: string[] = [];
  const pages = Array.isArray(out?.pages) ? out!.pages : [];
  if (!pages.length) return ['    Nothing would change on the site.'];
  for (const p of pages) {
    const name = `pages/${nameOf(Number(p.page_id)) ?? p.slug ?? p.page_id}`;
    const taken: any[] = Array.isArray(p.taken) ? p.taken : Array.isArray(p.changes) ? p.changes : [];
    const conflicts: any[] = Array.isArray(p.conflicts) ? p.conflicts : [];
    const state = p.result || p.would || (taken.length ? 'would save' : 'unchanged');
    lines.push(`    ${name}: ${state}`);
    for (const t of taken) lines.push(chalk.dim(`        take: ${typeof t === 'string' ? t : t.piece_id || t.path || JSON.stringify(t)}`));
    for (const c of conflicts) lines.push(chalk.yellow(`        conflict: ${c.piece_id || c.path || JSON.stringify(c)} (the site's version would be kept)`));
    if (p.reason) lines.push(chalk.dim(`        ${p.message || p.reason}`));
  }
  return lines;
}

export interface PageStatusRow {
  page_id: number; slug: string; origin: string; design_mode: string; version: number | null;
  last_changed_by: string; brought_in: boolean; published: boolean;
  digest: string | null; has_draft: boolean; open_conflicts: number; inferred: boolean;
}

/** site.status: every page's origin, mode, digest, draft and open conflicts, and the site's design_ownership.
 *  Null when the site is older than the verb (the caller falls back to site.pull). */
export async function siteStatus(): Promise<{ pages: Array<Record<string, any>>; design_ownership?: Record<string, any> } | null> {
  try {
    const res = await apiClient.post('/api/v1/agent/site/status', {});
    const data = res.data as Record<string, any>;
    return data && Array.isArray(data.pages) ? (data as any) : null;
  } catch {
    return null;
  }
}

const MODE_WORDS: Record<string, string> = {
  made_here: 'made here', brought_in_kept: 'brought in, kept', brought_in_mapped: 'brought in, mapped', converted: 'converted',
};

/** PURE. One row per page for `solid status --pages`. A page with no recorded origin says so. */
export function pageStatusRows(pages: Array<WorkingPage | Record<string, any>>): PageStatusRow[] {
  return (pages as any[]).map((p) => ({
    digest: typeof p.digest === 'string' ? p.digest : null,
    has_draft: !!p.has_draft,
    open_conflicts: typeof p.open_conflicts === 'number' ? p.open_conflicts : 0,
    inferred: !!p.inferred,
    page_id: p.page_id,
    slug: p.slug,
    origin: p.origin || 'not recorded',
    design_mode: p.design_mode || 'not recorded',
    version: typeof p.version === 'number' ? p.version : null,
    // site.status answers last_changed_by as {kind, name}; site.pull answers a word
    last_changed_by: String((p.last_changed_by && typeof p.last_changed_by === 'object' ? p.last_changed_by.name : p.last_changed_by)
      || p.last_changed_via_label || p.last_changed_via || 'not recorded'),
    brought_in: typeof p.brought_in === 'boolean' ? p.brought_in : isBroughtIn(p),
    published: !!p.is_published,
  }));
}

export function pageStatusLines(rows: PageStatusRow[]): string[] {
  if (!rows.length) return ['  No pages yet.'];
  return rows.map((r) => {
    const mode = MODE_WORDS[r.design_mode] || r.design_mode;
    return `  ${chalk.bold(r.slug.padEnd(24))} ${r.origin.padEnd(10)} ${mode.padEnd(20)} v${r.version ?? '-'}  ${r.last_changed_by}${r.published ? '' : chalk.dim('  (not live)')}${r.has_draft ? chalk.dim('  (draft waiting)') : ''}${r.open_conflicts ? chalk.yellow(`  ${r.open_conflicts} conflict${r.open_conflicts === 1 ? '' : 's'}`) : ''}`;
  });
}
