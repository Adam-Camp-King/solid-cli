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
import { apiClient } from './api-client';

export const BASE_DIR = path.join('.solid', 'base', 'pages');

export interface WorkingPage {
  page_id: number;
  slug: string;
  is_published?: boolean;
  title?: string | null;
  description?: string | null;
  layout: { sections?: unknown[]; [k: string]: unknown };
  [k: string]: unknown;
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
  return {
    ...base,
    title: file.title ?? base.title,
    layout: file.layout_json && typeof file.layout_json === 'object' ? file.layout_json : base.layout,
  };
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
  };
}

export async function sitePush(
  pages: Array<{ page_id: number; base: WorkingPage; mine: WorkingPage }>,
): Promise<{ pages: PushedPage[]; saved: number; conflicts: number; unchanged: number; refused: number }> {
  const res = await apiClient.post('/api/v1/agent/site/push', { pages, confirm: true });
  return res.data as any;
}
