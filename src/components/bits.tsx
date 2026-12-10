// ============================================================================
// Shared UI primitives: SkinImage (3-stage fallback), SkinCard, Modal, Drawer,
// Toasts, Confetti, Countdown, hooks.
// ============================================================================
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Hand, Info, Trophy, X, XCircle } from 'lucide-react';
import { RARITIES, cx, money, type SkinCat } from '../lib/core';
import { getSkin } from '../data/catalog';
import { CS_IMAGES } from '../data/csImages';
import { useApp } from '../store';

// ---------------------------------------------------------------------------
// Weapon silhouette fallback (inline SVG)
// ---------------------------------------------------------------------------
export function SkinSilhouette({ cat, color, className }: { cat?: SkinCat; color: string; className?: string }) {
  const common = { fill: color, opacity: 0.92 };
  return (
    <svg viewBox="0 0 200 120" className={cx('w-3/4 max-w-[190px]', className)} aria-hidden>
      {cat === 'Knife' ? (
        <g {...common}>
          <path d="M26 78C58 34 122 26 172 40c-30 10-50 26-76 44-22 15-48 14-70-6z" />
          <path d="M18 76l22-10 14 20-24 12c-6-6-10-14-12-22z" opacity="0.75" />
          <rect x="46" y="80" width="34" height="9" rx="4" transform="rotate(34 46 80)" opacity="0.55" />
        </g>
      ) : cat === 'Gloves' ? (
        <g stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.9}>
          <Hand className="hidden" />
          <path d="M58 62V40a8 8 0 0116 0v18V34a8 8 0 0116 0v24V40a8 8 0 0116 0v26V52a8 8 0 0116 0v24c0 22-14 36-36 36h-8c-18 0-30-10-36-28l-8-22c-2-6 2-12 8-12 5 0 9 3 11 8l5 12z" fill={color} fillOpacity={0.18} />
        </g>
      ) : cat === 'Pistol' ? (
        <g {...common}>
          <path d="M34 42h92l12 10v18h-34l-5 24H78l-4-24H44l-10-12z" />
          <rect x="40" y="34" width="58" height="9" rx="3" />
          <path d="M84 70h18l-3 14H86z" opacity="0.7" />
        </g>
      ) : cat === 'Sniper' ? (
        <g {...common}>
          <path d="M8 62l26-10h104l10 8v12H40l-8 8-24-6z" />
          <rect x="140" y="56" width="52" height="7" rx="2" />
          <rect x="186" y="53" width="10" height="13" rx="2" />
          <rect x="66" y="38" width="52" height="13" rx="6" />
          <rect x="74" y="50" width="6" height="8" />
          <rect x="104" y="50" width="6" height="8" />
          <path d="M74 72h20l-5 30H78z" />
          <path d="M56 72h12l-4 22H54z" opacity="0.75" />
        </g>
      ) : cat === 'SMG' ? (
        <g {...common}>
          <path d="M22 56h96l12 9v12H36l-14-8z" />
          <rect x="126" y="58" width="40" height="6" rx="2" />
          <rect x="60" y="46" width="30" height="8" rx="3" />
          <path d="M70 77h16l-4 26H72z" />
          <path d="M48 77h12l-4 18H46z" opacity="0.7" />
        </g>
      ) : cat === 'Heavy' ? (
        <g {...common}>
          <path d="M16 58h120l14 10v14H30L16 72z" />
          <rect x="146" y="60" width="42" height="12" rx="4" />
          <circle cx="70" cy="86" r="14" />
          <rect x="60" y="38" width="46" height="12" rx="6" />
        </g>
      ) : (
        <g {...common}>
          <path d="M10 62l26-10h88l10 8v12H42l-8 9-24-7z" />
          <rect x="132" y="56" width="46" height="7" rx="2" />
          <rect x="174" y="53" width="12" height="13" rx="2" />
          <path d="M76 72h20l-5 28H80z" />
          <path d="M58 72h12l-4 22H56z" opacity="0.75" />
          <rect x="66" y="46" width="22" height="7" rx="2" />
          <rect x="146" y="47" width="6" height="9" rx="2" />
          <path d="M98 72h14v9h-6v-4h-8z" opacity="0.8" />
        </g>
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// SkinImage — bundled render -> live Steam URL -> SVG silhouette
// ---------------------------------------------------------------------------
export function SkinImage({ id, className, imgClassName, alt }: { id: string; className?: string; imgClassName?: string; alt?: string }) {
  const def = getSkin(id);
  const remote = CS_IMAGES[def.key]?.r;
  const [stage, setStage] = useState(0);
  useEffect(() => setStage(0), [id]);

  if (stage === 2 || (!def.img && !remote)) {
    return (
      <div className={cx('flex items-center justify-center', className)}>
        <SkinSilhouette cat={def.cat} color={RARITIES[def.rarity].color} />
      </div>
    );
  }
  const src = stage === 0 ? def.img || remote! : remote!;
  return (
    <div className={cx('relative flex items-center justify-center overflow-hidden', className)}>
      <img
        src={src}
        alt={alt ?? def.fullName}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={cx('skin-img', imgClassName)}
        onError={() => {
          if (stage === 0 && remote && def.img !== remote) setStage(1);
          else setStage(2);
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------
export function RarityBadge({ rarity, className }: { rarity: keyof typeof RARITIES; className?: string }) {
  const r = RARITIES[rarity];
  return (
    <span className={cx('badge', className)} style={{ color: r.color, background: `${r.color}1f`, boxShadow: `inset 0 0 0 1px ${r.color}55` }}>
      {r.label.toUpperCase()}
    </span>
  );
}

export function WearLine({ wear, st, className }: { wear: string; st?: boolean; className?: string }) {
  return (
    <div className={cx('flex items-center gap-1', className)}>
      <span className="badge bg-white/8 text-[#c6d0e4] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]">{wear}</span>
      {st && (
        <span className="badge" style={{ color: '#FFCB47', background: 'rgba(228,174,57,0.16)', boxShadow: 'inset 0 0 0 1px rgba(228,174,57,0.5)' }}>
          ST™
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// SkinCard
// ---------------------------------------------------------------------------
export interface SkinCardProps {
  id: string;
  inst?: { wear: string; st: boolean; value: number; uid?: string };
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  showPrice?: boolean;
  footer?: ReactNode;
  index?: number;
}

const SIZE_MAP = {
  xs: { img: 'h-14 sm:h-16', pad: 'p-2', weapon: 'text-[10px]', name: 'text-[11px]', price: 'text-[11px]' },
  sm: { img: 'h-20 sm:h-24', pad: 'p-2.5', weapon: 'text-[10px]', name: 'text-xs', price: 'text-xs' },
  md: { img: 'h-28 sm:h-32', pad: 'p-3', weapon: 'text-[11px]', name: 'text-[13px]', price: 'text-sm' },
  lg: { img: 'h-40 sm:h-48', pad: 'p-4', weapon: 'text-xs', name: 'text-base', price: 'text-lg' },
} as const;

export function SkinCard({ id, inst, size = 'md', selected, onClick, className, showPrice = true, footer, index }: SkinCardProps) {
  const def = getSkin(id);
  const rc = RARITIES[def.rarity].color;
  const sz = SIZE_MAP[size];
  const price = inst ? inst.value : def.price;
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      {...(onClick ? { type: 'button', onClick } : {})}
      className={cx(
        'skin-tile shine group flex w-full flex-col text-left',
        sz.pad,
        onClick && 'cursor-pointer',
        selected && 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-[#0B0E14]',
        className,
      )}
      style={{ ['--rc' as string]: rc, animationDelay: index != null ? `${Math.min(index * 45, 500)}ms` : undefined }}
    >
      <div className="skin-glow" />
      <SkinImage id={id} className={cx('w-full', sz.img)} />
      <div className="relative z-[2] mt-1.5 flex min-h-0 flex-1 flex-col">
        <div className={cx('font-display font-semibold uppercase leading-tight tracking-wide text-faint', sz.weapon)}>{def.weapon}</div>
        <div className={cx('truncate font-bold leading-tight text-white', sz.name)} title={def.name}>
          {def.name}
        </div>
        <div className="mt-1 flex items-center justify-between gap-1.5">
          <WearLine wear={inst?.wear ?? def.wear} st={inst?.st} />
        </div>
        {showPrice && (
          <div className={cx('mt-1.5 font-display font-bold tabular-nums', sz.price)} style={{ color: rc }}>
            {money(price)}
          </div>
        )}
        {footer}
      </div>
    </Wrapper>
  );
}

// ---------------------------------------------------------------------------
// Modal
// ---------------------------------------------------------------------------
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide,
  xwide,
  accent = '#10B981',
  headerRight,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  xwide?: boolean;
  accent?: string;
  headerRight?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="animate-fade absolute inset-0 bg-[#05070c]/80 backdrop-blur-sm" onClick={onClose} />
      <div
        className={cx(
          'animate-pop relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#121724] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] sm:rounded-3xl',
          xwide ? 'sm:max-w-6xl' : wide ? 'sm:max-w-4xl' : 'sm:max-w-lg',
        )}
        style={{ boxShadow: `0 40px 120px -20px rgba(0,0,0,0.9), 0 0 60px -30px ${accent}55` }}
      >
        {title !== undefined && (
          <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4 sm:px-7">
            <div className="min-w-0">
              <h3 className="font-display truncate text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">{title}</h3>
              {subtitle && <div className="mt-0.5 truncate text-xs text-dim sm:text-sm">{subtitle}</div>}
            </div>
            <div className="flex items-center gap-2">
              {headerRight}
              <button className="icon-btn shrink-0" onClick={onClose} aria-label="Close">
                <X size={18} />
              </button>
            </div>
          </div>
        )}
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Drawer (right side)
// ---------------------------------------------------------------------------
export function Drawer({ open, onClose, title, children, headerExtra }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; headerExtra?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95]">
      <div className="animate-fade absolute inset-0 bg-[#05070c]/75 backdrop-blur-sm" onClick={onClose} />
      <aside className="animate-slide-right absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#10151f] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/8 px-5 py-4">
          <div className="min-w-0 font-display text-xl font-bold uppercase tracking-wide">{title}</div>
          {headerExtra}
          <button className="icon-btn" onClick={onClose} aria-label="Close drawer">
            <X size={18} />
          </button>
        </div>
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------
export function ToastHost() {
  const { toasts } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-[min(92vw,380px)] flex-col gap-2.5">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-pop pointer-events-auto flex items-start gap-3 rounded-2xl border border-white/10 bg-[#171e2c]/95 p-3.5 pr-4 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.8)] backdrop-blur"
          style={{
            borderLeft: `3px solid ${t.kind === 'success' ? '#10B981' : t.kind === 'win' ? '#E4AE39' : t.kind === 'error' ? '#EB4B4B' : '#38BDF8'}`,
          }}
        >
          <span className="mt-0.5 shrink-0">
            {t.kind === 'success' && <CheckCircle2 size={20} className="text-emerald-400" />}
            {t.kind === 'win' && <Trophy size={20} className="text-[#E4AE39]" />}
            {t.kind === 'error' && <XCircle size={20} className="text-[#EB4B4B]" />}
            {t.kind === 'info' && <Info size={20} className="text-sky-400" />}
          </span>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-white">{t.title}</div>
            {t.msg && <div className="mt-0.5 text-xs leading-relaxed text-dim">{t.msg}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Confetti
// ---------------------------------------------------------------------------
const CONFETTI_COLORS = ['#10B981', '#34D399', '#E4AE39', '#D32CE6', '#4B69FF', '#EB4B4B', '#38BDF8'];
export function Confetti({ count = 90 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.9,
        duration: 2.6 + Math.random() * 2.2,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 7 + Math.random() * 7,
        round: Math.random() > 0.6,
      })),
    [count],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-[110] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 1.5,
            background: p.color,
            borderRadius: p.round ? '50%' : 2,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Countdown + now hook
// ---------------------------------------------------------------------------
export function useNow(step = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const iv = window.setInterval(() => setNow(Date.now()), step);
    return () => window.clearInterval(iv);
  }, [step]);
  return now;
}

export function Countdown({ to, className, onDone }: { to: number; className?: string; onDone?: () => void }) {
  const now = useNow(1000);
  const done = now >= to;
  useEffect(() => {
    if (done) onDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  const ms = Math.max(0, to - now);
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <span className={cx('font-mono2 tabular-nums', className)}>
      {d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`}
    </span>
  );
}

export function EmptyState({ icon, title, msg, action }: { icon?: ReactNode; title: string; msg?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 text-faint">{icon ?? <AlertTriangle size={28} />}</div>
      <div className="font-display text-lg font-bold uppercase tracking-wide text-white">{title}</div>
      {msg && <p className="max-w-sm text-sm text-dim">{msg}</p>}
      {action}
    </div>
  );
}
