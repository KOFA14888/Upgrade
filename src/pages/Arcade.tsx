// ============================================================================
// Arcade modes — Crash (exponential multiplier curve, manual cashout) and
// Mines (5x5 grid, seeded bomb positions, fair combinatorial multipliers).
// ============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { Bomb, Coins, Gem, Rocket, RotateCcw, ShieldCheck, Zap } from 'lucide-react';
import { useApp } from '../store';
import { cx, minesMultiplier, money, seededRng, sfx, type FairProof } from '../lib/core';

// ---------------------------------------------------------------------------
// Shared bet editor
// ---------------------------------------------------------------------------
function BetEditor({ bet, setBet, disabled }: { bet: string; setBet: (s: string) => void; disabled?: boolean }) {
  const num = parseFloat(bet) || 0;
  const setNum = (n: number) => setBet(String(Math.max(0.5, Math.round(n * 100) / 100)));
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-faint">Your bet (USD)</div>
      <div className="flex items-stretch gap-2">
        <div className="relative flex-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-faint">$</span>
          <input className="input h-12 pl-7 font-display text-[17px] font-bold tabular-nums" inputMode="decimal" value={bet} disabled={disabled}
            onChange={(e) => setBet(e.target.value.replace(/[^0-9.]/g, ''))} />
        </div>
        <button className="btn btn-dark h-12 px-3 text-[12.5px]" disabled={disabled} onClick={() => setNum(+(num / 2).toFixed(2))}>½</button>
        <button className="btn btn-dark h-12 px-3 text-[12.5px]" disabled={disabled} onClick={() => setNum(+(num * 2).toFixed(2))}>2×</button>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {[1, 5, 25, 100].map((a) => (
          <button key={a} className="chip justify-center !py-1.5 text-[11.5px]" disabled={disabled} onClick={() => setNum(a)}>${a}</button>
        ))}
      </div>
    </div>
  );
}

// ===========================================================================
// CRASH
// ===========================================================================
type CrashPhase = 'idle' | 'flying' | 'cashed' | 'crashed';
interface CrashSession { bet: number; cp: number; proof: FairProof }

const CRASH_HISTORY_SEED = [1.24, 2.87, 1.0, 5.62, 1.83, 12.4, 2.1, 1.07, 3.44, 7.91, 1.55, 2.32];

