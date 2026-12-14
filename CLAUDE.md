# solid-cli — @solidnumber/cli

**This is a PUBLIC product published to npm.** Moved from the root CLAUDE.md (2026-12-08).

- package.json and README carry the install commands, registry/tap/bucket URLs, publish steps, and the npm account.
- **Docs:** `Owners-Manual/45-Developer-CLI/` + `CLI-GAP-ANALYSIS.md`
- **Version is read from package.json** — never hardcode it in index.ts.
- **ALWAYS check that the npm version matches the git version before any release.**
- Changing the CLI version, verb count, agent count or MCP tool count: walk `Owners-Manual/45-Developer-CLI/VERSION-BUMP-CHECKLIST.md` first.

## Claude context: three roles, one boundary (moved from the parent CLAUDE.md §4b, 2026-12-14)

Source of truth: `Owners-Manual/03-AI-Systems/CLAUDE-CONTEXT-CANONICAL-TRUTH.md`. The hard rules ($HOME never gets tenant writes, the four channels) stay in the parent file.

`CLAUDE.md` in Solid# has **three distinct roles**. Never mix them:

1. **Platform CLAUDE.md** (hand-authored team governance — the parent file, submodule CLAUDE.mds). Never auto-generated. Never contains a tenant's data.
2. **Tenant `.claude/CLAUDE.md`** (CLI-generated per `company_id` by `solid context --claude`). Only exists inside directories bound via `.solid/manifest.json` with a matching `company_id`.
3. **DDC ladder format** (default delivery for Role 2): ≤ 8 KB spine + on-demand `.claude/library/<NNN>-<slug>.md` shelves with per-shelf role prompts.

Enforced by `src/lib/tenant-guard.ts::requireTenantManifest`.

**Before merging any platform change that touches context code:** consult `CLAUDE-CONTEXT-CANONICAL-TRUTH.md § 650` (Update Propagation Matrix). Classify your change as **Live** (next session-start refreshes all tenants) or **Seed-only** (new tenants only — requires a re-seed script to reach existing tenants). Include a propagation note (§ 650.4) in the PR body. Seed-only without a re-seed script is the silent foot-gun — don't merge it without an explicit deferral rationale.
