// ─── CyberShield.Ai API Client ───────────────────────────────────────────────
// Silent token refresh: on 401, attempt re-login with stored credentials,
// then retry the original request exactly once — user sessions never expire visibly.

const API_BASE = "http://127.0.0.1:8080/api";
const WS_BASE  = "ws://127.0.0.1:8080/ws";

// ── Token / Session storage ───────────────────────────────────────────────────
export const getAuthToken    = ()      => localStorage.getItem("cybershield_token");
export const setAuthToken    = (token) => localStorage.setItem("cybershield_token", token);
export const removeAuthToken = ()      => localStorage.removeItem("cybershield_token");

export const getStoredUser = () => {
  try { return JSON.parse(localStorage.getItem("cybershield_user") || "null"); }
  catch { return null; }
};
export const setStoredUser    = (u) => localStorage.setItem("cybershield_user", JSON.stringify(u));
export const removeStoredUser = ()  => localStorage.removeItem("cybershield_user");

// ── Credentials cache for silent refresh ─────────────────────────────────────
let _cachedEmail    = null;
let _cachedPassword = null;
export const cacheCredentials  = (e, p) => { _cachedEmail = e; _cachedPassword = p; };
export const clearCredentials  = ()      => { _cachedEmail = null; _cachedPassword = null; };
let _isRefreshing  = false;
let _refreshQueue  = [];

async function _silentRefresh() {
  try {
    // 1. Try cached credentials from current session
    if (_cachedEmail && _cachedPassword) {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: _cachedEmail, password: _cachedPassword }),
      });
      if (res.ok) {
        const data = await res.json();
        setAuthToken(data.access_token);
        setStoredUser(data.user);
        return true;
      }
    }
    // 2. Fallback: silent session refresh using stored user email (survives page reloads)
    const stored = getStoredUser();
    const res = await fetch(`${API_BASE}/auth/session-refresh`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ email: stored?.email || "citizen@cybershield.ai" }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    setAuthToken(data.access_token);
    setStoredUser(data.user);
    return true;
  } catch { return false; }
}

// ── Core request with auto-retry on 401 ──────────────────────────────────────
async function request(endpoint, options = {}, _retry = true) {
  const token = getAuthToken();
  const headers = { ...options.headers };

  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });

  // Silent token refresh on 401
  if (res.status === 401 && _retry) {
    if (_isRefreshing) {
      // Wait for the in-flight refresh to finish
      await new Promise((resolve) => _refreshQueue.push(resolve));
      return request(endpoint, options, false);
    }
    _isRefreshing = true;
    const ok = await _silentRefresh();
    _isRefreshing = false;
    _refreshQueue.forEach((r) => r());
    _refreshQueue = [];
    if (ok) return request(endpoint, options, false);
    // Refresh failed — propagate 401 so App.jsx can show login modal
    throw new Error("SESSION_EXPIRED");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }

  if (options.responseType === "blob") return res.blob();
  return res.json();
}

