// ============================================================================
// UPCASE.GG — core domain types, CS2 rarity canon, provably-fair crypto, utils
// ============================================================================

export type ViewKey = 'cases' | 'upgrader' | 'battles' | 'contracts' | 'crash' | 'mines';
export type GameKey = 'Cases' | 'Upgrader' | 'Battles' | 'Contracts' | 'Crash' | 'Mines' | 'Daily';
export type WearId = 'FN' | 'MW' | 'FT' | 'WW' | 'BS';
export type RarityId =
  | 'consumer'
  | 'industrial'
  | 'milspec'
  | 'restricted'
  | 'classified'
  | 'covert'
  | 'rare'
  | 'contraband';
export type SkinCat = 'Pistol' | 'SMG' | 'Rifle' | 'Sniper' | 'Heavy' | 'Knife' | 'Gloves';

export interface RarityMeta {
  id: RarityId;
  label: string;
  color: string;
  order: number;
}

// Canonical CS2 rarity colors
export const RARITIES: Record<RarityId, RarityMeta> = {
  consumer: { id: 'consumer', label: 'Consumer Grade', color: '#B0C3D9', order: 1 },
  industrial: { id: 'industrial', label: 'Industrial Grade', color: '#5E98D9', order: 2 },
  milspec: { id: 'milspec', label: 'Mil-Spec Grade', color: '#4B69FF', order: 3 },
  restricted: { id: 'restricted', label: 'Restricted', color: '#8847FF', order: 4 },
  classified: { id: 'classified', label: 'Classified', color: '#D32CE6', order: 5 },
  covert: { id: 'covert', label: 'Covert', color: '#EB4B4B', order: 6 },
  rare: { id: 'rare', label: 'Exceedingly Rare', color: '#E4AE39', order: 7 },
  contraband: { id: 'contraband', label: 'Contraband', color: '#E4AE39', order: 8 },
};

export const RARITY_BY_API: Record<string, RarityId> = {
  'Consumer Grade': 'consumer',
  'Industrial Grade': 'industrial',
  'Mil-Spec Grade': 'milspec',
  'Restricted': 'restricted',
  'Classified': 'classified',
  'Covert': 'covert',
  'Exceedingly Rare': 'rare',
  'Extraordinary': 'rare',
  'Contraband': 'contraband',
  'Base Grade': 'consumer',
  'High Grade': 'industrial',
  'Remarkable': 'milspec',
  'Exotic': 'classified',
};

export const WEARS: Record<WearId, { id: WearId; full: string; factor: number }> = {
  FN: { id: 'FN', full: 'Factory New', factor: 1.12 },
  MW: { id: 'MW', full: 'Minimal Wear', factor: 1.04 },
  FT: { id: 'FT', full: 'Field-Tested', factor: 1.0 },
  WW: { id: 'WW', full: 'Well-Worn', factor: 0.93 },
  BS: { id: 'BS', full: 'Battle-Scarred', factor: 0.86 },
};
export const WEAR_IDS: WearId[] = ['FN', 'MW', 'FT', 'WW', 'BS'];

export interface SkinDef {
  id: string;
  key: string; // asset key in CS_IMAGES
  img: string; // bundled data-uri / local render
  weapon: string;
  name: string;
  fullName: string;
  rarity: RarityId;
  price: number;
  cat: SkinCat;
  wear: WearId;
  st: boolean; // StatTrak available / default showcase
}

export interface InvSkin {
  uid: string;
  id: string;
  wear: WearId;
  st: boolean;
  value: number;
  at: number;
  from?: string;
}

export interface FairProof {
  serverHash: string;
  client: string;
  nonce: number;
  hmac?: string;
  roll?: number;
}

export interface BetRecord {
  id: string;
  ts: number;
  user: string;
  bot?: boolean;
  game: GameKey;
  detail: string;
  wager: number;
  payout: number;
  mult: number;
  win: boolean;
  skinId?: string;
  fair?: FairProof;
}

export interface DropEvent {
  id: string;
  ts: number;
  user: string;
  bot: boolean;
  skinId: string;
  value: number;
}

export interface ChatMsg {
  id: string;
  ts: number;
  user: string;
  color: string;
  text: string;
  bot?: boolean;
  system?: boolean;
}

export interface TradeRecord {
  id: string;
  ts: number;
  skinId: string;
  wear: WearId;
  st: boolean;
  value: number;
  url: string;
  code: string;
  status: 'processing' | 'sent' | 'done';
}

export interface ToastMsg {
  id: string;
  kind: 'success' | 'error' | 'info' | 'win';
  title: string;
  msg?: string;
}

