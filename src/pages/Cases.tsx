// ============================================================================
// CasesPage — catalog + hero + the full case-opening roulette experience
// (1/2/3 simultaneous reels, fast mode, odds, sell/keep outcomes, fair link)
// ============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  CircleDollarSign,
  Gauge,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { useApp, type CaseRollResult, type RollOutcome } from '../store';
import { RARITIES, cx, exactPercents, money, sfx } from '../lib/core';
import { CASES, getCase, getSkin, type CaseDef, type CaseGroup } from '../data/catalog';
import heroImg from '../assets/cases/printstream.jpg';
import { Confetti, Modal, SkinCard, SkinImage } from '../components/bits';
import { LiveBets } from '../components/Sections';

const TILE_STEP = 124; // tile width 116 + 8 right margin
const STRIP_LEN = 64;
const TARGET_IDX = 54;

function weightedSkinId(c: CaseDef): string {
  const total = c.items.reduce((a, i) => a + i.w, 0);
  let r = Math.random() * total;
  for (const it of c.items) {
    r -= it.w;
    if (r < 0) return it.skinId;
  }
  return c.items[0].skinId;
}

function buildStrip(c: CaseDef, winId: string): string[] {
  const arr: string[] = [];
  for (let i = 0; i < STRIP_LEN; i++) arr.push(i === TARGET_IDX ? winId : weightedSkinId(c));
  return arr;
}

