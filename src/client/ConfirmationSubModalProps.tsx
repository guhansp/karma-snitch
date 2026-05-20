import React, { useState } from 'react';

interface ConfirmationSubModalProps {
  pendingAction: 'warn' | 'ban';
  username: string;
  commentBody: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmitAction: (reason: string) => Promise<void>;
}

export default function ConfirmationSubModal({
  pendingAction,
  username,
  commentBody,
  isSubmitting,
  onCancel,
  onSubmitAction,
}: ConfirmationSubModalProps) {
  const [actionReason, setActionReason] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionReason.trim() || isSubmitting) return;
    await onSubmitAction(actionReason);
  };

  return (
    <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col justify-center p-6 animate-fade-in z-50">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <h3 className="m-0 text-base font-bold text-slate-100 uppercase tracking-wide">
            Confirm {pendingAction === 'warn' ? '⚠️ Community Warning' : '🚫 Subreddit Ban Hold'}
          </h3>
          <p className="m-0 text-xs text-slate-400 mt-1">
            Target profile scope: <span className="text-amber-400 font-semibold">u/{username}</span>
          </p>
        </div>

        {/* Informative context box for convenience */}
        <div className="bg-slate-900/50 p-2.5 rounded border border-slate-800 text-xs text-slate-500 italic max-h-16 overflow-y-auto">
          "{commentBody}"
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Reason description for action template
          </label>
          <textarea
            required
            rows={3}
            value={actionReason}
            onChange={(e) => setActionReason(e.target.value)}
            placeholder={`Provide internal log notes explaining this mod decision...`}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-xs text-white focus:outline-none focus:border-red-500 font-sans resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-bold hover:bg-slate-700 cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !actionReason.trim()}
            className={`px-4 py-2 rounded-lg text-xs font-bold text-white cursor-pointer transition-colors ${
              pendingAction === 'warn' 
                ? 'bg-amber-600 hover:bg-amber-500' 
                : 'bg-red-600 hover:bg-red-500'
            } disabled:opacity-50`}
          >
            {isSubmitting ? 'Processing Decision...' : `Execute Action`}
          </button>
        </div>
      </form>
    </div>
  );
}