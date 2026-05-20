import React, { useState, useEffect } from 'react';
import SnitchFeedDashboard from './SnitchFeed';

const WatchlistPanel = () => (
  <div className="rounded-xl border border-slate-700 bg-slate-800 p-6 shadow-xl">
    <div className="mb-2 flex items-center gap-2">
      <span className="text-xl">📋</span>
      <h2 className="m-0 text-xl font-bold tracking-tight text-amber-400">Suspect Watchlist</h2>
    </div>
    <p className="m-0 text-sm text-slate-400">Feature Pipeline: Track persistently disruptive users.</p>
  </div>
);

const MetricsCharts = () => (
  <div className="rounded-xl border border-slate-700 bg-slate-800 p-6 shadow-xl">
    <div className="mb-2 flex items-center gap-2">
      <span className="text-xl">📊</span>
      <h2 className="m-0 text-xl font-bold tracking-tight text-emerald-400">Vibe Metrics</h2>
    </div>
    <p className="m-0 text-sm text-slate-400">Feature Pipeline: Real-time community sentiment metrics.</p>
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<'feed' | 'watchlist' | 'metrics'>('feed');
  const [currentMod, setCurrentMod] = useState<string>('Moderator');

  useEffect(() => {
    const fetchModIdentity = async () => {
      try {
        const response = await fetch('/api/init');
        const data = await response.json();
        if (data.username && data.username !== 'anonymous') {
          setCurrentMod(data.username);
        }
      } catch (err) {
        console.error("Failed to fetch moderator details:", err);
      }
    };
    fetchModIdentity();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-900 font-sans text-white relative">
      
      {/* Fixed Top Header Navbar Bar */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950 px-6">
        <div className="flex flex-col">
          <h2 className="m-0 text-base font-black tracking-wider text-red-500 leading-none">
            KARMA-SNITCH
          </h2>
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mt-1">
            Mod Operations Desk
          </span>
        </div>

        <div className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/40 py-1.5 pl-3 pr-2 select-none">
          <div className="text-right">
            <span className="block text-[10px] font-medium text-slate-500 tracking-wide uppercase leading-none">
              Welcome Back,
            </span>
            <span className="block text-xs font-bold text-slate-300 mt-0.5 truncate max-w-[120px]">
              u/{currentMod}
            </span>
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-red-600 to-amber-500 text-xs font-bold text-white shadow-inner">
            {currentMod.substring(0, 2).toUpperCase()}
          </div>
        </div>
      </header>

      {/* Sub-Header Navigation Tabs Bar */}
      <div className="border-b border-slate-800/60 bg-slate-950/40 px-6 py-2.5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('feed')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all duration-150 border-0 cursor-pointer ${
              activeTab === 'feed'
                ? 'bg-red-600 text-white shadow-md shadow-red-900/20'
                : 'text-slate-400 bg-transparent hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            🚨 Security Feed
          </button>

          <button
            onClick={() => setActiveTab('watchlist')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all duration-150 border-0 cursor-pointer ${
              activeTab === 'watchlist'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-900/20'
                : 'text-slate-400 bg-transparent hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            📋 Suspect Watchlist
          </button>

          <button
            onClick={() => setActiveTab('metrics')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all duration-150 border-0 cursor-pointer ${
              activeTab === 'metrics'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/20'
                : 'text-slate-400 bg-transparent hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            📊 Vibe Metrics
          </button>
        </div>
      </div>

      {/* Main Dashboard Panel Views */}
      <main className="flex-1 overflow-y-auto p-6">
        {activeTab === 'feed' && <SnitchFeedDashboard />}
        {activeTab === 'watchlist' && <WatchlistPanel />}
        {activeTab === 'metrics' && <MetricsCharts />}
      </main>

    </div>
  );
}