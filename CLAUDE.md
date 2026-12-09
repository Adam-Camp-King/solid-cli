# solid-cli — @solidnumber/cli

**This is a PUBLIC product published to npm.** Moved from the root CLAUDE.md (2026-12-08).

- package.json and README carry the install commands, registry/tap/bucket URLs, publish steps, and the npm account.
- **Docs:** `Owners-Manual/45-Developer-CLI/` + `CLI-GAP-ANALYSIS.md`
- **Version is read from package.json** — never hardcode it in index.ts.
- **ALWAYS check that the npm version matches the git version before any release.**
- Changing the CLI version, verb count, agent count or MCP tool count: walk `Owners-Manual/45-Developer-CLI/VERSION-BUMP-CHECKLIST.md` first.
