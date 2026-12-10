// ============================================================================
// ChatPanel — collapsible global chat with bot chatter + timed Live Rain
// ============================================================================
import { useEffect, useRef, useState } from 'react';
import { CloudRain, PanelRightClose, Send, Smile, Users, X } from 'lucide-react';
import { useApp } from '../store';
import { cx, uid } from '../lib/core';
import { useNow } from './bits';

interface RainState {
  id: string;
  endsAt: number;
  total: number;
  claimed: boolean;
  share: number;
}

const QUICK = ['gl hf', 'W', '😂🔥', 'nice pull!', 'rain?', 'upgrader hit'];

export function ChatPanel() {
  const { chat, sendChat, chatOpen, setChatOpen, online, claimRain } = useApp();
  const [draft, setDraft] = useState('');
  const [rain, setRain] = useState<RainState | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const now = useNow(500);

  // schedule rains
  useEffect(() => {
    let t1 = window.setTimeout(function spawn() {
      const r: RainState = { id: uid('rain'), endsAt: Date.now() + 14000, total: 18 + Math.round(Math.random() * 22), claimed: false, share: 0 };
      setRain(r);
      t1 = window.setTimeout(() => {
        setRain((cur) => (cur && cur.id === r.id ? null : cur));
        t1 = window.setTimeout(spawn, 55000 + Math.random() * 40000);
      }, 14500);
    }, 32000);
    return () => window.clearTimeout(t1);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [chat.length, chatOpen]);

  const submit = () => {
    if (!draft.trim()) return;
    sendChat(draft);
    setDraft('');
  };

  const rainLeft = rain ? Math.max(0, rain.endsAt - now) : 0;

  return (
    <>
      {chatOpen && <div className="animate-fade fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm xl:hidden" onClick={() => setChatOpen(false)} />}
      <aside
        className={cx(
          'fixed bottom-0 right-0 top-0 z-[85] flex w-[352px] max-w-[94vw] flex-col border-l border-white/8 bg-[#0d121b]/97 shadow-[-30px_0_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-transform duration-300 xl:top-16 xl:z-[55]',
          chatOpen ? 'translate-x-0' : 'translate-x-full',
        )}
        aria-label="Global chat"
      >
        {/* header */}
        <div className="flex items-center gap-2.5 border-b border-white/8 px-4 py-3.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500/30 to-emerald-500/20 text-emerald-300 ring-1 ring-white/10">
            <Users size={18} />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="font-display text-[15px] font-bold uppercase tracking-[0.12em] text-white">Global Chat</div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {online.toLocaleString()} online
            </div>
          </div>
          <button className="icon-btn h-9 w-9" onClick={() => setChatOpen(false)} aria-label="Collapse chat">
            <PanelRightClose size={17} className="hidden xl:block" />
            <X size={17} className="xl:hidden" />
          </button>
        </div>

        {/* rain banner */}
        {rain && (
          <div className="animate-rise relative overflow-hidden border-b border-[#E4AE39]/30 bg-gradient-to-r from-[#3a2c08] via-[#241c07] to-[#1a1505] px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E4AE39]/20 text-[#FFD76A]">
                <CloudRain size={22} className={rainLeft > 0 ? 'animate-bob' : ''} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-display text-[15px] font-bold uppercase tracking-wide text-[#FFD76A]">Live Rain · ${rain.total}</div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#F2C14E] to-[#E4AE39] transition-[width] duration-500" style={{ width: `${(rainLeft / 14000) * 100}%` }} />
                </div>
              </div>
              <button
                disabled={rain.claimed || rainLeft <= 0}
                onClick={() => {
                  const share = claimRain(rain.id);
                  setRain((r) => (r ? { ...r, claimed: true, share: share || 0 } : r));
                }}
                className="btn btn-gold px-3.5 py-2 text-[12px]"
              >
                {rain.claimed ? `+$${rain.share.toFixed(2)}` : rainLeft <= 0 ? 'Ended' : 'Claim'}
              </button>
            </div>
          </div>
        )}

        {/* messages */}
        <div ref={scrollRef} className="thin-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {chat.map((m) =>
            m.system ? (
              <div key={m.id} className="animate-fade flex justify-center">
                <span className="rounded-full border border-[#E4AE39]/30 bg-[#E4AE39]/10 px-3 py-1.5 text-center text-[11px] font-bold text-[#F2C14E]">{m.text}</span>
              </div>
            ) : (
              <div key={m.id} className="animate-fade text-[13px] leading-snug">
                <span className="mr-1.5 font-extrabold" style={{ color: m.color }}>
                  {m.user}
                  {m.bot && <span className="ml-1 rounded bg-white/8 px-1 py-px text-[8.5px] font-black uppercase tracking-wider text-faint">bot</span>}
                </span>
                <span className="text-[#d3dcec]">{m.text}</span>
              </div>
            ),
          )}
        </div>

        {/* quick phrases */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-white/6 px-3 pt-2.5">
          {QUICK.map((q) => (
            <button key={q} onClick={() => sendChat(q)} className="chip shrink-0 px-2.5 py-1 text-[11px]">
              <Smile size={12} className="text-emerald-400" /> {q}
            </button>
          ))}
        </div>

        {/* input */}
        <div className="flex items-center gap-2 p-3.5">
          <input
            className="input h-11 flex-1"
            placeholder="Message global chat…"
            value={draft}
            maxLength={240}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
          <button className="btn btn-emerald h-11 w-11 !px-0" onClick={submit} aria-label="Send message">
            <Send size={17} />
          </button>
        </div>
      </aside>
    </>
  );
}
