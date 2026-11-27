import React, { useState } from "react";
import {
  FilePlus2,
  FolderOpen,
  Shield,
  Lock,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  DollarSign,
  Calendar,
  ExternalLink,
  Bot,
  Hash,
  Eye,
  Download,
  Check
} from "lucide-react";
import { api } from "../api";

export default function CitizenPortal({
  cases,
  loading,
  onCaseCreated,
  onSelectCase,
  currentUser,
  activeTab,
  setActiveTab
}) {
  // Form State
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("financial_fraud");
  const [financialLoss, setFinancialLoss] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [description, setDescription] = useState("");
  const [suspectDetails, setSuspectDetails] = useState("");
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setEvidenceFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !description) {
      setErrorMsg("Please provide both a Title and detailed Description.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const casePayload = {
        title,
        category,
        financial_loss: parseFloat(financialLoss) || 0.0,
        incident_date: incidentDate || new Date().toISOString().split("T")[0],
        description,
        suspect_details: suspectDetails,
        victim_name: currentUser?.full_name || "Complainant",
        victim_contact: currentUser?.phone || currentUser?.email || ""
      };

      const newCase = await api.createCase(casePayload);

      // Upload evidence if provided
      let uploadedEv = null;
      if (evidenceFile) {
        uploadedEv = await api.uploadEvidence(newCase.id, evidenceFile);
      }

      setSubmitSuccess({
        caseNumber: newCase.case_number,
        caseId: newCase.id,
        threatScore: newCase.threat_score,
        severity: newCase.severity,
        summary: newCase.ai_triage_summary,
        evidenceUploaded: !!uploadedEv,
        sha256: uploadedEv?.sha256_hash
      });

      // Reset form
      setTitle("");
      setFinancialLoss("");
      setIncidentDate("");
      setDescription("");
      setSuspectDetails("");
      setEvidenceFile(null);

      if (onCaseCreated) {
        onCaseCreated(newCase);
      }
    } catch (err) {
      setErrorMsg(err.message || "Failed to submit grievance. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Tab Navigation header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-800 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>Citizen Cyber Grievance Portal</span>
            <span className="text-xs font-mono font-normal px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-800/80 text-emerald-400">
              E-FILING ACTIVE
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Report cyber fraud, ransomware, phishing, or extortion. All evidence is AES-256 encrypted and forensically sealed.
          </p>
        </div>

        <div className="flex bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab("my-cases")}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
              activeTab === "my-cases"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.15)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            <span>My Complaints ({cases.length})</span>
          </button>
          <button
            onClick={() => {
              setActiveTab("file-grievance");
              setSubmitSuccess(null);
            }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
              activeTab === "file-grievance"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.15)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FilePlus2 className="w-4 h-4" />
            <span>File New Grievance</span>
          </button>
        </div>
      </div>

      {/* View 1: My Complaints List */}
      {activeTab === "my-cases" && (
        <div className="mt-8">
          {loading ? (
            <div className="text-center py-20 text-slate-400 font-mono">
              <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
              Synchronizing case archives with Cyber Command...
            </div>
          ) : cases.length === 0 ? (
            <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800/80 cyber-card">
              <Shield className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-slate-300">No Complaints Filed Yet</h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto mt-1 mb-6">
                You have not registered any cyber incidents. If you have been a victim of online fraud or attack, file a grievance immediately.
              </p>
              <button
                onClick={() => setActiveTab("file-grievance")}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-medium hover:from-cyan-500 hover:to-blue-500 transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)]"
              >
                File Your First Complaint
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {cases.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onSelectCase(c.id)}
                  className="bg-slate-900/80 hover:bg-slate-800/60 transition-all duration-200 rounded-xl p-5 border border-slate-800 hover:border-cyan-500/50 cursor-pointer cyber-card group relative flex flex-col justify-between"
                >
                  <div>
                    {/* Header: Case # & Status */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-xs font-semibold text-cyan-400 bg-cyan-950/60 border border-cyan-800/50 px-2.5 py-0.5 rounded">
                        #{c.case_number}
                      </span>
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
                    </div>

                    <h3 className="font-semibold text-white group-hover:text-cyan-300 transition-colors line-clamp-2 mb-2">
                      {c.title}
                    </h3>

                    <p className="text-xs text-slate-400 line-clamp-2 mb-4">
                      {c.description}
                    </p>
                  </div>

                  {/* Metadata Footer */}
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                    <span className="capitalize font-mono">
                      {c.category.replace("_", " ")}
                    </span>
                    <div className="flex items-center gap-1 font-mono text-slate-300 font-semibold">
                      <span>${c.financial_loss?.toLocaleString() || "0"}</span>
                    </div>
                  </div>

                  {/* Threat Score Bar */}
                  <div className="mt-2 w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full ${
                        c.threat_score >= 80
                          ? "bg-red-500 shadow-[0_0_8px_#ef4444]"
                          : c.threat_score >= 60
                          ? "bg-amber-500"
                          : "bg-cyan-500"
                      }`}
                      style={{ width: `${c.threat_score || 50}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* View 2: File New Grievance */}
      {activeTab === "file-grievance" && (
        <div className="mt-8 max-w-4xl mx-auto">
          {submitSuccess ? (
            <div className="bg-slate-900/90 rounded-2xl p-8 border border-emerald-500/40 cyber-card cyber-glow-emerald text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              </div>

              <h2 className="text-2xl font-bold text-white mb-2">
                Grievance Filed & Encrypted Successfully
              </h2>
              <p className="text-sm text-slate-300 max-w-lg mx-auto mb-6">
                Your incident has been cryptographically recorded into the National Cyber Crime Cell database.
              </p>

              {/* Reference Details Box */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 max-w-lg mx-auto text-left space-y-3 mb-6 font-mono text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Complaint Reference:</span>
                  <span className="text-cyan-400 font-bold text-sm">
                    #{submitSuccess.caseNumber}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">AI Threat Urgency:</span>
                  <span className="uppercase text-amber-400 font-semibold">
                    {submitSuccess.severity} (Score: {submitSuccess.threatScore}/100)
                  </span>
                </div>
                {submitSuccess.evidenceUploaded && (
                  <div className="flex flex-col gap-1 pt-2 border-t border-slate-800">
                    <span className="text-slate-400">Evidence SHA-256 Digest:</span>
                    <span className="text-slate-300 text-[10px] break-all bg-slate-900 p-1.5 rounded border border-slate-800">
                      {submitSuccess.sha256}
                    </span>
                    <span className="text-emerald-400 text-[10px] flex items-center gap-1 mt-0.5">
                      <Lock className="w-3 h-3" /> Sealed with AES-256-GCM authenticated cipher
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => onSelectCase(submitSuccess.caseId)}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-sm transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  <span>View Case Dossier</span>
                </button>
                <button
                  onClick={() => {
                    setSubmitSuccess(null);
                    setActiveTab("my-cases");
                  }}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-sm transition-all"
                >
                  Back to My Grievances
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 bg-slate-900/80 p-6 sm:p-8 rounded-2xl border border-slate-800 cyber-card">
              {errorMsg && (
                <div className="p-4 rounded-xl bg-red-950/60 border border-red-800/80 text-red-300 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0 text-red-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Security Banner */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-cyan-950/40 to-blue-950/40 border border-cyan-800/50 flex items-start gap-3">
                <Lock className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <p className="font-semibold text-cyan-300 mb-0.5">
                    End-to-End Encrypted Grievance Pipeline
                  </p>
                  <p className="text-slate-400">
                    All submitted descriptions, suspect footprints, and exhibits are encrypted at rest with military-grade AES-256 and verified against automated virus scanners before officer dispatch.
                  </p>
                </div>
              </div>

              {/* Title & Category */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 uppercase">
                    Incident Title <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Unauthorized Debit of ₹45,000 from NetBanking"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 uppercase">
                    Crime Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 transition-colors"
                  >
                    <option value="financial_fraud">Financial Fraud / UPI Scam</option>
                    <option value="ransomware_malware">Ransomware / Malware</option>
                    <option value="phishing_scam">Phishing & Impersonation</option>
                    <option value="identity_theft">Identity Theft / SIM Swap</option>
                    <option value="cyber_harassment">Cyber Harassment / Sextortion</option>
                    <option value="crypto_fraud">Crypto / Investment Ponzi</option>
                    <option value="corporate_breach">Corporate Data Leak</option>
                    <option value="other">Other Cyber Offence</option>
                  </select>
                </div>
              </div>

              {/* Loss & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 uppercase">
                    Estimated Monetary Loss ($ / ₹)
                  </label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={financialLoss}
                      onChange={(e) => setFinancialLoss(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 uppercase">
                    Incident Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="date"
                      value={incidentDate}
                      onChange={(e) => setIncidentDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* Incident Description */}
              <div>
                <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 uppercase">
                  Incident Narrative & Description <span className="text-red-400">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Detail step-by-step what occurred: what message or call you received, which bank account was impacted, what instructions were given..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                ></textarea>
              </div>

              {/* Suspect Footprints & Indicators */}
              <div>
                <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 uppercase">
                  Known Suspect Details & Technical Indicators (IOCs)
                </label>
                <textarea
                  rows={2}
                  placeholder="Suspect phone numbers, Telegram/WhatsApp handles, beneficiary UPI IDs, phishing URLs, Bitcoin/USDT wallet addresses..."
                  value={suspectDetails}
                  onChange={(e) => setSuspectDetails(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors font-mono"
                ></textarea>
              </div>

              {/* Secure Evidence Uploader Dropzone */}
              <div>
                <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 uppercase flex items-center justify-between">
                  <span>Attach Digital Evidence Exhibit (Optional)</span>
                  <span className="text-cyan-400 text-[10px]">Auto AES-256 + Virus Scan</span>
                </label>

                <div className="border-2 border-dashed border-slate-800 hover:border-cyan-500/60 rounded-2xl p-6 text-center transition-colors bg-slate-950/60">
                  <input
                    type="file"
                    id="evidence-input"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label htmlFor="evidence-input" className="cursor-pointer">
                    <div className="w-12 h-12 rounded-full bg-cyan-950/60 border border-cyan-800/80 flex items-center justify-center mx-auto mb-3">
                      <Upload className="w-6 h-6 text-cyan-400" />
                    </div>
                    {evidenceFile ? (
                      <div className="space-y-1">
                        <span className="text-sm font-semibold text-emerald-400 flex items-center justify-center gap-1.5">
                          <Check className="w-4 h-4" /> {evidenceFile.name}
                        </span>
                        <p className="text-xs text-slate-400 font-mono">
                          {(evidenceFile.size / 1024).toFixed(1)} KB • {evidenceFile.type || "binary"}
                        </p>
                        <p className="text-[11px] text-cyan-300 mt-2">
                          Click to select a different file
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm font-medium text-slate-200">
                          Click to browse or drop screenshots, PDFs, emails (.eml), or transaction proofs
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Max size: 50MB. Auto-scanned for trojans/scripts and sealed with SHA-256 digest.
                        </p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-8 py-3 rounded-xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-sm transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Encrypting & Registering Case...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Submit Secure Grievance</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
