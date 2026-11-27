import React, { useState, useEffect } from "react";
import { Radio, AlertTriangle, Shield, Activity } from "lucide-react";

const THREAT_FEEDS = [
  { level: "CRITICAL", msg: "Active phishing campaign targeting SBI customers via SMS spoofing — 23 complaints logged", color: "text-red-400" },
  { level: "HIGH", msg: "New ransomware strain 'LockbitX' detected — targets Windows Server 2019/2022 — CVE-2024-21338 exploited", color: "text-orange-400" },
  { level: "ALERT", msg: "Crypto fraud surge: Fake trading apps on Play Store — 142 victims, ₹3.4 Cr stolen this week", color: "text-amber-400" },
  { level: "INFO", msg: "CERT-In advisory: Patch OpenSSH immediately — Remote code execution vulnerability CVE-2024-6387", color: "text-cyan-400" },
  { level: "HIGH", msg: "Child exploitation material takedown request received — NCMEC CyberTipline #847291 — PRIORITY", color: "text-red-400" },
  { level: "ALERT", msg: "DDoS attack on government portal detected — Peak: 48 Gbps — Source: 14 botnets across 6 countries", color: "text-amber-400" },
  { level: "INFO", msg: "INTERPOL Cybercrime Digest: Operation HAECHI-IV arrests — 3,500 cybercriminals across 34 countries", color: "text-emerald-400" },
  { level: "HIGH", msg: "Job fraud scheme: Fake WFH offers — 892 victims — Money mule network identified in 3 states", color: "text-orange-400" },
  { level: "CRITICAL", msg: "Zero-day in popular Android banking apps — HDFC/Axis/ICICI affected — Victims: 1,200+ in 48 hrs", color: "text-red-400" },
];

export default function ThreatIntelTicker() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % THREAT_FEEDS.length);
        setFade(true);
      }, 300);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const current = THREAT_FEEDS[currentIndex];

  return (
    <div className="bg-slate-950/90 border-b border-slate-800/60 px-4 py-1.5 flex items-center gap-3 overflow-hidden">
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <Radio className="w-3 h-3 text-red-400 animate-pulse" />
        <span className="text-[10px] font-mono font-bold text-red-400 tracking-wider">LIVE THREAT INTEL</span>
      </div>
      <div className="w-px h-3 bg-slate-700 flex-shrink-0" />
      <div
        className="flex items-center gap-2 flex-1 min-w-0"
        style={{ opacity: fade ? 1 : 0, transition: "opacity 0.3s ease" }}
      >
        <span className={`text-[10px] font-mono font-bold flex-shrink-0 px-1.5 py-0.5 rounded ${
          current.level === "CRITICAL" ? "bg-red-950/60 border border-red-800 text-red-400" :
          current.level === "HIGH" ? "bg-orange-950/60 border border-orange-800 text-orange-400" :
          current.level === "ALERT" ? "bg-amber-950/60 border border-amber-800 text-amber-400" :
          "bg-cyan-950/60 border border-cyan-800 text-cyan-400"
        }`}>
          {current.level}
        </span>
        <span className="text-[11px] text-slate-300 truncate font-mono">{current.msg}</span>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        {THREAT_FEEDS.map((_, i) => (
          <div
            key={i}
            className={`w-1 h-1 rounded-full transition-all ${
              i === currentIndex ? "bg-cyan-400 w-2" : "bg-slate-700"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
