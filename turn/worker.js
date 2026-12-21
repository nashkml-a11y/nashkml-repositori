// Puente (TURN) de Cloudflare para el juego en red.
// Entrega al juego credenciales temporales para turn.cloudflare.com; la clave secreta se queda aquí,
// guardada como secretos del Worker (TURN_KEY_ID y TURN_KEY_API_TOKEN). Nunca va en el código.

// Webs que pueden pedir credenciales: la publicada y las pruebas en casa
const ALLOWED = [
  /^https:\/\/nashkml-a11y\.github\.io$/,
  /^https:\/\/a-migas\.nashkml\.workers\.dev$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/(192\.168|10)\.\d+\.\d+(\.\d+)?(:\d+)?$/,
];
// Duración de las credenciales: un día, de sobra para cualquier partida
const TTL = 24 * 3600;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    const ok = ALLOWED.some(r => r.test(origin));
    const cors = ok ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } : {};
    if (request.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET' } });
    if (new URL(request.url).pathname !== '/turn-credentials') return new Response('No encontrado', { status: 404 });
    if (!ok) return new Response('Origen no permitido', { status: 403 });

    // Tope de peticiones por IP (wrangler.toml): el origen se puede falsificar. Si se pasa, el juego sigue sin puente.
    const { success } = await env.LIMITE.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'sin-ip' });
    if (!success) return new Response('Demasiadas peticiones', { status: 429, headers: cors });

    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: TTL }),
    });
    if (!r.ok) return new Response('No se pudieron generar las credenciales', { status: 502, headers: cors });
    return Response.json(await r.json(), { headers: { ...cors, 'Cache-Control': 'no-store' } });
  },
};
