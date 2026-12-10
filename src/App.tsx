// ============================================================================
// UPCASE.GG — CS2 case opening & skin upgrade arena
// Composition root: provider + header + live ticker + routed views + chat +
// global overlays (inventory / profile / fair / trade / deposit / toasts).
// ============================================================================
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { AppProvider, useApp } from './store';
import { Header } from './components/Header';
import { LiveTicker } from './components/Ticker';
import { ChatPanel } from './components/Chat';
import { Overlays } from './components/Overlays';
import { ToastHost } from './components/bits';
import { SiteFooter } from './components/Sections';
import CasesPage from './pages/Cases';
import UpgraderPage from './pages/Upgrader';
import BattlesPage from './pages/Battles';
import ContractsPage from './pages/Contracts';
import { CrashPage, MinesPage } from './pages/Arcade';
import { cx } from './lib/core';

class PageBoundary extends Component<{ children: ReactNode; view: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('UPCASE view error:', error, info);
  }
  componentDidUpdate(prev: { view: string }) {
    if (prev.view !== this.props.view && this.state.error) this.setState({ error: null });
  }
  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-[#EB4B4B]/30 bg-[#1a1216] p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#EB4B4B]/15 text-[#ff7b7b]"><AlertTriangle size={28} /></span>
          <h2 className="mt-4 font-display text-2xl font-bold uppercase text-white">This view hit a glitch</h2>
          <p className="mt-2 break-words text-[13px] text-dim">{this.state.error.message}</p>
          <button className="btn btn-emerald mt-5" onClick={() => window.location.reload()}><RotateCcw size={16} /> Reload arena</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Shell() {
  const { view, chatOpen } = useApp();
  return (
    <div className="relative min-h-screen">
      {/* ambient background glows */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute -top-40 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-emerald-500/[0.07] blur-[120px]" />
        <div className="absolute right-[-160px] top-1/3 h-[420px] w-[420px] rounded-full bg-violet-600/[0.08] blur-[120px]" />
        <div className="absolute bottom-[-180px] left-[-140px] h-[420px] w-[420px] rounded-full bg-sky-600/[0.06] blur-[120px]" />
      </div>

      <div className="relative z-10">
        <Header />
        <LiveTicker />

        <div className={cx('transition-[padding] duration-300 ease-out', chatOpen && 'xl:pr-[352px]')}>
          <main className="min-h-[60vh]">
            <PageBoundary view={view}>
              <div key={view} className="animate-fade">
                {view === 'cases' && <CasesPage />}
                {view === 'upgrader' && <UpgraderPage />}
                {view === 'battles' && <BattlesPage />}
                {view === 'contracts' && <ContractsPage />}
                {view === 'crash' && <CrashPage />}
                {view === 'mines' && <MinesPage />}
              </div>
            </PageBoundary>
          </main>
          <SiteFooter />
        </div>
      </div>

      <ChatPanel />
      <Overlays />
      <ToastHost />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
