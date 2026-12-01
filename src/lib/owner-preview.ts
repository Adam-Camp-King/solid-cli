/**
 * The one way the CLI makes a link an owner can LOOK at before anything is live.
 *
 * ⛔ `POST /api/v1/cms/pages/{id}/preview-link` returns `/api/v1/cms/pages/preview/<token>`,
 * an API path that answers with the page's JSON. Every command that printed it handed the
 * owner raw data, not a page (clean-room run, 2026-11-30). The preview an owner can open is
 * the backend verb `page.preview_url`: the page rendered on the business's own site with
 * the draft in place, or the app's viewer when the business has no live address yet.
 *
 * It records a preview, so it is a write and is sent with consent: the person running a
 * preview command is asking for exactly this link.
 */
import { apiClient } from './api-client';

const DISPATCH = '/api/v1/ada/cli-dispatch';

export interface OwnerPreview {
  page_id: number;
  /** The link to give the owner. */
  url: string;
  /** The app's own viewer (no scripts); same content. */
  dashboard_url: string | null;
  expires_at: string | null;
  has_draft: boolean;
  is_published: boolean;
  /** What the preview shows, in the backend's words. */
  shows: string | null;
}

/** PURE. The verb's answer, wherever the dispatch put it, as an OwnerPreview. */
export function ownerPreviewFrom(pageId: number, data: Record<string, any>): OwnerPreview {
  const r = (data && typeof data.result === 'object' && data.result) ? data.result : (data || {});
  const url = String(r.preview_url || r.dashboard_preview_url || '');
  if (!/^https?:\/\//.test(url)) {
    throw new Error(`page.preview_url gave no link for page ${pageId}`);
  }
  return {
    page_id: Number(r.page_id ?? pageId),
    url,
    dashboard_url: r.dashboard_preview_url ? String(r.dashboard_preview_url) : null,
    expires_at: r.expires_at ?? null,
    has_draft: Boolean(r.has_draft),
    is_published: Boolean(r.is_published),
    shows: r.shows ?? null,
  };
}

export async function mintOwnerPreview(pageId: number, ttlHours: number): Promise<OwnerPreview> {
  const ttl = Math.min(168, Math.max(1, Math.trunc(ttlHours) || 24));
  const res = await apiClient.post(DISPATCH, {
    verb: 'page.preview_url',
    args: { page_id: pageId, ttl_hours: ttl },
    confirm: true,
    require_confirm: true,
  });
  return ownerPreviewFrom(pageId, res.data as Record<string, any>);
}
