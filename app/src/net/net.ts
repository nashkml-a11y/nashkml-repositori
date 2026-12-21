import Peer, { type DataConnection, type PeerOptions } from 'peerjs';
import type { Action, GameEvent, GameState } from '../engine/game';

// Partidas entre móviles: un móvil crea la sala (anfitrión: aplica las reglas y mueve los bots)
// y los demás se unen con el mismo nombre. El servidor gratuito de PeerJS solo los pone en contacto;
// las jugadas van directamente entre móviles (WebRTC).

export type Lobby = { players: { name: string; online: boolean }[]; total: number; level: string; host: string };
export type ToClient =
  | { t: 'lobby'; lobby: Lobby }
  | { t: 'start'; names: string[]; n: number }
  | { t: 'ev'; events: GameEvent[]; state: GameState; seq: number }
  | { t: 'sync'; names: string[]; state: GameState; seq: number }
  | { t: 'mesa' }
  | { t: 'ping' }
  | { t: 'full'; why: string }
  | { t: 'bye' };
export type ToHost =
  | { t: 'hello'; name: string; id: string }
  | { t: 'act'; action: Action; seq: number }
  | { t: 'mesaTime'; ms: number }
  | { t: 'ping' }
  | { t: 'leave' };

const PREFIX = 'amigas-v1-';
/** Tiempo para lograr el enlace con el anfitrión antes de rendirse (en móviles lentos puede pasar de 10 s). */
const CONNECT_MS = 30000;
/** Latido: cada móvil avisa de que sigue ahí; si el otro calla DEAD_MS, el enlace está muerto aunque el navegador no lo diga. */
const PING_MS = 3000, DEAD_MS = 12000;
/** Tiempo que un invitado intenta volver a la partida antes de darla por perdida. */
const RETRY_MS = 5 * 60000;
/** En la sala de espera, tiempo que se guarda el sitio a quien se ha quedado sin conexión. */
const LOBBY_KEEP_MS = 60000;
/** Nombre de sala válido: minúsculas sin tildes, letras, números y guiones. */
export function roomId(name: string) {
  const s = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
  return s.length >= 3 ? s : '';
}
/** Letras y números del código de sala, sin los que se confunden al dictarlos (i, l, o, 0, 1). */
const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789', CODE_LEN = 5;
/** Añade un código al azar a una sala nueva, para que nadie entre probando nombres: «paloma» → «paloma-k7m4x». */
export function withCode(room: string) {
  const code = Array.from(crypto.getRandomValues(new Uint32Array(CODE_LEN)), x => CODE_CHARS[x % CODE_CHARS.length]).join('');
  return `${room.slice(0, 24 - CODE_LEN - 1).replace(/-+$/, '')}-${code}`; // cabe entera en los 24 caracteres de roomId
}
/** Puente (TURN) de Cloudflare: el Worker de la carpeta turn/ da credenciales temporales. */
const TURN_URL: string = import.meta.env.VITE_TURN_URL ?? '';
let iceCache: { at: number; servers: RTCIceServer[] } | null = null;
/** Pide las credenciales del puente; si no llegan en 4 s, se juega sin puente (solo conexión directa). */
async function iceServers(): Promise<RTCIceServer[] | null> {
  if (!TURN_URL) return null;
  if (iceCache && Date.now() - iceCache.at < 6 * 3600e3) return iceCache.servers;
  try {
    const r = await fetch(TURN_URL, { signal: AbortSignal.timeout(4000), cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const servers = (await r.json()).iceServers as RTCIceServer[];
    iceCache = { at: Date.now(), servers };
    return servers;
  } catch (e) { console.warn('Sin puente TURN:', e); return null; }
}
async function options(): Promise<PeerOptions> {
  const ice = await iceServers();
  const base: PeerOptions = { debug: 0, ...(ice ? { config: { iceServers: ice } } : {}) };
  // ?peer=host:puerto permite usar un servidor propio (lo usan las pruebas automáticas)
  const q = new URLSearchParams(location.search).get('peer');
  if (!q) return base;
  const [host, port] = q.split(':');
  return { ...base, host, port: +port || 9000, path: '/', secure: location.protocol === 'https:' && host !== 'localhost' };
}
/** Identificador fijo de este móvil (para volver a su sitio si se corta). */
export function deviceId() {
  try {
    let id = localStorage.getItem('amigas.id');
    if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem('amigas.id', id); }
    return id;
  } catch { return Math.random().toString(36).slice(2, 10); }
}

async function openPeer(id?: string): Promise<Peer> {
  const o = await options();
  return new Promise((res, rej) => {
    const p = id ? new Peer(id, o) : new Peer(o);
    const t = setTimeout(() => { p.destroy(); rej(new Error('timeout')); }, 15000);
    // Solo cuenta como fallo si ocurre al abrir. Después, un microcorte con el servidor también da «error»,
    // y destruir el Peer entonces cortaría a todos los jugadores aunque siguieran bien enlazados.
    const bad = (e: Error & { type?: string }) => { clearTimeout(t); p.destroy(); rej(e); };
    p.once('open', () => { clearTimeout(t); p.off('error', bad); res(p); });
    p.once('error', bad);
  });
}
/** Si se corta el servidor de salas, vuelve a él (hace falta para que alguien pueda entrar o reconectar). */
function keepSignaling(p: Peer, closed: () => boolean) {
  p.on('error', e => console.warn('Red:', (e as { type?: string }).type, e.message));
  p.on('disconnected', () => setTimeout(() => { if (!closed() && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { /* */ } }, 1500));
}
function waitOpen(p: Peer, ms: number): Promise<void> {
  return new Promise((res, rej) => {
    const ok = () => { clearTimeout(t); res(); };
    const t = setTimeout(() => { p.off('open', ok); rej(new Error('timeout')); }, ms);
    p.once('open', ok);
  });
}
/** Vigila un enlace con latidos. Solo exige respuesta si el otro móvil también los manda (versiones antiguas no lo hacen). */
class Pulse {
  private seen = Date.now(); private tick = Date.now(); private heard = false;
  private timer: ReturnType<typeof setInterval>;
  constructor(c: DataConnection, dead: () => void) {
    this.timer = setInterval(() => {
      const now = Date.now();
      // Este móvil ha estado dormido: da unos segundos al otro antes de darlo por perdido
      if (now - this.tick > PING_MS * 2.5) this.seen = Math.max(this.seen, now - DEAD_MS + 5000);
      this.tick = now;
      if (this.heard && now - this.seen > DEAD_MS) { this.stop(); dead(); return; }
      if (c.open) c.send({ t: 'ping' });
    }, PING_MS);
  }
  /** Anota que ha llegado algo; devuelve true si era solo un latido. */
  got(m: unknown) { this.seen = Date.now(); if ((m as { t?: string })?.t !== 'ping') return false; this.heard = true; return true; }
  stop() { clearInterval(this.timer); }
}
export function errorText(e: unknown) {
  const type = (e as { type?: string })?.type;
  if (type === 'unavailable-id') return 'Ya hay una partida con ese nombre. Elegid otro.';
  if (type === 'peer-unavailable') return 'No existe ninguna partida con ese nombre. Escríbelo entero, con el código del final.';
  if (type === 'connect-timeout') return 'He encontrado la partida, pero no consigo conectar con ella. Probad otra red (por ejemplo, datos móviles) o volved a intentarlo.';
  if (type === 'network' || type === 'server-error' || type === 'socket-error' || (e as Error)?.message === 'timeout')
    return 'No hay conexión con el servidor de partidas. Revisa internet y vuelve a probar.';
  if (type === 'browser-incompatible') return 'Este navegador no permite jugar en red.';
  return 'No se ha podido conectar.';
}

// ---------------------------------------------------------------- Anfitrión
export interface Seat { name: string; id: string; conn: DataConnection | null; /** Cuándo se cortó (0: se fue a propósito). */ lostAt?: number }
export class Host {
  peer!: Peer; seats: Seat[] = []; started = false; closed = false;
  onChange: () => void = () => {};
  onMessage: (seat: number, m: ToHost) => void = () => {};
  /** Si un jugador vuelve a mitad de partida, hay que mandarle el estado. */
  onRejoin: (seat: number) => void = () => {};
  onLeave: (seat: number) => void = () => {};
  constructor(public room: string, public myName: string) {}

  async open() {
    this.peer = await openPeer(PREFIX + this.room);
    this.seats = [{ name: this.myName, id: deviceId(), conn: null }];
    this.peer.on('connection', c => this.accept(c));
    keepSignaling(this.peer, () => this.closed);
  }
  private accept(c: DataConnection) {
    const pulse = new Pulse(c, () => { c.close(); gone(); });
    /** Se ha cortado (o se ha ido a propósito: left). */
    const gone = (left = false) => {
      pulse.stop();
      const seat = this.seats.findIndex(s => s.conn === c);
      if (seat < 0) return; // ya había vuelto con otro enlace
      const s = this.seats[seat]; s.conn = null; s.lostAt = left ? 0 : Date.now();
      if (this.started) this.onLeave(seat);
      else if (left) this.seats.splice(seat, 1);
      else setTimeout(() => { // en la sala se le guarda el sitio un rato
        const i = this.seats.indexOf(s);
        if (i > 0 && !s.conn && !this.started && !this.closed) { this.seats.splice(i, 1); this.onChange(); this.sendLobby(); }
      }, LOBBY_KEEP_MS);
      this.onChange(); if (!this.started) this.sendLobby();
    };
    c.on('data', d => {
      if (pulse.got(d)) return;
      const m = d as ToHost;
      if (m.t === 'leave') { gone(true); return; }
      if (m.t === 'hello') {
        const back = this.seats.findIndex((s, i) => i > 0 && s.id === m.id);
        if (back > 0) { // vuelve alguien que ya estaba
          // Primero el enlace nuevo: cerrar el viejo avisa al momento, y contaría como que se ha ido
          const s = this.seats[back], old = s.conn; s.conn = c;
          if (old && old !== c) old.close();
          this.onChange(); if (this.started) this.onRejoin(back); else this.sendLobby();
          return;
        }
        if (this.started) { c.send({ t: 'full', why: 'La partida ya ha empezado.' } satisfies ToClient); setTimeout(() => c.close(), 500); return; }
        if (this.seats.length >= 6) { c.send({ t: 'full', why: 'La partida está llena.' } satisfies ToClient); setTimeout(() => c.close(), 500); return; }
        this.seats.push({ name: uniqueName(m.name, this.seats.map(s => s.name)), id: m.id, conn: c });
        this.onChange(); this.sendLobby();
        return;
      }
      const seat = this.seats.findIndex(s => s.conn === c);
      if (seat > 0) this.onMessage(seat, m);
    });
    c.on('close', () => gone());
  }
  total = 4; level = 'normal';
  sendLobby() {
    const lobby: Lobby = { players: this.seats.map(s => ({ name: s.name, online: s === this.seats[0] || !!s.conn })), total: this.total, level: this.level, host: this.myName };
    this.broadcast({ t: 'lobby', lobby });
  }
  send(seat: number, m: ToClient) { const c = this.seats[seat]?.conn; if (c?.open) c.send(m); }
  broadcast(m: ToClient) { for (let i = 1; i < this.seats.length; i++) this.send(i, m); }
  /** Milisegundos que quedan para esperar a que vuelva alguien que se ha cortado. */
  grace(seat: number, ms: number) { const at = this.seats[seat]?.lostAt; return at ? Math.max(0, at + ms - Date.now()) : 0; }
  online(seat: number) { return seat === 0 || !!this.seats[seat]?.conn?.open; }
  close() { this.closed = true; this.broadcast({ t: 'bye' }); setTimeout(() => this.peer.destroy(), 300); }
}
function uniqueName(n: string, used: string[]) {
  const base = n.trim().slice(0, 12) || 'Paloma'; let s = base, k = 2;
  while (used.includes(s)) s = `${base} ${k++}`;
  return s;
}

// ---------------------------------------------------------------- Invitado
export class Client {
  peer!: Peer; conn: DataConnection | null = null; closed = false;
  onMessage: (m: ToClient) => void = () => {};
  onLost: () => void = () => {};
  onBack: () => void = () => {};
  private pulse: Pulse | null = null;
  constructor(public room: string, public myName: string) {}

  async open() {
    await this.signal();
    await this.connect(CONNECT_MS);
  }
  /** Deja lista la conexión con el servidor de salas (la rehace si hace falta). */
  private async signal() {
    if (!this.peer || this.peer.destroyed) {
      const p = await openPeer();
      if (this.closed) { p.destroy(); throw new Error('closed'); }
      this.peer = p; keepSignaling(p, () => this.closed);
    } else if (!this.peer.open) await waitOpen(this.peer, 8000);
  }
  private connect(ms: number): Promise<void> {
    return new Promise((res, rej) => {
      const peer = this.peer, c = peer.connect(PREFIX + this.room, { reliable: true, serialization: 'json' });
      let settled = false;
      const fail = (e: unknown) => { if (settled) return; settled = true; clearTimeout(t); peer.off('error', fail); c?.close(); rej(e); };
      // La partida existe (si no, el servidor responde enseguida «peer-unavailable») pero no se logra el enlace directo
      const t = setTimeout(() => fail(Object.assign(new Error('timeout'), { type: 'connect-timeout' })), ms);
      peer.on('error', fail);
      if (!c) { fail(new Error('sin servidor')); return; }
      c.on('open', () => {
        if (settled || this.closed) { c.close(); fail(new Error('closed')); return; } // llegó tarde: ya hay otro intento
        settled = true; clearTimeout(t); peer.off('error', fail);
        this.conn = c; this.pulse = new Pulse(c, () => this.lose(c));
        c.send({ t: 'hello', name: this.myName, id: deviceId() } satisfies ToHost); res();
      });
      c.on('data', d => { if (this.conn !== c || this.closed) return; if (!this.pulse?.got(d)) this.onMessage(d as ToClient); });
      c.on('close', () => { fail(new Error('closed')); this.lose(c); });
    });
  }
  /** Se ha perdido el enlace con el anfitrión: suelta el viejo y busca otro. */
  private lose(c: DataConnection) {
    if (this.conn !== c) return;
    this.conn = null; this.pulse?.stop(); c.close();
    if (!this.closed) void this.retry();
  }
  private retrying = false;
  private async retry() {
    if (this.retrying) return; this.retrying = true; this.onLost();
    const until = Date.now() + RETRY_MS;
    for (let i = 0; !this.closed && Date.now() < until; i++) {
      await new Promise(r => setTimeout(r, i ? 2500 : 500));
      if (this.closed) break;
      try { await this.signal(); await this.connect(15000); this.retrying = false; this.onBack(); return; } catch { /* sigue probando */ }
    }
    this.retrying = false;
    if (!this.closed) this.onMessage({ t: 'bye' });
  }
  send(m: ToHost) { if (this.conn?.open) this.conn.send(m); }
  close() {
    this.send({ t: 'leave' });
    this.closed = true; this.pulse?.stop();
    setTimeout(() => this.peer?.destroy(), 300);
  }
}
