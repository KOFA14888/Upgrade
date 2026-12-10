// ============================================================================
// BattlesPage — 1v1 / 1v1v1 case battles vs bots. Multi-round synchronized
// reveals; highest total sweep all drops into the winner's inventory.
// ============================================================================
import { useEffect, useMemo, useState } from 'react';
import { Crown, Plus, Swords, Trash2, Trophy, Users, X, Zap } from 'lucide-react';
import { useApp, type BattleResult } from '../store';
import { cx, money, sfx } from '../lib/core';
import { CASES, getCase } from '../data/catalog';
import { Confetti, SkinCard, SkinImage } from '../components/bits';

export default function BattlesPage() {
  const { runBattle, sellAll, openModal, notify } = useApp();
  const [mode, setMode] = useState<2 | 3>(2);
  const [rounds, setRounds] = useState<string[]>(['kilowatt']);
  const [result, setResult] = useState<BattleResult | null>(null);
  const [shown, setShown] = useState(0);
  const [banner, setBanner] = useState(false);
  const [confetti, setConfetti] = useState(false);

  useEffect(() => {
    if (!result) return;
    setShown(0);
    setBanner(false);
    let i = 0;
    const iv = window.setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= result.rounds.length) window.clearInterval(iv);
    }, 1000);
    return () => window.clearInterval(iv);
  }, [result]);

  const allShown = !!result && shown >= result.rounds.length;
  useEffect(() => {
    if (!allShown || !result) return;
    const t = window.setTimeout(() => setBanner(true), 550);
    if (result.winner === 0) {
      sfx.bigWin();
      setConfetti(true);
      const t2 = window.setTimeout(() => setConfetti(false), 5200);
      return () => {
        window.clearTimeout(t);
        window.clearTimeout(t2);
      };
    }
    sfx.lose();
    return () => window.clearTimeout(t);
  }, [allShown, result]);

  const entry = useMemo(() => Math.round(rounds.reduce((a, id) => a + getCase(id).price, 0) * 100) / 100, [rounds]);

  const addRound = (id: string) => setRounds((r) => (r.length >= 12 ? r : [...r, id]));
  const removeAt = (i: number) => setRounds((r) => r.filter((_, idx) => idx !== i));
  const randomRounds = () => {
    const pool = CASES.filter((c) => c.price <= 25);
    setRounds(Array.from({ length: 3 }, () => pool[Math.floor(Math.random() * pool.length)].id));
  };

  const start = (ids?: string[]) => {
    const rs = ids ?? rounds;
    if (!rs.length) {
      notify('error', 'Add at least one case round');
      return;
    }
    const res = runBattle(rs, mode);
    if (res) {
      setResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const visibleTotals = result ? result.totals.map((_, p) => result.rounds.slice(0, shown).reduce((a, r) => a + r.slots[p].outcome.inv.value, 0)) : [];

  return (
    <div className="mx-auto max-w-[1760px] px-3 pb-6 sm:px-5">
      {confetti && <Confetti count={120} />}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-400/30"><Swords size={22} /></span>
            <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white sm:text-4xl">Case <span className="text-rose-400">Battles</span></h1>
          </div>
          <p className="mt-2 max-w-2xl text-[13px] text-dim">Build your rounds, face {mode === 2 ? 'one bot rival' : 'two bot rivals'} and let the reels synch. Highest total sweep the entire drop pool.</p>
        </div>
        <div className="seg">
          <button className={mode === 2 ? 'active' : ''} onClick={() => setMode(2)}><Users size={14} className="mr-1 inline" /> 1v1</button>
          <button className={mode === 3 ? 'active' : ''} onClick={() => setMode(3)}><Users size={14} className="mr-1 inline" /> 1v1v1</button>
        </div>
      </div>

      {!result ? (
        <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
          {/* case picker */}
          <section className="surface p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">1 · Pick cases for each round</h2>
              <button className="chip px-3 py-1.5 text-[11.5px]" onClick={randomRounds}><Zap size={13} className="text-amber-300" /> Random 3</button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {CASES.map((c) => (
                <button key={c.id} onClick={() => addRound(c.id)} className="surface-flat card-hover group flex items-center gap-2.5 !rounded-2xl p-2.5 text-left hover:!border-emerald-400/50">
                  <img src={c.img} alt={c.name} loading="lazy" className="h-12 w-16 shrink-0 object-contain"
                    onError={(e) => { const im = e.currentTarget; if (c.remote && im.dataset.r !== '1') { im.dataset.r = '1'; im.src = c.remote; } else im.style.opacity = '0.3'; }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-extrabold text-white">{c.name}</div>
                    <div className="font-display text-[13.5px] font-bold text-emerald-300">{money(c.price)}</div>
                  </div>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-500/15 text-emerald-300 transition group-hover:bg-emerald-500 group-hover:text-[#04130d]"><Plus size={15} strokeWidth={3} /></span>
                </button>
              ))}
            </div>
          </section>

          {/* rounds summary + start */}
          <section className="surface flex flex-col p-5 xl:sticky xl:top-[84px] xl:self-start">
            <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">2 · Your battle card</h2>
            <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/8 bg-[#0c111a] px-4 py-3">
              <span className="text-[12px] font-bold uppercase tracking-wider text-dim">{rounds.length} round{rounds.length === 1 ? '' : 's'} · {mode} players</span>
              <button className="flex items-center gap-1 text-[11.5px] font-bold text-[#ff8a8a] hover:underline" onClick={() => setRounds([])}><Trash2 size={13} /> Clear</button>
            </div>
            <div className="thin-scroll mt-3 max-h-[340px] flex-1 space-y-2 overflow-y-auto pr-1">
              {rounds.length === 0 && <div className="rounded-xl border border-dashed border-white/12 p-8 text-center text-[13px] text-dim">Add cases from the grid to build rounds.</div>}
              {rounds.map((id, i) => {
                const c = getCase(id);
                return (
                  <div key={`${id}-${i}`} className="animate-rise flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] p-2">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/6 font-display text-[13px] font-bold text-dim">{i + 1}</span>
                    <img src={c.img} alt="" className="h-9 w-12 shrink-0 object-contain" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-extrabold text-white">{c.name}</div>
                      <div className="text-[11.5px] font-bold text-emerald-300">{money(c.price)}</div>
                    </div>
                    <button className="icon-btn h-8 w-8" onClick={() => removeAt(i)} aria-label="Remove round"><X size={15} /></button>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between text-[13px]"><span className="text-dim">Battle entry (you pay)</span><b className="font-display text-[19px] tabular-nums text-white">{money(entry)}</b></div>
              <button className="btn btn-danger h-14 w-full text-[16px] font-black uppercase tracking-wider" onClick={() => start()}>
                <Swords size={19} /> Start Battle
              </button>
              <p className="text-center text-[11px] leading-relaxed text-faint">Bots join free of charge. Winner receives every skin opened by all players.</p>
            </div>
          </section>
        </div>
      ) : (
        /* ---------------- BATTLE STAGE ---------------- */
        <div className="mt-5 space-y-4">
          {/* players header */}
          <div className="surface grid gap-3 p-4" style={{ gridTemplateColumns: `repeat(${result.mode}, minmax(0,1fr))` }}>
            {result.rounds[0].slots.map((s, p) => (
              <div key={p} className={cx('flex items-center gap-3 rounded-2xl border p-3', allShown && result.winner === p ? 'border-[#E4AE39]/60 bg-[#E4AE39]/10' : 'border-white/8 bg-white/[0.03]')}>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl font-display text-xl font-bold text-[#0b0e14]" style={{ background: `linear-gradient(135deg, ${s.botColor}, ${s.botColor}99)` }}>
                  {s.botName.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 truncate text-[14px] font-extrabold text-white">
                    <span className="truncate">{s.botName}</span>
                    {allShown && result.winner === p && <Crown size={16} className="shrink-0 text-[#FFD76A]" />}
                    {p === 0 && <span className="badge shrink-0 bg-emerald-500/15 text-[9px] text-emerald-300">YOU</span>}
                  </div>
                  <div className="font-display text-[19px] font-bold tabular-nums" style={{ color: allShown && result.winner === p ? '#FFD76A' : '#34D399' }}>
                    {money(visibleTotals[p] ?? 0)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* rounds */}
          {result.rounds.map((r, ri) => {
            const visible = ri < shown;
            const c = getCase(r.caseId);
            return (
              <div key={ri} className={cx('surface p-3.5 transition-opacity sm:p-4', visible ? 'opacity-100' : 'opacity-40')}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/6 font-display text-[13px] font-bold text-dim">{ri + 1}</span>
                  <img src={c.img} alt="" className="h-8 w-11 object-contain" />
                  <span className="font-display text-[15px] font-bold uppercase text-white">{c.name}</span>
                  <span className="text-[12px] font-bold text-emerald-300">{money(c.price)}</span>
                  {!visible && <span className="ml-auto h-4 w-4 animate-spin rounded-full border-2 border-white/15 border-t-emerald-400" />}
                </div>
                <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${result.mode}, minmax(0,1fr))` }}>
                  {r.slots.map((s, p) => (
                    <div key={p} className="min-w-0">
                      {visible ? (
                        <div className="animate-pop" style={{ animationDelay: `${p * 160}ms` }}>
                          <SkinCard id={s.outcome.def.id} inst={s.outcome.inv} size="sm" />
                        </div>
                      ) : (
                        <div className="flex h-[150px] items-center justify-center rounded-2xl border border-white/8 bg-[#0d121c]">
                          <SkinImage id={c.items[0].skinId} className="h-16 w-24 opacity-25" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* winner banner */}
          {banner && (
            <div className="animate-pop surface relative overflow-hidden !border-[#E4AE39]/40 p-6 text-center sm:p-8">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(228,174,57,0.22),transparent_70%)]" />
              <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-[#F2C14E] to-[#b9821c] text-[#241803] shadow-[0_18px_50px_-12px_rgba(228,174,57,0.9)]">
                <Trophy size={32} />
              </span>
              <h2 className="relative mt-4 font-display text-3xl font-bold uppercase tracking-wide sm:text-5xl" style={{ color: result.winner === 0 ? '#FFD76A' : '#ff8a8a' }}>
                {result.winner === 0 ? 'You swept the battle!' : `${result.rounds[0].slots[result.winner].botName} wins`}
              </h2>
              <p className="relative mx-auto mt-2 max-w-xl text-[14px] text-dim">
                {result.winner === 0
                  ? `All ${result.rounds.reduce((a, r) => a + r.slots.length, 0)} opened skins — total ${money(result.totals.reduce((a, b) => a + b, 0))} — are now in your inventory.`
                  : `The bot takes the ${money(result.totals.reduce((a, b) => a + b, 0))} pool. Tune your rounds and run it back.`}
              </p>
              <div className="relative mt-6 flex flex-wrap justify-center gap-2.5">
                <button className="btn btn-emerald h-12 px-7 text-[14px] font-black uppercase" onClick={() => start(result.rounds.map((r) => r.caseId))}><Swords size={17} /> Play again</button>
                {result.winner === 0 && <button className="btn btn-gold h-12 px-6 text-[14px]" onClick={sellAll}><Trophy size={16} /> Sell all drops</button>}
                {result.winner === 0 && <button className="btn btn-dark h-12 px-6 text-[14px]" onClick={() => openModal({ type: 'inventory' })}><Crown size={16} /> Open inventory</button>}
                <button className="btn btn-ghost h-12 px-6 text-[14px]" onClick={() => setResult(null)}>New battle card</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
