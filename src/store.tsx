// ============================================================================
// UPCASE.GG — global game store: player state, persistence, fair rolls,
// all game actions, live simulation (drops / bets / chat), trades, toasts.
// ============================================================================
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  type BetRecord,
  type ChatMsg,
  type DropEvent,
  type FairProof,
  type InvSkin,
  type RevealedSeed,
  type ToastMsg,
  type TradeRecord,
  type ViewKey,
  clamp,
  fairRoll,
  hmacSha256,
  pick,
  randomServerSeed,
  sha256,
  uid,
  WEAR_IDS,
  randomWear,
  instanceValue,
  type SkinDef,
} from './lib/core';
import { CASES, CASE_MAP, DAILY_ITEMS, PROMO_CODES, SKINS as ALL_SKINS, getCase, getSkin, type CaseDef } from './data/catalog';

const SAVE_KEY = 'upcase_save_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

export interface Stats {
  opened: number;
  upgrades: number;
  upgradeWins: number;
  battles: number;
  contracts: number;
  crashRounds: number;
  minesRounds: number;
  wagered: number;
  biggestWin: number;
}

interface PersistShape {
  balance: number;
  inventory: InvSkin[];
  xp: number;
  lastDaily: number;
  promos: string[];
  clientSeed: string;
  serverSeed: string;
  nonce: number;
  myBets: BetRecord[];
  trades: TradeRecord[];
  muted: boolean;
  tradeUrl: string;
  name: string;
  stats: Stats;
  revealedSeeds: RevealedSeed[];
}

export type ProfileTab = 'profile' | 'stats' | 'fair' | 'trades';
export type ModalState =
  | { type: 'none' }
  | { type: 'inventory' }
  | { type: 'profile'; tab: ProfileTab }
  | { type: 'fair'; bet?: BetRecord }
  | { type: 'trade'; uid: string }
  | { type: 'deposit' };

export interface RollOutcome {
  inv: InvSkin;
  def: SkinDef;
  proof: FairProof;
}

export interface CaseRollResult {
  caseDef: CaseDef;
  total: number;
  rolls: RollOutcome[];
}

export interface BattleResult {
  id: string;
  mode: 2 | 3;
  rounds: { caseId: string; slots: { who: number; botName: string; botColor: string; outcome: RollOutcome }[] }[];
  totals: number[];
  winner: number;
  entry: number;
}

const BOTS = [
  { name: 's1mple', color: '#F59E0B' },
  { name: 'ZywOo', color: '#A78BFA' },
  { name: 'donk', color: '#10B981' },
  { name: 'm0NESY', color: '#38BDF8' },
  { name: 'NiKo', color: '#F43F5E' },
  { name: 'electronic', color: '#22D3EE' },
  { name: 'b1t', color: '#A3E635' },
  { name: 'w0nderful', color: '#E879F9' },
  { name: 'Twistzz', color: '#FB923C' },
  { name: 'ropz', color: '#34D399' },
  { name: 'flameZ', color: '#F87171' },
  { name: 'kyousuke', color: '#60A5FA' },
];
export const BOT_PLAYERS = BOTS;

const CHAT_LINES = [
  'just hit a 4k with the new AK 🔥',
  'this upgrader is actually clean, gl hf',
  'anyone else farming the daily free case?',
  'Dragon Lore when 😤',
  'gg the wheel is rigged LMAO',
  'no way that pull was real',
  'Printstream looks insane in motion',
  'rain when? 👀',
  'upgraded my Sand Dune into a knife today',
  'provably fair checks out, nice',
  'fast open is so satisfying',
  'who is online right now?',
  'that Ruby Doppler is unreal',
  'cashout gang 💸',
  'Mines 10 bombs is pure pain',
  'Crash to the moon 🚀',
  'contracts actually pay out??',
  'gl everyone in battles',
];
const CHAT_REPLIES = ['fr fr', 'lol true', 'same here', 'huge W', 'clip it', 'no cap', 'let’s gooo', 'this site is smooth ngl', 'added to inventory instantly', 'fair roll verified ✅'];

function freshState(): PersistShape {
  return {
    balance: 250,
    inventory: [],
    xp: 0,
    lastDaily: 0,
    promos: [],
    clientSeed: `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`,
    serverSeed: randomServerSeed(),
    nonce: 0,
    myBets: [],
    trades: [],
    muted: false,
    tradeUrl: '',
    name: 'DemoPlayer',
    stats: { opened: 0, upgrades: 0, upgradeWins: 0, battles: 0, contracts: 0, crashRounds: 0, minesRounds: 0, wagered: 0, biggestWin: 0 },
    revealedSeeds: [],
  };
}

