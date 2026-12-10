// ============================================================================
// ContractsPage — CS2 trade-up style contract: 3–10 skins in, one new skin
// from the computed reward range out. Animated shuffle reveal.
// ============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { FileSignature, Info, Plus, ScrollText, Sparkles, X, Coins, PackageSearch } from 'lucide-react';
import { useApp, type ContractResult } from '../store';
import { RARITIES, cx, money, sfx, type RarityId } from '../lib/core';
import { SKINS, getSkin } from '../data/catalog';
import { Confetti, EmptyState, SkinCard, SkinImage } from '../components/bits';

const ORDER: Record<RarityId, number> = { consumer: 1, industrial: 2, milspec: 3, restricted: 4, classified: 5, covert: 6, rare: 7, contraband: 8 };
const MAX_SLOTS = 10;

function previewCandidates(selected: string[], inventory: ReturnType<typeof useApp>['state']['inventory']) {
  const inputs = inventory.filter((i) => selected.includes(i.uid));
  if (!inputs.length) return { inputs, wager: 0, avg: 0, candidates: [] as typeof SKINS, min: 0, max: 0 };
  const wager = inputs.reduce((a, i) => a + i.value, 0);
  const avg = wager / inputs.length;
  const minOrder = Math.min(...inputs.map((i) => ORDER[getSkin(i.id).rarity]));
  let candidates = SKINS.filter((s) => s.price >= avg * 0.8 && s.price <= avg * 3.6 && ORDER[s.rarity] >= minOrder);
  if (candidates.length < 3) candidates = SKINS.filter((s) => s.price >= avg * 0.7 && s.price <= avg * 4.5);
  if (!candidates.length) candidates = [...SKINS].sort((a, b) => Math.abs(a.price - avg) - Math.abs(b.price - avg)).slice(0, 12);
  return { inputs, wager, avg, candidates, min: Math.min(...candidates.map((c) => c.price)), max: Math.max(...candidates.map((c) => c.price)) };
}

