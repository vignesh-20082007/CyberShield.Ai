import React from "react";
import { Radio, X, ShieldAlert, CheckCircle2, FileText } from "lucide-react";

export default function NotificationToast({ notifications, onDismiss }) {
  if (!notifications || notifications.length === 0) return null;

  return (
    <div className="fixed top-16 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {notifications.map((n) => (
        <div
          key={n.id}
          className="pointer-events-auto bg-slate-900/95 border border-cyan-500/60 rounded-xl p-3.5 shadow-[0_0_20px_rgba(6,182,212,0.35)] backdrop-blur-md flex items-start justify-between gap-3 animate-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-cyan-950 border border-cyan-700 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase font-semibold text-cyan-400 block tracking-wider">
                REAL-TIME UPDATE • {n.type}
              </span>
              <p className="text-xs text-white font-medium mt-0.5">{n.message}</p>
              {n.meta && (
                <span className="text-[10px] text-slate-400 font-mono block mt-1">
                  {n.meta}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={() => onDismiss(n.id)}
            className="text-slate-500 hover:text-white p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
