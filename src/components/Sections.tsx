// ============================================================================
// LiveBets — updating table of latest bets / big wins (player + simulated)
// SiteFooter
// ============================================================================
import { useMemo, useState } from 'react';
import { Bomb, Gift, Package, Rocket, ScrollText, ShieldCheck, Swords, TrendingUp, Trophy } from 'lucide-react';
import { useApp } from '../store';
import { cx, money, timeAgo, type BetRecord, type GameKey } from '../lib/core';
import { getSkin } from '../data/catalog';
import { SkinImage, useNow } from './bits';

const GAME_ICON: Record<GameKey, { icon: typeof Package; color: string }> = {
  Cases: { icon: Package, color: '#10B981' },
  Upgrader: { icon: TrendingUp, color: '#34D399' },
  Battles: { icon: Swords, color: '#F43F5E' },
  Contracts: { icon: ScrollText, color: '#8B5CF6' },
  Crash: { icon: Rocket, color: '#F59E0B' },
  Mines: { icon: Bomb, color: '#38BDF8' },
  Daily: { icon: Gift, color: '#E4AE39' },
};

type Filter = 'all' | 'me' | 'big';

function BetRow({ b }: { b: BetRecord }) {
  const { openModal } = useApp();
  const g = GAME_ICON[b.game];
  const Icon = g.icon;
  const skin = b.skinId ? getSkin(b.skinId) : null;
  return (
    <tr className="table-row-hover border-b border-white/5 transition-colors">
      <td className="px-4 py-2.5 sm:px-6">
        <span className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ color: g.color, background: `${g.color}1a` }}>
            <Icon size={15} />
          </span>
          <span className="hidden text-[12px] font-extrabold uppercase tracking-wide text-dim lg:inline">{b.game}</span>
        </span>
      </td>
      <td className="max-w-[220px] px-2 py-2.5">
        <div className="flex items-center gap-2.5">
          {skin && (
            <span className="h-9 w-12 shrink-0">
              <SkinImage id={skin.id} className="h-9 w-12" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-white">
              <span className={cx('shrink-0', b.bot ? 'text-[#9aa6bd]' : 'text-emerald-400')}>{b.user}</span>
              {!b.bot && <span className="badge bg-emerald-500/15 px-1 py-px text-[8.5px] text-emerald-300">YOU</span>}
            </div>
            <div className="truncate text-[11.5px] text-faint" title={b.detail}>{b.detail}</div>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-2 py-2.5 text-[11.5px] font-semibold text-faint">{timeAgo(b.ts)}</td>
      <td className="whitespace-nowrap px-2 py-2.5 text-right font-display text-[13.5px] font-bold tabular-nums text-[#c6d0e4]">{money(b.wager)}</td>
      <td className="whitespace-nowrap px-2 py-2.5 text-right">
        <span
          className="badge px-2 py-1 font-mono2 text-[11.5px]"
          style={
            b.win
              ? { color: b.mult >= 10 ? '#FFD76A' : '#34D399', background: b.mult >= 10 ? 'rgba(228,174,57,0.16)' : 'rgba(16,185,129,0.14)' }
              : { color: '#8b97b3', background: 'rgba(255,255,255,0.05)' }
          }
        >
          ×{b.mult.toFixed(2)}
        </span>
      </td>
      <td className="whitespace-nowrap px-4 py-2.5 text-right sm:px-6">
        <span className={cx('font-display text-[14px] font-bold tabular-nums', b.payout > 0 ? 'text-emerald-400' : 'text-faint')}>{b.payout > 0 ? `+${money(b.payout)}` : '—'}</span>
      </td>
      <td className="px-2 py-2.5 text-right">
        {b.fair && (
          <button className="icon-btn h-8 w-8" title="Verify fairness" onClick={() => openModal({ type: 'fair', bet: b })}>
            <ShieldCheck size={14} />
          </button>
        )}
      </td>
    </tr>
  );
}

