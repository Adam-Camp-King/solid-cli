/**
 * This computer's AI agent key signs every request, and the backend must read the
 * same bytes. The vector below was produced by the backend's own signer
 * (solid-backend services/policy/agent_signing.py::sign_request) with seed 00..1f.
 */
import * as crypto from 'crypto';
import axios from 'axios';
import {
  canonicalMessage, signRequest, publicKeyHexFromSeed, generateAgentKey,
  H_SIGNATURE, H_NONCE, H_TIMESTAMP,
} from '../lib/agent-signing';
import * as signingStore from '../lib/agent-signing';
import { signAgentRequest } from '../lib/api-client';

const SEED = Buffer.from(Array.from({ length: 32 }, (_, i) => i));
const BODY = '{"verb":"contact.create"}';
const VECTOR = {
  messageSha256: '91f8c96d1045bd66f48dea03444db8375c994a69609c011fb8e7db0704dec984',
  publicKeyHex: '03a107bff3ce10be1d70dd18e74bc09967e4d6309ba50d5f1ddc8664125531b8',
  signature: '5ca59effa07c176c59932701bffad58618aa8853c44f8115b7c9ec00b8ee5130'
    + 'aa6b92a412fc83f507e15de41a52e4b72f98379ade7e579d8cacd2e637d7bb02',
};

describe('agent request signing matches the backend', () => {
  it('builds the same bytes', () => {
    const msg = canonicalMessage({
      method: 'post', path: '/api/v1/ada/cli-dispatch?x=1', companyId: 61, identityId: 905,
      timestamp: '1764800000', nonce: 'n'.repeat(24), body: BODY,
    });
    expect(crypto.createHash('sha256').update(msg).digest('hex')).toBe(VECTOR.messageSha256);
  });

  it('derives the same public key and the same signature', () => {
    expect(publicKeyHexFromSeed(SEED)).toBe(VECTOR.publicKeyHex);
    const h = signRequest({
      seed: SEED, method: 'POST', path: '/api/v1/ada/cli-dispatch?x=1', companyId: 61, identityId: 905,
      body: BODY, timestamp: 1764800000, nonce: 'n'.repeat(24),
    });
    expect(h[H_SIGNATURE]).toBe(VECTOR.signature);
  });

  it('gives every request a new nonce', () => {
    const k = generateAgentKey();
    const a = signRequest({ seed: k.seed, method: 'GET', path: '/x', companyId: 1, identityId: 2, body: '' });
    const b = signRequest({ seed: k.seed, method: 'GET', path: '/x', companyId: 1, identityId: 2, body: '' });
    expect(a[H_NONCE]).not.toBe(b[H_NONCE]);
    expect(a[H_NONCE].length).toBeGreaterThanOrEqual(16);
    expect(Math.abs(Number(a[H_TIMESTAMP]) - Date.now() / 1000)).toBeLessThan(5);
  });
});

describe('signAgentRequest (the request interceptor)', () => {
  const client = axios.create({ baseURL: 'https://api.example.test' });
  const signing = { identity_id: 905, company_id: 61, store: 'file' as const };

  beforeEach(() => {
    jest.spyOn(signingStore, 'loadSeed').mockReturnValue(SEED);
  });
  afterEach(() => jest.restoreAllMocks());

  function cfg(extra: Record<string, unknown>) {
    return { method: 'post', url: '/api/v1/ada/cli-dispatch', headers: {} as Record<string, string>, ...extra } as never;
  }

  it('signs the exact JSON it will send, with the path and query', () => {
    const c = cfg({ data: { verb: 'contact.create' }, params: { x: 1 } }) as unknown as {
      data: string; headers: Record<string, string> };
    signAgentRequest(client, c as never, signing);
    expect(c.data).toBe(BODY);
    expect(c.headers['Content-Type']).toBe('application/json');
    const msg = canonicalMessage({
      method: 'POST', path: '/api/v1/ada/cli-dispatch?x=1', companyId: 61, identityId: 905,
      timestamp: c.headers[H_TIMESTAMP], nonce: c.headers[H_NONCE], body: BODY,
    });
    const pub = crypto.createPublicKey({
      key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(VECTOR.publicKeyHex, 'hex').toString('base64url') },
      format: 'jwk',
    });
    expect(crypto.verify(null, msg, pub, Buffer.from(c.headers[H_SIGNATURE], 'hex'))).toBe(true);
  });

  it('leaves an upload unsigned rather than signing bytes it cannot see', () => {
    const c = cfg({ data: Buffer.from('binary') }) as unknown as { headers: Record<string, string> };
    signAgentRequest(client, c as never, signing);
    expect(c.headers[H_SIGNATURE]).toBeUndefined();
  });

  it('does nothing without the key on this computer', () => {
    (signingStore.loadSeed as jest.Mock).mockReturnValue(null);
    const c = cfg({ data: { a: 1 } }) as unknown as { headers: Record<string, string> };
    signAgentRequest(client, c as never, signing);
    expect(c.headers[H_SIGNATURE]).toBeUndefined();
  });
});