export default function ContractsPage() {
  const { state, signContract, sellSkin, setView } = useApp();
  const [selected, setSelected] = useState<string[]>([]);
  const [phase, setPhase] = useState<'edit' | 'shuffle' | 'done'>('edit');
  const [result, setResult] = useState<ContractResult | null>(null);
  const [shuffleId, setShuffleId] = useState(SKINS[0].id);
  const [confetti, setConfetti] = useState(false);
  const timerRef = useRef<number | null>(null);

  const preview = useMemo(() => previewCandidates(selected, state.inventory), [selected, state.inventory]);

  useEffect(() => () => { if (timerRef.current) window.clearInterval(timerRef.current); }, []);

  const toggle = (uidStr: string) => {
    if (phase !== 'edit') return;
    setSelected((s) => {
      if (s.includes(uidStr)) return s.filter((u) => u !== uidStr);
      if (s.length >= MAX_SLOTS) return s;
      return [...s, uidStr];
    });
  };

  const sign = () => {
    if (selected.length < 3 || selected.length > MAX_SLOTS || phase === 'shuffle') return;
    const res = signContract(selected);
    if (!res) return;
    setResult(res);
    setPhase('shuffle');
    let i = 0;
    timerRef.current = window.setInterval(() => {
      setShuffleId(res.candidates[i % res.candidates.length].id);
      i += 1;
    }, 90);
    window.setTimeout(() => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      setShuffleId(res.def.id);
      setPhase('done');
      setSelected([]);
      const big = res.output.value >= res.wager * 2 || ORDER[res.def.rarity] >= 7;
      if (big) {
        sfx.bigWin();
        setConfetti(true);
        window.setTimeout(() => setConfetti(false), 5200);
      } else sfx.win();
    }, 2500);
  };

  const reset = () => {
    setResult(null);
    setPhase('edit');
    setSelected([]);
  };

  return (
    <div className="mx-auto max-w-[1760px] px-3 pb-6 sm:px-5">
      {confetti && <Confetti />}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/30"><ScrollText size={22} /></span>
            <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-white sm:text-4xl">Trade-Up <span className="text-violet-400">Contracts</span></h1>
          </div>
          <p className="mt-2 max-w-2xl text-[13px] text-dim">Place 3–10 skins into the contract. The closer their total value, the tighter the reward range — then sign and reveal your new skin.</p>
        </div>
        <div className="chip h-9 px-4"><FileSignature size={15} className="text-violet-300" /> CS2-style exchange</div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_380px]">
        {/* LEFT: slots + inventory */}
        <div className="space-y-5">
          {/* slots */}
          <section className="surface p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Contract slots</h2>
              <span className={cx('badge px-2.5 py-1.5 text-[11px]', selected.length >= 3 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/6 text-dim')}>{selected.length} / {MAX_SLOTS} · min 3</span>
            </div>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {Array.from({ length: MAX_SLOTS }).map((_, i) => {
                const uidStr = selected[i];
                const inst = uidStr ? state.inventory.find((x) => x.uid === uidStr) : undefined;
                const def = inst ? getSkin(inst.id) : null;
                return (
                  <button
                    key={i}
                    onClick={() => uidStr && toggle(uidStr)}
                    disabled={!uidStr || phase !== 'edit'}
                    className={cx(
                      'group relative flex aspect-[4/5] flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed transition',
                      def ? 'border-solid border-white/10 bg-[#141a27] hover:border-[#EB4B4B]/60' : 'border-white/14 bg-white/[0.02]',
                    )}
                    title={def ? `Remove ${def.fullName}` : `Slot ${i + 1}`}
                  >
                    {def && inst ? (
                      <>
                        <SkinImage id={def.id} className="h-[62%] w-full p-1" />
                        <span className="absolute inset-x-1 bottom-0.5 truncate text-center text-[8.5px] font-bold text-white/90">{def.name}</span>
                        <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-[#EB4B4B] text-white opacity-0 transition group-hover:opacity-100"><X size={10} strokeWidth={3} /></span>
                      </>
                    ) : (
                      <span className="flex flex-col items-center gap-1 text-faint"><Plus size={16} /><span className="text-[9px] font-bold">{i + 1}</span></span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* inventory */}
          <section className="surface p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-white"><PackageSearch size={18} className="text-emerald-400" /> Your inventory</h2>
              <span className="text-[11.5px] font-bold text-faint">Tap skins to add / remove</span>
            </div>
            {state.inventory.length === 0 ? (
              <EmptyState icon={<PackageSearch size={26} />} title="No skins to trade" msg="Win skins from cases, battles or the daily free case first." action={<button className="btn btn-emerald mt-1" onClick={() => setView('cases')}>Open cases</button>} />
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                {state.inventory.map((inst) => (
                  <SkinCard key={inst.uid} id={inst.id} inst={inst} size="sm" selected={selected.includes(inst.uid)} onClick={() => toggle(inst.uid)} />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT: contract summary / reveal */}
        <aside className="space-y-4 xl:sticky xl:top-[84px] xl:self-start">
          <section className="surface overflow-hidden p-5">
            {phase === 'edit' && (
              <>
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Contract overview</h2>
                <div className="mt-4 space-y-2.5 rounded-2xl border border-white/8 bg-[#0c111a] p-4 text-[13px]">
                  <div className="flex justify-between"><span className="text-dim">Skins placed</span><b className="text-white">{selected.length} / {MAX_SLOTS}</b></div>
                  <div className="flex justify-between"><span className="text-dim">Total input value</span><b className="font-display tabular-nums text-white">{money(preview.wager)}</b></div>
                  <div className="flex justify-between"><span className="text-dim">Average skin value</span><b className="font-display tabular-nums text-white">{money(preview.avg)}</b></div>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.16em] text-faint">
                    <span>Possible reward range</span>
                    {preview.candidates.length > 0 && <span className="text-emerald-300">{preview.candidates.length} skins</span>}
                  </div>
                  {preview.candidates.length > 0 ? (
                    <>
                      <div className="relative h-2.5 rounded-full bg-white/8">
                        <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#4B69FF] via-[#8847FF] via-40% to-[#E4AE39]" style={{ width: '100%' }} />
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-display text-[17px] font-bold text-[#7ea2ff]">{money(preview.min)}</span>
                        <Sparkles size={16} className="text-[#E4AE39]" />
                        <span className="font-display text-[17px] font-bold text-[#FFD76A]">{money(preview.max)}</span>
                      </div>
                      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                        {preview.candidates.slice(0, 14).map((c) => (
                          <span key={c.id} className="h-12 w-16 shrink-0 rounded-lg border border-white/8 bg-[#121724] p-1" title={c.fullName}>
                            <SkinImage id={c.id} className="h-full w-full" />
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="rounded-xl border border-dashed border-white/12 p-4 text-center text-[12px] text-faint">Add at least 3 skins to reveal the reward range.</div>
                  )}
                </div>

                <button className="btn btn-violet mt-5 h-14 w-full text-[15px] font-black uppercase tracking-wider" disabled={selected.length < 3} onClick={sign}>
                  <FileSignature size={19} /> Sign Contract
                </button>
                {selected.length > MAX_SLOTS && <p className="mt-2 text-center text-[12px] font-bold text-[#ff8a8a]">Maximum {MAX_SLOTS} skins per contract.</p>}
              </>
            )}

            {phase === 'shuffle' && result && (
              <div className="flex flex-col items-center py-6">
                <div className="text-[11px] font-black uppercase tracking-[0.3em] text-violet-300">Signing contract…</div>
                <div className="relative my-6 grid h-48 w-full place-items-center rounded-3xl border border-violet-400/25 bg-[#0c111a]">
                  <div className="absolute h-40 w-40 rounded-full bg-violet-500/15 blur-3xl" />
                  <SkinImage id={shuffleId} className="h-36 w-48" />
                  <span className="absolute bottom-3 h-1.5 w-40 overflow-hidden rounded-full bg-white/10">
                    <span className="block h-full w-1/3 animate-[marquee_0.9s_linear_infinite] rounded-full bg-violet-400" style={{ animation: 'shufflebar 0.9s ease-in-out infinite alternate' }} />
                  </span>
                </div>
                <div className="font-display text-lg font-bold uppercase text-white">Rolling the trade-up outcome…</div>
                <style>{`@keyframes shufflebar{from{transform:translateX(-10%)}to{transform:translateX(230%)}}`}</style>
              </div>
            )}

            {phase === 'done' && result && (
              <div className="animate-pop">
                <div className="text-center text-[11px] font-black uppercase tracking-[0.3em]" style={{ color: RARITIES[result.def.rarity].color }}>Contract reward</div>
                <div className="relative mx-auto my-4 w-full max-w-[260px]">
                  <div className="absolute inset-x-6 bottom-2 h-16 rounded-[50%] blur-xl" style={{ background: `radial-gradient(ellipse, ${RARITIES[result.def.rarity].color}66, transparent 70%)` }} />
                  <SkinCard id={result.def.id} inst={result.output} size="lg" />
                </div>
                <div className={cx('rounded-xl px-4 py-3 text-center text-[13.5px] font-bold', result.output.value >= result.wager ? 'bg-emerald-500/12 text-emerald-300' : 'bg-white/5 text-dim')}>
                  {result.output.value >= result.wager ? 'Trade-up value increased' : 'Trade-up completed'} · in {money(result.wager)} → out {money(result.output.value)}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button className="btn btn-emerald h-11 text-[13px]" onClick={() => { sellSkin(result.output.uid); reset(); }}><Coins size={16} /> Sell {money(result.output.value)}</button>
                  <button className="btn btn-dark h-11 text-[13px]" onClick={reset}><Plus size={16} /> New contract</button>
                </div>
              </div>
            )}
          </section>

          <div className="surface flex gap-3 p-4 text-[12px] leading-relaxed text-dim">
            <Info size={18} className="mt-0.5 shrink-0 text-sky-400" />
            <p><b className="text-white">How it works:</b> unlike the original CS2 10-for-1 same-rarity trade-up, this arena contract accepts 3–10 skins and computes a value-aware reward band via a provably-fair HMAC roll. Every signature is recorded in Live Bets and verifiable.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