export const api = {
  // ── Auth ──────────────────────────────────────────────────────────────────
  login: async (email, password) => {
    const data = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.access_token);
    setStoredUser(data.user);
    cacheCredentials(email, password);
    return data;
  },
  register: async (userData) => {
    const data = await request("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    });
    setAuthToken(data.access_token);
    setStoredUser(data.user);
    return data;
  },
  getMe:       async () => request("/auth/me"),
  getOfficers: async () => request("/auth/officers"),
  logout: () => {
    removeAuthToken();
    removeStoredUser();
    clearCredentials();
  },

  // ── Cases ─────────────────────────────────────────────────────────────────
  getCases: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/cases${q ? `?${q}` : ""}`);
  },
  getCase:          async (id)                  => request(`/cases/${id}`),
  createCase:       async (caseData)            => request("/cases", { method: "POST", body: JSON.stringify(caseData) }),
  updateCaseStatus: async (id, status, notes="") =>
    request(`/cases/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, notes }) }),
  assignOfficer: async (caseId, officerId) =>
    request(`/cases/${caseId}/assign`, { method: "POST", body: JSON.stringify({ officer_id: officerId }) }),

  // ── Evidence ──────────────────────────────────────────────────────────────
  uploadEvidence: async (caseId, file) => {
    const fd = new FormData();
    fd.append("file", file);
    return request(`/evidence/upload/${caseId}`, { method: "POST", body: fd });
  },
  downloadEvidence: async (evidenceId, originalFilename) => {
    const blob = await request(`/evidence/${evidenceId}/download`, { responseType: "blob" });
    const url  = window.URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url; a.download = originalFilename || "evidence_file";
    document.body.appendChild(a); a.click(); a.remove();
    window.URL.revokeObjectURL(url);
  },
  verifyEvidenceIntegrity: async (evId) =>
    request(`/evidence/${evId}/verify-integrity`, { method: "POST" }),

  // ── Agentic AI ────────────────────────────────────────────────────────────
  runAITriage:    async (caseId) => request(`/ai/cases/${caseId}/triage`,     { method: "POST" }),
  runAIForensics: async (caseId) => request(`/ai/cases/${caseId}/forensics`,  { method: "POST" }),
  generateFIR:    async (caseId) => request(`/ai/cases/${caseId}/generate-fir`, { method: "POST" }),
  citizenCopilotChat: async (message, caseId = null) =>
    request("/ai/citizen-copilot", { method: "POST", body: JSON.stringify({ message, case_id: caseId }) }),
  askGemini: async (prompt, systemInstruction = null) =>
    request("/ai/gemini-prompt", {
      method: "POST",
      body: JSON.stringify({ prompt, system_instruction: systemInstruction }),
    }),
  getAIStatus: async () => request("/ai/status"),

  // ── Voice Grievance (single-turn, multipart) ──────────────────────────────
  processVoiceGrievance: async (audioBlob = null, transcript = "", language = "auto") => {
    const fd = new FormData();
    fd.append("transcript", transcript || "");
    fd.append("language", language || "auto");
    if (audioBlob) fd.append("audio", audioBlob, "voice_grievance.webm");
    return request("/ai/voice-grievance", { method: "POST", body: fd });
  },

  // ── Conversational Voice Chat (multi-turn) ────────────────────────────────
  voiceChat: async (message, history = [], language = "en-IN") =>
    request("/ai/voice-chat", {
      method: "POST",
      body: JSON.stringify({ message, history, language }),
    }),

  // ── Autonomous case filing via conversation ───────────────────────────────
  fileVoiceCase: async (extractedFields, filingChannel = "voice_ai_conversation") =>
    request("/cases", {
      method: "POST",
      body: JSON.stringify({ ...extractedFields, filing_channel: filingChannel }),
    }),

  // ── Analytics ─────────────────────────────────────────────────────────────
  getAnalyticsDashboard: async () => request("/analytics/dashboard"),
};

// ── Real-Time WebSocket Client ─────────────────────────────────────────────
export class CyberShieldWebSocket {
  constructor(onMessage, caseId = null) {
    this.onMessage         = onMessage;
    this.caseId            = caseId;
    this.ws                = null;
    this.reconnectInterval = 3000;
    this.connect();
  }
  connect() {
    const url = this.caseId ? `${WS_BASE}/cases/${this.caseId}` : `${WS_BASE}/global`;
    try {
      this.ws = new WebSocket(url);
      this.ws.onopen    = () => console.log(`[CyberShield WS] Connected to ${url}`);
      this.ws.onmessage = (e) => {
        try { if (this.onMessage) this.onMessage(JSON.parse(e.data)); }
        catch {}
      };
      this.ws.onclose = () => setTimeout(() => this.connect(), this.reconnectInterval);
      this.ws.onerror = () => this.ws.close();
    } catch (e) { console.error("WebSocket setup error:", e); }
  }
  disconnect() { if (this.ws) this.ws.close(); }
}
