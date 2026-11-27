import React, { useState } from "react";
import {
  ShieldAlert, Lock, Mail, User, Phone,
  CheckCircle2, Cpu, Brain, Zap, Shield, Eye, EyeOff
} from "lucide-react";
import { api } from "../api";

const FEATURES = [
  { icon: Shield, label: "AES-256 Evidence Vault", desc: "Military-grade encryption for all uploaded digital evidence", color: "text-cyan-400", glow: "shadow-[0_0_10px_rgba(6,182,212,0.3)]" },
  { icon: Brain, label: "Gemini AI Forensics", desc: "Automated triage, IOC extraction & FIR drafting via AI agents", color: "text-purple-400", glow: "shadow-[0_0_10px_rgba(139,92,246,0.3)]" },
  { icon: Zap, label: "Real-Time WebSocket", desc: "Live case status updates & evidence chain of custody tracking", color: "text-amber-400", glow: "shadow-[0_0_10px_rgba(245,158,11,0.3)]" },
  { icon: Cpu, label: "SHA-256 Tamper Seal", desc: "Cryptographic hash verification for court-admissible evidence", color: "text-emerald-400", glow: "shadow-[0_0_10px_rgba(16,185,129,0.3)]" },
];

export default function LoginModal({ onLoginSuccess }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loginRole, setLoginRole] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      if (mode === "login") {
        const data = await api.login(email, password);
        onLoginSuccess(data.user);
      } else {
        const data = await api.register({ email, password, full_name: fullName, phone, role: "citizen" });
        onLoginSuccess(data.user);
      }
    } catch (err) {
      setErrorMsg(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail, demoPass, role) => {
    setLoginRole(role);
    setErrorMsg("");
    setLoading(true);
    try {
      const data = await api.login(demoEmail, demoPass);
      onLoginSuccess(data.user);
    } catch (err) {
      setErrorMsg(err.message || "Failed to login with demo credentials");
    } finally {
      setLoading(false);
      setLoginRole(null);
    }
  };

  return (
    <div className="min-h-screen cyber-grid-bg flex items-stretch">
      {/* Left Panel — Branding & Feature Showcase */}
      <div className="hidden lg:flex flex-col justify-center w-1/2 px-16 py-12 relative overflow-hidden">
        {/* Ambient glow blobs */}
        <div className="absolute top-20 left-10 w-72 h-72 rounded-full bg-cyan-500/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-20 right-10 w-56 h-56 rounded-full bg-purple-600/8 blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="mb-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-700 p-0.5 mb-5 shadow-[0_0_30px_rgba(6,182,212,0.4)]">
            <div className="w-full h-full bg-slate-950 rounded-[14px] overflow-hidden flex items-center justify-center">
              <img
                src="/LOGO.jpeg"
                alt="CyberShield.Ai Logo"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white">
            CyberShield<span className="text-cyan-400">.Ai</span>
          </h1>
          <p className="text-slate-400 mt-2 text-sm leading-relaxed max-w-sm">
            India's most advanced AI-powered cybercrime grievance portal with automated forensic analysis and law enforcement intelligence.
          </p>
          <div className="flex items-center gap-2 mt-4">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-800">LE-CERT v1.0</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-800">IT ACT §66C/66D COMPLIANT</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-800">GEMINI POWERED</span>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="space-y-3">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className={`flex items-start gap-3 p-3 rounded-xl bg-slate-900/40 border border-slate-800/60 ${f.glow} transition-all hover:border-slate-700`}
              >
                <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon className={`w-4 h-4 ${f.color}`} />
                </div>
                <div>
                  <div className={`text-sm font-semibold ${f.color}`}>{f.label}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{f.desc}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom stats */}
        <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-800 pt-6">
          {[
            { label: "Cases Solved", value: "2,847+", color: "text-cyan-400" },
            { label: "Evidence Secured", value: "₹142Cr", color: "text-emerald-400" },
            { label: "Uptime", value: "99.98%", color: "text-purple-400" },
          ].map((s, i) => (
            <div key={i} className="text-center">
              <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel — Auth Form */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center px-6 py-12">
        <div className="max-w-md w-full">
          {/* Mobile brand (shown only on small screens) */}
          <div className="text-center mb-8 lg:hidden">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-700 p-0.5 mx-auto mb-4 shadow-[0_0_25px_rgba(6,182,212,0.4)]">
              <div className="w-full h-full bg-slate-950 rounded-[14px] overflow-hidden flex items-center justify-center">
                <img
                  src="/LOGO.jpeg"
                  alt="CyberShield.Ai Logo"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-white">CyberShield<span className="text-cyan-400">.Ai</span></h1>
            <p className="text-xs text-slate-400 mt-1">Secure Cybercrime Grievance & AI Law Enforcement Platform</p>
          </div>

          <div className="bg-slate-900/80 backdrop-blur-sm rounded-3xl border border-slate-800 p-8 cyber-card relative overflow-hidden">
            {/* Card glow */}
            <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-cyan-500/5 blur-3xl pointer-events-none" />

            <h2 className="text-lg font-bold text-white mb-1">
              {mode === "login" ? "Welcome back" : "Create account"}
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              {mode === "login"
                ? "Sign in to access the cybercrime investigation portal"
                : "Register as a citizen to file and track your cybercrime grievances"}
            </p>

            {/* Quick Demo Access Bar */}
            <div className="mb-6 p-3 bg-slate-950/80 rounded-xl border border-slate-800">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-2.5">
                ⚡ One-Click Demo Access (Select Role):
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "🛡️ Citizen", email: "citizen@cybershield.ai", pass: "Citizen@123", role: "citizen",
                    cls: "hover:bg-cyan-950 hover:border-cyan-500 text-cyan-300" },
                  { label: "👮 Officer", email: "officer@cybershield.ai", pass: "Officer@123", role: "officer",
                    cls: "hover:bg-emerald-950 hover:border-emerald-500 text-emerald-300" },
                  { label: "👑 Admin", email: "admin@cybershield.ai", pass: "Admin@123", role: "admin",
                    cls: "hover:bg-purple-950 hover:border-purple-500 text-purple-300" },
                ].map((d) => (
                  <button
                    key={d.role}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemo(d.email, d.pass, d.role)}
                    className={`py-2 px-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono font-semibold transition-all disabled:opacity-50 ${d.cls} ${loginRole === d.role ? "opacity-70 scale-95" : ""}`}
                  >
                    {loginRole === d.role ? "..." : d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Auth Mode Toggle */}
            <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 mb-5">
              {["login", "register"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMode(m); setErrorMsg(""); }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    mode === m
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {m === "login" ? "Sign In" : "Register Citizen"}
                </button>
              ))}
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/70 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                <span className="text-red-400">⚠</span> {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1.5">Full Legal Name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                      <input
                        type="text" required
                        placeholder="e.g. Aarav Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1.5">Phone Number</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                      <input
                        type="text"
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="email" required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type={showPass ? "text" : "password"} required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-10 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-3 text-slate-500 hover:text-slate-300"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-sm transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] disabled:opacity-50 mt-2 relative overflow-hidden"
              >
                <span className="relative z-10">
                  {loading ? "Authenticating..." : mode === "login" ? "🔐 Sign In to Portal" : "✅ Complete Registration"}
                </span>
              </button>
            </form>

            <p className="text-center text-[10px] text-slate-600 font-mono mt-5">
              Secured by TLS 1.3 • CERT-In Compliant • Emergency: 1930
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
