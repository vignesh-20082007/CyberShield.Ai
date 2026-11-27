import React from "react";
import {
  ShieldAlert,
  ShieldCheck,
  User,
  Radio,
  LogOut,
  FolderOpen,
  FilePlus2,
  BarChart3,
  Bot,
  BadgeCheck,
  Lock,
  Brain,
  Cpu
} from "lucide-react";
import ThreatIntelTicker from "./ThreatIntelTicker";

export default function Navbar({
  currentUser,
  activeTab,
  setActiveTab,
  onQuickLogin,
  onLogout,
  wsConnected,
  onOpenCopilot
}) {
  return (
    <header className="sticky top-0 z-50 bg-[#070b14]/95 backdrop-blur-md border-b border-slate-800 text-white">
      {/* Live Threat Intel Ticker */}
      <ThreatIntelTicker />

      {/* System Status Bar */}
      <div className="bg-gradient-to-r from-cyan-950/40 via-slate-900 to-emerald-950/40 border-b border-slate-800/80 px-4 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-cyan-400 font-mono font-medium">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
            DEFENSE GRID: ACTIVE
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300 font-mono">
            VAULT: <span className="text-emerald-400 font-semibold">AES-256-GCM SECURED</span>
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300 font-mono">
            AV SCANNER: <span className="text-cyan-300 font-semibold">ONLINE (v3.2)</span>
          </span>
          <span className="text-slate-500 hidden md:inline">|</span>
          <span className="hidden md:inline text-slate-300 font-mono">
            AI ENGINE: <span className="text-purple-300 font-semibold">GEMINI READY</span>
          </span>
        </div>

        {/* Real-Time WebSocket Indicator */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span
              className={`w-2.5 h-2.5 rounded-full ${wsConnected
                  ? "bg-emerald-400 shadow-[0_0_8px_#10b981]"
                  : "bg-amber-400"
                }`}
            ></span>
            <span className={wsConnected ? "text-emerald-300" : "text-amber-400"}>
              {wsConnected ? "LIVE WEBSOCKET SYNC" : "CONNECTING WS..."}
            </span>
          </div>

          {/* Quick Demo Switcher Bar */}
          <div className="flex items-center gap-1 bg-slate-950/80 px-2 py-0.5 rounded border border-slate-700/60">
            <span className="text-slate-400 text-[10px] uppercase font-mono mr-1">Demo As:</span>
            <button
              onClick={() => onQuickLogin("citizen@cybershield.ai", "Citizen@123")}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition-all ${currentUser?.role === "citizen"
                  ? "bg-cyan-500/30 text-cyan-300 border border-cyan-500/50"
                  : "text-slate-300 hover:text-white hover:bg-slate-800"
                }`}
            >
              🛡️ Citizen
            </button>
            <button
              onClick={() => onQuickLogin("officer@cybershield.ai", "Officer@123")}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition-all ${currentUser?.role === "officer"
                  ? "bg-emerald-500/30 text-emerald-300 border border-emerald-500/50"
                  : "text-slate-300 hover:text-white hover:bg-slate-800"
                }`}
            >
              👮 Officer
            </button>
            <button
              onClick={() => onQuickLogin("admin@cybershield.ai", "Admin@123")}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition-all ${currentUser?.role === "admin"
                  ? "bg-purple-500/30 text-purple-300 border border-purple-500/50"
                  : "text-slate-300 hover:text-white hover:bg-slate-800"
                }`}
            >
              👑 Admin
            </button>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-700 p-0.5 shadow-[0_0_20px_rgba(6,182,212,0.4)] shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[10px] overflow-hidden flex items-center justify-center">
              <img
                src="/LOGO.jpeg"
                alt="CyberShield.Ai Logo"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent">
                CyberShield<span className="text-cyan-400">.Ai</span>
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 font-semibold tracking-wider">
                LE-CERT v1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Cybercrime Grievance Portal & AI Law Enforcement Forensics
            </p>
          </div>
        </div>

        {/* Navigation Tabs based on Role */}
        <nav className="flex items-center gap-1 sm:gap-2">
          {currentUser?.role === "citizen" && (
            <>
              <button
                onClick={() => setActiveTab("my-cases")}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === "my-cases"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                  }`}
              >
                <FolderOpen className="w-4 h-4" />
                <span>My Complaints</span>
              </button>
              <button
                onClick={() => setActiveTab("file-grievance")}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === "file-grievance"
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.2)]"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                  }`}
              >
                <FilePlus2 className="w-4 h-4 text-cyan-400" />
                <span>File Grievance</span>
              </button>
            </>
          )}

          {(currentUser?.role === "officer" || currentUser?.role === "admin") && (
            <>
              <button
                onClick={() => setActiveTab("officer-cases")}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === "officer-cases"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                  }`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Investigation Desk</span>
              </button>

              <button
                onClick={() => setActiveTab("admin-analytics")}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === "admin-analytics"
                    ? "bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-[0_0_12px_rgba(168,85,247,0.2)]"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                  }`}
              >
                <BarChart3 className="w-4 h-4 text-purple-400" />
                <span>Analytics</span>
              </button>

              <button
                onClick={() => setActiveTab("ai-hub")}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === "ai-hub"
                    ? "bg-gradient-to-r from-purple-500/25 to-blue-500/25 text-purple-300 border border-purple-500/40 shadow-[0_0_12px_rgba(139,92,246,0.25)]"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                  }`}
              >
                <Brain className="w-4 h-4 text-purple-400" />
                <span className="hidden lg:inline">AI Hub</span>
                <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-purple-950/60 text-purple-400 border border-purple-800/50">NEW</span>
              </button>
            </>
          )}

          {/* AI Citizen Copilot Button — always visible */}
          <button
            onClick={onOpenCopilot}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-gradient-to-r from-cyan-600/30 to-blue-600/30 text-cyan-300 border border-cyan-500/40 hover:from-cyan-600/40 hover:to-blue-600/40 transition-all shadow-[0_0_15px_rgba(6,182,212,0.2)]"
          >
            <Bot className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>
        </nav>

        {/* User Identity & Logout */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-semibold text-white flex items-center justify-end gap-1">
              {currentUser?.full_name || "User"}
              {currentUser?.role === "officer" && <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />}
              {currentUser?.role === "admin" && <BadgeCheck className="w-3.5 h-3.5 text-purple-400" />}
            </span>
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wide">
              {currentUser?.role === "officer" ? `INSPECTOR • ${currentUser?.badge_number || "CYBER"}` : currentUser?.role}
            </span>
          </div>

          <button
            onClick={onLogout}
            title="Sign Out"
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-900/50 transition-all"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
