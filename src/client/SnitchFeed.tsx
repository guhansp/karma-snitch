import React, { useState, useEffect } from 'react';
import UserInspectorModal from './UserInspectorModal';
import { showToast } from '@devvit/web/client'; // 🌟 Native Devvit Webview Toast Import!

interface FlaggedUser {
  incidentId: string;
  username: string;
  reason: string;
  karma: number;
  timestamp: number;
  commentBody: string;
}

export default function SnitchFeedDashboard() {
  const [flaggedData, setFlaggedData] = useState<FlaggedUser[]>([]);
  const [inspectingUser, setInspectingUser] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeed = async () => {
    try {
      const response = await fetch('/api/snitch-feed');
      const data = await response.json();

      if (data.success && Array.isArray(data.users)) {
        setFlaggedData(data.users);
        setError(null);
      } else {
        setError("Invalid data formatting returned from API.");
      }
    } catch (err) {
      console.error("Error pulling snitch data:", err);
      setError("Failed to connect to the backend API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
    const interval = setInterval(fetchFeed, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans relative">
      
      {error && (
        <div className="mb-4 rounded-md border border-red-500 bg-red-950 p-3 text-sm text-red-300">
          ⚠️ {error}
        </div>
      )}

      {/* Cache Maintenance Header */}
      <div className="mb-6 flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h3 className="m-0 text-sm font-bold uppercase tracking-wider text-slate-400">
            Active Incident Pipeline
          </h3>
          <p className="m-0 text-xs text-slate-500 mt-0.5">
            Live low-karma tracking streams.
          </p>
        </div>
        
        <button
          onClick={async () => {
            try {
              const response = await fetch('/api/clear-redis');
              const data = await response.json();
              if (data.success) {
                setFlaggedData([]);
                // 🌟 Triggering the native pop-up message seamlessly
                showToast({ text: "Cache cleared! Active pipeline ledger reset successfully." });
              }
            } catch (err) {
              console.error("Failed to clear cache:", err);
            }
          }}
          className="flex items-center gap-1.5 rounded-lg border border-red-900/40 bg-red-950/40 px-3 py-1.5 text-xs font-bold text-red-400 transition-all duration-150 hover:bg-red-900 hover:text-white cursor-pointer shadow-md"
        >
          🗑️ Wipe Old Logs Cache
        </button>
      </div>

      {/* Conditional State Feeds */}
      {loading ? (
        <p className="text-slate-400 animate-pulse">Syncing with Reddit stream...</p>
      ) : flaggedData.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-600 bg-slate-800 p-6 text-center">
          <p className="m-0 font-medium text-emerald-400">
            Subreddit is secure. No low-karma users caught yet.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {flaggedData.map((item, index) => {
            const incidentId = item?.incidentId;
            const username = item?.username || 'Unknown Suspect';
            const reason = item?.reason || 'Low Karma Trigger';
            const karma = item?.karma !== undefined ? item.karma : 'N/A';
            const commentBody = item?.commentBody || 'No text captured';

            const displayTime = item?.timestamp
              ? new Date(item.timestamp).toLocaleTimeString()
              : 'Recent';

            return (
              <div
                key={incidentId || index}
                onClick={() => setInspectingUser({ ...item, localIndex: index })}
                className="group rounded-lg border border-slate-800 border-l-4 border-l-red-500 bg-slate-800/60 p-4 shadow-md transition-all hover:bg-slate-750 hover:border-slate-700 cursor-pointer flex items-center justify-between"
              >
                <div className="min-w-0 flex-1 pr-4">
                  <div className="flex items-center gap-3 mb-1.5">
                    <span className="text-base font-bold text-amber-400 group-hover:text-amber-300 transition-colors">
                      u/{username}
                    </span>
                    <span className="text-xs text-slate-500">
                      {displayTime}
                    </span>
                  </div>

                  <div className="text-xs text-slate-400 mb-2 truncate">
                    <span className="font-semibold text-slate-300">Reason:</span> {reason} |{' '}
                    <span className="font-semibold text-slate-300">Karma:</span>{' '}
                    <span className="text-red-400 font-bold">{karma}</span>
                  </div>

                  <p className="text-xs italic text-slate-400 bg-slate-950/40 p-2 rounded border border-slate-800 truncate m-0">
                    "{commentBody}"
                  </p>
                </div>

                <div className="text-slate-500 group-hover:text-slate-300 font-bold text-lg pl-2 select-none transition-transform group-hover:translate-x-0.5">
                  ➔
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Action Overlay Inspector Modal Drawer */}
      {inspectingUser && (
        <UserInspectorModal
          userMeta={inspectingUser}
          onClose={() => setInspectingUser(null)}
          setFlaggedData={setFlaggedData}
        />
      )}
      
    </div>
  );
}