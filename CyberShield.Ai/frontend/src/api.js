const API_BASE = "http://127.0.0.1:8080/api";
const WS_BASE = "ws://127.0.0.1:8080/ws";

export const getAuthToken = () => localStorage.getItem("cybershield_token");
export const setAuthToken = (token) => localStorage.setItem("cybershield_token", token);
export const removeAuthToken = () => localStorage.removeItem("cybershield_token");

export const getStoredUser = () => {
  const u = localStorage.getItem("cybershield_user");
  try {
    return u ? JSON.parse(u) : null;
  } catch {
    return null;
  }
};
export const setStoredUser = (user) => localStorage.setItem("cybershield_user", JSON.stringify(user));
export const removeStoredUser = () => localStorage.removeItem("cybershield_user");

async function request(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // If body is FormData, do not set Content-Type header so browser sets boundary
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }

  // For file downloads (StreamingResponse)
  if (options.responseType === "blob") {
    return await res.blob();
  }

  return await res.json();
}

export const api = {
  // Auth
  login: async (email, password) => {
    const data = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.access_token);
    setStoredUser(data.user);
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
  getMe: async () => request("/auth/me"),
  getOfficers: async () => request("/auth/officers"),
  logout: () => {
    removeAuthToken();
    removeStoredUser();
  },

  // Cases
  getCases: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/cases${query ? `?${query}` : ""}`);
  },
  getCase: async (id) => request(`/cases/${id}`),
  createCase: async (caseData) =>
    request("/cases", {
      method: "POST",
      body: JSON.stringify(caseData),
    }),
  updateCaseStatus: async (id, status, notes = "") =>
    request(`/cases/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, notes }),
    }),
  assignOfficer: async (caseId, officerId) =>
    request(`/cases/${caseId}/assign`, {
      method: "POST",
      body: JSON.stringify({ officer_id: officerId }),
    }),

  // Evidence & Forensic Integrity
  uploadEvidence: async (caseId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request(`/evidence/upload/${caseId}`, {
      method: "POST",
      body: formData,
    });
  },
  downloadEvidence: async (evidenceId, originalFilename) => {
    const blob = await request(`/evidence/${evidenceId}/download`, {
      responseType: "blob",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = originalFilename || "evidence_file";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
  verifyEvidenceIntegrity: async (evidenceId) =>
    request(`/evidence/${evidenceId}/verify-integrity`, {
      method: "POST",
    }),

  // Agentic AI
  runAITriage: async (caseId) =>
    request(`/ai/cases/${caseId}/triage`, {
      method: "POST",
    }),
  runAIForensics: async (caseId) =>
    request(`/ai/cases/${caseId}/forensics`, {
      method: "POST",
    }),
  generateFIR: async (caseId) =>
    request(`/ai/cases/${caseId}/generate-fir`, {
      method: "POST",
    }),
  citizenCopilotChat: async (message, caseId = null) =>
    request("/ai/citizen-copilot", {
      method: "POST",
      body: JSON.stringify({ message, case_id: caseId }),
    }),
  askGemini: async (prompt, systemInstruction = null) =>
    request("/ai/gemini-prompt", {
      method: "POST",
      body: JSON.stringify({ prompt, system_instruction: systemInstruction }),
    }),
  getAIStatus: async () => request("/ai/status"),

  // Analytics
  getAnalyticsDashboard: async () => request("/analytics/dashboard"),
};

// Real-Time WebSocket Client
export class CyberShieldWebSocket {
  constructor(onMessage, caseId = null) {
    this.onMessage = onMessage;
    this.caseId = caseId;
    this.ws = null;
    this.reconnectInterval = 3000;
    this.connect();
  }

  connect() {
    const url = this.caseId
      ? `${WS_BASE}/cases/${this.caseId}`
      : `${WS_BASE}/global`;

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log(`[CyberShield WS] Connected to ${url}`);
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (this.onMessage) this.onMessage(data);
        } catch (e) {
          console.error("WS Parse error", e);
        }
      };

      this.ws.onclose = () => {
        console.log("[CyberShield WS] Connection closed. Retrying...");
        setTimeout(() => this.connect(), this.reconnectInterval);
      };

      this.ws.onerror = (err) => {
        console.warn("[CyberShield WS] Socket encountered error:", err);
        this.ws.close();
      };
    } catch (e) {
      console.error("WebSocket setup error:", e);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }
}
