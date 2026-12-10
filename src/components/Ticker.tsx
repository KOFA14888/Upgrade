// ============================================================================
// LiveDrops ticker — seamless marquee of real-time drops (player + bots)
// ============================================================================
import { Radio, Users } from 'lucide-react';
import { useApp } from '../store';
import { RARITIES, money } from '../lib/core';
import { getSkin } from '../data/catalog';
import { SkinImage } from './bits';

function DropChip({ d }: { d: ReturnType<typeof useApp>['drops'][number] }) {
  const def = getSkin(d.skinId);
  const rc = RARITIES[def.rarity].color;
  return (
    <div className="mr-2.5 flex shrink-0 items-center gap-2.5 rounded-xl border border-white/8 bg-[#121724]/85 py-1.5 pl-1.5 pr-3.5 shadow-[0_8px_22px_-14px_rgba(0,0,0,0.9)]">
      <span className="grid h-10 w-14 place-items-center rounded-lg" style={{ background: `radial-gradient(circle at 50% 80%, ${rc}33, transparent 70%)` }}>
        <SkinImage id={d.skinId} className="h-9 w-12" />
      </span>
      <div className="leading-tight">
        <div className="max-w-[170px] truncate text-[11.5px] font-extrabold text-white">{def.fullName}</div>
        <div className="mt-0.5 flex items-center gap-1 text-[10.5px] font-semibold text-faint">
          <span className={d.bot ? 'text-[#8b97b3]' : 'text-emerald-400'}>{d.user}</span>
          <span>dropped</span>
          <span className="font-display text-[12px] font-bold tabular-nums" style={{ color: rc }}>
            {money(d.value)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function LiveTicker() {
  const { drops, online } = useApp();
  return (
    <div className="relative z-[40] border-b border-white/8 bg-[#0D1119]/90">
      <div className="mx-auto flex max-w-[1760px] items-stretch">
        <div className="flex shrink-0 items-center gap-2.5 border-r border-white/8 bg-gradient-to-r from-[#121724] to-[#0D1119] px-3 py-2.5 sm:px-5">
          <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-[#EB4B4B]/15 text-[#ff6b6b]">
            <Radio size={16} />
            <span className="live-dot absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#EB4B4B]" />
          </span>
          <div className="leading-none">
            <div className="font-display text-[13px] font-bold uppercase tracking-[0.14em] text-white">Live Drops</div>
            <div className="mt-1 hidden items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400 sm:flex">
              <Users size={11} /> {online.toLocaleString()} online
            </div>
          </div>
        </div>
        <div className="marquee-wrap relative min-w-0 flex-1 overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_3%,#000_97%,transparent)]">
          <div className="animate-marquee flex w-max items-center">
            <div className="flex items-center">{drops.map((d) => <DropChip key={d.id} d={d} />)}</div>
            <div className="flex items-center" aria-hidden="true">{drops.map((d) => <DropChip key={`dup-${d.id}`} d={d} />)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
