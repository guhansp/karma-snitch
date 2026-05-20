import React, { useEffect } from 'react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  onClose: () => void;
  duration?: number; 
}

export default function ToastNotification({ 
  message, 
  type = 'success', 
  onClose, 
  duration = 4000 
}: ToastProps) {
  

  useEffect(() => {
    const autoDismissTimer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(autoDismissTimer);
  }, [onClose, duration]);


  const variantStyles = {
    success: {
      bg: 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200',
      icon: '✅',
    },
    error: {
      bg: 'bg-red-950/95 border-red-500/40 text-red-200',
      icon: '❌',
    },
    warning: {
      bg: 'bg-amber-950/95 border-amber-500/40 text-amber-200',
      icon: '⚠️',
    },
    info: {
      bg: 'bg-slate-950/95 border-slate-700/60 text-slate-200',
      icon: 'ℹ️',
    }
  };

  const currentVariant = variantStyles[type] || variantStyles.success;

  return (
  
    <div className="fixed bottom-6 right-6 z-50 animate-fade-in font-sans pointer-events-auto">
      <div className={`flex items-center gap-3 rounded-xl border p-4 shadow-2xl backdrop-blur-md transition-all duration-300 ${currentVariant.bg}`}>
        {/* Status Indicator Bullet */}
        <span className="text-base select-none">{currentVariant.icon}</span>
        
        {/* Render Dynamic Message Text Properties */}
        <p className="m-0 text-xs font-semibold tracking-wide leading-tight max-w-xs">
          {message}
        </p>

        {/* Manual Dismiss Action Trigger */}
        <button
          type="button"
          onClick={onClose}
          className="ml-2 border-0 bg-transparent p-0 text-sm font-bold text-slate-400 hover:text-white cursor-pointer transition-colors"
        >
          ✕
        </button>
      </div>
    </div>
  );
}