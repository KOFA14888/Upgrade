// ============================================================================
// Header — brand, mode navigation, daily free case timer, balance, controls
// ============================================================================
import {
  Backpack,
  Bomb,
  Gift,
  MessageSquare,
  Package,
  Plus,
  Rocket,
  ScrollText,
  ShieldCheck,
  Swords,
  TrendingUp,
  User,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { useApp } from '../store';
import { cx, money, type ViewKey } from '../lib/core';
import { Countdown, useNow } from './bits';

const TABS: { key: ViewKey; label: string; icon: typeof Package; accent: string }[] = [
  { key: 'cases', label: 'Cases', icon: Package, accent: '#10B981' },
  { key: 'upgrader', label: 'Upgrader', icon: TrendingUp, accent: '#34D399' },
  { key: 'battles', label: 'Case Battles', icon: Swords, accent: '#F43F5E' },
  { key: 'contracts', label: 'Contracts', icon: ScrollText, accent: '#8B5CF6' },
  { key: 'crash', label: 'Crash', icon: Rocket, accent: '#F59E0B' },
  { key: 'mines', label: 'Mines', icon: Bomb, accent: '#38BDF8' },
];

const DAY = 24 * 60 * 60 * 1000;

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#2fe6a7] via-[#10B981] to-[#0a7d5c] shadow-[0_10px_26px_-8px_rgba(16,185,129,0.9)]" style={{ width: size, height: size }}>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 32 32" fill="none" aria-hidden>
        <path d="M16 3l11 6.2v13.6L16 29 5 22.8V9.2z" stroke="#04130d" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M16 9.5v13M11.5 14l4.5-4.5L20.5 14" stroke="#eafff7" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Header() {
  const { state, view, setView, openModal, chatOpen, setChatOpen, toggleMute, claimDaily } = useApp();
  const now = useNow(1000);
  const dailyReady = !state.lastDaily || now - state.lastDaily >= DAY;
  const dailyTo = state.lastDaily + DAY;
  const invCount = state.inventory.length;

  return (
    <header className="sticky top-0 z-[70] border-b border-white/8 bg-[#0B0E14]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1760px] items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <button className="flex shrink-0 items-center gap-2.5" onClick={() => setView('cases')} aria-label="UPCASE home">
          <Logo />
          <span className="hidden leading-none xs:block sm:block">
            <span className="font-display block text-[21px] font-bold leading-none tracking-[0.06em] text-white sm:text-[23px]">
              UP<span className="text-emerald-400 drop-shadow-[0_0_10px_rgba(16,185,129,0.65)]">CASE</span>
            </span>
            <span className="mt-1 block text-[8.5px] font-extrabold uppercase tracking-[0.4em] text-faint">CS2 Skin Arena</span>
          </span>
        </button>

        {/* desktop nav (wide screens only — smaller laptops use the scroll pill bar below) */}
        <nav className="ml-1 hidden items-center gap-1 2xl:ml-3 2xl:flex">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = view === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setView(t.key)}
                className={cx(
                  'group relative flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-extrabold uppercase tracking-wide transition-all',
                  active ? 'text-white' : 'text-dim hover:bg-white/5 hover:text-white',
                )}
                style={active ? { background: `linear-gradient(180deg, ${t.accent}26, ${t.accent}10)`, boxShadow: `inset 0 0 0 1px ${t.accent}55, 0 8px 22px -12px ${t.accent}` } : undefined}
              >
                <Icon size={17} style={{ color: active ? t.accent : undefined }} className={active ? '' : 'text-faint transition-colors group-hover:text-white'} />
                {t.label}
                {active && <span className="absolute -bottom-[13px] left-1/2 h-[3px] w-8 -translate-x-1/2 rounded-full" style={{ background: t.accent, boxShadow: `0 0 12px ${t.accent}` }} />}
              </button>
            );
          })}
        </nav>

        <div className="flex-1" />

        {/* daily free case */}
        <button
          onClick={() => {
            if (dailyReady) claimDaily();
            else openModal({ type: 'profile', tab: 'profile' });
          }}
          className={cx(
            'group relative hidden items-center gap-2 overflow-hidden rounded-xl px-3.5 py-2.5 text-[12.5px] font-extrabold uppercase tracking-wide transition-all md:inline-flex',
            dailyReady ? 'animate-glow btn-emerald' : 'border border-white/10 bg-white/[0.04] text-dim hover:text-white',
          )}
          style={dailyReady ? ({ ['--glow' as string]: 'rgba(16,185,129,0.8)' } as React.CSSProperties) : undefined}
          title="Daily Free Case — one free roll every 24h"
        >
          <Gift size={17} className={dailyReady ? 'text-[#04130d]' : 'text-emerald-400'} />
          {dailyReady ? (
            <span className="text-[#04130d]">Free Case!</span>
          ) : (
            <span className="flex items-center gap-1.5">
              Free <Countdown to={dailyTo} className="text-[11.5px] text-emerald-300" />
            </span>
          )}
        </button>
        <button
          onClick={() => (dailyReady ? claimDaily() : openModal({ type: 'profile', tab: 'profile' }))}
          className={cx('icon-btn md:hidden', dailyReady && 'border-emerald-400/60 text-emerald-300')}
          aria-label="Daily free case"
        >
          <Gift size={18} />
          {dailyReady && <span className="live-dot absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400" />}
        </button>

        {/* balance */}
        <button
          onClick={() => openModal({ type: 'deposit' })}
          className="group flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-gradient-to-b from-emerald-500/15 to-emerald-600/5 py-1.5 pl-3 pr-1.5 transition-all hover:border-emerald-400/60 hover:shadow-[0_0_24px_-6px_rgba(16,185,129,0.7)]"
          title="Balance & deposit"
        >
          <Wallet size={16} className="text-emerald-400" />
          <span className="font-display text-[17px] font-bold tabular-nums text-emerald-300 sm:text-lg">{money(state.balance)}</span>
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-500 text-[#04130d] transition-transform group-hover:scale-110">
            <Plus size={16} strokeWidth={3} />
          </span>
        </button>

        {/* inventory */}
        <button className="icon-btn" onClick={() => openModal({ type: 'inventory' })} aria-label="Inventory">
          <Backpack size={18} />
          {invCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#8B5CF6] px-1 text-[10px] font-black text-white shadow-[0_4px_10px_-2px_rgba(139,92,246,0.9)]">
              {invCount > 99 ? '99+' : invCount}
            </span>
          )}
        </button>

        {/* chat toggle */}
        <button className={cx('icon-btn', chatOpen && 'border-emerald-400/50 text-emerald-300')} onClick={() => setChatOpen(!chatOpen)} aria-label="Toggle chat">
          <MessageSquare size={18} />
        </button>

        {/* mute */}
        <button className="icon-btn hidden sm:inline-flex" onClick={toggleMute} aria-label="Toggle sound">
          {state.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>

        {/* profile */}
        <button onClick={() => openModal({ type: 'profile', tab: 'profile' })} className="relative ml-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#2b3550] to-[#161c2b] ring-1 ring-white/12 transition-all hover:ring-emerald-400/60" aria-label="Profile">
          <User size={19} className="text-emerald-300" />
          <span className="absolute -bottom-1 -right-1 grid h-4.5 min-w-[18px] place-items-center rounded-md bg-emerald-500 px-1 text-[9.5px] font-black text-[#04130d]">
            {Math.max(1, Math.floor(Math.sqrt(state.xp / 200)) + 1)}
          </span>
        </button>
      </div>

      {/* mobile / tablet / laptop nav */}
      <nav className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-3 pb-2.5 2xl:hidden">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = view === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setView(t.key)}
              className={cx('flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-extrabold uppercase tracking-wide transition', active ? 'text-[#04130d]' : 'border border-white/8 bg-white/[0.03] text-dim')}
              style={active ? { background: `linear-gradient(180deg, ${t.accent}, ${t.accent}cc)`, boxShadow: `0 8px 18px -8px ${t.accent}` } : undefined}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
        <button onClick={() => openModal({ type: 'profile', tab: 'fair' })} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2 text-[12px] font-extrabold uppercase tracking-wide text-dim">
          <ShieldCheck size={15} className="text-emerald-400" /> Fair
        </button>
      </nav>
    </header>
  );
}