function loadState(): PersistShape {
  const base = freshState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const p = JSON.parse(raw) as Partial<PersistShape>;
    return { ...base, ...p, stats: { ...base.stats, ...(p.stats ?? {}) } };
  } catch {
    return base;
  }
}

export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 200)) + 1;
}
export function levelProgress(xp: number): { level: number; cur: number; next: number; pct: number } {
  const level = levelFromXp(xp);
  const cur = 200 * (level - 1) ** 2;
  const next = 200 * level ** 2;
  return { level, cur, next, pct: clamp(((xp - cur) / Math.max(1, next - cur)) * 100, 0, 100) };
}

function makeInv(skinId: string, from?: string): InvSkin {
  const def = getSkin(skinId);
  const wear = def.cat === 'Knife' || def.cat === 'Gloves' ? (Math.random() < 0.7 ? 'FN' : pick(WEAR_IDS)) : randomWear();
  const st = def.cat === 'Knife' || def.cat === 'Gloves' ? Math.random() < 0.08 : Math.random() < 0.14;
  return { uid: uid('inv'), id: skinId, wear, st, value: instanceValue(def, wear, st), at: Date.now(), from };
}

// seed live feed
function seedDrops(): DropEvent[] {
  const out: DropEvent[] = [];
  for (let i = 0; i < 9; i++) {
    const c = pick(CASES);
    const item = pick(c.items);
    const def = getSkin(item.skinId);
    out.push({ id: uid('d'), ts: Date.now() - (i + 1) * 9000, user: pick(BOTS).name, bot: true, skinId: def.id, value: def.price });
  }
  return out;
}
function seedBets(): BetRecord[] {
  const out: BetRecord[] = [];
  for (let i = 0; i < 14; i++) {
    const c = pick(CASES);
    const def = getSkin(pick(c.items).skinId);
    const win = Math.random() < 0.4;
    out.push({
      id: uid('b'),
      ts: Date.now() - (i + 1) * 14000,
      user: pick(BOTS).name,
      bot: true,
      game: 'Cases',
      detail: def.fullName,
      wager: c.price,
      payout: win ? def.price : 0,
      mult: +(def.price / c.price).toFixed(2),
      win,
      skinId: def.id,
    });
  }
  return out;
}
function seedChat(): ChatMsg[] {
  return [
    { id: uid('m'), ts: Date.now() - 60000, user: 'UPCASE Bot', color: '#10B981', text: 'Welcome to UPCASE.GG — open cases, upgrade skins and prove it’s fair. Daily free case in the header!', bot: true },
    { id: uid('m'), ts: Date.now() - 42000, user: 'donk', color: '#10B981', text: 'gl hf everyone' },
    { id: uid('m'), ts: Date.now() - 20000, user: 'm0NESY', color: '#38BDF8', text: 'that AWP Mania box is crazy today' },
  ];
}

interface AppContextValue {
  state: PersistShape;
  view: ViewKey;
  setView: (v: ViewKey) => void;
  modal: ModalState;
  openModal: (m: ModalState) => void;
  closeModal: () => void;
  chatOpen: boolean;
  setChatOpen: (b: boolean) => void;
  toasts: ToastMsg[];
  notify: (kind: ToastMsg['kind'], title: string, msg?: string) => void;
  drops: DropEvent[];
  botBets: BetRecord[];
  chat: ChatMsg[];
  online: number;
  sendChat: (text: string) => void;
  claimRain: (rainId: string) => number;
  // economy
  deposit: (amount: number) => void;
  redeemPromo: (code: string) => { ok: boolean; error?: string; amount?: number };
  claimDaily: () => { ok: boolean; error?: string; nextAt?: number; outcome?: RollOutcome };
  rollCase: (caseId: string, count: number) => CaseRollResult | null;
  sellSkin: (uidStr: string) => void;
  sellSkins: (uids: string[]) => void;
  sellAll: () => number;
  requestWithdraw: (uidStr: string, tradeUrl: string) => TradeRecord | null;
  rotateSeed: () => void;
  setClientSeed: (s: string) => void;
  resetAll: () => void;
  // game actions
  upgrade: (req: { uids: string[]; money: number; targetId: string }) => UpgradeResult | null;
  runBattle: (rounds: string[], mode: 2 | 3) => BattleResult | null;
  signContract: (uids: string[]) => ContractResult | null;
  startWager: (wager: number) => FairProof | null;
  settleWager: (rec: { game: BetRecord['game']; detail: string; wager: number; payout: number; mult: number; win: boolean; skinId?: string; fair?: FairProof }) => void;
  toggleMute: () => void;
  setTradeUrl: (u: string) => void;
  setName: (n: string) => void;
}

