/**
 * This computer's AI agent key: made here, kept here, signs every request.
 *
 * ⛔ Nobody sees, copies or pastes a key. `solid auth login` makes an Ed25519 key
 * pair on this machine and sends ONLY the public half with the browser sign-in;
 * the person clicks Allow, and the backend enrolls it on a new agent identity
 * (solid-backend services/policy/agent_signing.py::connect_agent). From then on
 * the identity's `sak_` key alone is worthless: every request carries a signature
 * made with the private key, which never leaves this computer.
 *
 * Where the private key lives: the macOS Keychain when it is there; otherwise
 * ~/.solid/agent-key (mode 0600, the same protection as the sign-in tokens).
 *
 * The signed bytes MUST match the backend's canonical_message exactly:
 *   solid-agent-request/v1 \n METHOD \n path?query \n company_id \n identity_id
 *   \n timestamp \n nonce \n sha256(body) hex
 * tests/agent-signing.test.ts pins a vector computed by the backend's own signer.
 *
 * Post-quantum: the backend also accepts an ML-DSA-65 signature. Node 22 (this
 * CLI's minimum) has no ML-DSA, so the CLI signs Ed25519 only for now.
 */
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';

export const VERSION = 'solid-agent-request/v1';
export const H_TIMESTAMP = 'X-Agent-Timestamp';
export const H_NONCE = 'X-Agent-Nonce';
export const H_SIGNATURE = 'X-Agent-Signature';

const KEYCHAIN_SERVICE = 'solid-cli-agent-key';
const ED25519_PKCS8_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');

export interface AgentKeyPair {
  /** 32-byte Ed25519 seed. */
  seed: Buffer;
  /** 32-byte public key, hex. */
  publicKeyHex: string;
}

/** The exact bytes the backend verifies. PURE. */
export function canonicalMessage(p: {
  method: string; path: string; companyId: number; identityId: number;
  timestamp: string; nonce: string; body: Buffer | string;
}): Buffer {
  const body = typeof p.body === 'string' ? Buffer.from(p.body, 'utf-8') : p.body;
  return Buffer.from([
    VERSION,
    p.method.toUpperCase(),
    p.path,
    String(Math.trunc(p.companyId)),
    String(Math.trunc(p.identityId)),
    p.timestamp,
    p.nonce,
    crypto.createHash('sha256').update(body).digest('hex'),
  ].join('\n'), 'utf-8');
}

function privateKeyFromSeed(seed: Buffer): crypto.KeyObject {
  return crypto.createPrivateKey({ key: Buffer.concat([ED25519_PKCS8_PREFIX, seed]), format: 'der', type: 'pkcs8' });
}

export function publicKeyHexFromSeed(seed: Buffer): string {
  const jwk = crypto.createPublicKey(privateKeyFromSeed(seed)).export({ format: 'jwk' }) as { x: string };
  return Buffer.from(jwk.x, 'base64url').toString('hex');
}

export function generateAgentKey(): AgentKeyPair {
  const seed = crypto.randomBytes(32);
  return { seed, publicKeyHex: publicKeyHexFromSeed(seed) };
}

/** The headers to add to one request. PURE apart from the clock and the nonce. */
export function signRequest(p: {
  seed: Buffer; method: string; path: string; companyId: number; identityId: number;
  body: Buffer | string; timestamp?: number; nonce?: string;
}): Record<string, string> {
  const timestamp = String(Math.trunc(p.timestamp ?? Date.now() / 1000));
  const nonce = p.nonce ?? crypto.randomBytes(18).toString('base64url');
  const msg = canonicalMessage({ ...p, timestamp, nonce });
  const sig = crypto.sign(null, msg, privateKeyFromSeed(p.seed)).toString('hex');
  return { [H_TIMESTAMP]: timestamp, [H_NONCE]: nonce, [H_SIGNATURE]: sig };
}

// ── storage ──────────────────────────────────────────────────────────────

function keyFile(): string {
  return path.join(os.homedir(), '.solid', 'agent-key');
}

function keychainAvailable(): boolean {
  return process.platform === 'darwin' && process.env.SOLID_AGENT_KEY_STORE !== 'file';
}

/** Store the seed for this identity. Returns where it went. */
export function storeSeed(identityId: number, seed: Buffer): 'keychain' | 'file' {
  const secret = seed.toString('base64');
  if (keychainAvailable()) {
    const r = spawnSync('security', ['add-generic-password', '-U', '-s', KEYCHAIN_SERVICE,
      '-a', String(identityId), '-w', secret], { stdio: 'ignore' });
    if (r.status === 0) return 'keychain';
  }
  const dir = path.dirname(keyFile());
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(keyFile(), JSON.stringify({ identity_id: identityId, seed: secret }), { mode: 0o600 });
  fs.chmodSync(keyFile(), 0o600);
  return 'file';
}

const seedCache = new Map<number, Buffer | null>();

/** The seed for this identity, or null. Read once per process. */
export function loadSeed(identityId: number, store: 'keychain' | 'file' | undefined): Buffer | null {
  if (seedCache.has(identityId)) return seedCache.get(identityId) ?? null;
  let seed: Buffer | null = null;
  try {
    if (store === 'keychain') {
      const r = spawnSync('security', ['find-generic-password', '-s', KEYCHAIN_SERVICE, '-a', String(identityId), '-w'],
        { encoding: 'utf-8' });
      if (r.status === 0 && r.stdout) seed = Buffer.from(r.stdout.trim(), 'base64');
    } else {
      const data = JSON.parse(fs.readFileSync(keyFile(), 'utf-8')) as { identity_id: number; seed: string };
      if (data.identity_id === identityId) seed = Buffer.from(data.seed, 'base64');
    }
  } catch {
    seed = null;
  }
  if (seed && seed.length !== 32) seed = null;
  seedCache.set(identityId, seed);
  return seed;
}

/** Forget this identity's key on this computer. */
export function deleteSeed(identityId: number, store: 'keychain' | 'file' | undefined): void {
  seedCache.delete(identityId);
  try {
    if (store === 'keychain') {
      spawnSync('security', ['delete-generic-password', '-s', KEYCHAIN_SERVICE, '-a', String(identityId)],
        { stdio: 'ignore' });
    } else if (fs.existsSync(keyFile())) {
      fs.unlinkSync(keyFile());
    }
  } catch {
    /* nothing to forget */
  }
}

/** For tests. */
export function _clearSeedCache(): void {
  seedCache.clear();
}
