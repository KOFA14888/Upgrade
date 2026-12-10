// ============================================================================
// Overlays — Inventory drawer, Profile (level/stats/fair/trades), Deposit +
// promo, Steam Trade URL withdrawal simulation, Provably Fair verifier.
// ============================================================================
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  ExternalLink,
  Gift,
  Hash,
  History,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import { useApp, levelProgress, type ProfileTab } from '../store';
import { RARITIES, cx, fairRoll, money, sha256, type BetRecord } from '../lib/core';
import { PROMO_CODES, getSkin } from '../data/catalog';
import { Countdown, Drawer, Modal, SkinCard, SkinImage, useNow } from './bits';

// ---------------------------------------------------------------------------
// Copy button
// ---------------------------------------------------------------------------
export function CopyButton({ text, className, label }: { text: string; className?: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className={cx('inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-bold text-dim transition hover:text-white', className)}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        setOk(true);
        window.setTimeout(() => setOk(false), 1400);
      }}
    >
      {ok ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
      {label ?? (ok ? 'Copied' : 'Copy')}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Inventory drawer
// ---------------------------------------------------------------------------
type SortKey = 'recent' | 'valueDesc' | 'valueAsc';
function InventoryDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, sellSkin, sellAll, openModal } = useApp();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [sort, setSort] = useState<SortKey>('recent');

  const total = state.inventory.reduce((a, i) => a + i.value, 0);
  const cats = ['All', 'Knife', 'Gloves', 'Rifle', 'Sniper', 'Pistol', 'SMG', 'Heavy'];
  const items = useMemo(() => {
    let list = state.inventory.map((inst) => ({ inst, def: getSkin(inst.id) }));
    if (cat !== 'All') list = list.filter((x) => x.def.cat === cat);
    if (q.trim()) {
      const qq = q.toLowerCase();
      list = list.filter((x) => x.def.fullName.toLowerCase().includes(qq));
    }
    if (sort === 'valueDesc') list.sort((a, b) => b.inst.value - a.inst.value);
    if (sort === 'valueAsc') list.sort((a, b) => a.inst.value - b.inst.value);
    if (sort === 'recent') list.sort((a, b) => b.inst.at - a.inst.at);
    return list;
  }, [state.inventory, q, cat, sort]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2.5">
          Inventory
          <span className="badge bg-violet-500/20 text-violet-300 shadow-[inset_0_0_0_1px_rgba(139,92,246,0.4)]">{state.inventory.length} items</span>
        </span>
      }
      headerExtra={
        state.inventory.length > 0 ? (
          <button className="btn btn-gold mr-1 hidden h-9 px-3 text-[12px] sm:inline-flex" onClick={sellAll}>
            <Coins size={15} /> Sell All · {money(total)}
          </button>
        ) : undefined
      }
    >
      <div className="space-y-3 p-4">
        <div className="surface-flat flex items-center justify-between gap-3 !rounded-2xl px-4 py-3">
          <div>
            <div className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-faint">Inventory value</div>
            <div className="font-display text-2xl font-bold tabular-nums text-emerald-300">{money(total)}</div>
          </div>
          {state.inventory.length > 0 && (
            <button className="btn btn-gold h-10 px-3.5 text-[12px] sm:hidden" onClick={sellAll}>
              <Coins size={15} /> Sell All
            </button>
          )}
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input pl-10" placeholder="Search your skins…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        <div className="flex items-center gap-2">
          <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
            {cats.map((c) => (
              <button key={c} className={cx('chip px-3 py-1.5 text-[11.5px]', cat === c && 'active')} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
          <select className="input h-9 w-auto !py-0 text-[12px] font-bold" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort">
            <option value="recent">Recent</option>
            <option value="valueDesc">Value ↓</option>
            <option value="valueAsc">Value ↑</option>
          </select>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/12 px-6 py-14 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/5 text-faint">
              <Search size={26} />
            </div>
            <div className="font-display text-lg font-bold uppercase text-white">{state.inventory.length ? 'No skins match' : 'Empty inventory'}</div>
            <p className="max-w-xs text-sm text-dim">{state.inventory.length ? 'Try another search or category.' : 'Open a case or claim your daily free case to start your collection.'}</p>
            {!state.inventory.length && (
              <button className="btn btn-emerald mt-1" onClick={() => { onClose(); useAppJump('cases'); }}>
                <Gift size={16} /> Open Cases
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 pb-6">
            {items.map(({ inst, def }) => (
              <SkinCard key={inst.uid} id={def.id} inst={inst} size="sm"
                footer={
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <button className="btn btn-emerald h-8 px-1 text-[11px]" onClick={() => sellSkin(inst.uid)}>
                      <Coins size={13} /> Sell
                    </button>
                    <button className="btn btn-dark h-8 px-1 text-[11px]" onClick={() => openModal({ type: 'trade', uid: inst.uid })}>
                      <Send size={12} /> Steam
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>
    </Drawer>
  );
}

// helper to navigate from drawer empty state without hook ordering issues
function useAppJump(v: 'cases') {
  // replaced at runtime via event
  window.dispatchEvent(new CustomEvent('upcase:nav', { detail: v }));
}

// ---------------------------------------------------------------------------
// Deposit + promo modal
// ---------------------------------------------------------------------------
const PRESETS = [10, 50, 100, 250, 500, 1000];
function DepositModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { deposit, redeemPromo } = useApp();
  const [custom, setCustom] = useState('');
  const [code, setCode] = useState('');
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <Modal open={open} onClose={onClose} title="Deposit & Promo Codes" subtitle="Demo balance — deposits are simulated and instant." accent="#10B981">
      <div className="space-y-6 p-5 sm:p-7">
        <div>
          <div className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-faint">Quick deposit (USD)</div>
          <div className="grid grid-cols-3 gap-2.5">
            {PRESETS.map((a) => (
              <button key={a} onClick={() => deposit(a)} className="surface-flat card-hover group flex flex-col items-center gap-0.5 py-4 hover:!border-emerald-400/50">
                <span className="font-display text-xl font-bold text-white group-hover:text-emerald-300">${a}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-faint">add funds</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-faint">$</span>
              <input className="input pl-7" inputMode="decimal" placeholder="Custom amount" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^0-9.]/g, ''))} />
            </div>
            <button
              className="btn btn-emerald px-6"
              onClick={() => {
                const n = parseFloat(custom);
                if (n > 0) {
                  deposit(n);
                  setCustom('');
                }
              }}
            >
              Add
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4AE39]/25 bg-gradient-to-b from-[#E4AE39]/10 to-transparent p-4">
          <div className="mb-2 flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#F2C14E]">
            <Gift size={15} /> Promo code
          </div>
          <div className="flex gap-2">
            <input className="input uppercase" placeholder="Enter code (try CS2FREE)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && apply()} />
            <button className="btn btn-gold px-5" onClick={apply}>
              Redeem
            </button>
          </div>
          {codeMsg && (
            <div className={cx('mt-2.5 flex items-center gap-2 text-[12.5px] font-bold', codeMsg.ok ? 'text-emerald-400' : 'text-[#ff7b7b]')}>
              {codeMsg.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />} {codeMsg.text}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {Object.entries(PROMO_CODES).map(([c, p]) => (
              <button key={c} onClick={() => { setCode(c); const r = redeemPromo(c); setCodeMsg(r.ok ? { ok: true, text: `${c} activated: +$${p.amount}` } : { ok: false, text: r.error ?? 'Cannot redeem' }); }} className="chip !border-[#E4AE39]/30 !text-[#F2C14E] hover:!bg-[#E4AE39]/15">
                <Zap size={12} /> {c} · +${p.amount}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-white/8 bg-white/[0.03] p-3.5 text-[12px] leading-relaxed text-dim">
          <Lock size={15} className="mt-0.5 shrink-0 text-emerald-400" />
          This is a front-end demo economy. No real payments, Steam login or trades occur — every balance change is stored locally in your browser.
        </div>
      </div>
    </Modal>
  );

  function apply() {
    if (!code.trim()) return;
    const r = redeemPromo(code);
    setCodeMsg(r.ok ? { ok: true, text: `${code} activated — $${r.amount} added to balance!` } : { ok: false, text: r.error ?? 'Invalid code' });
    if (r.ok) setCode('');
  }
}

// ---------------------------------------------------------------------------
// Trade withdrawal modal (Steam Trade URL simulation)
// ---------------------------------------------------------------------------
function TradeModal({ open, uid, onClose }: { open: boolean; uid: string | null; onClose: () => void }) {
  const { state, requestWithdraw } = useApp();
  const [url, setUrl] = useState(state.tradeUrl);
  const [tradeId, setTradeId] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setUrl(state.tradeUrl);
      setTradeId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, uid]);

  const inv = state.inventory.find((i) => i.uid === uid);
  const trade = state.trades.find((t) => t.id === tradeId);
  const skinId = inv?.id ?? trade?.skinId ?? '';
  const def = skinId ? getSkin(skinId) : null;
  const step = trade?.status === 'done' ? 3 : trade?.status === 'sent' ? 2 : trade ? 1 : 0;

  return (
    <Modal open={open} onClose={onClose} title="Withdraw to Steam" subtitle="Simulated bot trade-offer with security confirmation." accent="#38BDF8">
      <div className="space-y-5 p-5 sm:p-7">
        {def && (
          <div className="surface-flat flex items-center gap-4 p-4">
            <div className="w-28 shrink-0"><SkinImage id={def.id} className="h-20 w-full" /></div>
            <div className="min-w-0">
              <div className="font-display text-[11px] font-bold uppercase tracking-widest text-faint">{def.weapon}</div>
              <div className="truncate text-lg font-extrabold text-white">{def.name}</div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="badge bg-white/8 text-[#c6d0e4]">{trade?.wear ?? inv?.wear ?? def.wear}</span>
                {(trade?.st ?? inv?.st) && <span className="badge bg-[#E4AE39]/15 text-[#FFCB47] shadow-[inset_0_0_0_1px_rgba(228,174,57,0.5)]">ST™</span>}
                <span className="font-display text-lg font-bold" style={{ color: RARITIES[def.rarity].color }}>{money(trade?.value ?? inv?.value ?? def.price)}</span>
              </div>
            </div>
          </div>
        )}

        {!trade ? (
          <>
            <div>
              <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.18em] text-faint">Your Steam Trade URL</label>
              <input className="input font-mono2 text-[12.5px]" placeholder="https://steamcommunity.com/tradeoffer/new/?partner=...&token=..." value={url} onChange={(e) => setUrl(e.target.value)} />
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-faint">Steam → Profile → Inventory → Trade Offers → “Who can send me Trade Offers?” → Copy Trade URL.</p>
            </div>
            <button
              className="btn btn-emerald w-full py-3.5 text-[14px]"
              onClick={() => {
                if (!uid) return;
                const t = requestWithdraw(uid, url);
                if (t) setTradeId(t.id);
              }}
            >
              <Send size={17} /> Send Trade Offer
            </button>
          </>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Offer created', icon: <CheckCircle2 size={18} />, done: step >= 1 },
                { label: 'Bot offer sent', icon: <Send size={17} />, done: step >= 2 },
                { label: 'Delivered', icon: <BadgeCheck size={18} />, done: step >= 3 },
              ].map((s, i) => (
                <div key={s.label} className={cx('flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center', s.done ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300' : 'border-white/8 bg-white/[0.03] text-faint')}>
                  {i === step && step < 3 ? <Loader2 size={18} className="animate-spin" /> : s.icon}
                  <span className="text-[10.5px] font-extrabold uppercase leading-tight tracking-wide">{s.label}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#E4AE39]/30 bg-[#E4AE39]/10 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <KeyRound size={18} className="text-[#F2C14E]" />
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F2C14E]/80">Trade security code</div>
                  <div className="font-mono2 text-xl font-bold tracking-[0.3em] text-[#FFD76A]">{trade.code}</div>
                </div>
              </div>
              <CopyButton text={trade.code} />
            </div>
            <p className="flex items-start gap-2 text-[12px] leading-relaxed text-dim">
              <Clock size={14} className="mt-0.5 shrink-0 text-sky-400" />
              The UPCASE trade bot is preparing the offer. In the real flow you would confirm the identical code in your Steam mobile authenticator. Status updates automatically.
            </p>
            <button className="btn btn-dark w-full" onClick={onClose}>Done</button>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Provably Fair panel + modal
// ---------------------------------------------------------------------------
function FairVerifier({ bet }: { bet?: BetRecord }) {
  const { state } = useApp();
  const [server, setServer] = useState(state.serverSeed);
  const [client, setClient] = useState(bet?.fair?.client ?? state.clientSeed);
  const [nonce, setNonce] = useState(bet?.fair?.nonce ?? Math.max(0, state.nonce - 1));
  const result = useMemo(() => fairRoll(server || 'x', client || 'x', Number(nonce) || 0), [server, client, nonce]);
  const expected = bet?.fair?.hmac;
  const matches = expected ? expected === result.hmac : undefined;

  return (
    <div className="space-y-3 rounded-2xl border border-white/8 bg-[#0c111a] p-4">
      <div className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.16em] text-emerald-300">
        <ShieldCheck size={15} /> Roll Verifier
      </div>
      <div className="grid gap-2.5 sm:grid-cols-3">
        <label className="block sm:col-span-1">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-faint">Server seed</span>
          <input className="input font-mono2 !px-2.5 text-[11px]" value={server} onChange={(e) => setServer(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-faint">Client seed</span>
          <input className="input font-mono2 !px-2.5 text-[11px]" value={client} onChange={(e) => setClient(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-faint">Nonce</span>
          <input className="input font-mono2 !px-2.5 text-[11px]" inputMode="numeric" value={nonce} onChange={(e) => setNonce(Math.max(0, parseInt(e.target.value || '0', 10) || 0))} />
        </label>
      </div>
      <div className="grid gap-2 font-mono2 text-[11px] sm:grid-cols-2">
        <div className="truncate rounded-lg bg-black/40 px-3 py-2 text-dim">HMAC: <span className="text-sky-300">{result.hmac.slice(0, 24)}…</span></div>
        <div className="rounded-lg bg-black/40 px-3 py-2 text-dim">Roll: <span className="font-bold text-emerald-300">{(result.roll * 100).toFixed(4)}</span> / 100</div>
      </div>
      {expected && (
        <div className={cx('flex items-center gap-2 rounded-lg px-3 py-2 text-[12px] font-bold', matches ? 'bg-emerald-500/12 text-emerald-300' : 'bg-[#EB4B4B]/12 text-[#ff8a8a]')}>
          {matches ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
          {matches ? 'HMAC matches the recorded bet — outcome is provably fair.' : `Recorded HMAC: ${expected.slice(0, 18)}… (rotate to the seed used by this bet if it was created before a rotation).`}
        </div>
      )}
    </div>
  );
}

export function FairPanel({ bet }: { bet?: BetRecord }) {
  const { state, setClientSeed, rotateSeed } = useApp();
  const [seedInput, setSeedInput] = useState(state.clientSeed);
  const hash = useMemo(() => sha256(state.serverSeed), [state.serverSeed]);
  return (
    <div className="space-y-5 p-5 sm:p-7">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
          <div className="mb-1.5 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-faint"><Hash size={13} /> Server seed hash (SHA-256)</div>
          <div className="break-all font-mono2 text-[11.5px] leading-relaxed text-emerald-300/90">{hash}</div>
          <div className="mt-2"><CopyButton text={hash} /></div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
          <div className="mb-1.5 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-faint"><KeyRound size={13} /> Client seed (you control it)</div>
          <div className="flex gap-2">
            <input className="input font-mono2 text-[12px]" value={seedInput} onChange={(e) => setSeedInput(e.target.value)} />
            <button className="btn btn-dark px-3.5" onClick={() => setClientSeed(seedInput)}>Save</button>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-[11px] text-faint">Current nonce: <b className="font-mono2 text-white">{state.nonce}</b></span>
            <button className="btn btn-ghost h-8 px-3 text-[11.5px]" onClick={rotateSeed}><RefreshCw size={13} /> Rotate seed</button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/8 bg-[#0c111a] p-4 font-mono2 text-[11.5px] leading-relaxed text-dim">
        <div className="mb-1.5 font-sans text-[11px] font-extrabold uppercase tracking-[0.18em] text-white">Roll formula</div>
        outcome = HMAC_SHA256(server_seed, <span className="text-sky-300">`${state.clientSeed}:${state.nonce}`</span>)<br />
        roll = parseInt(first 8 hex chars, 16) / 4294967295 ∈ [0, 1)<br />
        Case item = weighted index over case odds · Upgrade win iff roll × 100 &lt; chance% · Mines positions from seeded PRNG.
      </div>

      <FairVerifier bet={bet} />

      {state.revealedSeeds.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-faint"><History size={14} /> Revealed server seeds</div>
          <div className="space-y-2">
            {state.revealedSeeds.map((r) => (
              <div key={r.at} className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono2 text-[11.5px] text-[#d7e0f2]">{r.seed}</div>
                  <div className="text-[10px] text-faint">{new Date(r.at).toLocaleString()}</div>
                </div>
                <CopyButton text={r.seed} label="Seed" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function FairModalHost({ open, bet, onClose }: { open: boolean; bet?: BetRecord; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Provably Fair" subtitle="Every roll is verifiable with HMAC-SHA256." wide accent="#10B981">
      <FairPanel bet={bet} />
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Profile modal (tabs)
// ---------------------------------------------------------------------------
function ProfileModal({ open, tab, onClose }: { open: boolean; tab: ProfileTab; onClose: () => void }) {
  const { state, setName, resetAll, openModal } = useApp();
  const [t, setT] = useState<ProfileTab>(tab);
  const [confirmReset, setConfirmReset] = useState(false);
  const now = useNow(1000);
  useEffect(() => {
    if (open) {
      setT(tab);
      setConfirmReset(false);
    }
  }, [open, tab]);
  const lp = levelProgress(state.xp);
  const dailyReady = !state.lastDaily || now - state.lastDaily >= 86400000;

  const tabs: { key: ProfileTab; label: string; icon: ReactNode }[] = [
    { key: 'profile', label: 'Profile', icon: <Star size={15} /> },
    { key: 'stats', label: 'Stats', icon: <Zap size={15} /> },
    { key: 'fair', label: 'Provably Fair', icon: <ShieldCheck size={15} /> },
    { key: 'trades', label: 'Trades', icon: <Send size={15} /> },
  ];

  return (
    <Modal open={open} onClose={onClose} title="Player Profile" wide accent="#8B5CF6"
      headerRight={<span className="mr-1 hidden items-center gap-1.5 rounded-lg bg-emerald-500/12 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-300 sm:inline-flex"><span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" /> DEMO STEAM</span>}
    >
      <div className="border-b border-white/8 px-5 pt-2 sm:px-7">
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((tb) => (
            <button key={tb.key} onClick={() => setT(tb.key)} className={cx('flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-[13px] font-extrabold uppercase tracking-wide transition', t === tb.key ? 'border-emerald-400 text-white' : 'border-transparent text-faint hover:text-dim')}>
              {tb.icon} {tb.label}
              {tb.key === 'trades' && state.trades.length > 0 && <span className="badge bg-sky-500/20 text-sky-300">{state.trades.length}</span>}
            </button>
          ))}
        </div>
      </div>

      {t === 'profile' && (
        <div className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <div className="relative">
              <div className="grid h-24 w-24 place-items-center rounded-3xl bg-gradient-to-br from-[#2fe6a7] via-[#10B981] to-[#0a5c46] font-display text-4xl font-bold text-[#04130d] shadow-[0_18px_50px_-12px_rgba(16,185,129,0.8)]">{state.name.slice(0, 1).toUpperCase()}</div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1b2230] px-2.5 py-1 text-[11px] font-black text-emerald-300 ring-1 ring-emerald-400/40">LVL {lp.level}</span>
            </div>
            <div className="w-full flex-1 text-center sm:text-left">
              <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-[0.2em] text-faint">Display name</label>
              <input className="input max-w-xs text-center font-bold sm:text-left" defaultValue={state.name} key={state.name} onBlur={(e) => setName(e.target.value)} maxLength={20} />
              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                  <span className="text-dim">Level {lp.level} progress</span>
                  <span className="font-mono2 text-emerald-300">{state.xp} XP · {Math.round(lp.pct)}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-black/50 ring-1 ring-white/8">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-[#34d399] shadow-[0_0_14px_rgba(16,185,129,0.8)] transition-[width] duration-700" style={{ width: `${lp.pct}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="surface-flat p-4">
              <div className="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-faint"><Coins size={13} className="text-emerald-400" /> Balance</div>
              <div className="mt-1 font-display text-2xl font-bold text-emerald-300">{money(state.balance)}</div>
            </div>
            <div className="surface-flat p-4">
              <div className="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-faint"><Gift size={13} className="text-[#F2C14E]" /> Daily case</div>
              <div className="mt-1 font-display text-lg font-bold text-white">{dailyReady ? 'Ready to open!' : <Countdown to={state.lastDaily + 86400000} className="text-sky-300" />}</div>
            </div>
            <div className="surface-flat p-4">
              <div className="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-faint"><ShieldCheck size={13} className="text-sky-400" /> Fairness</div>
              <div className="mt-1 font-display text-lg font-bold text-white">HMAC-SHA256</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button className="btn btn-emerald" onClick={() => openModal({ type: 'deposit' })}><Coins size={16} /> Deposit / Promo</button>
            <button className="btn btn-dark" onClick={() => setT('fair')}><ShieldCheck size={16} /> Verify fairness</button>
            <button className="btn btn-ghost ml-auto !text-[#ff8a8a] hover:!bg-[#EB4B4B]/10" onClick={() => (confirmReset ? resetAll() : setConfirmReset(true))}>
              <Trash2 size={15} /> {confirmReset ? 'Click again to wipe & reload' : 'Reset demo data'}
            </button>
          </div>
        </div>
      )}

      {t === 'stats' && (
        <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4 sm:p-7">
          {[
            { l: 'Cases opened', v: state.stats.opened, icon: <Gift size={17} />, c: '#10B981' },
            { l: 'Upgrades', v: state.stats.upgrades, icon: <Zap size={17} />, c: '#34D399' },
            { l: 'Upgrade win rate', v: state.stats.upgrades ? `${Math.round((state.stats.upgradeWins / state.stats.upgrades) * 100)}%` : '—', icon: <Star size={17} />, c: '#E4AE39' },
            { l: 'Battles played', v: state.stats.battles, icon: <SwordsIcon />, c: '#F43F5E' },
            { l: 'Contracts signed', v: state.stats.contracts, icon: <History size={17} />, c: '#8B5CF6' },
            { l: 'Crash rounds', v: state.stats.crashRounds, icon: <Zap size={17} />, c: '#F59E0B' },
            { l: 'Mines rounds', v: state.stats.minesRounds, icon: <ShieldCheck size={17} />, c: '#38BDF8' },
            { l: 'Total wagered', v: money(state.stats.wagered, 0), icon: <Coins size={17} />, c: '#34D399' },
            { l: 'Biggest payout', v: money(state.stats.biggestWin, 0), icon: <TrophyIcon />, c: '#E4AE39' },
            { l: 'Inventory skins', v: state.inventory.length, icon: <Gift size={17} />, c: '#D32CE6' },
            { l: 'Trades made', v: state.trades.length, icon: <Send size={17} />, c: '#38BDF8' },
            { l: 'Promos used', v: state.promos.length, icon: <BadgeCheck size={17} />, c: '#10B981' },
          ].map((s) => (
            <div key={s.l} className="surface-flat card-hover p-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ color: s.c, background: `${s.c}1c` }}>{s.icon}</span>
              <div className="mt-2.5 font-display text-[22px] font-bold leading-none tabular-nums text-white">{s.v}</div>
              <div className="mt-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-faint">{s.l}</div>
            </div>
          ))}
        </div>
      )}

      {t === 'fair' && <FairPanel />}

      {t === 'trades' && (
        <div className="space-y-3 p-5 sm:p-7">
          {state.trades.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/12 px-6 py-14 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/5 text-faint"><Send size={26} /></div>
              <div className="font-display text-lg font-bold uppercase text-white">No withdrawals yet</div>
              <p className="max-w-sm text-sm text-dim">Open the inventory and press “Steam” on any skin to simulate a trade offer with a security code.</p>
              <button className="btn btn-emerald" onClick={() => openModal({ type: 'inventory' })}><ExternalLink size={15} /> Open inventory</button>
            </div>
          )}
          {state.trades.map((tr) => {
            const d = getSkin(tr.skinId);
            return (
              <div key={tr.id} className="surface-flat flex items-center gap-3.5 p-3.5">
                <div className="w-20 shrink-0"><SkinImage id={tr.skinId} className="h-16 w-full" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-extrabold text-white">{d.fullName}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-faint">
                    <span className="badge bg-white/8 text-[#c6d0e4]">{tr.wear}</span>
                    {tr.st && <span className="badge bg-[#E4AE39]/15 text-[#FFCB47]">ST™</span>}
                    <span className="font-display text-[13px] font-bold" style={{ color: RARITIES[d.rarity].color }}>{money(tr.value)}</span>
                    <span className="hidden truncate font-mono2 sm:inline">· {tr.url.slice(0, 42)}…</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="font-mono2 text-[11px] font-bold tracking-[0.2em] text-[#F2C14E]">CODE {tr.code}</span>
                    <CopyButton text={tr.code} />
                  </div>
                </div>
                <span className={cx('badge shrink-0 px-2.5 py-1.5 text-[10px]', tr.status === 'done' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-sky-500/15 text-sky-300')}>
                  {tr.status === 'done' ? <><BadgeCheck size={12} /> DELIVERED</> : tr.status === 'sent' ? <><Send size={11} /> OFFER SENT</> : <><Loader2 size={12} className="animate-spin" /> PROCESSING</>}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

function SwordsIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" /><line x1="13" x2="19" y1="19" y2="13" /><line x1="16" x2="20" y1="16" y2="20" /><line x1="19" x2="21" y1="21" y2="19" /><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5" /><line x1="5" x2="9" y1="14" y2="18" /><line x1="7" x2="4" y1="17" y2="20" /><line x1="3" x2="5" y1="19" y2="21" /></svg>
  );
}
function TrophyIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" /></svg>
  );
}

// ---------------------------------------------------------------------------
// Root overlays host
// ---------------------------------------------------------------------------
export function Overlays() {
  const { modal, closeModal, setView } = useApp();
  useEffect(() => {
    const fn = (e: Event) => setView((e as CustomEvent<ViewKeyLike>).detail);
    window.addEventListener('upcase:nav', fn);
    return () => window.removeEventListener('upcase:nav', fn);
  }, [setView]);

  return (
    <>
      <InventoryDrawer open={modal.type === 'inventory'} onClose={closeModal} />
      <ProfileModal open={modal.type === 'profile'} tab={modal.type === 'profile' ? modal.tab : 'profile'} onClose={closeModal} />
      <DepositModal open={modal.type === 'deposit'} onClose={closeModal} />
      <TradeModal open={modal.type === 'trade'} uid={modal.type === 'trade' ? modal.uid : null} onClose={closeModal} />
      <FairModalHost open={modal.type === 'fair'} bet={modal.type === 'fair' ? modal.bet : undefined} onClose={closeModal} />
    </>
  );
}
type ViewKeyLike = 'cases' | 'upgrader' | 'battles' | 'contracts' | 'crash' | 'mines';