export interface UpgradeResult {
  chance: number;
  win: boolean;
  roll: number;
  hmac: string;
  proof: FairProof;
  target: SkinDef;
  inputValue: number;
  inv?: InvSkin;
}

export interface ContractResult {
  candidates: SkinDef[];
  min: number;
  max: number;
  output: InvSkin;
  def: SkinDef;
  proof: FairProof;
  wager: number;
}

const Ctx = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp must be used within AppProvider');
  return c;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistShape>(loadState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [view, setViewState] = useState<ViewKey>('cases');
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [chatOpen, setChatOpen] = useState<boolean>(() => typeof window !== 'undefined' && window.innerWidth >= 1280);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const [drops, setDrops] = useState<DropEvent[]>(seedDrops);
  const [botBets, setBotBets] = useState<BetRecord[]>(seedBets);
  const [chat, setChat] = useState<ChatMsg[]>(seedChat);
  const [online, setOnline] = useState(1842);

  const fairRef = useRef({ serverSeed: state.serverSeed, clientSeed: state.clientSeed, nonce: state.nonce });

  // persist
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      /* storage full / blocked */
    }
  }, [state]);

  useEffect(() => {
    import('./lib/core').then((m) => (m.sfx.enabled = !state.muted));
  }, [state.muted]);

  const commit = (next: PersistShape) => {
    stateRef.current = next;
    setState(next);
  };
  const mutate = (fn: (p: PersistShape) => PersistShape) => commit(fn(stateRef.current));

  const notify: AppContextValue['notify'] = (kind, title, msg) => {
    const t: ToastMsg = { id: uid('t'), kind, title, msg };
    setToasts((ts) => [...ts.slice(-3), t]);
    window.setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== t.id)), 4600);
  };

  const openModal = (m: ModalState) => setModal(m);
  const closeModal = () => setModal({ type: 'none' });
  const setView = (v: ViewKey) => {
    setViewState(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ---- fair roll allocation (synchronous sequential nonces) ----
  const drawRoll = (): { proof: FairProof; result: ReturnType<typeof fairRoll> } => {
    const f = fairRef.current;
    const result = fairRoll(f.serverSeed, f.clientSeed, f.nonce);
    const proof: FairProof = {
      serverHash: sha256(f.serverSeed),
      client: f.clientSeed,
      nonce: f.nonce,
      hmac: result.hmac,
      roll: result.roll,
    };
    f.nonce += 1;
    return { proof, result };
  };

  const makeBet = (b: Omit<BetRecord, 'id' | 'ts' | 'user'>): BetRecord => ({ id: uid('bet'), ts: Date.now(), user: stateRef.current.name, ...b });

  const applyBetStats = (p: PersistShape, bet: BetRecord): PersistShape => ({
    ...p,
    xp: p.xp + Math.round(bet.wager * 1.5) + (bet.win ? 5 : 1),
    stats: { ...p.stats, wagered: p.stats.wagered + bet.wager, biggestWin: Math.max(p.stats.biggestWin, bet.payout) },
  });

  const pushDrop = (d: Omit<DropEvent, 'id' | 'ts'>) => setDrops((ds) => [{ ...d, id: uid('d'), ts: Date.now() }, ...ds].slice(0, 26));

  // ---- economy ----
  const deposit = (amount: number) => {
    const amt = Math.floor(amount * 100) / 100;
    if (!isFinite(amt) || amt <= 0) return;
    mutate((p) => ({ ...p, balance: Math.round((p.balance + amt) * 100) / 100 }));
    notify('success', 'Deposit successful', `${amt.toFixed(2)} USD added to your balance (demo).`);
    import('./lib/core').then((m) => m.sfx.coin());
  };

  const redeemPromo: AppContextValue['redeemPromo'] = (codeRaw) => {
    const code = codeRaw.trim().toUpperCase();
    const promo = PROMO_CODES[code];
    if (!promo) return { ok: false, error: 'Invalid promo code' };
    if (stateRef.current.promos.includes(code)) return { ok: false, error: 'You already redeemed this code' };
    mutate((p) => ({ ...p, balance: Math.round((p.balance + promo.amount) * 100) / 100, promos: [...p.promos, code] }));
    notify('win', `Promo ${code} activated`, `+$${promo.amount.toFixed(2)} added — ${promo.label}.`);
    import('./lib/core').then((m) => m.sfx.bigWin());
    return { ok: true, amount: promo.amount };
  };

  const claimDaily: AppContextValue['claimDaily'] = () => {
    const p = stateRef.current;
    const nextAt = p.lastDaily + DAY_MS;
    if (p.lastDaily && Date.now() < nextAt) return { ok: false, error: 'Daily case is cooling down', nextAt };
    const { proof, result } = drawRoll();
    const totalW = DAILY_ITEMS.reduce((a, i) => a + i.w, 0);
    let r = result.roll * totalW;
    let chosenId = DAILY_ITEMS[0].skinId;
    for (const it of DAILY_ITEMS) {
      r -= it.w;
      if (r < 0) { chosenId = it.skinId; break; }
    }
    const def = getSkin(chosenId);
    const inv = makeInv(chosenId, 'Daily Free Case');
    const bet = makeBet({ game: 'Daily', detail: `Daily Free Case → ${def.fullName}`, wager: 0, payout: inv.value, mult: 0, win: true, skinId: def.id, fair: proof });
    mutate((old) => applyBetStats({ ...old, lastDaily: Date.now(), inventory: [inv, ...old.inventory], nonce: fairRef.current.nonce, myBets: [bet, ...old.myBets].slice(0, 80), stats: { ...old.stats, opened: old.stats.opened + 1 } }, bet));
    pushDrop({ user: stateRef.current.name, bot: false, skinId: def.id, value: inv.value });
    notify('win', 'Daily case opened!', `You received ${def.fullName} (${inv.wear}) worth $${inv.value.toFixed(2)}.`);
    import('./lib/core').then((m) => m.sfx.bigWin());
    return { ok: true, outcome: { inv, def, proof } };
  };

  // ---- case opening ----
  const computeCaseRoll = (caseDef: CaseDef): RollOutcome => {
    const { proof, result } = drawRoll();
    const totalW = caseDef.items.reduce((a, i) => a + i.w, 0);
    let r = result.roll * totalW;
    let skinId = caseDef.items[0].skinId;
    for (const it of caseDef.items) {
      r -= it.w;
      if (r < 0) { skinId = it.skinId; break; }
    }
    const def = getSkin(skinId);
    const inv = makeInv(skinId, caseDef.name);
    return { inv, def, proof };
  };

  const rollCase: AppContextValue['rollCase'] = (caseId, count) => {
    const caseDef = CASE_MAP[caseId];
    if (!caseDef) return null;
    const total = Math.round(caseDef.price * count * 100) / 100;
    const p = stateRef.current;
    if (p.balance < total) {
      notify('error', 'Insufficient balance', `You need $${total.toFixed(2)} — open the deposit panel or redeem promo CS2FREE.`);
      import('./lib/core').then((m) => m.sfx.lose());
      return null;
    }
    const rolls: RollOutcome[] = [];
    for (let i = 0; i < count; i++) rolls.push(computeCaseRoll(caseDef));
    const bets: BetRecord[] = rolls.map((ro) =>
      makeBet({
        game: 'Cases',
        detail: `${caseDef.name} → ${ro.def.fullName}`,
        wager: caseDef.price,
        payout: ro.inv.value,
        mult: +(ro.inv.value / caseDef.price).toFixed(2),
        win: ro.inv.value >= caseDef.price,
        skinId: ro.def.id,
        fair: ro.proof,
      }),
    );
    rolls.forEach((ro) => pushDrop({ user: stateRef.current.name, bot: false, skinId: ro.def.id, value: ro.inv.value }));
    mutate((old) => {
      let next: PersistShape = {
        ...old,
        balance: Math.round((old.balance - total) * 100) / 100,
        inventory: [...rolls.map((r) => r.inv), ...old.inventory],
        nonce: fairRef.current.nonce,
        myBets: [...bets, ...old.myBets].slice(0, 80),
        stats: { ...old.stats, opened: old.stats.opened + count },
      };
      for (const b of bets) next = applyBetStats(next, b);
      return next;
    });
    import('./lib/core').then((m) => m.sfx.spin());
    return { caseDef, total, rolls };
  };

  const sellSkin: AppContextValue['sellSkin'] = (uidStr) => {
    const inv = stateRef.current.inventory.find((i) => i.uid === uidStr);
    if (!inv) return;
    const def = getSkin(inv.id);
    mutate((p) => ({ ...p, inventory: p.inventory.filter((i) => i.uid !== uidStr), balance: Math.round((p.balance + inv.value) * 100) / 100 }));
    notify('success', 'Skin sold', `${def.fullName} (${inv.wear}${inv.st ? ' ST™' : ''}) sold for $${inv.value.toFixed(2)}.`);
    import('./lib/core').then((m) => m.sfx.coin());
  };

  const sellSkins: AppContextValue['sellSkins'] = (uids) => {
    const set = new Set(uids);
    const items = stateRef.current.inventory.filter((i) => set.has(i.uid));
    if (!items.length) return;
    const sum = items.reduce((a, i) => a + i.value, 0);
    mutate((p) => ({ ...p, inventory: p.inventory.filter((i) => !set.has(i.uid)), balance: Math.round((p.balance + sum) * 100) / 100 }));
    notify('success', `${items.length} skins sold`, `+$${sum.toFixed(2)} added to balance.`);
    import('./lib/core').then((m) => m.sfx.coin());
  };

  const sellAll: AppContextValue['sellAll'] = () => {
    const items = stateRef.current.inventory;
    if (!items.length) {
      notify('info', 'Inventory is empty', 'Open a case to get your first skin!');
      return 0;
    }
    const sum = items.reduce((a, i) => a + i.value, 0);
    mutate((p) => ({ ...p, inventory: [], balance: Math.round((p.balance + sum) * 100) / 100 }));
    notify('win', 'Inventory sold', `${items.length} skins sold for $${sum.toFixed(2)}.`);
    import('./lib/core').then((m) => m.sfx.bigWin());
    return sum;
  };

  // ---- upgrade ----
  const upgrade: AppContextValue['upgrade'] = ({ uids, money, targetId }) => {
    const p = stateRef.current;
    const sources = p.inventory.filter((i) => uids.includes(i.uid));
    const moneyUse = clamp(Math.floor(money * 100) / 100, 0, p.balance);
    const inputValue = sources.reduce((a, i) => a + i.value, 0) + moneyUse;
    const target = getSkin(targetId);
    if (inputValue < 0.5) {
      notify('error', 'Nothing to upgrade', 'Add inventory skins or balance to the upgrade input.');
      return null;
    }
    const chance = clamp(((inputValue * 0.95) / target.price) * 100, 0.5, 95);
    const { proof, result } = drawRoll();
    const win = result.roll * 100 < chance;
    const inv = win ? makeInv(targetId, 'Upgrade Win') : undefined;
    const bet = makeBet({
      game: 'Upgrader',
      detail: `${sources.length} skin${sources.length === 1 ? '' : 's'}${moneyUse > 0 ? ` + $${moneyUse.toFixed(2)}` : ''} → ${target.fullName}`,
      wager: Math.round(inputValue * 100) / 100,
      payout: win ? target.price : 0,
      mult: +(target.price / Math.max(0.01, inputValue)).toFixed(2),
      win,
      skinId: win ? target.id : undefined,
      fair: proof,
    });
    mutate((old) => {
      let next: PersistShape = {
        ...old,
        balance: Math.round((old.balance - moneyUse) * 100) / 100,
        inventory: [...(inv ? [inv] : []), ...old.inventory.filter((i) => !uids.includes(i.uid))],
        nonce: fairRef.current.nonce,
        myBets: [bet, ...old.myBets].slice(0, 80),
        stats: { ...old.stats, upgrades: old.stats.upgrades + 1, upgradeWins: old.stats.upgradeWins + (win ? 1 : 0) },
      };
      next = applyBetStats(next, bet);
      return next;
    });
    if (win && inv) pushDrop({ user: p.name, bot: false, skinId: target.id, value: target.price });
    return { chance, win, roll: result.roll, hmac: result.hmac, proof, target, inputValue, inv };
  };

  // ---- battles ----
  const runBattle: AppContextValue['runBattle'] = (rounds, mode) => {
    if (!rounds.length) return null;
    const entry = Math.round(rounds.reduce((a, id) => a + getCase(id).price, 0) * 100) / 100;
    const p = stateRef.current;
    if (p.balance < entry) {
      notify('error', 'Insufficient balance for battle', `Entry costs $${entry.toFixed(2)}.`);
      return null;
    }
    const usedBots = [...BOTS].sort(() => Math.random() - 0.5).slice(0, mode - 1);
    const battleRounds: BattleResult['rounds'] = rounds.map((caseId) => {
      const cd = getCase(caseId);
      const slots = Array.from({ length: mode }, (_, who) => {
        const outcome = computeCaseRoll(cd);
        const bot = who === 0 ? { name: p.name, color: '#10B981' } : usedBots[who - 1];
        return { who, botName: bot.name, botColor: bot.color, outcome };
      });
      return { caseId, slots };
    });
    const totals = Array.from({ length: mode }, (_, who) =>
      battleRounds.reduce((sum, r) => sum + r.slots[who].outcome.inv.value, 0),
    );
    let winner = 0;
    for (let i = 1; i < mode; i++) if (totals[i] > totals[winner]) winner = i;
    const grand = totals.reduce((a, b) => a + b, 0);
    const playerWon = winner === 0;
    const allInv = battleRounds.flatMap((r) => r.slots.map((s) => s.outcome.inv));
    const top = allInv.reduce((a, b) => (b.value > a.value ? b : a), allInv[0]);
    const bet = makeBet({
      game: 'Battles',
      detail: `${mode === 2 ? '1v1' : '1v1v1'} · ${rounds.length} round${rounds.length === 1 ? '' : 's'} · winner ${battleRounds[0].slots[winner].botName}`,
      wager: entry,
      payout: playerWon ? Math.round(grand * 100) / 100 : 0,
      mult: +((playerWon ? grand : 0) / entry).toFixed(2),
      win: playerWon,
      skinId: playerWon ? top.id : undefined,
    });
    mutate((old) => {
      let next: PersistShape = {
        ...old,
        balance: Math.round((old.balance - entry) * 100) / 100,
        inventory: playerWon ? [...allInv, ...old.inventory] : old.inventory,
        nonce: fairRef.current.nonce,
        myBets: [bet, ...old.myBets].slice(0, 80),
        stats: { ...old.stats, battles: old.stats.battles + 1 },
      };
      next = applyBetStats(next, bet);
      return next;
    });
    if (playerWon) {
      pushDrop({ user: p.name, bot: false, skinId: top.id, value: top.value });
      notify('win', 'Battle won!', `You swept all drops worth $${grand.toFixed(2)} into your inventory.`);
      import('./lib/core').then((m) => m.sfx.bigWin());
    } else {
      notify('error', 'Battle lost', `${battleRounds[0].slots[winner].botName} takes the drops. Run it back?`);
      import('./lib/core').then((m) => m.sfx.lose());
    }
    return { id: uid('bat'), mode, rounds: battleRounds, totals, winner, entry };
  };

  // ---- contracts ----
  const signContract: AppContextValue['signContract'] = (uids) => {
    const p = stateRef.current;
    const inputs = p.inventory.filter((i) => uids.includes(i.uid));
    if (inputs.length < 3 || inputs.length > 10) {
      notify('error', 'Contract needs 3–10 skins', `You added ${inputs.length}.`);
      return null;
    }
    const wager = Math.round(inputs.reduce((a, i) => a + i.value, 0) * 100) / 100;
    const avg = wager / inputs.length;
    const minOrder = Math.min(...inputs.map((i) => rarityOrder(getSkin(i.id).rarity)));
    let candidates = getAllSkins().filter((s) => s.price >= avg * 0.8 && s.price <= avg * 3.6 && rarityOrder(s.rarity) >= minOrder);
    if (candidates.length < 3) candidates = getAllSkins().filter((s) => s.price >= avg * 0.7 && s.price <= avg * 4.5);
    if (!candidates.length) candidates = [...getAllSkins()].sort((a, b) => Math.abs(a.price - avg) - Math.abs(b.price - avg)).slice(0, 12);
    const min = Math.min(...candidates.map((c) => c.price));
    const max = Math.max(...candidates.map((c) => c.price));
    const { proof, result } = drawRoll();
    const def = candidates[Math.floor(result.roll * candidates.length) % candidates.length];
    const output = makeInv(def.id, 'Trade-Up Contract');
    const bet = makeBet({
      game: 'Contracts',
      detail: `Trade-up ${inputs.length} skins → ${def.fullName}`,
      wager,
      payout: output.value,
      mult: +(output.value / wager).toFixed(2),
      win: output.value >= wager,
      skinId: def.id,
      fair: proof,
    });
    mutate((old) => {
      let next: PersistShape = {
        ...old,
        inventory: [output, ...old.inventory.filter((i) => !uids.includes(i.uid))],
        nonce: fairRef.current.nonce,
        myBets: [bet, ...old.myBets].slice(0, 80),
        stats: { ...old.stats, contracts: old.stats.contracts + 1 },
      };
      next = applyBetStats(next, bet);
      return next;
    });
    pushDrop({ user: p.name, bot: false, skinId: def.id, value: output.value });
    return { candidates, min, max, output, def, proof, wager };
  };

  // ---- arcade wagering helpers ----
  const startWager: AppContextValue['startWager'] = (wager) => {
    const amt = Math.round(wager * 100) / 100;
    if (!isFinite(amt) || amt < 0.5) {
      notify('error', 'Minimum bet is $0.50');
      return null;
    }
    if (stateRef.current.balance < amt) {
      notify('error', 'Insufficient balance');
      return null;
    }
    const { proof } = drawRoll();
    mutate((p) => ({ ...p, balance: Math.round((p.balance - amt) * 100) / 100, nonce: fairRef.current.nonce }));
    return proof;
  };

  const settleWager: AppContextValue['settleWager'] = (rec) => {
    const bet = makeBet(rec);
    mutate((old) => {
      let next: PersistShape = {
        ...old,
        balance: Math.round((old.balance + rec.payout) * 100) / 100,
        myBets: [bet, ...old.myBets].slice(0, 80),
        stats: {
          ...old.stats,
          crashRounds: old.stats.crashRounds + (rec.game === 'Crash' ? 1 : 0),
          minesRounds: old.stats.minesRounds + (rec.game === 'Mines' ? 1 : 0),
        },
      };
      next = applyBetStats(next, bet);
      return next;
    });
    if (rec.win && rec.payout >= rec.wager * 2) import('./lib/core').then((m) => m.sfx.bigWin());
    else if (rec.win) import('./lib/core').then((m) => m.sfx.win());
    else import('./lib/core').then((m) => m.sfx.lose());
  };

  // ---- trades ----
  const requestWithdraw: AppContextValue['requestWithdraw'] = (uidStr, tradeUrl) => {
    const inv = stateRef.current.inventory.find((i) => i.uid === uidStr);
    if (!inv) return null;
    if (!tradeUrl || tradeUrl.trim().length < 10) {
      notify('error', 'Invalid Steam Trade URL', 'Paste your full trade URL from Steam → Inventory → Trade Offers.');
      return null;
    }
    const code = `${pick('ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.split(''))}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const trade: TradeRecord = { id: uid('tr'), ts: Date.now(), skinId: inv.id, wear: inv.wear, st: inv.st, value: inv.value, url: tradeUrl.trim(), code, status: 'processing' };
    mutate((p) => ({ ...p, inventory: p.inventory.filter((i) => i.uid !== uidStr), trades: [trade, ...p.trades].slice(0, 30), tradeUrl: tradeUrl.trim() }));
    notify('info', 'Trade offer created', `Bot security code ${code}. Confirm in Steam when the offer arrives.`);
    window.setTimeout(() => {
      mutate((p) => ({ ...p, trades: p.trades.map((t) => (t.id === trade.id ? { ...t, status: 'sent' } : t)) }));
    }, 2400);
    window.setTimeout(() => {
      mutate((p) => ({ ...p, trades: p.trades.map((t) => (t.id === trade.id ? { ...t, status: 'done' } : t)) }));
      notify('success', 'Item delivered to Steam', `${getSkin(inv.id).fullName} withdrawal completed (simulation).`);
      import('./lib/core').then((m) => m.sfx.coin());
    }, 6200);
    return trade;
  };

  // ---- provably fair ----
  const rotateSeed = () => {
    const old = stateRef.current;
    const revealed: RevealedSeed = { seed: old.serverSeed, hash: sha256(old.serverSeed), at: Date.now() };
    const nextSeed = randomServerSeed();
    fairRef.current.serverSeed = nextSeed;
    fairRef.current.nonce = 0;
    mutate((p) => ({ ...p, serverSeed: nextSeed, nonce: 0, revealedSeeds: [revealed, ...p.revealedSeeds].slice(0, 6) }));
    notify('info', 'Server seed rotated', 'Previous seed revealed for verification; nonce reset to 0.');
  };
  const setClientSeed = (s: string) => {
    const v = s.trim();
    if (v.length < 4) {
      notify('error', 'Client seed too short', 'Use at least 4 characters.');
      return;
    }
    fairRef.current.clientSeed = v;
    mutate((p) => ({ ...p, clientSeed: v }));
    notify('success', 'Client seed updated', 'All upcoming rolls use your new seed.');
  };

  const toggleMute = () => mutate((p) => ({ ...p, muted: !p.muted }));
  const setTradeUrl = (u: string) => mutate((p) => ({ ...p, tradeUrl: u }));
  const setName = (n: string) => mutate((p) => ({ ...p, name: n.slice(0, 20) || p.name }));
  const resetAll = () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* noop */
    }
    window.location.reload();
  };

  const sendChat: AppContextValue['sendChat'] = (text) => {
    const t = text.trim().slice(0, 240);
    if (!t) return;
    const msg: ChatMsg = { id: uid('m'), ts: Date.now(), user: stateRef.current.name, color: '#34D399', text: t };
    setChat((c) => [...c, msg].slice(-70));
    window.setTimeout(() => {
      const reply: ChatMsg = { id: uid('m'), ts: Date.now(), user: pick(BOTS).name, color: pick(BOTS).color, text: pick(CHAT_REPLIES), bot: true };
      setChat((c) => [...c, reply].slice(-70));
    }, 900 + Math.random() * 1600);
  };

  const claimRain: AppContextValue['claimRain'] = (rainId) => {
    const key = `rain_${rainId}`;
    if (sessionStorage.getItem(key)) return 0;
    sessionStorage.setItem(key, '1');
    const amount = Math.round((0.6 + Math.random() * 5.4) * 100) / 100;
    mutate((p) => ({ ...p, balance: Math.round((p.balance + amount) * 100) / 100 }));
    const sys: ChatMsg = { id: uid('m'), ts: Date.now(), user: 'RAIN BOT', color: '#E4AE39', text: `${stateRef.current.name} grabbed $${amount.toFixed(2)} from the rain!`, system: true };
    setChat((c) => [...c, sys].slice(-70));
    notify('win', 'Rain claimed!', `+$${amount.toFixed(2)} added to your balance.`);
    import('./lib/core').then((m) => m.sfx.coin());
    return amount;
  };

  // ---- live simulation heartbeats ----
  const simTickRef = useRef<() => void>(() => {});
  simTickRef.current = () => {
    // random bot case opening -> drop + maybe bet
    const c = Math.random() < 0.45 ? CASES[0] : pick(CASES);
    const item = pick(c.items);
    const def = getSkin(item.skinId);
    const bot = pick(BOTS);
    const ev: DropEvent = { id: uid('d'), ts: Date.now(), user: bot.name, bot: true, skinId: def.id, value: def.price };
    setDrops((ds) => [ev, ...ds].slice(0, 26));
    if (Math.random() < 0.7) {
      const win = def.price >= c.price;
      const b: BetRecord = {
        id: uid('b'),
        ts: Date.now(),
        user: bot.name,
        bot: true,
        game: 'Cases',
        detail: def.fullName,
        wager: c.price,
        payout: win ? def.price : 0,
        mult: +(def.price / c.price).toFixed(2),
        win,
        skinId: def.id,
      };
      setBotBets((bs) => [b, ...bs].slice(0, 26));
    }
  };
  useEffect(() => {
    const iv = window.setInterval(() => simTickRef.current(), 2600);
    return () => window.clearInterval(iv);
  }, []);

  const chatTickRef = useRef<() => void>(() => {});
  chatTickRef.current = () => {
    const bot = pick(BOTS);
    const msg: ChatMsg = { id: uid('m'), ts: Date.now(), user: bot.name, color: bot.color, text: pick(CHAT_LINES), bot: true };
    setChat((c) => [...c, msg].slice(-70));
  };
  useEffect(() => {
    const iv = window.setInterval(() => chatTickRef.current(), 7500);
    return () => window.clearInterval(iv);
  }, []);

  useEffect(() => {
    const iv = window.setInterval(() => setOnline((n) => clamp(n + Math.round((Math.random() - 0.48) * 26), 1180, 2680)), 4200);
    return () => window.clearInterval(iv);
  }, []);

  const value: AppContextValue = {
    state,
    view,
    setView,
    modal,
    openModal,
    closeModal,
    chatOpen,
    setChatOpen,
    toasts,
    notify,
    drops,
    botBets,
    chat,
    online,
    sendChat,
    claimRain,
    deposit,
    redeemPromo,
    claimDaily,
    rollCase,
    sellSkin,
    sellSkins,
    sellAll,
    requestWithdraw,
    rotateSeed,
    setClientSeed,
    resetAll,
    upgrade,
    runBattle,
    signContract,
    startWager,
    settleWager,
    toggleMute,
    setTradeUrl,
    setName,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function getAllSkins(): SkinDef[] {
  return ALL_SKINS;
}
function rarityOrder(r: SkinDef['rarity']): number {
  const map: Record<SkinDef['rarity'], number> = { consumer: 1, industrial: 2, milspec: 3, restricted: 4, classified: 5, covert: 6, rare: 7, contraband: 8 };
  return map[r];
}

export { hmacSha256 };
