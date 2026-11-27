import React, { useState } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  FileText,
  Lock,
  Unlock,
  Download,
  Fingerprint,
  Cpu,
  Bot,
  ExternalLink,
  ChevronRight,
  UserCheck,
  Clock,
  Printer,
  Copy,
  Check,
  RefreshCw,
  Upload,
  Layers
} from "lucide-react";
import { api } from "../api";

export default function OfficerDesk({
  cases,
  selectedCase,
  setSelectedCase,
  loading,
  onStatusUpdate,
  officers,
  onAssignOfficer,
  currentUser
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");

  // Forensics & FIR States
  const [forensicLoading, setForensicLoading] = useState(false);
  const [forensicReport, setForensicReport] = useState(null);
  const [firLoading, setFirLoading] = useState(false);
  const [firModalOpen, setFirModalOpen] = useState(false);
  const [firDraft, setFirDraft] = useState(null);
  const [copiedFir, setCopiedFir] = useState(false);

  // Verification state per evidence ID
  const [verifyingId, setVerifyingId] = useState(null);
  const [verificationResults, setVerificationResults] = useState({});

  // Officer evidence upload
  const [uploadingOfficerEv, setUploadingOfficerEv] = useState(false);

  // Status change state
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Filter cases
  const filteredCases = cases.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.case_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.victim_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const matchesCategory = categoryFilter === "all" || c.category === categoryFilter;
    const matchesSeverity = severityFilter === "all" || c.severity === severityFilter;
    return matchesSearch && matchesStatus && matchesCategory && matchesSeverity;
  });

  const handleVerifyIntegrity = async (evidenceId) => {
    setVerifyingId(evidenceId);
    try {
      const res = await api.verifyEvidenceIntegrity(evidenceId);
      setVerificationResults((prev) => ({
        ...prev,
        [evidenceId]: res
      }));
    } catch (err) {
      alert("Hash verification failed: " + err.message);
    } finally {
      setVerifyingId(null);
    }
  };

  const handleRunForensics = async (caseId) => {
    setForensicLoading(true);
    try {
      const report = await api.runAIForensics(caseId);
      setForensicReport(report);
    } catch (err) {
      alert("Forensics analysis failed: " + err.message);
    } finally {
      setForensicLoading(false);
    }
  };

  const handleGenerateFIR = async (caseId) => {
    setFirLoading(true);
    try {
      const draft = await api.generateFIR(caseId);
      setFirDraft(draft);
      setFirModalOpen(true);
      if (onStatusUpdate) {
        onStatusUpdate(caseId, "fir_registered");
      }
    } catch (err) {
      alert("FIR Generation failed: " + err.message);
    } finally {
      setFirLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedCase) return;
    setUpdatingStatus(true);
    try {
      const updated = await api.updateCaseStatus(
        selectedCase.id,
        newStatus,
        `Status transitioned to ${newStatus} by ${currentUser?.full_name}`
      );
      setSelectedCase(updated);
      if (onStatusUpdate) {
        onStatusUpdate(selectedCase.id, newStatus);
      }
    } catch (err) {
      alert("Failed to update status: " + err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleOfficerFileUpload = async (e) => {
    if (!e.target.files || !e.target.files[0] || !selectedCase) return;
    setUploadingOfficerEv(true);
    try {
      const uploaded = await api.uploadEvidence(selectedCase.id, e.target.files[0]);
      // Refresh case
      const refreshed = await api.getCase(selectedCase.id);
      setSelectedCase(refreshed);
    } catch (err) {
      alert("Evidence upload failed: " + err.message);
    } finally {
      setUploadingOfficerEv(false);
    }
  };

  const handleCopyFIR = () => {
    if (!firDraft && !selectedCase?.fir_draft) return;
    const f = firDraft || selectedCase.fir_draft;
    const text = `
=== FIRST INFORMATION REPORT (ELECTRONIC FIR) ===
FIR Number: ${f.fir_number}
Police Station: ${f.police_station}
Acts and Sections: ${f.acts_and_sections}

COMPLAINANT STATEMENT:
${f.complainant_statement}

ACCUSED / SUSPECT DETAILS:
${f.accused_details}

INVESTIGATION ACTION PLAN:
${f.investigation_plan}
    `.trim();
    navigator.clipboard.writeText(text);
    setCopiedFir(true);
    setTimeout(() => setCopiedFir(false), 2000);
  };

  const caseIocs = selectedCase?.iocs_json
    ? JSON.parse(selectedCase.iocs_json)
    : { ips: [], emails: [], urls: [], crypto_wallets: [], phones: [], upi_ids: [] };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-800 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>Cybercrime Investigation Desk</span>
            <span className="text-xs font-mono font-normal px-2 py-0.5 rounded-full bg-blue-950/70 border border-blue-800/80 text-blue-400">
              OFFICER COMMAND CONSOLE
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Case triage, evidence vault with cryptographic verification, automated virus analysis, and AI legal drafting.
          </p>
        </div>

        {selectedCase && (
          <button
            onClick={() => setSelectedCase(null)}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
          >
            ← Back to All Cases
          </button>
        )}
      </div>

      {/* Main Content Area */}
      {!selectedCase ? (
        /* CASE MANAGEMENT GRID */
        <div className="mt-8 space-y-6">
          {/* Filters Bar */}
          <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 flex flex-wrap gap-4 items-center justify-between cyber-card">
            {/* Search */}
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search case #, title, victim name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>

            {/* Status Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All Statuses</option>
                <option value="reported">Reported</option>
                <option value="under_triage">Under Triage</option>
                <option value="assigned">Assigned</option>
                <option value="under_investigation">Under Investigation</option>
                <option value="fir_registered">FIR Registered</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            {/* Severity Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">Severity:</span>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {/* Cases Table */}
          <div className="bg-slate-900/90 rounded-2xl border border-slate-800 overflow-hidden cyber-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-xs font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Case Ref</th>
                    <th className="py-3.5 px-4">Title & Victim</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Threat Level</th>
                    <th className="py-3.5 px-4">Financial Loss</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {filteredCases.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                      onClick={() => setSelectedCase(c)}
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-cyan-400 whitespace-nowrap">
                        #{c.case_number}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-white group-hover:text-cyan-300 transition-colors">
                          {c.title}
                        </div>
                        <div className="text-xs text-slate-400">
                          Victim: {c.victim_name} • {c.incident_date || "Recent"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="capitalize text-xs font-mono text-slate-300 bg-slate-950 px-2.5 py-1 rounded border border-slate-800">
                          {c.category.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs px-2 py-0.5 rounded font-mono font-semibold uppercase ${
                              c.severity === "critical"
                                ? "bg-red-950 text-red-400 border border-red-800/70"
                                : c.severity === "high"
                                ? "bg-amber-950 text-amber-400 border border-amber-800/70"
                                : "bg-cyan-950 text-cyan-400 border border-cyan-800/70"
                            }`}
                          >
                            {c.severity} ({c.threat_score || 50})
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        ${c.financial_loss?.toLocaleString() || "0"}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium uppercase font-mono ${
                            c.status === "resolved"
                              ? "bg-emerald-950/80 text-emerald-300 border border-emerald-700/60"
                              : c.status === "fir_registered"
                              ? "bg-purple-950/80 text-purple-300 border border-purple-700/60"
                              : c.status === "under_investigation"
                              ? "bg-blue-950/80 text-blue-300 border border-blue-700/60"
                              : "bg-amber-950/80 text-amber-300 border border-amber-700/60"
                          }`}
                        >
                          {c.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCase(c);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-xs font-medium transition-all flex items-center gap-1.5 ml-auto"
                        >
                          <span>Investigate</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredCases.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                        No cases matched the search criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* CASE INVESTIGATION DOSSIER VIEW */
        <div className="mt-8 space-y-8">
          {/* Case Header & Quick Actions */}
          <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <span className="font-mono text-sm font-bold text-cyan-400 bg-cyan-950 px-2.5 py-0.5 rounded border border-cyan-800">
                  #{selectedCase.case_number}
                </span>
                <span className="text-xs uppercase font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {selectedCase.category.replace("_", " ")}
                </span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded font-mono font-semibold uppercase ${
                    selectedCase.severity === "critical"
                      ? "bg-red-950 text-red-400 border border-red-800/80"
                      : "bg-amber-950 text-amber-400 border border-amber-800/80"
                  }`}
                >
                  {selectedCase.severity} SEVERITY
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-1">
                {selectedCase.title}
              </h2>
            </div>

            {/* Status Transition Control */}
            <div className="flex items-center gap-3 bg-slate-950 p-2 rounded-xl border border-slate-800">
              <span className="text-xs font-mono text-slate-400">Change Status:</span>
              <select
                disabled={updatingStatus}
                value={selectedCase.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 uppercase font-mono font-semibold"
              >
                <option value="under_triage">Under Triage</option>
                <option value="assigned">Assigned</option>
                <option value="under_investigation">Under Investigation</option>
                <option value="fir_registered">FIR Registered</option>
                <option value="resolved">Resolved / Closed</option>
              </select>
            </div>
          </div>

          {/* Grid Layout: Left Details, Right Forensics/Legal Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Cols: Complainant Facts & Evidence Vault */}
            <div className="lg:col-span-2 space-y-8">
              {/* Complainant Narrative */}
              <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card">
                <h3 className="text-sm font-mono font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span>Complainant Statement & Narrative</span>
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed bg-slate-950/70 p-4 rounded-xl border border-slate-800/80">
                  {selectedCase.description}
                </p>

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs font-mono">
                  <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                    <span className="text-slate-500 block">Complainant:</span>
                    <span className="text-slate-200 font-semibold">{selectedCase.victim_name}</span>
                  </div>
                  <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                    <span className="text-slate-500 block">Contact Info:</span>
                    <span className="text-slate-200 font-semibold">{selectedCase.victim_contact || "N/A"}</span>
                  </div>
                  <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                    <span className="text-slate-500 block">Monetary Loss:</span>
                    <span className="text-emerald-400 font-bold">${selectedCase.financial_loss?.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Extracted IOCs (Indicators of Compromise) */}
              <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-mono font-semibold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-cyan-400" />
                    <span>AI Extracted Technical Indicators (IOCs)</span>
                  </h3>
                  <span className="text-xs font-mono text-slate-400">
                    Threat Score: {selectedCase.threat_score}/100
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  {/* IPs */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-1 font-semibold">Originating IPs:</span>
                    {caseIocs.ips?.length > 0 ? (
                      caseIocs.ips.map((ip, i) => (
                        <span key={i} className="inline-block bg-red-950/50 text-red-300 border border-red-800/50 px-2 py-0.5 rounded mr-1 mb-1">
                          {ip}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-600">No raw IPs detected</span>
                    )}
                  </div>

                  {/* Crypto */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-1 font-semibold">Crypto Destination Wallets:</span>
                    {caseIocs.crypto_wallets?.length > 0 ? (
                      caseIocs.crypto_wallets.map((w, i) => (
                        <span key={i} className="inline-block bg-amber-950/50 text-amber-300 border border-amber-800/50 px-2 py-0.5 rounded mr-1 mb-1 break-all">
                          {w}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-600">No crypto wallets detected</span>
                    )}
                  </div>

                  {/* Phishing URLs */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-1 font-semibold">Phishing / Malicious Links:</span>
                    {caseIocs.urls?.length > 0 ? (
                      caseIocs.urls.map((u, i) => (
                        <span key={i} className="inline-block bg-blue-950/50 text-blue-300 border border-blue-800/50 px-2 py-0.5 rounded mr-1 mb-1 break-all">
                          {u}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-600">No URLs extracted</span>
                    )}
                  </div>

                  {/* Handles / VPAs */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-1 font-semibold">Beneficiary VPAs / Phones:</span>
                    {caseIocs.upi_ids?.length > 0 || caseIocs.phones?.length > 0 ? (
                      [...(caseIocs.upi_ids || []), ...(caseIocs.phones || [])].map((item, i) => (
                        <span key={i} className="inline-block bg-purple-950/50 text-purple-300 border border-purple-800/50 px-2 py-0.5 rounded mr-1 mb-1">
                          {item}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-600">No handles found</span>
                    )}
                  </div>
                </div>

                <div className="mt-3 text-xs text-slate-400 bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 font-mono">
                  <span className="text-cyan-400 font-semibold">AI Triage Assessment:</span> {selectedCase.ai_triage_summary}
                </div>
              </div>

              {/* EVIDENCE VAULT: ENCRYPTION, HASH INTEGRITY & VIRUS SCAN */}
              <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
                  <div>
                    <h3 className="text-sm font-mono font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                      <Lock className="w-4 h-4 text-emerald-400" />
                      <span>Encrypted Evidence Vault (Chain of Custody)</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Stored with AES-256. Click "Verify Integrity" to execute real-time SHA-256 anti-tamper recalculation.
                    </p>
                  </div>

                  {/* Officer Upload Evidence */}
                  <div>
                    <input
                      type="file"
                      id="officer-file-upload"
                      className="hidden"
                      onChange={handleOfficerFileUpload}
                    />
                    <label
                      htmlFor="officer-file-upload"
                      className="cursor-pointer px-3 py-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/80 text-emerald-300 text-xs font-mono font-semibold transition-all flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingOfficerEv ? "Encrypting..." : "+ Attach Exhibit"}</span>
                    </label>
                  </div>
                </div>

                {/* Evidence Exhibits List */}
                <div className="mt-4 space-y-4">
                  {selectedCase.evidence_list && selectedCase.evidence_list.length > 0 ? (
                    selectedCase.evidence_list.map((ev) => {
                      const vResult = verificationResults[ev.id];
                      const scanRep = ev.scan_report_json ? JSON.parse(ev.scan_report_json) : null;

                      return (
                        <div
                          key={ev.id}
                          className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Fingerprint className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                              <div>
                                <span className="font-semibold text-white text-sm">
                                  {ev.original_name}
                                </span>
                                <span className="text-xs text-slate-400 ml-2 font-mono">
                                  ({(ev.file_size / 1024).toFixed(1)} KB)
                                </span>
                              </div>
                            </div>

                            {/* Status Pills */}
                            <div className="flex items-center gap-2">
                              {/* Virus Status */}
                              <span
                                className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold uppercase ${
                                  ev.scan_status === "clean"
                                    ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                                    : ev.scan_status === "infected"
                                    ? "bg-red-950 text-red-400 border border-red-800 animate-pulse"
                                    : "bg-amber-950 text-amber-400 border border-amber-800"
                                }`}
                              >
                                AV: {ev.scan_status}
                              </span>

                              {/* Encryption Status */}
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded font-semibold uppercase bg-cyan-950 text-cyan-300 border border-cyan-800">
                                AES-256
                              </span>
                            </div>
                          </div>

                          {/* Cryptographic Hashes */}
                          <div className="font-mono text-xs bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80 space-y-1">
                            <div className="flex items-center justify-between text-slate-400">
                              <span>SHA-256:</span>
                              <span className="text-cyan-300 select-all text-[11px] break-all">
                                {ev.sha256_hash}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-400">
                              <span>MD5:</span>
                              <span className="text-slate-300 select-all text-[11px]">
                                {ev.md5_hash}
                              </span>
                            </div>
                          </div>

                          {/* Verification Result Alert */}
                          {vResult && (
                            <div
                              className={`p-2.5 rounded-lg text-xs font-mono flex items-center justify-between ${
                                vResult.is_valid
                                  ? "bg-emerald-950/70 border border-emerald-600/80 text-emerald-300"
                                  : "bg-red-950/70 border border-red-600/80 text-red-300"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                <span>{vResult.message}</span>
                              </div>
                              <span className="font-bold uppercase tracking-wider">
                                [{vResult.status}]
                              </span>
                            </div>
                          )}

                          {/* Actions: Verify Integrity & Download Decrypted */}
                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              disabled={verifyingId === ev.id}
                              onClick={() => handleVerifyIntegrity(ev.id)}
                              className="px-3 py-1.5 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-700 text-cyan-300 text-xs font-mono font-medium transition-all flex items-center gap-1.5"
                            >
                              {verifyingId === ev.id ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Fingerprint className="w-3.5 h-3.5" />
                              )}
                              <span>Verify Hash Integrity</span>
                            </button>

                            <button
                              onClick={() => api.downloadEvidence(ev.id, ev.original_name)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-medium transition-all flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download Decrypted</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-6 text-slate-500 font-mono text-xs">
                      No electronic exhibits uploaded for this case yet.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right 1 Col: AI Forensics Agent & FIR Drafter */}
            <div className="space-y-8">
              {/* AI FORENSICS AGENT CARD */}
              <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card cyber-glow">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-mono font-semibold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-cyan-400" />
                    <span>AI Forensics Agent</span>
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                    CTI-INTEGRATED
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-4">
                  Runs Shannon entropy tests, identifies packed or encrypted ransomware binaries, and correlates extracted IOCs against threat intelligence feeds.
                </p>

                <button
                  disabled={forensicLoading}
                  onClick={() => handleRunForensics(selectedCase.id)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs font-mono transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                >
                  {forensicLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Computing Entropy & CTI Correlators...</span>
                    </>
                  ) : (
                    <>
                      <Cpu className="w-4 h-4" />
                      <span>Run Deep Forensics Analysis</span>
                    </>
                  )}
                </button>

                {/* Forensics Output */}
                {forensicReport && (
                  <div className="mt-4 space-y-3 font-mono text-xs">
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-slate-400 block mb-1 font-semibold">Exhibits Analyzed:</span>
                      {forensicReport.exhibits?.map((ex, i) => (
                        <div key={i} className="mb-2 pb-2 border-b border-slate-800/80 last:border-0 last:pb-0">
                          <div className="text-cyan-300 font-bold">{ex.evidence_name}</div>
                          <div className="text-slate-400 text-[11px]">
                            Entropy: <span className="text-amber-300">{ex.entropy} / 8.0</span> ({ex.entropy_assessment})
                          </div>
                        </div>
                      ))}
                    </div>

                    {forensicReport.exhibits?.[0]?.threat_intel_correlations?.length > 0 && (
                      <div className="p-3 bg-red-950/40 rounded-xl border border-red-900/60 text-red-200">
                        <span className="font-semibold block mb-1">CTI Threat Matches:</span>
                        {forensicReport.exhibits[0].threat_intel_correlations.map((tm, idx) => (
                          <div key={idx} className="text-[11px] mb-1">
                            • <span className="font-bold">{tm.value}</span>: {tm.reputation} ({tm.threat_category})
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* AI LEGAL ASSISTANT & FIR DRAFTER */}
              <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card cyber-glow">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-mono font-semibold text-purple-300 uppercase tracking-wider flex items-center gap-2">
                    <FileText className="w-4 h-4 text-purple-400" />
                    <span>AI FIR & Legal Drafter</span>
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-400 border border-purple-800">
                    IT ACT + BNS
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-4">
                  Maps statutory offenses (IT Act Sec 66C/66D/43, BNS 318(4) Fraud) and drafts formal First Information Report with Section 91 freeze mandates.
                </p>

                <button
                  disabled={firLoading}
                  onClick={() => handleGenerateFIR(selectedCase.id)}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs font-mono transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(168,85,247,0.25)]"
                >
                  {firLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Formulating Legal Sections & FIR...</span>
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4" />
                      <span>{selectedCase.fir_draft ? "Review Official FIR Draft" : "Generate Electronic FIR Draft"}</span>
                    </>
                  )}
                </button>

                {selectedCase.fir_draft && (
                  <div className="mt-3 p-3 bg-purple-950/30 rounded-xl border border-purple-900/50 text-xs font-mono">
                    <span className="text-purple-300 font-bold block">
                      Registered: #{selectedCase.fir_draft.fir_number}
                    </span>
                    <span className="text-slate-400 text-[11px] block mt-1">
                      {selectedCase.fir_draft.acts_and_sections}
                    </span>
                  </div>
                )}
              </div>

              {/* TIMELINE & AUDIT TRAIL */}
              <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 cyber-card">
                <h3 className="text-sm font-mono font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <span>Immutable Audit Timeline</span>
                </h3>

                <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                  {selectedCase.timeline_logs?.map((tl, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs">
                      <div className="w-2 h-2 rounded-full bg-cyan-400 mt-1 flex-shrink-0 shadow-[0_0_6px_#06b6d4]"></div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="font-semibold text-slate-200">{tl.action}</span>
                          <span className="text-slate-500">
                            {new Date(tl.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="text-slate-400 text-[11px] mt-0.5">{tl.notes}</p>
                        <span className="text-[10px] text-cyan-500 font-mono">By: {tl.actor_name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FIR MODAL VIEWER & EXPORT */}
      {firModalOpen && (firDraft || selectedCase?.fir_draft) && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl border border-purple-500/50 max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto cyber-card cyber-glow">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-400" />
                <h2 className="text-lg font-bold text-white font-mono">
                  FIRST INFORMATION REPORT (E-FIR)
                </h2>
              </div>
              <button
                onClick={() => setFirModalOpen(false)}
                className="text-slate-400 hover:text-white font-mono text-sm"
              >
                ✕ Close
              </button>
            </div>

            {/* FIR Document Content */}
            {(() => {
              const f = firDraft || selectedCase.fir_draft;
              return (
                <div className="mt-5 space-y-4 font-mono text-xs text-slate-200 bg-slate-950 p-6 rounded-xl border border-slate-800">
                  <div className="text-center pb-3 border-b border-slate-800">
                    <p className="text-sm font-bold text-white tracking-widest uppercase">
                      GOVERNMENT CYBER CRIME INVESTIGATION WING
                    </p>
                    <p className="text-[11px] text-slate-400">{f.police_station}</p>
                    <p className="text-cyan-400 font-bold mt-1">FIR REF: #{f.fir_number}</p>
                  </div>

                  <div>
                    <span className="text-purple-400 font-bold block mb-0.5">ACTS AND LEGAL SECTIONS:</span>
                    <p className="text-slate-300 leading-relaxed bg-slate-900/90 p-2.5 rounded border border-slate-800">
                      {f.acts_and_sections}
                    </p>
                  </div>

                  <div>
                    <span className="text-purple-400 font-bold block mb-0.5">COMPLAINANT'S STATEMENT OF FACTS:</span>
                    <p className="text-slate-300 leading-relaxed bg-slate-900/90 p-2.5 rounded border border-slate-800">
                      {f.complainant_statement}
                    </p>
                  </div>

                  <div>
                    <span className="text-purple-400 font-bold block mb-0.5">SUSPECT / ACCUSED TECHNICAL TRACE:</span>
                    <p className="text-slate-300 leading-relaxed bg-slate-900/90 p-2.5 rounded border border-slate-800">
                      {f.accused_details}
                    </p>
                  </div>

                  <div>
                    <span className="text-purple-400 font-bold block mb-0.5">STATUTORY INVESTIGATION ACTION PLAN (LEAP):</span>
                    <pre className="text-slate-300 whitespace-pre-wrap font-sans text-xs bg-slate-900/90 p-2.5 rounded border border-slate-800 leading-relaxed">
                      {f.investigation_plan}
                    </pre>
                  </div>

                  <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-[10px] text-slate-400">
                    <span>Generated via CyberShield.Ai Legal Agent</span>
                    <span>Form 65B Digital Signature Hash Applied</span>
                  </div>
                </div>
              );
            })()}

            {/* Actions */}
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                onClick={handleCopyFIR}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-medium transition-all flex items-center gap-1.5"
              >
                {copiedFir ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFir ? "Copied!" : "Copy Full Text"}</span>
              </button>

              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-mono font-semibold transition-all flex items-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
