import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import CitizenPortal from "./components/CitizenPortal";
import OfficerDesk from "./components/OfficerDesk";
import AdminDashboard from "./components/AdminDashboard";
import CitizenCopilotModal from "./components/CitizenCopilotModal";
import NotificationToast from "./components/NotificationToast";
import LoginModal from "./components/LoginModal";
import AIIntelligenceHub from "./components/AIIntelligenceHub";
import { api, getStoredUser, CyberShieldWebSocket } from "./api";

export default function App() {
  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const [activeTab, setActiveTab] = useState("file-grievance");
  const [cases, setCases] = useState([]);
  const [loadingCases, setLoadingCases] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const [officers, setOfficers] = useState([]);

  // Modals & Real-time notifications
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

  // Set default tab based on user role
  const setDefaultTabForRole = (user) => {
    if (!user) return;
    if (user.role === "citizen") {
      setActiveTab("file-grievance");
    } else if (user.role === "officer") {
      setActiveTab("officer-cases");
    } else if (user.role === "admin") {
      setActiveTab("admin-analytics");
    }
  };

  const addNotification = (type, message, meta = null) => {
    const id = Date.now() + Math.random();
    setNotifications((prev) => [{ id, type, message, meta }, ...prev].slice(0, 5));
    // Auto dismiss after 6 seconds
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 6000);
  };

  const dismissNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // Fetch Cases
  const fetchCases = async () => {
    if (!currentUser) return;
    setLoadingCases(true);
    try {
      const data = await api.getCases();
      setCases(data);
    } catch (err) {
      console.error("Failed to load cases", err);
    } finally {
      setLoadingCases(false);
    }
  };

  // Fetch Officers
  const fetchOfficers = async () => {
    if (currentUser?.role === "officer" || currentUser?.role === "admin") {
      try {
        const offList = await api.getOfficers();
        setOfficers(offList);
      } catch (err) {
        console.error("Failed to load officers", err);
      }
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchCases();
      fetchOfficers();
      setDefaultTabForRole(currentUser);
    }
  }, [currentUser?.id, currentUser?.role]);

  // Real-Time WebSocket Connection
  useEffect(() => {
    if (!currentUser) return;

    const ws = new CyberShieldWebSocket((event) => {
      setWsConnected(true);
      console.log("[CyberShield Event Received]", event);

      if (event.type === "NEW_CASE_FILED") {
        const isVoice = event.data.filing_channel === "voice_ai" || event.data.filing_channel === "voice_ai_conversation";
        const isCommandRole = currentUser?.role === "officer" || currentUser?.role === "admin";
        addNotification(
          isCommandRole
            ? (isVoice ? "🚨 VOICE GRIEVANCE DISPATCHED" : "🚨 NEW GRIEVANCE DISPATCHED")
            : "NEW GRIEVANCE FILED",
          `Case #${event.data.case_number} (${event.data.category.replace("_", " ")}) routed to ${event.data.assigned_officer || "Officer & Admin"}.`,
          `Urgency: ${event.data.severity.toUpperCase()} (Threat Score: ${event.data.threat_score}/100)`
        );
        fetchCases();
      } else if (event.type === "CASE_STATUS_UPDATED") {
        addNotification(
          "STATUS TRANSITION",
          `Case #${event.case_id} transitioned to [${event.data.new_status.toUpperCase()}].`,
          `Updated by: ${event.data.updated_by}`
        );
        fetchCases();
        if (selectedCase && selectedCase.id === event.case_id) {
          api.getCase(event.case_id).then((fresh) => setSelectedCase(fresh));
        }
      } else if (event.type === "EVIDENCE_UPLOADED") {
        addNotification(
          "EVIDENCE ENCRYPTED & SEALED",
          `Exhibit '${event.data.original_name}' secured with AES-256.`,
          `SHA-256: ${event.data.sha256_hash.slice(0, 20)}... | AV: ${event.data.scan_status.toUpperCase()}`
        );
        if (selectedCase && selectedCase.id === event.case_id) {
          api.getCase(event.case_id).then((fresh) => setSelectedCase(fresh));
        }
      } else if (event.type === "INTEGRITY_VERIFIED") {
        addNotification(
          "HASH INTEGRITY VERIFIED",
          `Exhibit verification: [${event.data.status}]. SHA-256 matches exact chain of custody.`,
          `Digest: ${event.data.sha256.slice(0, 24)}...`
        );
      } else if (event.type === "FIR_REGISTERED") {
        addNotification(
          "E-FIR REGISTERED",
          `Formal First Information Report #${event.data.fir_number} drafted.`,
          event.data.acts_and_sections
        );
        fetchCases();
        if (selectedCase && selectedCase.id === event.case_id) {
          api.getCase(event.case_id).then((fresh) => setSelectedCase(fresh));
        }
      }
    });

    return () => {
      ws.disconnect();
    };
  }, [currentUser?.id, selectedCase?.id]);

  const handleQuickLogin = async (email, password) => {
    try {
      const data = await api.login(email, password);
      setCurrentUser(data.user);
      setSelectedCase(null);
      setDefaultTabForRole(data.user);
      addNotification("AUTHENTICATED", `Signed in as ${data.user.full_name} (${data.user.role.toUpperCase()})`);
    } catch (err) {
      alert("Quick login failed: " + err.message);
    }
  };

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setSelectedCase(null);
  };

  const handleCaseCreated = (newCase) => {
    fetchCases();
  };

  const handleSelectCase = async (caseId) => {
    try {
      const caseDetail = await api.getCase(caseId);
      setSelectedCase(caseDetail);
      if (currentUser?.role === "officer" || currentUser?.role === "admin") {
        setActiveTab("officer-cases");
      }
    } catch (err) {
      alert("Failed to load case details: " + err.message);
    }
  };

  if (!currentUser) {
    return <LoginModal onLoginSuccess={(u) => setCurrentUser(u)} />;
  }

  return (
    <div className="min-h-screen cyber-grid-bg text-slate-100 flex flex-col selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Toast Notifications */}
      <NotificationToast notifications={notifications} onDismiss={dismissNotification} />

      {/* Navigation Header */}
      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onQuickLogin={handleQuickLogin}
        onLogout={handleLogout}
        wsConnected={wsConnected}
        onOpenCopilot={() => setCopilotOpen(true)}
      />

      {/* Main Body */}
      <main className="flex-1 pb-16">
        {currentUser?.role === "citizen" && (
          <CitizenPortal
            cases={cases}
            loading={loadingCases}
            onCaseCreated={handleCaseCreated}
            onSelectCase={handleSelectCase}
            currentUser={currentUser}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
          />
        )}

        {(currentUser?.role === "officer" || currentUser?.role === "admin") && (
          <>
            {activeTab === "officer-cases" && (
              <OfficerDesk
                cases={cases}
                selectedCase={selectedCase}
                setSelectedCase={setSelectedCase}
                loading={loadingCases}
                onStatusUpdate={(cId, newStatus) => fetchCases()}
                officers={officers}
                currentUser={currentUser}
              />
            )}

            {activeTab === "admin-analytics" && (
              <AdminDashboard onSelectCase={handleSelectCase} />
            )}

            {activeTab === "ai-hub" && (
              <AIIntelligenceHub currentUser={currentUser} />
            )}
          </>
        )}
      </main>

      {/* AI Citizen Copilot Chat Modal */}
      <CitizenCopilotModal
        isOpen={copilotOpen}
        onClose={() => setCopilotOpen(false)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 py-4 px-6 text-center text-xs font-mono text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>
          CyberShield.Ai &copy; 2026 • National Cyber Defense & Automated Forensic Analysis
        </div>
        <div className="flex items-center gap-4 text-[11px]">
          <span className="text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            AES-256 Vault Active
          </span>
          <span className="text-cyan-400">SHA-256 Tamper Sealed</span>
          <span className="text-purple-400">IT Act §66C/66D Compliant</span>
        </div>
      </footer>
    </div>
  );
}
