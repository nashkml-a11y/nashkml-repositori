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
  | { t: 'full'; why: string }
  | { t: 'bye' };
export type ToHost =
  | { t: 'hello'; name: string; id: string }
  | { t: 'act'; action: Action; seq: number }
  | { t: 'mesaTime'; ms: number };

const PREFIX = 'amigas-v1-';
/** Tiempo para lograr el enlace con el anfitrión antes de rendirse (en móviles lentos puede pasar de 10 s). */
const CONNECT_MS = 30000;
/** Nombre de sala válido: minúsculas sin tildes, letras, números y guiones. */
export function roomId(name: string) {
  const s = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
  return s.length >= 3 ? s : '';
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
    p.once('open', () => { clearTimeout(t); res(p); });
    p.once('error', (e: Error & { type?: string }) => { clearTimeout(t); p.destroy(); rej(e); });
  });
}
export function errorText(e: unknown) {
  const type = (e as { type?: string })?.type;
  if (type === 'unavailable-id') return 'Ya hay una partida con ese nombre. Elegid otro.';
  if (type === 'peer-unavailable') return 'No existe ninguna partida con ese nombre. ¿Ya está creada y el nombre es igual?';
  if (type === 'connect-timeout') return 'He encontrado la partida, pero no consigo conectar con ella. Probad otra red (por ejemplo, datos móviles) o volved a intentarlo.';
  if (type === 'network' || type === 'server-error' || type === 'socket-error' || (e as Error)?.message === 'timeout')
    return 'No hay conexión con el servidor de partidas. Revisa internet y vuelve a probar.';
  if (type === 'browser-incompatible') return 'Este navegador no permite jugar en red.';
  return 'No se ha podido conectar.';
}

// ---------------------------------------------------------------- Anfitrión
export interface Seat { name: string; id: string; conn: DataConnection | null }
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
    this.peer.on('disconnected', () => { if (!this.closed) setTimeout(() => { try { this.peer.reconnect(); } catch { /* */ } }, 1500); });
  }
  private accept(c: DataConnection) {
    c.on('data', d => {
      const m = d as ToHost;
      if (m.t === 'hello') {
        const back = this.seats.findIndex((s, i) => i > 0 && s.id === m.id);
        if (back > 0) { // vuelve alguien que ya estaba
          this.seats[back].conn?.close(); this.seats[back].conn = c; this.seats[back].name = m.name.slice(0, 14);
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
    c.on('close', () => {
      const seat = this.seats.findIndex(s => s.conn === c);
      if (seat < 0) return;
      if (this.started) { this.seats[seat].conn = null; this.onLeave(seat); }
      else this.seats.splice(seat, 1);
      this.onChange(); if (!this.started) this.sendLobby();
    });
  }
  total = 4; level = 'normal';
  sendLobby() {
    const lobby: Lobby = { players: this.seats.map(s => ({ name: s.name, online: s === this.seats[0] || !!s.conn })), total: this.total, level: this.level, host: this.myName };
    this.broadcast({ t: 'lobby', lobby });
  }
  send(seat: number, m: ToClient) { const c = this.seats[seat]?.conn; if (c?.open) c.send(m); }
  broadcast(m: ToClient) { for (let i = 1; i < this.seats.length; i++) this.send(i, m); }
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
  constructor(public room: string, public myName: string) {}

  async open() {
    this.peer = await openPeer();
    this.peer.on('disconnected', () => { if (!this.closed) setTimeout(() => { try { this.peer.reconnect(); } catch { /* */ } }, 1500); });
    await this.connect();
  }
  private connect(): Promise<void> {
    return new Promise((res, rej) => {
      const c = this.peer.connect(PREFIX + this.room, { reliable: true, serialization: 'json' });
      const fail = (e: unknown) => { clearTimeout(t); this.peer.off('error', fail); rej(e); };
      // La partida existe (si no, el servidor responde enseguida «peer-unavailable») pero no se logra el enlace directo
      const t = setTimeout(() => fail(Object.assign(new Error('timeout'), { type: 'connect-timeout' })), CONNECT_MS);
      this.peer.on('error', fail);
      c.on('open', () => {
        clearTimeout(t); this.peer.off('error', fail);
        this.conn = c; c.send({ t: 'hello', name: this.myName, id: deviceId() } satisfies ToHost); res();
      });
      c.on('data', d => this.onMessage(d as ToClient));
      c.on('close', () => { if (this.conn === c) { this.conn = null; if (!this.closed) this.retry(); } });
    });
  }
  private retrying = false;
  private async retry() {
    if (this.retrying) return; this.retrying = true; this.onLost();
    for (let i = 0; i < 20 && !this.closed; i++) {
      await new Promise(r => setTimeout(r, 3000));
      try { if (this.peer.disconnected) this.peer.reconnect(); await this.connect(); this.retrying = false; this.onBack(); return; } catch { /* sigue probando */ }
    }
    this.retrying = false;
    if (!this.closed) this.onMessage({ t: 'bye' });
  }
  send(m: ToHost) { if (this.conn?.open) this.conn.send(m); }
  close() { this.closed = true; this.conn?.close(); setTimeout(() => this.peer.destroy(), 300); }
}