// ---------------------------------------------------------------------------
// Reel tile
// ---------------------------------------------------------------------------
function ReelTile({ id, win, inst }: { id: string; win?: boolean; inst?: RollOutcome['inv'] }) {
  const def = getSkin(id);
  const rc = RARITIES[def.rarity].color;
  return (
    <div
      className={cx('relative flex h-[132px] w-[116px] flex-col items-center justify-end overflow-hidden rounded-xl border px-1.5 pb-2 pt-2', win ? 'border-transparent' : 'border-white/8 bg-[#141a27]')}
      style={
        win
          ? { background: `linear-gradient(180deg, ${rc}2e, #141a27 62%)`, boxShadow: `0 0 0 2px ${rc}, 0 0 34px -4px ${rc}` }
          : { background: 'linear-gradient(180deg,#1a2130,#121724)' }
      }
    >
      <div className="skin-glow" style={{ ['--rc' as string]: rc, bottom: -18, height: 40 }} />
      <SkinImage id={id} className="h-[68px] w-full" />
      <div className="relative z-[2] mt-1 w-full text-center">
        <div className="truncate text-[9px] font-bold uppercase tracking-wide text-faint">{def.weapon}</div>
        <div className="truncate text-[10.5px] font-extrabold leading-tight text-white">{def.name}</div>
        <div className="font-display text-[11px] font-bold tabular-nums" style={{ color: rc }}>
          {money(inst ? inst.value : def.price)}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Single spinning reel
// ---------------------------------------------------------------------------
function Reel({ caseDef, outcome, fast, stagger, onDone }: { caseDef: CaseDef; outcome: RollOutcome; fast: boolean; stagger: number; onDone: () => void }) {
  const strip = useMemo(() => buildStrip(caseDef, outcome.def.id), [caseDef, outcome]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [moving, setMoving] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const w = wrapRef.current?.clientWidth ?? 340;
      const jitter = Math.random() * 30 - 15;
      const target = w / 2 - TILE_STEP / 2 - TARGET_IDX * TILE_STEP + jitter;
      setMoving(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setX(target)));
    }, 120 + stagger);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const duration = fast ? 2300 : 5200;

  // safety net: always complete even if a transitionend is swallowed
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (!finishedRef.current) {
        finishedRef.current = true;
        onDone();
      }
    }, duration + 600 + stagger);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={wrapRef} className="reel-mask h-[140px] sm:h-[152px]">
      <div className="reel-pointer" />
      <div
        className="absolute left-0 top-1/2 flex will-change-transform"
        style={{ transform: `translate3d(${x}px,-50%,0)`, transition: moving ? `transform ${duration}ms cubic-bezier(0.10,0.62,0.06,1)` : 'none' }}
        onTransitionEnd={(e) => {
          if (e.propertyName === 'transform' && !finishedRef.current) {
            finishedRef.current = true;
            onDone();
          }
        }}
      >
        {strip.map((id, i) => (
          <div key={i} className="mr-2 shrink-0" style={{ width: 116 }}>
            <ReelTile id={id} win={i === TARGET_IDX} inst={i === TARGET_IDX ? outcome.inv : undefined} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Odds list
// ---------------------------------------------------------------------------
function OddsList({ caseDef }: { caseDef: CaseDef }) {
  const pcts = useMemo(() => exactPercents(caseDef.items.map((i) => i.w), 2), [caseDef]);
  return (
    <div className="thin-scroll max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
      {caseDef.items.map((it, i) => {
        const def = getSkin(it.skinId);
        const rc = RARITIES[def.rarity].color;
        return (
          <div key={it.skinId} className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.025] px-2.5 py-1.5" style={{ boxShadow: `inset 3px 0 0 ${rc}` }}>
            <SkinImage id={def.id} className="h-10 w-14 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12.5px] font-extrabold text-white">{def.fullName}</div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider" style={{ color: rc }}>{RARITIES[def.rarity].label}</div>
            </div>
            <div className="text-right">
              <div className="font-display text-[13px] font-bold tabular-nums text-white">{pcts[i].toFixed(2)}%</div>
              <div className="text-[11px] font-semibold tabular-nums text-faint">{money(def.price)}</div>
            </div>
          </div>
        );
      })}
      <div className="pt-1 text-center text-[10.5px] font-bold uppercase tracking-widest text-faint">Odds sum to 100% · weighted HMAC roll</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Case opening workspace (keyed by case id)
// ---------------------------------------------------------------------------
function CaseWorkspace({ caseDef, onClose }: { caseDef: CaseDef; onClose: () => void }) {
  const { rollCase, sellSkin, state } = useApp();
  const [count, setCount] = useState<1 | 2 | 3>(1);
  const [fast, setFast] = useState(false);
  const [showOdds, setShowOdds] = useState(false);
  const [result, setResult] = useState<CaseRollResult | null>(null);
  const [finished, setFinished] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'done'>('idle');
  const [sold, setSold] = useState<Set<string>>(new Set());
  const [confetti, setConfetti] = useState(false);

  const totalCost = caseDef.price * count;
  const allFinished = !!result && finished >= result.rolls.length;
  const done = phase === 'done' && allFinished;

  // flip the workspace to the settled state once every reel reported in
  useEffect(() => {
    if (allFinished && phase === 'spinning') setPhase('done');
  }, [allFinished, phase]);

  // tick sounds while spinning
  useEffect(() => {
    if (phase !== 'spinning') return;
    const iv = window.setInterval(() => sfx.tick(), 130);
    return () => window.clearInterval(iv);
  }, [phase]);

  useEffect(() => {
    if (done && result) {
      const sum = result.rolls.reduce((a, r) => a + r.inv.value, 0);
      const big = result.rolls.some((r) => RARITIES[getSkin(r.def.id).rarity].order >= 7) || sum >= caseDef.price * 6;
      if (big) {
        sfx.bigWin();
        setConfetti(true);
        const t = window.setTimeout(() => setConfetti(false), 5200);
        return () => window.clearTimeout(t);
      }
      sfx.win();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const doOpen = () => {
    const res = rollCase(caseDef.id, count);
    if (!res) return;
    setResult(res);
    setFinished(0);
    setSold(new Set());
    setPhase('spinning');
    setShowOdds(false);
  };

  const sellOne = (uidStr: string) => {
    const roll = result?.rolls.find((r) => r.inv.uid === uidStr);
    sellSkin(uidStr);
    setSold((s) => new Set(s).add(uidStr));
    void roll;
  };

  const sellAllUnsold = () => {
    if (!result) return;
    const uids = result.rolls.map((r) => r.inv.uid).filter((u) => !sold.has(u));
    uids.forEach((u) => sellSkin(u));
    setSold(new Set(result.rolls.map((r) => r.inv.uid)));
  };

  const totalValue = result?.rolls.reduce((a, r) => a + r.inv.value, 0) ?? 0;
  const soldValue = result?.rolls.filter((r) => sold.has(r.inv.uid)).reduce((a, r) => a + r.inv.value, 0) ?? 0;

  return (
    <Modal
      open
      onClose={onClose}
      title={caseDef.name}
      subtitle={`${caseDef.items.length} skins · odds shown before opening · ${money(caseDef.price)} per case`}
      wide={count === 1}
      xwide={count >= 2}
      accent={caseDef.accent}
    >
    <div className="relative">
      {confetti && <Confetti />}
      {/* case hero / config */}
      {phase === 'idle' && (
        <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[280px_1fr]">
          <div className="relative mx-auto flex w-full max-w-[300px] flex-col items-center justify-center rounded-3xl border border-white/8 bg-[#0d121c] px-6 py-8">
            <div className="absolute inset-x-8 bottom-6 h-24 rounded-[50%] blur-xl" style={{ background: `radial-gradient(ellipse, ${caseDef.accent}55, transparent 70%)` }} />
            <img src={caseDef.img} alt={caseDef.name} className="animate-floaty relative z-[1] h-44 w-full object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.6)]"
              onError={(e) => { const im = e.currentTarget; if (caseDef.remote && im.src !== caseDef.remote) im.src = caseDef.remote; else im.style.opacity = '0.2'; }} />
            {caseDef.tag && <span className="badge absolute left-4 top-4 z-[2] px-2.5 py-1.5 text-[10px]" style={{ color: '#06140e', background: caseDef.accent }}>{caseDef.tag}</span>}
            <div className="relative z-[1] mt-3 text-center">
              <div className="font-display text-2xl font-bold uppercase leading-none text-white">{caseDef.name}</div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums text-emerald-300">{money(caseDef.price)}</div>
            </div>
          </div>

          <div className="flex min-w-0 flex-col">
            <p className="text-[13.5px] leading-relaxed text-dim">{caseDef.blurb}</p>

            {/* count + fast */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="seg">
                {[1, 2, 3].map((n) => (
                  <button key={n} className={count === n ? 'active' : ''} onClick={() => setCount(n as 1 | 2 | 3)}>
                    Open {n}
                  </button>
                ))}
              </div>
              <button className={cx('chip h-9 px-4 text-[12.5px]', fast && 'active')} onClick={() => setFast(!fast)}>
                <Gauge size={15} /> Fast Open {fast ? 'ON' : 'OFF'}
              </button>
              <button className={cx('chip h-9 px-4 text-[12.5px]', showOdds && 'active')} onClick={() => setShowOdds(!showOdds)}>
                <ShieldCheck size={15} /> Odds {showOdds ? '▲' : '▼'}
              </button>
            </div>

            {showOdds && (
              <div className="animate-fade mt-4">
                <OddsList caseDef={caseDef} />
              </div>
            )}

            <div className="mt-auto pt-6">
              <button onClick={doOpen} disabled={state.balance < totalCost} className="btn btn-emerald animate-glow h-14 w-full text-[16px] font-black uppercase tracking-wider" style={{ ['--glow' as string]: 'rgba(16,185,129,0.75)' } as React.CSSProperties}>
                <Zap size={20} />
                {state.balance < totalCost ? 'Insufficient balance — deposit' : `Open ${count} · ${money(totalCost)}`}
              </button>
              {state.balance < totalCost && (
                <button className="mt-2 w-full text-center text-[12px] font-bold text-amber-300 underline-offset-2 hover:underline" onClick={() => useAppDeposit()}>
                  Add funds or redeem CS2FREE (+$50)
                </button>
              )}
              <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-faint">
                <ShieldCheck size={13} className="text-emerald-500" /> HMAC-SHA256 provably fair · nonce advances per roll
              </div>
            </div>
          </div>
        </div>
      )}

      {/* spinning / results */}
      {phase !== 'idle' && result && (
        <div className="space-y-4 p-4 sm:p-6">
          <div className={cx('grid gap-3', result.rolls.length === 1 ? 'grid-cols-1' : result.rolls.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3')}>
            {result.rolls.map((ro, i) => (
              <div key={ro.inv.uid} className="space-y-2">
                <Reel caseDef={caseDef} outcome={ro} fast={fast} stagger={i * 220} onDone={() => setFinished((f) => f + 1)} />
                <ResultActions roll={ro} sold={sold.has(ro.inv.uid)} onSell={() => sellOne(ro.inv.uid)} onFair={() => {
                  const bet = state.myBets.find((b) => b.fair?.nonce === ro.proof.nonce);
                  if (bet) useAppFair(bet);
                }} />
              </div>
            ))}
          </div>

          {/* summary bar */}
          <div className="surface-flat flex flex-wrap items-center gap-3 !rounded-2xl p-4">
            <div>
              <div className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-faint">Total drop value</div>
              <div className="font-display text-2xl font-bold tabular-nums text-white">
                {money(totalValue)}
                {soldValue > 0 && <span className="ml-2 text-[13px] font-bold text-emerald-400">+{money(soldValue)} sold</span>}
              </div>
            </div>
            <div className="ml-auto flex flex-wrap gap-2">
              {done && (
                <>
                  <button className="btn btn-gold" onClick={sellAllUnsold} disabled={sold.size === result.rolls.length}>
                    <CircleDollarSign size={16} /> Sell all {result.rolls.length - sold.size > 0 ? `(${money(result.rolls.filter((r) => !sold.has(r.inv.uid)).reduce((a, r) => a + r.inv.value, 0))})` : 'sold'}
                  </button>
                  <button className="btn btn-emerald" onClick={doOpen}><Zap size={16} /> Open again · {money(totalCost)}</button>
                  <button className="btn btn-dark" onClick={onClose}><X size={16} /> Keep &amp; close</button>
                </>
              )}
              {!done && (
                <div className="flex items-center gap-2 px-2 text-[13px] font-bold text-emerald-300">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-400/30 border-t-emerald-400" /> Rolling{fast ? ' fast' : ''}…
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </Modal>
  );
}

// small action row under each reel result
function ResultActions({ roll, sold, onSell, onFair }: { roll: RollOutcome; sold: boolean; onSell: () => void; onFair: () => void }) {
  const [kept, setKept] = useState(false);
  const rc = RARITIES[roll.def.rarity].color;
  return (
    <div className="animate-pop flex items-center gap-2 rounded-xl border border-white/8 bg-[#121724] p-2" style={{ boxShadow: `inset 0 0 0 1px ${rc}22` }}>
      <div className="min-w-0 flex-1 px-1">
        <div className="truncate text-[12.5px] font-extrabold text-white">{roll.def.fullName}</div>
        <div className="font-display text-[14px] font-bold tabular-nums" style={{ color: rc }}>{money(roll.inv.value)} <span className="text-[10px] font-bold text-faint">{roll.inv.wear}{roll.inv.st ? ' · ST™' : ''}</span></div>
      </div>
      <button className="icon-btn h-9 w-9 shrink-0" title="Verify this roll" onClick={onFair}><ShieldCheck size={15} /></button>
      {sold ? (
        <span className="btn h-9 shrink-0 cursor-default bg-emerald-500/15 px-3 text-[12px] font-bold text-emerald-300">Sold ✓</span>
      ) : (
        <button className="btn btn-emerald h-9 shrink-0 px-3.5 text-[12px]" onClick={onSell}><CircleDollarSign size={15} /> Sell</button>
      )}
      {!kept && !sold && <button className="btn btn-dark h-9 shrink-0 px-3 text-[12px]" onClick={() => setKept(true)}>Keep</button>}
      {kept && <span className="btn h-9 shrink-0 cursor-default bg-white/6 px-3 text-[12px] font-bold text-dim">In bag ✓</span>}
    </div>
  );
}

// navigation helpers used inside workspace
function useAppDeposit() {
  window.dispatchEvent(new CustomEvent('upcase:modal', { detail: { type: 'deposit' } }));
}
function useAppFair(bet: unknown) {
  window.dispatchEvent(new CustomEvent('upcase:modal', { detail: { type: 'fair', bet } }));
}

// ---------------------------------------------------------------------------
// Modal wrapper
// ---------------------------------------------------------------------------
function CaseOpenModal({ caseId, onClose }: { caseId: string | null; onClose: () => void }) {
  const caseDef = caseId ? getCase(caseId) : null;
  const { openModal } = useApp();
  useEffect(() => {
    const fn = (e: Event) => {
      const detail = (e as CustomEvent).detail as { type: string; bet?: unknown };
      if (detail?.type === 'deposit') openModal({ type: 'deposit' });
      if (detail?.type === 'fair' && detail.bet) openModal({ type: 'fair', bet: detail.bet as never });
    };
    window.addEventListener('upcase:modal', fn);
    return () => window.removeEventListener('upcase:modal', fn);
  }, [openModal]);

  if (!caseDef) return null;
  return <CaseWorkspace key={caseDef.id} caseDef={caseDef} onClose={onClose} />;
}

// ---------------------------------------------------------------------------
// Case card
// ---------------------------------------------------------------------------
function CaseCard({ c, onOpen, index }: { c: CaseDef; onOpen: () => void; index: number }) {
  return (
    <button onClick={onOpen} className="skin-tile shine card-hover group flex flex-col p-3.5 text-left sm:p-4" style={{ ['--rc' as string]: c.accent, animationDelay: `${Math.min(index * 40, 400)}ms` }}>
      {c.tag && (
        <span className="badge absolute left-3 top-3 z-[3] px-2 py-1 text-[9.5px]" style={{ color: '#06140e', background: c.accent, boxShadow: `0 6px 16px -6px ${c.accent}` }}>{c.tag}</span>
      )}
      <div className="pointer-events-none absolute inset-x-6 bottom-14 z-0 h-20 rounded-[50%] opacity-60 blur-xl transition-opacity group-hover:opacity-100" style={{ background: `radial-gradient(ellipse, ${c.accent}44, transparent 70%)` }} />
      <div className="relative z-[1] mx-auto flex h-32 w-full items-center justify-center sm:h-40">
        <img
          src={c.img}
          alt={`${c.name} case`}
          loading="lazy"
          className="h-full w-full object-contain drop-shadow-[0_18px_22px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-[1.06] group-hover:-rotate-1"
          onError={(e) => { const im = e.currentTarget; if (c.remote && im.dataset.r !== '1') { im.dataset.r = '1'; im.src = c.remote; } else im.style.opacity = '0.25'; }}
        />
      </div>
      <div className="relative z-[2] mt-auto pt-2">
        <div className="font-display truncate text-[17px] font-bold uppercase leading-tight text-white sm:text-lg">{c.name}</div>
        <div className="mt-0.5 hidden truncate text-[11px] text-faint sm:block">{c.blurb}</div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className="font-display text-[19px] font-bold tabular-nums text-emerald-300 sm:text-xl">{money(c.price)}</span>
          <span className="btn btn-emerald h-9 px-3.5 text-[12px] sm:px-4">
            Open <ChevronRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
const FILTERS: { key: CaseGroup | 'all'; label: string }[] = [
  { key: 'all', label: 'All Cases' },
  { key: 'budget', label: 'Budget' },
  { key: 'rifle', label: 'Rifles' },
  { key: 'sniper', label: 'AWP / Sniper' },
  { key: 'knife', label: 'Knives & Gloves' },
  { key: 'premium', label: 'Premium' },
];

export default function CasesPage() {
  const { setView } = useApp();
  const [filter, setFilter] = useState<CaseGroup | 'all'>('all');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => CASES.filter((c) => (filter === 'all' || c.group === filter) && (!q.trim() || c.name.toLowerCase().includes(q.toLowerCase()))), [filter, q]);
  const featured = ['awp_dragon_lore', 'butterfly_doppler_ruby', 'gloves_pandora'];

  return (
    <div className="mx-auto max-w-[1760px] px-3 pb-4 sm:px-5">
      {/* HERO */}
      <section className="relative mt-4 overflow-hidden rounded-3xl border border-white/10">
        <img src={heroImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0E14] via-[#0B0E14]/82 to-[#0B0E14]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-transparent to-transparent" />
        <div className="relative grid gap-6 p-6 sm:p-10 lg:grid-cols-[1.25fr_1fr] lg:p-14">
          <div className="flex flex-col justify-center">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.22em] text-emerald-300">
              <Sparkles size={13} /> CS2 Case Arena · Provably Fair
            </span>
            <h1 className="font-display mt-4 text-[40px] font-bold uppercase leading-[0.95] tracking-wide text-white sm:text-[64px] lg:text-[72px]">
              Open <span className="bg-gradient-to-r from-[#34d399] via-[#10B981] to-[#22d3ee] bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(16,185,129,0.35)]">legendary</span> skins,
              <br /> upgrade to <span className="text-[#E4AE39] drop-shadow-[0_0_26px_rgba(228,174,57,0.45)]">gold.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-dim sm:text-[15.5px]">
              15 curated cases with real CS2 renders and transparent odds — from the $1.50 Eco Round to the $500 Dragon Lore Souvenir Vault. Spin the upgrader, battle the bots, sign trade-up contracts and cash out in simulated Steam trades.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button className="btn btn-emerald h-13 px-7 py-3.5 text-[15px] font-black uppercase tracking-wide" onClick={() => document.getElementById('case-grid')?.scrollIntoView({ behavior: 'smooth' })}>
                <Package size={19} /> Open Cases
              </button>
              <button className="btn h-13 border border-[#E4AE39]/40 bg-[#E4AE39]/12 px-7 py-3.5 text-[15px] font-black uppercase tracking-wide text-[#FFD76A] hover:bg-[#E4AE39]/22" onClick={() => setView('upgrader')}>
                <TrendingUp size={19} /> Try Upgrader
              </button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
              {[
                { v: '15', l: 'Themed cases' },
                { v: '70+', l: 'Real CS2 skins' },
                { v: '$8.4M', l: 'Skins paid out' },
                { v: '100%', l: 'Verifiable rolls' },
              ].map((s) => (
                <div key={s.l}>
                  <div className="font-display text-[24px] font-bold leading-none text-white">{s.v}</div>
                  <div className="mt-1 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-faint">{s.l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* floating showcase */}
          <div className="relative hidden min-h-[300px] lg:block">
            <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E4AE39]/14 blur-3xl" />
            <div className="absolute left-[8%] top-[6%] w-56 animate-floaty" style={{ animationDelay: '0.4s' }}>
              <SkinCard id={featured[0]} size="lg" />
            </div>
            <div className="absolute right-[2%] top-[2%] w-48 animate-floaty" style={{ animationDelay: '1.1s' }}>
              <SkinCard id={featured[1]} size="md" />
            </div>
            <div className="absolute bottom-[0%] right-[16%] w-52 animate-floaty" style={{ animationDelay: '1.8s' }}>
              <SkinCard id={featured[2]} size="md" />
            </div>
          </div>
        </div>
      </section>

      {/* filters */}
      <div id="case-grid" className="mt-7 flex flex-wrap items-center gap-2.5 scroll-mt-28">
        <div className="no-scrollbar -mx-1 flex flex-1 items-center gap-2 overflow-x-auto px-1 py-1">
          {FILTERS.map((f) => (
            <button key={f.key} className={cx('chip h-10 px-4 text-[12.5px]', filter === f.key && 'active')} onClick={() => setFilter(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input h-10 pl-10" placeholder="Search cases…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {/* grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {list.map((c, i) => (
          <CaseCard key={c.id} c={c} index={i} onOpen={() => setOpenId(c.id)} />
        ))}
      </div>
      {list.length === 0 && (
        <div className="surface mt-4 p-14 text-center text-sm text-dim">No cases match “{q}”.</div>
      )}

      <LiveBets />

      <CaseOpenModal caseId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
