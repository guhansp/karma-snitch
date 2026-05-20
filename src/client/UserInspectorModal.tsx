import React, { useState, useEffect } from 'react';
import ConfirmationSubModal from './ConfirmationSubModalProps';
import { showToast } from '@devvit/web/client'; // 🌟 Native Devvit Webview Toast Import!

interface InspectorProps {
  userMeta: any;
  onClose: () => void;
  setFlaggedData: React.Dispatch<React.SetStateAction<any[]>>;
}

export default function UserInspectorModal({ userMeta, onClose, setFlaggedData }: InspectorProps) {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true); 
  const [pendingAction, setPendingAction] = useState<'warn' | 'ban' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const fetchUserSummary = async () => {
      try {
        const response = await fetch(`/api/user-summary?username=${userMeta.username}`);
        const data = await response.json();
        if (data.success) setSummary(data.data);
      } catch (err) {
        console.error("Error loading mod diagnostics:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUserSummary();
  }, [userMeta.username]);

  const handleDismissCard = async (incidentId: string) => {
    try {
      const response = await fetch('/api/dismiss-incident', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incidentId: incidentId })
      });
      const data = await response.json();
      if (data.success) {
        setFlaggedData((prev) => prev.filter((item) => item.incidentId !== incidentId));
        // 🌟 Native Toast Execution!
        showToast({ text: "Incident cleared from mod operations queue." });
        onClose();
      } else {
        setFlaggedData((prev) => prev.filter((item) => item.incidentId !== incidentId));
        onClose();
      }
    } catch (err) {
      setFlaggedData((prev) => prev.filter((item) => item.incidentId !== incidentId));
      onClose();
    }
  };

  const handleExecuteActionSubmit = async (reason: string) => {
    if (!pendingAction) return;
    setIsSubmitting(true);
    
    try {
      const response = await fetch('/api/mod-execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: userMeta.username,
          action: pendingAction,
          note: reason,
          context: userMeta.commentBody
        })
      });

      const outcome = await response.json();

      if (outcome.success) {
        setPendingAction(null);
        
        showToast({ text: `Successfully processed ${pendingAction} action against u/${userMeta.username}.` });
        await handleDismissCard(userMeta.incidentId);
      } else {
        showToast({ text: `Moderation Error: ${outcome.error}` });
      }
    } catch (err) {
      console.error("Mod action submission error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 font-sans backdrop-blur-sm transition-opacity duration-200">
      <div className="w-full max-w-xl rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl text-white flex flex-col max-h-[85vh] relative overflow-hidden">

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div>
            <h2 className="m-0 text-lg font-black tracking-tight text-amber-400">🕵️‍♂️ Suspect Audit Profile</h2>
            <p className="m-0 text-xs text-slate-500 mt-0.5">Deep inspection panel for u/{userMeta.username}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white bg-transparent border-0 text-xl font-bold p-1 cursor-pointer transition-colors">✕</button>
        </div>

        {/* Modal Main Body Scroll View */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/60">
            <span className="text-[10px] font-bold tracking-wider text-red-500 uppercase block mb-1">Triggering Comment Context</span>
            <p className="m-0 text-sm text-slate-300 font-serif italic">"{userMeta.commentBody}"</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-800 p-3 rounded-lg border border-slate-700/60 text-center shadow-inner">
              <span className="block text-[10px] font-bold tracking-wide uppercase text-slate-400">Total Posts</span>
              <span className="block text-xl font-black text-slate-200 mt-1">{loading ? '...' : summary?.postCount}</span>
            </div>
            <div className="bg-slate-800 p-3 rounded-lg border border-slate-700/60 text-center shadow-inner">
              <span className="block text-[10px] font-bold tracking-wide uppercase text-slate-400">Total Comments</span>
              <span className="block text-xl font-black text-slate-200 mt-1">{loading ? '...' : summary?.commentCount}</span>
            </div>
            <div className="bg-slate-800 p-3 rounded-lg border border-slate-700/60 text-center shadow-inner">
              <span className="block text-[10px] font-bold tracking-wide uppercase text-slate-400">Snitch Flags</span>
              <span className="block text-xl font-black text-red-400 mt-1">{loading ? '...' : summary?.flaggedIncidentsCount}</span>
            </div>
          </div>

          <div className="bg-slate-850 p-4 rounded-lg border border-slate-700/40">
            <h4 className="m-0 text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Automated Mod Assessment Ledger</h4>
            {loading ? (
              <p className="text-slate-500 text-xs animate-pulse m-0">Compiling user metadata history from Reddit stream...</p>
            ) : (
              <div className="text-xs text-slate-300 space-y-1.5 leading-relaxed">
                <div>• <span className="font-semibold text-slate-400">Account Karma Level:</span> Combined {summary?.totalKarma} points.</div>
                <div>• <span className="font-semibold text-slate-400">Subreddit Frequency:</span> This user profile shows borderline low presence metric counts.</div>
                <div>• <span className="font-semibold text-slate-400">Risk Profile:</span> {userMeta.karma < 5 ? <span className="text-red-400 font-bold">🔴 HIGH RISK APPREHENSION</span> : <span className="text-amber-400 font-bold">🟡 ELEVATED PROBATION MONITORING</span>}.</div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Mod Command Panel Buttons footer */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4 mt-4 gap-2">
          <button
            onClick={() => handleDismissCard(userMeta.incidentId)}
            className="px-4 py-2 bg-slate-950 text-slate-400 hover:bg-emerald-700 hover:text-white rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer border border-slate-800 hover:border-transparent"
          >
            ✅ Clear Log
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPendingAction('warn')}
              className="px-4 py-2 bg-slate-800 text-amber-400 hover:bg-amber-600 hover:text-white rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer"
            >
              ⚠️ Warn User
            </button>
            <button
              onClick={() => setPendingAction('ban')}
              className="px-4 py-2 bg-red-950/60 border border-red-900/40 text-red-400 hover:bg-red-600 hover:text-white rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer"
            >
              🚫 Action Ban
            </button>
          </div>
        </div>

        {pendingAction && (
          <ConfirmationSubModal
            pendingAction={pendingAction}
            username={userMeta.username}
            commentBody={userMeta.commentBody}
            isSubmitting={isSubmitting}
            onCancel={() => setPendingAction(null)}
            onSubmitAction={handleExecuteActionSubmit}
          />
        )}

      </div>
    </div>
  );
}