// ============================================================================
// UpgraderPage — trade skins + balance into desired skins. 5% commission,
// exact chance wheel with animated needle landing in green/red zone.
// ============================================================================
import { useMemo, useState } from 'react';
import { ArrowUpCircle, Check, ChevronRight, Coins, Crosshair, Search, ShieldCheck, Sparkles, Trash2, TrendingUp, Wallet, Zap } from 'lucide-react';
import { useApp, type UpgradeResult } from '../store';
import { RARITIES, clamp, cx, money, sfx } from '../lib/core';
import { SKINS, getSkin } from '../data/catalog';
import { Confetti, EmptyState, SkinCard, SkinImage } from '../components/bits';

const MULTIPLIERS = [1.5, 2, 5, 10, 20];
const CATS = ['All', 'Knife', 'Gloves', 'Rifle', 'Sniper', 'Pistol', 'SMG', 'Heavy'];
const MAX_TARGET_RESULTS = 120;

interface WheelState {
  phase: 'spinning' | 'done';
  chance: number;
  result: UpgradeResult;
  angle: number;
}

export default function UpgraderPage() {
  const { state, upgrade, sellSkin, openModal, setView } = useApp();
  const [selected, setSelected] = useState<string[]>([]);
  const [moneyAdd, setMoneyAdd] = useState(0);
  const [targetId, setTargetId] = useState('ak_vulcan');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [sort, setSort] = useState<'asc' | 'desc'>('asc');
  const [wheel, setWheel] = useState<WheelState | null>(null);
  const [confetti, setConfetti] = useState(false);

  const sources = state.inventory.filter((i) => selected.includes(i.uid));
  const itemsValue = sources.reduce((a, i) => a + i.value, 0);
  const inputValue = Math.round((itemsValue + moneyAdd) * 100) / 100;
  const target = getSkin(targetId);
  const liveChance = clamp(((inputValue * 0.95) / Math.max(0.01, target.price)) * 100, 0.5, 95);
  const chance = wheel ? wheel.chance : liveChance;
  const spinning = wheel?.phase === 'spinning';

  const targets = useMemo(() => {
    let list = SKINS.filter((s) => (cat === 'All' || s.cat === cat) && (!q.trim() || s.fullName.toLowerCase().includes(q.toLowerCase())));
    list = [...list].sort((a, b) => (sort === 'asc' ? a.price - b.price : b.price - a.price));
    return list;
  }, [q, cat, sort]);

  const toggle = (uidStr: string) => setSelected((s) => (s.includes(uidStr) ? s.filter((u) => u !== uidStr) : [...s, uidStr]));

  const applyMult = (m: number) => {
    if (inputValue < 0.5) return;
    const goal = inputValue * m;
    const pool = SKINS.filter((s) => (cat === 'All' || s.cat === cat));
    const best = pool.reduce((a, b) => (Math.abs(b.price - goal) < Math.abs(a.price - goal) ? b : a), pool[0]);
    if (best) setTargetId(best.id);
    sfx.click();
  };

  const doUpgrade = () => {
    if (inputValue < 0.5 || spinning) return;
    const res = upgrade({ uids: selected, money: moneyAdd, targetId });
    if (!res) return;
    setWheel({ phase: 'spinning', chance: res.chance, result: res, angle: 0 });
    setSelected([]);
    setMoneyAdd(0);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const green = res.chance * 3.6;
        // The green arc begins at twelve o'clock and advances clockwise. Keep
        // the final pointer angle inside the result sector (including tiny odds).
        const land = res.win
          ? 1 + Math.random() * Math.max(0, green - 2)
          : green + 1 + Math.random() * Math.max(0, 358 - green);
        setWheel((w) => (w ? { ...w, angle: 360 * 6 + land } : w));
      }),
    );
    window.setTimeout(() => {
      setWheel((w) => (w ? { ...w, phase: 'done' } : w));
      if (res.win) {
        sfx.bigWin();
        if (res.target.price >= 100) {
          setConfetti(true);
          window.setTimeout(() => setConfetti(false), 5200);
        }
      } else sfx.lose();
    }, 4800);
  };

  const C = 2 * Math.PI * 88;

  return (
    <div className="mx-auto max-w-[1760px] px-3 pb-6 sm:px-5">
      {confetti && <Confetti />}

      {/* heading */}
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30"><ArrowUpCircle size={23} /></span>
            <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white sm:text-4xl">Skin <span className="text-emerald-400">Upgrader</span></h1>
          </div>
          <p className="mt-2 max-w-2xl text-[13px] text-dim">Combine inventory skins and balance, pick any dream skin, and spin the fair wheel. The green sector is your exact success chance — including the 5% site commission.</p>
        </div>
        <button className="chip h-9 px-4" onClick={() => openModal({ type: 'fair' })}><ShieldCheck size={15} className="text-emerald-400" /> Verify rolls</button>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[370px_minmax(380px,450px)_1fr]">
        {/* ---------------- LEFT: INPUT ---------------- */}
        <section className="surface order-2 flex flex-col p-4 xl:order-1">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-white"><Wallet size={18} className="text-emerald-400" /> Your input</h2>
            {selected.length > 0 && (
              <button className="flex items-center gap-1 text-[11.5px] font-bold text-[#ff8a8a] hover:underline" onClick={() => setSelected([])}><Trash2 size={13} /> Clear ({selected.length})</button>
            )}
          </div>

          <div className="mb-3 space-y-2 rounded-2xl border border-white/8 bg-[#0c111a] p-3.5 text-[13px]">
            <div className="flex justify-between"><span className="text-dim">Selected skins ({sources.length})</span><b className="font-display tabular-nums text-white">{money(itemsValue)}</b></div>
            <div className="flex justify-between"><span className="text-dim">Balance added</span><b className="font-display tabular-nums text-white">{money(moneyAdd)}</b></div>
            <div className="flex justify-between border-t border-white/8 pt-2"><span className="font-bold text-white">Total input</span><b className="font-display text-[16px] tabular-nums text-emerald-300">{money(inputValue)}</b></div>
            <div className="flex justify-between text-[12px]"><span className="text-faint">Effective after 5% fee</span><b className="font-display tabular-nums text-[#7fe7c0]">{money(inputValue * 0.95)}</b></div>
          </div>

          {/* balance slider */}
          <div className="mb-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-faint">
              <span>Add balance</span>
              <span className="font-mono2 text-emerald-300">{money(moneyAdd)}</span>
            </div>
            <input
              type="range"
              className="range"
              min={0}
              max={Math.max(10, Math.floor(state.balance))}
              step={1}
              value={moneyAdd}
              style={{ ['--fill' as string]: `${(moneyAdd / Math.max(1, Math.floor(state.balance))) * 100}%` }}
              onChange={(e) => setMoneyAdd(Math.min(state.balance, +e.target.value))}
            />
            <div className="mt-2 flex gap-1.5">
              {[10, 50, 100].map((a) => (
                <button key={a} className="chip flex-1 justify-center !py-1.5 text-[11.5px]" onClick={() => setMoneyAdd((m) => Math.min(state.balance, m + a))}>+${a}</button>
              ))}
              <button className="chip flex-1 justify-center !py-1.5 text-[11.5px]" onClick={() => setMoneyAdd(Math.floor(state.balance * 100) / 100)}>Max</button>
            </div>
          </div>

          {/* inventory picker */}
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-faint">Pick skins from inventory</span>
            <button className="text-[11px] font-bold text-emerald-400 hover:underline" onClick={() => openModal({ type: 'inventory' })}>Open bag</button>
          </div>
          {state.inventory.length === 0 ? (
            <EmptyState
              icon={<Crosshair size={26} />}
              title="No skins yet"
              msg="Open a case or claim the daily free case, then come back to upgrade."
              action={<button className="btn btn-emerald mt-1" onClick={() => setView('cases')}><Zap size={15} /> Open cases</button>}
            />
          ) : (
            <div className="thin-scroll grid max-h-[430px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
              {state.inventory.map((inst) => (
                <SkinCard key={inst.uid} id={inst.id} inst={inst} size="xs" selected={selected.includes(inst.uid)} onClick={() => toggle(inst.uid)} />
              ))}
            </div>
          )}
        </section>

        {/* ---------------- CENTER: WHEEL ---------------- */}
        <section className="surface order-1 flex flex-col items-center p-5 xl:order-2 xl:sticky xl:top-[84px] xl:self-start">
          {/* target summary */}
          <div className="flex w-full items-center gap-3 rounded-2xl border border-white/8 bg-[#0c111a] p-3">
            <div className="w-24 shrink-0"><SkinImage id={target.id} className="h-16 w-full" /></div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-faint">Target skin</div>
              <div className="truncate text-[15px] font-extrabold text-white">{target.fullName}</div>
              <div className="font-display text-[18px] font-bold" style={{ color: RARITIES[target.rarity].color }}>{money(target.price)}</div>
            </div>
            <span className="badge shrink-0" style={{ color: RARITIES[target.rarity].color, background: `${RARITIES[target.rarity].color}1c` }}>{RARITIES[target.rarity].label.toUpperCase()}</span>
          </div>

          {/* wheel */}
          <div className="relative my-6 grid place-items-center">
            <div className="absolute h-[270px] w-[270px] rounded-full bg-emerald-500/10 blur-3xl" />
            <svg viewBox="0 0 200 200" className="relative h-[min(74vw,330px)] w-[min(74vw,330px)] drop-shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
              <defs>
                <linearGradient id="greenArc" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <radialGradient id="hubGrad">
                  <stop offset="0%" stopColor="#1d2637" />
                  <stop offset="100%" stopColor="#10151f" />
                </radialGradient>
              </defs>
              {/* red fail track */}
              <circle cx="100" cy="100" r="88" fill="none" stroke="#EB4B4B" strokeOpacity="0.22" strokeWidth="15" />
              {/* green chance arc */}
              <circle
                cx="100" cy="100" r="88" fill="none"
                stroke="url(#greenArc)" strokeWidth="15" strokeLinecap="butt"
                strokeDasharray={`${(C * clamp(chance, 0, 100)) / 100} ${C}`}
                transform="rotate(-90 100 100)"
                style={{ filter: 'drop-shadow(0 0 7px rgba(16,185,129,0.75))', transition: spinning ? 'none' : 'stroke-dasharray 0.4s' }}
              />
              {/* outer ticks */}
              {Array.from({ length: 60 }).map((_, i) => {
                const a = (i * 6 * Math.PI) / 180;
                const r1 = 97, r2 = i % 5 === 0 ? 92 : 95;
                return <line key={i} x1={100 + r1 * Math.sin(a)} y1={100 - r1 * Math.cos(a)} x2={100 + r2 * Math.sin(a)} y2={100 - r2 * Math.cos(a)} stroke="rgba(255,255,255,0.18)" strokeWidth={i % 5 === 0 ? 1.4 : 0.8} />;
              })}
              <circle cx="100" cy="100" r="58" fill="url(#hubGrad)" stroke="rgba(255,255,255,0.10)" strokeWidth="1.5" />
              <circle cx="100" cy="100" r="7" fill="#34D399" stroke="#04130d" strokeWidth="2.5" />
            </svg>
            {/* Orbiting pointer: deliberately outside the rim, rotating around its center. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-0 w-0"
              style={{ transform: `rotate(${wheel?.angle ?? 0}deg)`, transformOrigin: 'center', transition: spinning ? 'transform 4.7s cubic-bezier(0.12,0.68,0.08,1)' : 'none' }}
            >
              <div className="absolute -left-[9px] -top-[183px] h-6 w-[18px] rounded-sm bg-white shadow-[0_0_12px_rgba(255,255,255,0.95)] [clip-path:polygon(50%_100%,0_0,100%_0)]" />
              <div className="absolute -left-[2px] -top-[198px] h-[17px] w-1 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
            </div>
            {/* center label */}
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="mt-10 text-center">
                <div className="font-display text-[40px] font-bold leading-none tabular-nums text-emerald-300 drop-shadow-[0_0_18px_rgba(16,185,129,0.6)]">{chance.toFixed(1)}%</div>
                <div className="mt-1 text-[10px] font-black uppercase tracking-[0.3em] text-faint">Win chance</div>
              </div>
            </div>
          </div>

          {/* multipliers */}
          <div className="mb-4 grid w-full grid-cols-5 gap-1.5">
            {MULTIPLIERS.map((m) => (
              <button key={m} onClick={() => applyMult(m)} disabled={inputValue < 0.5 || spinning} className="rounded-xl border border-white/10 bg-white/[0.04] py-2.5 font-display text-[15px] font-bold text-white transition hover:border-emerald-400/60 hover:bg-emerald-500/12 hover:text-emerald-300 active:scale-95 disabled:opacity-40">
                {m}x
              </button>
            ))}
          </div>

          <button onClick={doUpgrade} disabled={inputValue < 0.5 || spinning} className="btn btn-emerald h-14 w-full text-[16px] font-black uppercase tracking-wider">
            {spinning ? (
              <><span className="h-5 w-5 animate-spin rounded-full border-2 border-[#04130d]/30 border-t-[#04130d]" /> Upgrading…</>
            ) : (
              <><Zap size={19} /> Upgrade · {money(inputValue)} → {money(target.price)}</>
            )}
          </button>
          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-faint">
            <ShieldCheck size={13} className="text-emerald-500" /> Roll {wheel?.result.proof.nonce ?? state.nonce} · HMAC-SHA256 · 5% commission included
          </div>

          {/* result banner */}
          {wheel?.phase === 'done' && (
            <div className={cx('animate-pop mt-4 w-full rounded-2xl border p-4', wheel.result.win ? 'border-[#E4AE39]/50 bg-gradient-to-b from-[#E4AE39]/16 to-transparent' : 'border-[#EB4B4B]/40 bg-gradient-to-b from-[#EB4B4B]/12 to-transparent')}>
              <div className="flex items-center gap-3">
                <div className="w-20 shrink-0"><SkinImage id={wheel.result.target.id} className="h-16 w-full" /></div>
                <div className="min-w-0 flex-1">
                  <div className={cx('font-display text-[19px] font-bold uppercase leading-none', wheel.result.win ? 'text-[#FFD76A]' : 'text-[#ff8a8a]')}>
                    {wheel.result.win ? 'Upgrade success!' : 'Upgrade failed'}
                  </div>
                  <div className="mt-1 truncate text-[12.5px] font-bold text-white">{wheel.result.target.fullName}</div>
                  <div className="text-[11.5px] text-dim">
                    rolled {(wheel.result.roll * 100).toFixed(2)} · needed &lt; {wheel.result.chance.toFixed(2)}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {wheel.result.win && wheel.result.inv && (
                  <button className="btn btn-emerald h-9 flex-1 text-[12.5px]" onClick={() => { sellSkin(wheel.result.inv!.uid); setWheel(null); }}>
                    <Coins size={15} /> Sell for {money(wheel.result.target.price)}
                  </button>
                )}
                {wheel.result.win && (
                  <button className="btn btn-dark h-9 flex-1 text-[12.5px]" onClick={() => { setWheel(null); openModal({ type: 'inventory' }); }}>
                    <Check size={15} /> View in inventory
                  </button>
                )}
                <button className="btn btn-ghost h-9 flex-1 text-[12.5px]" onClick={() => setWheel(null)}>
                  New upgrade <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* ---------------- RIGHT: TARGET CATALOG ---------------- */}
        <section className="surface order-3 flex min-h-0 flex-col p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-white"><Sparkles size={18} className="text-[#E4AE39]" /> Choose target skin</h2>
            <button className={cx('chip px-3 py-1.5 text-[11.5px]', sort === 'asc' ? 'active' : '')} onClick={() => setSort((s) => (s === 'asc' ? 'desc' : 'asc'))}>
              <TrendingUp size={13} className={sort === 'desc' ? 'rotate-180 transition' : 'transition'} /> Price {sort === 'asc' ? '↑' : '↓'}
            </button>
          </div>
          <div className="relative mb-2.5">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
            <input className="input h-10 pl-10" placeholder="Search AWP Dragon Lore, Doppler…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {CATS.map((c) => (
              <button key={c} className={cx('chip shrink-0 px-3 py-1.5 text-[11.5px]', cat === c && 'active')} onClick={() => setCat(c)}>{c}</button>
            ))}
          </div>
          {targets.length > MAX_TARGET_RESULTS && (
            <p className="mb-2 text-[11px] text-faint">Showing {MAX_TARGET_RESULTS} of {targets.length.toLocaleString()} matches — search or filter to narrow the list.</p>
          )}
          <div className="thin-scroll grid max-h-[760px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
            {targets.slice(0, MAX_TARGET_RESULTS).map((s, i) => (
              <SkinCard key={s.id} id={s.id} size="sm" index={i} selected={targetId === s.id} onClick={() => setTargetId(s.id)} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