function BetCard({ b }: { b: BetRecord }) {
  const { openModal } = useApp();
  const g = GAME_ICON[b.game];
  const Icon = g.icon;
  const skin = b.skinId ? getSkin(b.skinId) : null;
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ color: g.color, background: `${g.color}1a` }}>
        <Icon size={17} />
      </span>
      {skin && <SkinImage id={skin.id} className="h-10 w-14 shrink-0" />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[12.5px] font-bold">
          <span className={b.bot ? 'text-[#9aa6bd]' : 'text-emerald-400'}>{b.user}</span>
          <span className="text-faint">· {b.game}</span>
          <span className="ml-auto text-[10.5px] text-faint">{timeAgo(b.ts)}</span>
        </div>
        <div className="truncate text-[11.5px] text-dim">{b.detail}</div>
        <div className="mt-1 flex items-center gap-2 text-[12px]">
          <span className="font-display font-bold tabular-nums text-[#c6d0e4]">bet {money(b.wager)}</span>
          <span className="badge bg-white/6 px-1.5 py-0.5 font-mono2 text-[10.5px] text-dim">×{b.mult.toFixed(2)}</span>
          <span className={cx('ml-auto font-display font-bold tabular-nums', b.payout > 0 ? 'text-emerald-400' : 'text-faint')}>{b.payout > 0 ? `+${money(b.payout)}` : 'lost'}</span>
          {b.fair && (
            <button className="icon-btn h-7 w-7" onClick={() => openModal({ type: 'fair', bet: b })} aria-label="Verify">
              <ShieldCheck size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function LiveBets() {
  const { state, botBets } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const now = useNow(8000);
  void now;

  const bets = useMemo(() => {
    let all = [...state.myBets, ...botBets].sort((a, b) => b.ts - a.ts);
    if (filter === 'me') all = all.filter((b) => !b.bot);
    if (filter === 'big') all = all.filter((b) => b.payout >= 100);
    return all.slice(0, 60);
  }, [state.myBets, botBets, filter]);

  const tabs: { k: Filter; label: string }[] = [
    { k: 'all', label: 'All Bets' },
    { k: 'me', label: 'My Bets' },
    { k: 'big', label: 'Big Wins' },
  ];

  return (
    <section className="surface mt-6 overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/8 px-4 py-4 sm:px-6">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#E4AE39]/15 text-[#F2C14E]">
          <Trophy size={19} />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold uppercase leading-none tracking-wide text-white sm:text-2xl">Live Bets</h2>
          <p className="mt-1 text-[11.5px] text-faint">Real-time feed of latest wagers &amp; biggest wins — every your bet is verifiable.</p>
        </div>
        <div className="seg ml-auto">
          {tabs.map((t) => (
            <button key={t.k} className={filter === t.k ? 'active' : ''} onClick={() => setFilter(t.k)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {bets.length === 0 ? (
        <div className="px-6 py-14 text-center text-sm text-dim">No bets here yet — be the first to open a case!</div>
      ) : (
        <>
          <div className="hidden md:block">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-white/8 text-left text-[10px] font-extrabold uppercase tracking-[0.16em] text-faint">
                  <th className="px-4 py-3 sm:px-6">Game</th>
                  <th className="px-2 py-3">User / Item</th>
                  <th className="px-2 py-3">Time</th>
                  <th className="px-2 py-3 text-right">Bet</th>
                  <th className="px-2 py-3 text-right">Multi</th>
                  <th className="px-4 py-3 text-right sm:px-6">Payout</th>
                  <th className="px-2 py-3" />
                </tr>
              </thead>
              <tbody>{bets.map((b) => <BetRow key={b.id} b={b} />)}</tbody>
            </table>
          </div>
          <div className="divide-y divide-white/6 md:hidden">{bets.slice(0, 24).map((b) => <BetCard key={b.id} b={b} />)}</div>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------
export function SiteFooter() {
  const { setView, openModal } = useApp();
  const links: { label: string; v: Parameters<typeof setView>[0] }[] = [
    { label: 'Cases', v: 'cases' },
    { label: 'Upgrader', v: 'upgrader' },
    { label: 'Case Battles', v: 'battles' },
    { label: 'Contracts', v: 'contracts' },
    { label: 'Crash', v: 'crash' },
    { label: 'Mines', v: 'mines' },
  ];
  return (
    <footer className="mt-10 border-t border-white/8 bg-[#090c12]/80">
      <div className="mx-auto grid max-w-[1760px] gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#2fe6a7] to-[#0a7d5c]">
              <svg width="22" height="22" viewBox="0 0 32 32" fill="none"><path d="M16 3l11 6.2v13.6L16 29 5 22.8V9.2z" stroke="#04130d" strokeWidth="2.6" strokeLinejoin="round" /><path d="M16 9.5v13M11.5 14l4.5-4.5L20.5 14" stroke="#eafff7" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <span className="font-display text-2xl font-bold tracking-[0.06em] text-white">UP<span className="text-emerald-400">CASE</span><span className="text-faint">.GG</span></span>
          </div>
          <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-dim">
            The ultimate CS2 case opening &amp; skin upgrade arena. Real CS2 skin renders, provably-fair HMAC rolls, case battles, trade-up contracts, Crash and Mines — all running instantly in your browser.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="badge bg-emerald-500/12 px-2.5 py-1.5 text-[10px] text-emerald-300"><ShieldCheck size={12} /> PROVABLY FAIR</span>
            <span className="badge bg-white/6 px-2.5 py-1.5 text-[10px] text-dim">LOCAL SAVES</span>
            <span className="badge bg-white/6 px-2.5 py-1.5 text-[10px] text-dim">NO REAL MONEY</span>
          </div>
        </div>
        <div>
          <div className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-faint">Modes</div>
          <ul className="space-y-2">
            {links.map((l) => (
              <li key={l.v}>
                <button onClick={() => setView(l.v)} className="text-[13.5px] font-semibold text-dim transition hover:pl-1 hover:text-emerald-300">{l.label}</button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-faint">Trust</div>
          <ul className="space-y-2">
            <li><button onClick={() => openModal({ type: 'fair' })} className="text-[13.5px] font-semibold text-dim transition hover:pl-1 hover:text-emerald-300">Provably Fair</button></li>
            <li><button onClick={() => openModal({ type: 'profile', tab: 'trades' })} className="text-[13.5px] font-semibold text-dim transition hover:pl-1 hover:text-emerald-300">Trade History</button></li>
            <li><button onClick={() => openModal({ type: 'profile', tab: 'stats' })} className="text-[13.5px] font-semibold text-dim transition hover:pl-1 hover:text-emerald-300">Your Stats</button></li>
            <li><button onClick={() => openModal({ type: 'deposit' })} className="text-[13.5px] font-semibold text-dim transition hover:pl-1 hover:text-emerald-300">Redeem CS2FREE</button></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-faint">Disclaimer</div>
          <p className="text-[12px] leading-relaxed text-faint">
            UPCASE.GG is a non-commercial fan-made simulation. Skins, names and imagery of Counter-Strike 2 are trademarks of Valve Corporation. No real skins, money or Steam items are exchanged; withdrawals are simulated. Play responsibly — 18+.
          </p>
        </div>
      </div>
      <div className="border-t border-white/6 py-5 text-center text-[11.5px] font-semibold text-faint">© {new Date().getFullYear()} UPCASE.GG · Crafted for CS2 skin enthusiasts · All rolls processed locally</div>
    </footer>
  );
}
