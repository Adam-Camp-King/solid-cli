/**
 * `solid keys claim` — spend a one-time claim code for an API key and put the key where the code says, never on
 * screen (backend services/api_key_claims.py; Adam, 2026-12-02: "a simple (no disclose) process where they click a
 * button and we tell their llm"). The owner clicks Connect your AI (dashboard, Integrations, MCP Server) or calls
 * api_key.claim_code, and pastes one line to their AI: `solid keys claim XXXX-XXXX --env-file .env`.
 */
import * as fs from 'fs';
import * as path from 'path';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** The 8 characters of a code as typed (any case, with or without the dash), or null. */
export function normalizeCode(raw: string): string | null {
  const s = String(raw || '').toUpperCase().replace(/[\s-]/g, '');
  if (s.length !== 8 || [...s].some((c) => !ALPHABET.includes(c))) return null;
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

/** A variable name a shell and dotenv both accept. */
export function validVarName(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name);
}

/** `sk_…a1b2`: enough to tell keys apart, never enough to use one. */
export function lastFour(key: string): string {
  return `sk_…${String(key).slice(-4)}`;
}

/**
 * Set NAME=value in an env file: replace the line if NAME is already set (every copy, so it is never there twice),
 * append it otherwise; create the file if missing. The file is left readable by its owner only (0600).
 */
export function writeEnvVar(file: string, name: string, value: string): void {
  const full = path.resolve(file);
  const existing = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  const lines = existing.length ? existing.replace(/\n$/, '').split('\n') : [];
  const isIt = (l: string) => new RegExp(`^\\s*(export\\s+)?${name}\\s*=`).test(l);
  const kept = lines.filter((l) => !isIt(l));
  kept.push(`${name}=${value}`);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, kept.join('\n') + '\n', { mode: 0o600 });
  fs.chmodSync(full, 0o600);
}
