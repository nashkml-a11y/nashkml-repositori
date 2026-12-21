import { afterEach, describe, expect, it, vi } from 'vitest';
import { roomId, withCode } from '../src/net/net';
import worker from '../../turn/worker.js';

describe('código de sala', () => {
  it('añade 5 caracteres y sobrevive a escribirlo a mano', () => {
    const s = withCode('paloma');
    expect(s).toMatch(/^paloma-[a-hjkmnp-z2-9]{5}$/);
    expect(roomId(s)).toBe(s);
    expect(roomId(s.toUpperCase().replace('-', ' '))).toBe(s);
  });
  it('con un nombre largo, el código no se recorta', () => {
    for (const n of ['a'.repeat(24), 'abcdefghijklmnopq-rstuvw']) {
      const s = withCode(n);
      expect(s.length).toBeLessThanOrEqual(24);
      expect(roomId(s)).toBe(s);
      expect(s).toMatch(/[a-z]-[a-hjkmnp-z2-9]{5}$/);
    }
  });
  it('cambia cada vez', () => {
    expect(new Set(Array.from({ length: 50 }, () => withCode('paloma'))).size).toBe(50);
  });
});

describe('puente TURN', () => {
  afterEach(() => vi.unstubAllGlobals());
  const pedir = async (origin: string, success = true) => {
    const cloudflare = vi.fn(async () => Response.json({ iceServers: [] })); vi.stubGlobal('fetch', cloudflare);
    const limit = vi.fn(async () => ({ success }));
    const r: Response = await worker.fetch(new Request('https://x.dev/turn-credentials', { headers: { Origin: origin, 'CF-Connecting-IP': '1.2.3.4' } }), { LIMITE: { limit }, TURN_KEY_ID: 'a', TURN_KEY_API_TOKEN: 'b' });
    return { r, limit, cloudflare };
  };
  it('da credenciales a las dos webs del juego', async () => {
    for (const o of ['https://nashkml-a11y.github.io', 'https://a-migas.nashkml.workers.dev']) {
      const { r, limit } = await pedir(o);
      expect(r.status).toBe(200);
      expect(r.headers.get('Access-Control-Allow-Origin')).toBe(o);
      expect(limit).toHaveBeenCalledWith({ key: '1.2.3.4' });
    }
  });
  it('rechaza otras webs', async () => {
    const { r, cloudflare } = await pedir('https://a-migas.nashkml.workers.dev.malo.com');
    expect(r.status).toBe(403); expect(cloudflare).not.toHaveBeenCalled();
  });
  it('corta al pasarse del límite, sin pedir credenciales', async () => {
    const { r, cloudflare } = await pedir('https://nashkml-a11y.github.io', false);
    expect(r.status).toBe(429); expect(cloudflare).not.toHaveBeenCalled();
  });
});
