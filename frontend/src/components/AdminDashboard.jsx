import React, { useEffect, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  DollarSign,
  Lock,
  Bug,
  Users,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FolderKanban
} from "lucide-react";
import { api } from "../api";

export default function AdminDashboard({ onSelectCase }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const data = await api.getAnalyticsDashboard();
      setAnalytics(data);
    } catch (err) {
      console.error("Failed to load analytics", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading || !analytics) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-400 font-mono">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        Synthesizing Executive Cyber Threat Metrics...
      </div>
    );
  }

  const { kpis, category_distribution, severity_distribution, evidence_scan_distribution, monthly_trend, officer_workload } = analytics;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-800 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>Executive Command & Threat Intelligence</span>
            <span className="text-xs font-mono font-normal px-2.5 py-0.5 rounded-full bg-purple-950/70 border border-purple-800/80 text-purple-300">
              NATIONAL CYBER GRID
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time cybercrime case flow, automated evidence vault security metrics, and law enforcement allocation.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-medium transition-all flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Top 6 High-Impact KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Total Cases */}
        <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 cyber-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>TOTAL CASES</span>
            <FolderKanban className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white">{kpis.total_cases}</div>
          <div className="text-[10px] text-cyan-400 font-mono mt-1">+12% vs last month</div>
        </div>

        {/* Active Investigations */}
        <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 cyber-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>ACTIVE CASES</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-300">{kpis.active_investigations}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">Under Active Inquest</div>
        </div>

        {/* Clearance Rate */}
        <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 cyber-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>CLEARANCE</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{kpis.clearance_rate_pct}%</div>
          <div className="text-[10px] text-emerald-400 font-mono mt-1">{kpis.resolved_cases} cases resolved</div>
        </div>

        {/* Financial Exposure */}
        <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 cyber-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>TOTAL LOSS</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">${kpis.total_loss_amount?.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">Aggregated Exposure</div>
        </div>

        {/* Encrypted Vault Exhibits */}
        <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 cyber-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>VAULT EXHIBITS</span>
            <Lock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-300">{kpis.total_evidence_secured}</div>
          <div className="text-[10px] text-cyan-400 font-mono mt-1">100% AES-256 Sealed</div>
        </div>

        {/* Malware Intercepted */}
        <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 cyber-card">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>AV QUARANTINED</span>
            <Bug className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400">{kpis.malware_threats_blocked}</div>
          <div className="text-[10px] text-red-400 font-mono mt-1">Threat Payloads Blocked</div>
        </div>
      </div>

      {/* Mid Section: Crime Categories & Severity Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Crime Categories Breakdown */}
        <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card">
          <h3 className="text-sm font-mono font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center justify-between">
            <span>Cybercrime Distribution by Category</span>
            <span className="text-xs text-cyan-400">Total: {kpis.total_cases}</span>
          </h3>

          <div className="space-y-4">
            {category_distribution.map((cat, i) => {
              const pct = kpis.total_cases > 0 ? Math.round((cat.value / kpis.total_cases) * 100) : 0;
              return (
                <div key={i} className="space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between items-center text-slate-300">
                    <span>{cat.name}</span>
                    <span className="font-semibold text-white">
                      {cat.value} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-cyan-500 to-blue-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Severity Matrix & Antivirus Health */}
        <div className="space-y-6">
          {/* Threat Severity Matrix */}
          <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card">
            <h3 className="text-sm font-mono font-semibold text-slate-300 uppercase tracking-wider mb-4">
              AI Threat Urgency Matrix
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              {severity_distribution.map((sev, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 flex items-center justify-between"
                >
                  <div>
                    <span className="text-slate-400 block">{sev.name} Priority</span>
                    <span className="text-lg font-bold text-white mt-0.5 block">{sev.value}</span>
                  </div>
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: sev.color }}
                  ></div>
                </div>
              ))}
            </div>
          </div>

          {/* Antivirus Scan Health */}
          <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card">
            <h3 className="text-sm font-mono font-semibold text-slate-300 uppercase tracking-wider mb-3">
              Automated Evidence Malware Inspection Verdicts
            </h3>

            <div className="grid grid-cols-3 gap-3 text-center text-xs font-mono">
              <div className="bg-slate-950 p-3 rounded-xl border border-emerald-900/50">
                <span className="text-emerald-400 font-bold text-lg block">
                  {evidence_scan_distribution.clean}
                </span>
                <span className="text-slate-400 text-[11px]">Clean Exhibits</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-amber-900/50">
                <span className="text-amber-400 font-bold text-lg block">
                  {evidence_scan_distribution.suspicious}
                </span>
                <span className="text-slate-400 text-[11px]">Suspicious Payloads</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-red-900/50">
                <span className="text-red-400 font-bold text-lg block">
                  {evidence_scan_distribution.infected}
                </span>
                <span className="text-slate-400 text-[11px]">Malware Quarantined</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Officer Allocation & Workload */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden cyber-card">
        <div className="p-6 border-b border-slate-800">
          <h3 className="text-sm font-mono font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            <span>Cybercrime Cell Officer Workload & Deployment</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-xs font-mono text-slate-400 uppercase">
                <th className="py-3 px-6">Officer Name</th>
                <th className="py-3 px-6">Badge / Cell</th>
                <th className="py-3 px-6">Active Investigations</th>
                <th className="py-3 px-6">Capacity Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono text-xs">
              {officer_workload.map((off) => (
                <tr key={off.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-6 font-semibold text-white">
                    {off.name}
                  </td>
                  <td className="py-3.5 px-6 text-slate-400">
                    {off.badge}
                  </td>
                  <td className="py-3.5 px-6">
                    <span className="font-bold text-cyan-400">{off.active_cases}</span> cases
                  </td>
                  <td className="py-3.5 px-6">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        off.active_cases > 3
                          ? "bg-amber-950 text-amber-400 border border-amber-800"
                          : "bg-emerald-950 text-emerald-400 border border-emerald-800"
                      }`}
                    >
                      {off.active_cases > 3 ? "HEAVY LOAD" : "OPTIMAL DISPATCH"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