export interface RevealedSeed {
  seed: string;
  hash: string;
  at: number;
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

export const uid = (prefix = 'u') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function money(n: number, digits = 2): string {
  if (!isFinite(n)) n = 0;
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function compactMoney(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `$${(n / 1000).toFixed(1)}K`;
  return money(n, n < 10 ? 2 : 0);
}

export function timeAgo(ts: number, now = Date.now()): string {
  const s = Math.max(1, Math.floor((now - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function hms(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

// Weighted pick using a [0,1) roll
export function weightedIndex(weights: number[], roll: number): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = roll * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

// Largest-remainder percentages that sum exactly to 100
export function exactPercents(weights: number[], digits = 2): number[] {
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / total) * 100);
  const factor = 10 ** digits;
  const floors = raw.map((v) => Math.floor(v * factor) / factor);
  let remainder = Math.round((100 - floors.reduce((a, b) => a + b, 0)) * factor);
  const order = raw
    .map((v, i) => ({ i, frac: v * factor - Math.floor(v * factor) }))
    .sort((a, b) => b.frac - a.frac);
  const out = [...floors];
  let k = 0;
  while (remainder > 0 && order.length) {
    out[order[k % order.length].i] += 1 / factor;
    remainder -= 1;
    k++;
  }
  return out.map((v) => Number(v.toFixed(digits)));
}

export function instanceValue(def: SkinDef, wear: WearId, st: boolean): number {
  return Math.max(0.05, Math.round(def.price * WEARS[wear].factor * (st ? 1.28 : 1) * 100) / 100);
}

export function randomWear(): WearId {
  const r = Math.random();
  if (r < 0.18) return 'FN';
  if (r < 0.42) return 'MW';
  if (r < 0.74) return 'FT';
  if (r < 0.9) return 'WW';
  return 'BS';
}

// ---------------------------------------------------------------------------
// Provably fair — synchronous SHA-256 / HMAC-SHA256 (no async subtle crypto)
// ---------------------------------------------------------------------------
const SHA_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Bytes(input: Uint8Array): string {
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const bitLen = input.length * 8;
  const total = (input.length + 9 + 63) & ~63;
  const buf = new Uint8Array(total);
  buf.set(input);
  buf[input.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, Math.floor(bitLen / 0x100000000));
  dv.setUint32(total - 4, bitLen >>> 0);
  const w = new Uint32Array(64);
  for (let off = 0; off < total; off += 64) {
    for (let t = 0; t < 16; t++) w[t] = dv.getUint32(off + t * 4);
    for (let t = 16; t < 64; t++) {
      const x = w[t - 15];
      const y = w[t - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let t = 0; t < 64; t++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA_K[t] + w[t]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  let hex = '';
  for (let i = 0; i < 8; i++) hex += H[i].toString(16).padStart(8, '0');
  return hex;
}

export function sha256(message: string): string {
  return sha256Bytes(new TextEncoder().encode(message));
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function concatBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

export function hmacSha256(key: string, message: string): string {
  const keyBytes = new TextEncoder().encode(key);
  const block = new Uint8Array(64);
  if (keyBytes.length <= 64) block.set(keyBytes);
  else block.set(hexToBytes(sha256Bytes(keyBytes)));
  const ipad = new Uint8Array(64);
  const opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    ipad[i] = block[i] ^ 0x36;
    opad[i] = block[i] ^ 0x5c;
  }
  const inner = sha256Bytes(concatBytes(ipad, new TextEncoder().encode(message)));
  return sha256Bytes(concatBytes(opad, hexToBytes(inner)));
}

export function randomServerSeed(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface FairResult {
  hmac: string;
  roll: number; // 0..1
  int: number;
}

// Canonical roll: HMAC-SHA256(server_seed, "<client_seed>:<nonce>"), first 8 hex chars -> [0,1)
export function fairRoll(serverSeed: string, clientSeed: string, nonce: number): FairResult {
  const hmac = hmacSha256(serverSeed, `${clientSeed}:${nonce}`);
  const int = parseInt(hmac.slice(0, 8), 16) >>> 0;
  return { hmac, int, roll: int / 0xffffffff };
}

// Deterministic PRNG from a string seed (for mine placement / shuffle)
export function seededRng(seedText: string): () => number {
  let a = parseInt(hmacSha256('mine-salt-v1', seedText).slice(0, 8), 16) >>> 0;
  if (!a) a = 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Tiny WebAudio sound effects (no assets)
// ---------------------------------------------------------------------------
class SoundEngine {
  private ctx: AudioContext | null = null;
  enabled = true;

  private ac(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.05, delay = 0, slideTo?: number) {
    if (!this.enabled) return;
    const ctx = this.ac();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  click() { this.tone(660, 0.07, 'triangle', 0.035); }
  tick() { this.tone(1150 + Math.random() * 250, 0.025, 'square', 0.012); }
  coin() { this.tone(988, 0.09, 'triangle', 0.05); this.tone(1319, 0.16, 'triangle', 0.05, 0.07); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.055, i * 0.09)); }
  bigWin() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.06, i * 0.1)); }
  lose() { this.tone(320, 0.35, 'sawtooth', 0.045, 0, 110); }
  spin() { this.tone(240, 0.5, 'sawtooth', 0.03, 0, 720); }
  crash() { this.tone(420, 0.7, 'sawtooth', 0.06, 0, 60); }
  boom() { this.tone(120, 0.5, 'square', 0.08, 0, 34); }
}

export const sfx = new SoundEngine();

// Mines multiplier: fair combinatorial odds with 1% house edge
export function minesMultiplier(mines: number, revealed: number, edge = 0.99): number {
  if (revealed <= 0) return 1;
  const safe = 25 - mines;
  let p = 1;
  for (let i = 0; i < revealed; i++) p *= (safe - i) / (25 - i);
  return Math.max(1, Math.round((edge / p) * 100) / 100);
}