export function CrashPage() {
  const { startWager, settleWager, state } = useApp();
  const [bet, setBet] = useState('10');
  const [phase, setPhase] = useState<CrashPhase>('idle');
  const [mult, setMult] = useState(1);
  const [progress, setProgress] = useState(0);
  const [cashAt, setCashAt] = useState<number | null>(null);
  const [history, setHistory] = useState<number[]>(CRASH_HISTORY_SEED);
  const sessionRef = useRef<CrashSession | null>(null);
  const rafRef = useRef<number>(0);
  const multRef = useRef(1);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const addHistory = (m: number) => setHistory((h) => [+m.toFixed(2), ...h].slice(0, 14));

  const finishCrash = () => {
    const s = sessionRef.current;
    if (!s) return;
    cancelAnimationFrame(rafRef.current);
    setMult(s.cp);
    multRef.current = s.cp;
    setPhase('crashed');
    addHistory(s.cp);
    settleWager({ game: 'Crash', detail: `Crash crashed at ${s.cp.toFixed(2)}×`, wager: s.bet, payout: 0, mult: +s.cp.toFixed(2), win: false, fair: s.proof });
    sfx.crash();
    window.setTimeout(() => {
      setPhase('idle');
      setMult(1);
      setProgress(0);
      setCashAt(null);
      sessionRef.current = null;
    }, 3200);
  };

  const start = () => {
    const amt = parseFloat(bet) || 0;
    if (amt < 0.5 || phase === 'flying') return;
    const proof = startWager(amt);
    if (!proof || proof.roll == null) return;
    const cp = Math.max(1, Math.min(100, 0.99 / (1 - proof.roll)));
    sessionRef.current = { bet: amt, cp, proof };
    setPhase('flying');
    setCashAt(null);
    setMult(1);
    multRef.current = 1;
    setProgress(0);
    const t0 = performance.now();
    const loop = (t: number) => {
      const el = t - t0;
      const m = Math.exp(0.00006 * el);
      if (m >= cp) {
        finishCrash();
        return;
      }
      multRef.current = m;
      setMult(m);
      setProgress(Math.min(1, el / 14000));
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const cashout = () => {
    const s = sessionRef.current;
    if (!s || phase !== 'flying') return;
    const m = multRef.current;
    cancelAnimationFrame(rafRef.current);
    const payout = Math.round(s.bet * m * 100) / 100;
    setCashAt(m);
    setPhase('cashed');
    addHistory(m);
    settleWager({ game: 'Crash', detail: `Crash cashed out at ${m.toFixed(2)}×`, wager: s.bet, payout, mult: +m.toFixed(2), win: true, fair: s.proof });
    sfx.bigWin();
    window.setTimeout(() => {
      setPhase('idle');
      setMult(1);
      setProgress(0);
      setCashAt(null);
      sessionRef.current = null;
    }, 3200);
  };

  // curve geometry
  const W = 800;
  const H = 420;
  const path = useMemo(() => {
    const N = 36;
    const pts: string[] = [];
    const top = Math.max(2.2, mult);
    for (let i = 0; i <= N; i++) {
      const f = i / N;
      const mf = Math.pow(Math.max(1.0001, mult), f);
      const x = f * W;
      const y = H - 26 - Math.min(1, (mf - 1) / (top - 1)) * (H - 70);
      pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [mult]);
  const area = `${path} L${W},${H} L0,${H} Z`;
  const curveColor = phase === 'crashed' ? '#EB4B4B' : phase === 'cashed' ? '#34D399' : '#10B981';

  return (
    <div className="mx-auto max-w-[1760px] px-3 pb-6 sm:px-5">
      <div className="mt-5 flex items-center gap-2.5">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30"><Rocket size={22} /></span>
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white sm:text-4xl">Crash <span className="text-amber-400">Rocket</span></h1>
          <p className="text-[12.5px] text-dim">Ride the exponential curve. Cash out before the rocket crashes — the crash point is fixed by a fair HMAC roll before takeoff.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* stage */}
        <section className="surface relative flex min-h-[380px] flex-col overflow-hidden p-0 sm:min-h-[460px]">
          {/* history */}
          <div className="no-scrollbar absolute left-0 right-0 top-0 z-20 flex gap-1.5 overflow-x-auto p-3.5">
            {history.map((h, i) => (
              <span key={i} className={cx('shrink-0 rounded-lg px-2 py-1 font-mono2 text-[11.5px] font-bold', h >= 2 ? 'bg-emerald-500/15 text-emerald-300' : h < 1.15 ? 'bg-[#EB4B4B]/15 text-[#ff8a8a]' : 'bg-white/6 text-dim')}>{h.toFixed(2)}×</span>
            ))}
          </div>

          {/* grid bg */}
          <svg className="absolute inset-0 h-full w-full opacity-[0.16]" preserveAspectRatio="none" viewBox={`0 0 ${W} ${H}`}>
            {Array.from({ length: 10 }).map((_, i) => <line key={`v${i}`} x1={(W / 10) * i} y1="0" x2={(W / 10) * i} y2={H} stroke="#3a4660" strokeWidth="1" />)}
            {Array.from({ length: 6 }).map((_, i) => <line key={`h${i}`} x1="0" y1={(H / 6) * i} x2={W} y2={(H / 6) * i} stroke="#3a4660" strokeWidth="1" />)}
          </svg>

          {/* curve */}
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox={`0 0 ${W} ${H}`}>
            <defs>
              <linearGradient id="crashArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={curveColor} stopOpacity="0.35" />
                <stop offset="100%" stopColor={curveColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            {(phase === 'flying' || phase === 'cashed' || phase === 'crashed') && (
              <>
                <path d={area} fill="url(#crashArea)" />
                <path d={path} fill="none" stroke={curveColor} strokeWidth="4" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${curveColor}aa)` }} />
              </>
            )}
          </svg>

          {/* center readout */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4">
            {phase === 'idle' && (
              <div className="text-center">
                <Rocket size={46} className="mx-auto animate-floaty text-amber-400/80" />
                <div className="mt-3 font-display text-2xl font-bold uppercase tracking-[0.3em] text-dim">Ready</div>
                <div className="mt-1 text-[12.5px] text-faint">Place your bet to launch</div>
              </div>
            )}
            {phase === 'flying' && (
              <div className="text-center">
                <div className="font-display text-[64px] font-bold leading-none tabular-nums text-white drop-shadow-[0_0_30px_rgba(16,185,129,0.45)] sm:text-[88px]">{mult.toFixed(2)}<span className="text-[0.5em] text-emerald-400">×</span></div>
                <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-1.5 text-[12px] font-black uppercase tracking-[0.24em] text-emerald-300"><span className="live-dot h-2 w-2 rounded-full bg-emerald-400" /> Flying</div>
              </div>
            )}
            {phase === 'cashed' && cashAt != null && (
              <div className="animate-pop text-center">
                <div className="font-display text-[58px] font-bold leading-none tabular-nums text-emerald-400 sm:text-[80px]">{cashAt.toFixed(2)}×</div>
                <div className="mt-2 font-display text-xl font-bold uppercase tracking-[0.2em] text-emerald-300">Cashed out · +{money((parseFloat(bet) || 0) * cashAt)}</div>
              </div>
            )}
            {phase === 'crashed' && (
              <div className="animate-pop text-center">
                <div className="font-display text-[58px] font-bold leading-none tabular-nums text-[#ff5f5f] drop-shadow-[0_0_30px_rgba(235,75,75,0.5)] sm:text-[80px]">{mult.toFixed(2)}×</div>
                <div className="mt-2 font-display text-xl font-bold uppercase tracking-[0.24em] text-[#ff8a8a]">Rocket crashed</div>
              </div>
            )}
          </div>
          {/* flight progress thin bar */}
          {phase === 'flying' && <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-amber-400 to-[#EB4B4B] transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />}
        </section>

        {/* control */}
        <aside className="surface flex flex-col gap-4 p-5">
          <BetEditor bet={bet} setBet={setBet} disabled={phase === 'flying'} />
          {phase === 'flying' ? (
            <button onClick={cashout} className="btn btn-gold animate-glow h-16 text-[19px] font-black uppercase tracking-wide" style={{ ['--glow' as string]: 'rgba(228,174,57,0.8)' } as React.CSSProperties}>
              <Coins size={22} /> Cashout {mult.toFixed(2)}×
            </button>
          ) : (
            <button onClick={start} disabled={phase !== 'idle' || (parseFloat(bet) || 0) > state.balance} className="btn btn-emerald h-16 text-[18px] font-black uppercase tracking-wide">
              <Rocket size={20} /> {phase === 'idle' ? 'Place Bet & Launch' : 'Next round…'}
            </button>
          )}
          <div className="rounded-2xl border border-white/8 bg-[#0c111a] p-4 text-[12px] leading-relaxed text-dim">
            <div className="mb-2 flex items-center gap-2 font-extrabold uppercase tracking-[0.16em] text-emerald-300"><ShieldCheck size={15} /> Fair crash point</div>
            Crash = max(1.00, 0.99 / (1 − roll)), where roll is the first 8 hex chars of HMAC-SHA256(serverSeed, client:nonce). The same proof settles the bet in Live Bets.
          </div>
          <div className="flex items-center justify-between text-[12px] text-faint">
            <span>Balance</span>
            <span className="font-display text-[15px] font-bold tabular-nums text-emerald-300">{money(state.balance)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ===========================================================================
// MINES
// ===========================================================================
type MinesPhase = 'idle' | 'playing' | 'over';
interface MinesSession { bet: number; mines: Set<number>; proof: FairProof; count: number }
const MINE_OPTIONS = [3, 5, 10, 24];

export function MinesPage() {
  const { startWager, settleWager, state } = useApp();
  const [bet, setBet] = useState('5');
  const [mineCount, setMineCount] = useState(5);
  const [phase, setPhase] = useState<MinesPhase>('idle');
  const [revealed, setRevealed] = useState<number[]>([]);
  const [hit, setHit] = useState<number | null>(null);
  const [lastMult, setLastMult] = useState(1);
  const sessionRef = useRef<MinesSession | null>(null);

  const mult = minesMultiplier(mineCount, revealed.length);
  const nextMult = minesMultiplier(mineCount, revealed.length + 1);

  const start = () => {
    const amt = parseFloat(bet) || 0;
    if (amt < 0.5) return;
    const proof = startWager(amt);
    if (!proof || !proof.hmac) return;
    const rng = seededRng(proof.hmac);
    const idx = Array.from({ length: 25 }, (_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    const mines = new Set(idx.slice(0, mineCount));
    sessionRef.current = { bet: amt, mines, proof, count: mineCount };
    setRevealed([]);
    setHit(null);
    setLastMult(1);
    setPhase('playing');
    sfx.click();
  };

  const endLoss = (hitIdx: number) => {
    const s = sessionRef.current;
    if (!s) return;
    setHit(hitIdx);
    setPhase('over');
    settleWager({ game: 'Mines', detail: `${s.count} mines · bomb after ${revealed.length} gem${revealed.length === 1 ? '' : 's'}`, wager: s.bet, payout: 0, mult: +minesMultiplier(s.count, revealed.length).toFixed(2), win: false, fair: s.proof });
    sfx.boom();
  };

  const reveal = (i: number) => {
    const s = sessionRef.current;
    if (!s || phase !== 'playing' || revealed.includes(i)) return;
    if (s.mines.has(i)) {
      endLoss(i);
      return;
    }
    const next = [...revealed, i];
    setRevealed(next);
    sfx.tick();
    if (next.length === 25 - s.count) doCashout(next);
  };

  const doCashout = (list?: number[]) => {
    const s = sessionRef.current;
    if (!s || phase !== 'playing') return;
    const n = list ? list.length : revealed.length;
    if (n === 0) return;
    const m = minesMultiplier(s.count, n);
    const payout = Math.round(s.bet * m * 100) / 100;
    setLastMult(m);
    setPhase('over');
    settleWager({ game: 'Mines', detail: `${s.count} mines · ${n} gems · cashed ${m.toFixed(2)}×`, wager: s.bet, payout, mult: +m.toFixed(2), win: true, fair: s.proof });
    sfx.bigWin();
  };

  const reset = () => {
    setPhase('idle');
    setRevealed([]);
    setHit(null);
    sessionRef.current = null;
  };

  const allMines = sessionRef.current?.mines ?? new Set<number>();

  return (
    <div className="mx-auto max-w-[1760px] px-3 pb-6 sm:px-5">
      <div className="mt-5 flex items-center gap-2.5">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30"><Bomb size={22} /></span>
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white sm:text-4xl">Crypto <span className="text-sky-400">Mines</span></h1>
          <p className="text-[12.5px] text-dim">Reveal gems, avoid the bombs. More mines = steeper multipliers. Bomb positions are seeded from your fair roll.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* grid */}
        <section className="surface flex items-center justify-center p-4 sm:p-8">
          <div className="grid w-full max-w-[560px] grid-cols-5 gap-2 sm:gap-3">
            {Array.from({ length: 25 }).map((_, i) => {
              const isRev = revealed.includes(i);
              const isMine = allMines.has(i);
              const showMine = phase === 'over' && isMine;
              const isHit = hit === i;
              return (
                <button
                  key={i}
                  onClick={() => reveal(i)}
                  disabled={phase !== 'playing' || isRev}
                  className={cx(
                    'group relative flex aspect-square items-center justify-center rounded-2xl border transition-all duration-150',
                    isHit
                      ? 'border-[#EB4B4B] bg-[#EB4B4B]/35 shadow-[0_0_30px_-4px_rgba(235,75,75,0.9)]'
                      : isRev
                        ? 'border-emerald-400/55 bg-emerald-500/15 shadow-[inset_0_0_24px_rgba(16,185,129,0.18)]'
                        : showMine
                          ? 'border-[#EB4B4B]/55 bg-[#EB4B4B]/15'
                          : 'border-white/10 bg-gradient-to-b from-[#1d2637] to-[#141a27] hover:-translate-y-0.5 hover:border-sky-400/50 hover:shadow-[0_12px_26px_-12px_rgba(56,189,248,0.7)] active:translate-y-0',
                    (phase !== 'playing' || isRev) && 'cursor-default',
                  )}
                >
                  {isRev ? (
                    <Gem size={26} className="animate-pop text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.9)] sm:size-8" />
                  ) : showMine ? (
                    <Bomb size={24} className={cx('animate-pop text-[#ff7b7b] sm:size-7', isHit && 'animate-pulse')} />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-white/12 transition group-hover:bg-sky-300/60" />
                  )}
                  {isHit && <span className="absolute inset-0 animate-ping rounded-2xl border-2 border-[#EB4B4B]" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* controls */}
        <aside className="surface flex flex-col gap-4 p-5">
          <BetEditor bet={bet} setBet={setBet} disabled={phase === 'playing'} />
          <div>
            <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-faint">Bombs on the board</div>
            <div className="grid grid-cols-4 gap-1.5">
              {MINE_OPTIONS.map((m) => (
                <button key={m} disabled={phase === 'playing'} onClick={() => setMineCount(m)} className={cx('rounded-xl border py-2.5 font-display text-[16px] font-bold transition', mineCount === m ? 'border-sky-400/60 bg-sky-500/15 text-sky-300 shadow-[0_8px_20px_-10px_rgba(56,189,248,0.9)]' : 'border-white/10 bg-white/[0.03] text-dim hover:text-white')}>{m}</button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/8 p-3.5 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-faint">Current multiplier</div>
              <div className="font-display text-[26px] font-bold tabular-nums text-emerald-300">{phase === 'over' ? lastMult.toFixed(2) : mult.toFixed(2)}×</div>
            </div>
            <div className="rounded-2xl border border-sky-400/25 bg-sky-500/8 p-3.5 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-faint">Next gem value</div>
              <div className="font-display text-[26px] font-bold tabular-nums text-sky-300">{money((parseFloat(bet) || 0) * (phase === 'playing' ? nextMult : mult))}</div>
            </div>
          </div>

          {phase === 'idle' && (
            <button onClick={start} disabled={(parseFloat(bet) || 0) > state.balance} className="btn btn-emerald h-14 text-[16px] font-black uppercase tracking-wider">
              <Zap size={19} /> Start Mining
            </button>
          )}
          {phase === 'playing' && (
            <button onClick={() => doCashout()} disabled={revealed.length === 0} className="btn btn-gold animate-glow h-14 text-[16px] font-black uppercase tracking-wider" style={{ ['--glow' as string]: 'rgba(228,174,57,0.8)' } as React.CSSProperties}>
              <Coins size={19} /> Cashout {money((parseFloat(bet) || 0) * mult)}
            </button>
          )}
          {phase === 'over' && (
            <button onClick={reset} className="btn btn-dark h-14 text-[15px] font-black uppercase tracking-wider">
              <RotateCcw size={18} /> New Mine Round
            </button>
          )}

          <div className="rounded-2xl border border-white/8 bg-[#0c111a] p-4 text-[12px] leading-relaxed text-dim">
            <div className="mb-2 flex items-center gap-2 font-extrabold uppercase tracking-[0.16em] text-sky-300"><ShieldCheck size={15} /> Fair mines</div>
            Bomb positions come from a Fisher–Yates shuffle seeded by the round HMAC. Fair multiplier = 0.99 ÷ P(picking {25 - mineCount} gems consecutively).
          </div>
          <div className="flex items-center justify-between text-[12px] text-faint">
            <span>Balance</span>
            <span className="font-display text-[15px] font-bold tabular-nums text-emerald-300">{money(state.balance)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
