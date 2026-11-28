/**
 * CyberShield.Ai — Citizen Grievance Portal
 * ────────────────────────────────────────────────────────────────────────────
 * Primary Conversational Voice Intake Agent: "CyberShield.Ai"
 * • Default citizen landing view: "File New Grievance"
 * • Sleek interactive voice-assistant orb with IDLE / LISTENING / THINKING / SPEAKING states
 * • Automatic Voice Activity Detection (VAD): detects 2.5s pause after speech and
 *   automatically stops listening & processes response without manual toggle
 * • Natural bidirectional multilingual dialogue powered by Gemini 2.5 Flash
 * • Autonomous internal report synthesis, Reference Number generation & Officer/Admin dispatch
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  FilePlus2, FolderOpen, Shield, Lock, Upload, CheckCircle2,
  AlertTriangle, Eye, Languages, Sparkles, Volume2,
  Send, Mic, MicOff, Bot, Zap, RotateCcw
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { api } from "../api";

// ── Supported Languages ───────────────────────────────────────────────────────
const VOICE_LANGUAGES = [
  { code: "en-IN", label: "Auto / English (India)", hint: "English" },
  { code: "ta-IN", label: "தமிழ் (Tamil)",           hint: "Tamil" },
  { code: "hi-IN", label: "हिन्दी (Hindi)",          hint: "Hindi" },
  { code: "te-IN", label: "తెలుగు (Telugu)",         hint: "Telugu" },
  { code: "ml-IN", label: "മലയാളം (Malayalam)",      hint: "Malayalam" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)",         hint: "Kannada" },
  { code: "bn-IN", label: "বাংলা (Bengali)",          hint: "Bengali" },
  { code: "mr-IN", label: "मराठी (Marathi)",          hint: "Marathi" },
  { code: "gu-IN", label: "ગુજરાતી (Gujarati)",       hint: "Gujarati" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ (Punjabi)",         hint: "Punjabi" },
  { code: "ur-IN", label: "اردو (Urdu)",              hint: "Urdu" },
  { code: "en-US", label: "English (US/Global)",      hint: "English" },
];

const ORB_STATE = {
  IDLE: "idle",
  LISTENING: "listening",
  THINKING: "thinking",
  SPEAKING: "speaking",
};

const INITIAL_GREETING = "Hello, I am CyberShield.Ai. Please describe the incident you wish to report.";
const VAD_SILENCE_MS = 2500; // 2.5-second pause triggers auto-stop & processing

// ── TTS Helper ────────────────────────────────────────────────────────────────
function speakText(text, lang = "en-IN", onEnd = null) {
  if (!window.speechSynthesis) {
    if (onEnd) onEnd();
    return;
  }
  window.speechSynthesis.cancel();
  const clean = text.replace(/[*_#`]/g, "").trim();
  if (!clean) {
    if (onEnd) onEnd();
    return;
  }
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = lang;
  utter.rate = 0.98;
  utter.pitch = 1.0;
  utter.onend = () => { if (onEnd) onEnd(); };
  utter.onerror = () => { if (onEnd) onEnd(); };
  window.speechSynthesis.speak(utter);
}

// ── Interactive Voice Assistant Orb ───────────────────────────────────────────
function VoiceOrb({ state, onClick, disabled }) {
  const isListening = state === ORB_STATE.LISTENING;
  const isThinking  = state === ORB_STATE.THINKING;
  const isSpeaking  = state === ORB_STATE.SPEAKING;

  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: 164, height: 164 }}>
      {isListening && (
        <>
          <div className="absolute inset-0 rounded-full border-2 border-red-500/50 animate-ping" style={{ animationDuration: "1.2s" }} />
          <div className="absolute rounded-full border border-red-400/30 animate-ping" style={{ inset: "-12px", animationDuration: "1.8s" }} />
        </>
      )}
      {isSpeaking && (
        <>
          <div className="absolute inset-0 rounded-full border-2 border-cyan-400/50 animate-ping" style={{ animationDuration: "0.95s" }} />
          <div className="absolute rounded-full border border-purple-400/35 animate-ping" style={{ inset: "-10px", animationDuration: "1.4s" }} />
        </>
      )}
      {isThinking && (
        <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-400/60 animate-spin" style={{ animationDuration: "2.2s" }} />
      )}

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`
          relative w-32 h-32 rounded-full flex flex-col items-center justify-center gap-1.5
          font-semibold text-sm transition-all duration-300 cursor-pointer select-none
          shadow-2xl border-2 disabled:opacity-40
          ${isListening
            ? "bg-gradient-to-br from-red-600 via-rose-600 to-red-800 border-red-300 shadow-[0_0_45px_rgba(239,68,68,0.65)] scale-105"
            : isSpeaking
            ? "bg-gradient-to-br from-cyan-600 via-blue-600 to-indigo-700 border-cyan-300 shadow-[0_0_45px_rgba(6,182,212,0.65)]"
            : isThinking
            ? "bg-gradient-to-br from-amber-600 via-orange-600 to-amber-800 border-amber-300 shadow-[0_0_35px_rgba(245,158,11,0.55)]"
            : "bg-gradient-to-br from-cyan-600 via-blue-700 to-purple-700 border-cyan-400/70 shadow-[0_0_32px_rgba(6,182,212,0.4)] hover:shadow-[0_0_50px_rgba(6,182,212,0.65)] hover:scale-105"
          }
        `}
        title={
          isListening ? "Listening (auto-stops on 2.5s pause) — tap to stop now"
          : isThinking ? "CyberShield.Ai is processing..."
          : isSpeaking ? "CyberShield.Ai is speaking — tap to interrupt"
          : "Tap to speak with CyberShield.Ai"
        }
      >
        {isListening ? (
          <>
            <MicOff className="w-8 h-8 text-white drop-shadow animate-pulse" />
            <span className="text-[11px] text-red-100 font-mono uppercase tracking-wider">Listening</span>
          </>
        ) : isThinking ? (
          <>
            <Sparkles className="w-8 h-8 text-amber-100 animate-spin" style={{ animationDuration: "1.5s" }} />
            <span className="text-[11px] text-amber-100 font-mono uppercase tracking-wider">Thinking</span>
          </>
        ) : isSpeaking ? (
          <>
            <Volume2 className="w-8 h-8 text-cyan-100 animate-bounce" />
            <span className="text-[11px] text-cyan-100 font-mono uppercase tracking-wider">Speaking</span>
          </>
        ) : (
          <>
            <Mic className="w-8 h-8 text-white drop-shadow" />
            <span className="text-[11px] text-cyan-100 font-mono uppercase tracking-wider">Tap to Speak</span>
          </>
        )}
      </button>
    </div>
  );
}

// ── Chat Bubble ───────────────────────────────────────────────────────────────
function ChatBubble({ role, text, timestamp }) {
  const isAgent = role === "agent";
  return (
    <div className={`flex items-end gap-2.5 ${isAgent ? "" : "flex-row-reverse"}`}>
      <div
        className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
          isAgent
            ? "bg-cyan-700 border border-cyan-400/60 text-white"
            : "bg-purple-700 border border-purple-400/60 text-white"
        }`}
      >
        {isAgent ? <Bot className="w-4 h-4" /> : "U"}
      </div>
      <div
        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isAgent
            ? "bg-slate-800/90 border border-cyan-500/30 text-slate-100 rounded-bl-sm"
            : "bg-purple-700/30 border border-purple-500/30 text-purple-50 rounded-br-sm"
        }`}
      >
        <ReactMarkdown>{text}</ReactMarkdown>
        {timestamp && (
          <p className="text-[10px] text-slate-500 mt-1 font-mono">
            {new Date(timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function CitizenPortal({
  cases,
  loading,
  onCaseCreated,
  onSelectCase,
  currentUser,
  activeTab,
  setActiveTab,
}) {
  const [orbState, setOrbState]               = useState(ORB_STATE.IDLE);
  const [voiceLang, setVoiceLang]             = useState("en-IN");
  const [chatHistory, setChatHistory]         = useState([]);
  const [apiHistory, setApiHistory]           = useState([]);
  const [liveTranscript, setLiveTranscript]   = useState("");
  const [typedInput, setTypedInput]           = useState("");
  const [voiceError, setVoiceError]           = useState("");
  const [extractedData, setExtractedData]     = useState(null);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);
  const [submitting, setSubmitting]           = useState(false);
  const [submitSuccess, setSubmitSuccess]     = useState(null);
  const [evidenceFile, setEvidenceFile]       = useState(null);
  const [showEvidenceUploader, setShowEvidenceUploader] = useState(false);

  // Refs for VAD, SpeechRecognition, and AudioContext
  const recognitionRef      = useRef(null);
  const mediaStreamRef      = useRef(null);
  const audioContextRef     = useRef(null);
  const vadRafRef           = useRef(null);
  const silenceTimerRef     = useRef(null);
  const hasSpokenRef        = useRef(false);
  const isListeningRef      = useRef(false);
  const transcriptBufferRef = useRef("");
  const chatEndRef          = useRef(null);

  // Keep latest callbacks in refs so VAD timer never uses stale closures
  const stopListeningRef    = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, liveTranscript]);

  // ── Bootstrap neutral standard English greeting ───────────────────────────
  useEffect(() => {
    if (activeTab === "file-grievance" && chatHistory.length === 0) {
      const msg = { role: "agent", text: INITIAL_GREETING, timestamp: Date.now() };
      setChatHistory([msg]);
      setApiHistory([{ role: "assistant", content: INITIAL_GREETING }]);
      speakText(INITIAL_GREETING, voiceLang);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Cleanup mic/timers on unmount
  useEffect(() => {
    return () => {
      clearTimeout(silenceTimerRef.current);
      cancelAnimationFrame(vadRafRef.current);
      try { recognitionRef.current?.stop(); } catch {}
      try { mediaStreamRef.current?.getTracks().forEach((t) => t.stop()); } catch {}
      try { audioContextRef.current?.close(); } catch {}
      window.speechSynthesis?.cancel();
    };
  }, []);

  const addMessage = useCallback((role, text) => {
    const msg = { role, text, timestamp: Date.now() };
    setChatHistory((prev) => [...prev, msg]);
    setApiHistory((prev) => [
      ...prev,
      { role: role === "agent" ? "assistant" : "user", content: text },
    ]);
  }, []);

  // ── Autonomous Filing & Officer/Admin Dispatch ────────────────────────────
  const fileCase = useCallback(async (fieldsOverride = null) => {
    const dataToFile = fieldsOverride || extractedData;
    if (!dataToFile) return;

    setSubmitting(true);
    setAwaitingConfirm(false);
    setOrbState(ORB_STATE.THINKING);

    try {
      const payload = {
        title:           dataToFile.title           || "Voice-Logged Cybercrime Grievance",
        category:        dataToFile.category        || "other",
        financial_loss:  parseFloat(dataToFile.financial_loss) || 0,
        incident_date:   dataToFile.incident_date   || new Date().toISOString().split("T")[0],
        description:     dataToFile.description     || "Grievance reported via CyberShield.Ai conversational intake.",
        suspect_details: dataToFile.suspect_details || "",
        victim_name:     currentUser?.full_name     || "Complainant",
        victim_contact:  currentUser?.email         || "",
        filing_channel:  "voice_ai_conversation",
      };

      const newCase = await api.fileVoiceCase(payload);

      let evidenceHash = null;
      if (evidenceFile) {
        try {
          const ev = await api.uploadEvidence(newCase.id, evidenceFile);
          evidenceHash = ev?.sha256_hash;
        } catch {}
      }

      const officerName = newCase.assigned_officer?.full_name || "Duty Cyber Cell Officer";
      setSubmitSuccess({
        caseNumber:      newCase.case_number,
        caseId:          newCase.id,
        threatScore:     newCase.threat_score,
        severity:        newCase.severity,
        summary:         newCase.ai_triage_summary,
        assignedOfficer: officerName,
        evidenceHash,
      });

      const filedAt = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "medium" });
      const confirmMsg =
        `Your complaint has been registered and dispatched.\n\n` +
        `**Reference Number:** \`#${newCase.case_number}\`\n` +
        `**Filed On:** ${filedAt}\n` +
        `**Severity:** ${newCase.severity?.toUpperCase()} (Threat Score: ${newCase.threat_score}/100)\n` +
        `**Dispatched To:** ${officerName} & Command Administrators for immediate action.`;

      addMessage("agent", confirmMsg);
      setOrbState(ORB_STATE.SPEAKING);
      speakText(
        `Your complaint has been filed. Your Reference Number is ${newCase.case_number}. The complete case file has been dispatched to ${officerName} and Administrators for immediate action.`,
        voiceLang,
        () => setOrbState(ORB_STATE.IDLE)
      );

      if (onCaseCreated) onCaseCreated(newCase);
    } catch (err) {
      const msg = `Unable to register complaint right now: ${err.message}. Please try again.`;
      addMessage("agent", msg);
      setVoiceError(msg);
      setOrbState(ORB_STATE.IDLE);
    } finally {
      setSubmitting(false);
    }
  }, [extractedData, currentUser, evidenceFile, voiceLang, addMessage, onCaseCreated]);

  // ── Send utterance to Gemini conversational endpoint ──────────────────────
  const sendToAgent = useCallback(async (userText) => {
    const clean = (userText || "").trim();
    if (!clean) return;

    // If awaiting confirmation and citizen says Yes/Confirm/OK -> file & dispatch immediately
    if (awaitingConfirm && extractedData) {
      const isConfirm = /\b(yes|yeah|yep|confirm|confirmed|ok|okay|sure|file|submit|proceed|go ahead|do it|ஆம்|சரி|हां|जी)\b/i.test(clean);
      const isCancel  = /\b(no|wait|cancel|change|edit|stop|not yet|இல்லை|வேண்டாம்|नहीं)\b/i.test(clean);
      if (isConfirm) {
        addMessage("citizen", clean);
        await fileCase(extractedData);
        return;
      }
      if (isCancel) {
        addMessage("citizen", clean);
        const editReply = "No problem. Please tell me what details you would like to update or add.";
        addMessage("agent", editReply);
        setAwaitingConfirm(false);
        setExtractedData(null);
        setOrbState(ORB_STATE.SPEAKING);
        speakText(editReply, voiceLang, () => setOrbState(ORB_STATE.IDLE));
        return;
      }
    }

    addMessage("citizen", clean);
    setOrbState(ORB_STATE.THINKING);
    setVoiceError("");

    try {
      const langObj = VOICE_LANGUAGES.find((l) => l.code === voiceLang);
      const result  = await api.voiceChat(clean, apiHistory, langObj?.hint || "English");
      const reply   = result.reply || "Could you please share a few more details about what happened?";

      addMessage("agent", reply);

      if (result.extracted_fields && result.ready_to_file) {
        setExtractedData(result.extracted_fields);
        setAwaitingConfirm(true);
      }

      setOrbState(ORB_STATE.SPEAKING);
      speakText(reply, voiceLang, () => {
        setOrbState(ORB_STATE.IDLE);
      });
    } catch (err) {
      const errMsg = err.message || "Connection interrupted. Please try speaking again.";
      setVoiceError(errMsg);
      addMessage("agent", `⚠️ ${errMsg}`);
      setOrbState(ORB_STATE.IDLE);
    }
  }, [awaitingConfirm, extractedData, addMessage, fileCase, voiceLang, apiHistory]);

  // ── Reset VAD 2.5s silence timer ──────────────────────────────────────────
  const resetSilenceTimer = useCallback(() => {
    clearTimeout(silenceTimerRef.current);
    if (!isListeningRef.current) return;
    silenceTimerRef.current = setTimeout(() => {
      if (isListeningRef.current && hasSpokenRef.current) {
        stopListeningRef.current?.();
      }
    }, VAD_SILENCE_MS);
  }, []);

  // ── Stop Listening & Process ──────────────────────────────────────────────
  const stopListening = useCallback(() => {
    if (!isListeningRef.current) return;
    isListeningRef.current = false;
    clearTimeout(silenceTimerRef.current);
    cancelAnimationFrame(vadRafRef.current);

    try { recognitionRef.current?.stop(); } catch {}
    try { mediaStreamRef.current?.getTracks().forEach((t) => t.stop()); } catch {}
    try { audioContextRef.current?.close(); } catch {}
    mediaStreamRef.current = null;
    audioContextRef.current = null;

    const captured = transcriptBufferRef.current.trim();
    setLiveTranscript("");
    transcriptBufferRef.current = "";

    if (!captured) {
      setVoiceError("No speech detected. Tap the microphone and speak clearly, or type below.");
      setOrbState(ORB_STATE.IDLE);
      return;
    }

    sendToAgent(captured);
  }, [sendToAgent]);

  stopListeningRef.current = stopListening;

  // ── Start Listening with Voice Activity Detection (VAD) ───────────────────
  const startListening = async () => {
    window.speechSynthesis?.cancel();
    setVoiceError("");
    setLiveTranscript("");
    transcriptBufferRef.current = "";
    hasSpokenRef.current = false;

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setVoiceError("Speech recognition is not supported in this browser. Please type your message below.");
      return;
    }

    try {
      // Optional AudioContext energy monitor for accurate VAD silence detection
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 512;
          src.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const monitorEnergy = () => {
            if (!isListeningRef.current) return;
            analyser.getByteTimeDomainData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const v = (dataArray[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / dataArray.length);
            // Threshold for active human voice
            if (rms > 0.035) {
              hasSpokenRef.current = true;
              resetSilenceTimer();
            }
            vadRafRef.current = requestAnimationFrame(monitorEnergy);
          };
          vadRafRef.current = requestAnimationFrame(monitorEnergy);
        }
      }

      const rec = new SR();
      rec.lang = voiceLang;
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (ev) => {
        let finalStr = "";
        let interimStr = "";
        for (let i = 0; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) finalStr += r[0].transcript + " ";
          else interimStr += r[0].transcript;
        }
        const combined = (finalStr + interimStr).trim();
        if (combined) {
          hasSpokenRef.current = true;
          transcriptBufferRef.current = combined;
          setLiveTranscript(combined);
          resetSilenceTimer();
        }
      };

      rec.onerror = (ev) => {
        if (ev.error !== "no-speech" && ev.error !== "aborted") {
          setVoiceError(`Microphone notice: ${ev.error}`);
        }
      };

      rec.onend = () => {
        // If browser ended recognition unexpectedly while still listening & we already have text, process it
        if (isListeningRef.current && transcriptBufferRef.current.trim()) {
          stopListeningRef.current?.();
        }
      };

      recognitionRef.current = rec;
      isListeningRef.current = true;
      setOrbState(ORB_STATE.LISTENING);
      rec.start();
    } catch {
      isListeningRef.current = false;
      setOrbState(ORB_STATE.IDLE);
      setVoiceError("Microphone access denied or unavailable. You can type your message below.");
    }
  };

  // ── Orb Click Handler ─────────────────────────────────────────────────────
  const handleOrbClick = () => {
    if (orbState === ORB_STATE.LISTENING) {
      stopListening();
    } else if (orbState === ORB_STATE.SPEAKING) {
      window.speechSynthesis?.cancel();
      setOrbState(ORB_STATE.IDLE);
      startListening();
    } else if (orbState === ORB_STATE.IDLE) {
      startListening();
    }
  };

  // ── Typed Input Submit ────────────────────────────────────────────────────
  const handleTypedSend = (e) => {
    e?.preventDefault();
    if (!typedInput.trim() || orbState === ORB_STATE.THINKING || submitting) return;
    const text = typedInput.trim();
    setTypedInput("");
    sendToAgent(text);
  };

  // ── Reset Conversation ────────────────────────────────────────────────────
  const resetConversation = () => {
    window.speechSynthesis?.cancel();
    clearTimeout(silenceTimerRef.current);
    cancelAnimationFrame(vadRafRef.current);
    isListeningRef.current = false;
    try { recognitionRef.current?.stop(); } catch {}
    try { mediaStreamRef.current?.getTracks().forEach((t) => t.stop()); } catch {}
    try { audioContextRef.current?.close(); } catch {}

    setChatHistory([{ role: "agent", text: INITIAL_GREETING, timestamp: Date.now() }]);
    setApiHistory([{ role: "assistant", content: INITIAL_GREETING }]);
    setExtractedData(null);
    setAwaitingConfirm(false);
    setSubmitSuccess(null);
    setLiveTranscript("");
    setTypedInput("");
    setVoiceError("");
    setEvidenceFile(null);
    setShowEvidenceUploader(false);
    setOrbState(ORB_STATE.IDLE);
    speakText(INITIAL_GREETING, voiceLang);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* ── Tab Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-5 border-b border-slate-800 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>Citizen Cyber Grievance Portal</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-700/80 text-cyan-300">
              VOICE AI ACTIVE
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Speak naturally in your preferred language — CyberShield.Ai listens, clarifies, and files your case automatically.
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
            onClick={() => { setActiveTab("file-grievance"); setSubmitSuccess(null); }}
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

      {/* ══════════════════════════════════════════════════════════════════════
          VIEW: MY COMPLAINTS
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "my-cases" && (
        <div className="mt-8">
          {loading ? (
            <div className="text-center py-20 text-slate-400 font-mono">
              <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Synchronizing case archives with Cyber Command...
            </div>
          ) : cases.length === 0 ? (
            <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800/80">
              <Shield className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-slate-300">No Complaints Filed Yet</h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto mt-1 mb-6">
                You have not registered any cyber incidents. Speak with CyberShield.Ai to file a grievance immediately.
              </p>
              <button
                onClick={() => setActiveTab("file-grievance")}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-purple-600 text-white font-medium hover:opacity-90 transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)]"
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
                  className="bg-slate-900/80 hover:bg-slate-800/60 transition-all duration-200 rounded-xl p-5 border border-slate-800 hover:border-cyan-500/50 cursor-pointer group relative flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-mono text-xs font-semibold text-cyan-400 bg-cyan-950/60 border border-cyan-800/50 px-2.5 py-0.5 rounded">
                        #{c.case_number}
                      </span>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium uppercase font-mono ${
                        c.status === "resolved"               ? "bg-emerald-950/80 text-emerald-300 border border-emerald-700/60"
                        : c.status === "fir_registered"      ? "bg-purple-950/80 text-purple-300 border border-purple-700/60"
                        : c.status === "under_investigation" ? "bg-blue-950/80 text-blue-300 border border-blue-700/60"
                        : "bg-amber-950/80 text-amber-300 border border-amber-700/60"
                      }`}>
                        {c.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <h3 className="font-semibold text-white group-hover:text-cyan-300 transition-colors line-clamp-2 mb-2">
                      {c.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 mb-4">{c.description}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                    <span className="capitalize font-mono">{c.category.replace(/_/g, " ")}</span>
                    <span className="font-mono text-slate-300 font-semibold">
                      ₹{c.financial_loss?.toLocaleString() || "0"}
                    </span>
                  </div>
                  <div className="mt-2 w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full ${c.threat_score >= 80 ? "bg-red-500 shadow-[0_0_8px_#ef4444]" : c.threat_score >= 60 ? "bg-amber-500" : "bg-cyan-500"}`}
                      style={{ width: `${c.threat_score || 50}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          VIEW: FILE NEW GRIEVANCE — CyberShield.Ai Voice Intake
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "file-grievance" && (
        <div className="mt-6 max-w-4xl mx-auto">
          {submitSuccess ? (
            <div className="bg-slate-900/90 rounded-2xl p-8 border border-emerald-500/40 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Grievance Registered &amp; Dispatched</h2>
              <p className="text-sm text-slate-300 max-w-lg mx-auto mb-6">
                Your complaint has been sealed in the Cyber Crime Cell database and routed to officers for immediate action.
              </p>
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 max-w-lg mx-auto text-left space-y-3 mb-6 font-mono text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Reference Number:</span>
                  <span className="text-cyan-400 font-bold text-sm">#{submitSuccess.caseNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">AI Threat Urgency:</span>
                  <span className="uppercase text-amber-400 font-semibold">
                    {submitSuccess.severity} (Score: {submitSuccess.threatScore}/100)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Dispatched To:</span>
                  <span className="text-emerald-400 font-semibold">
                    {submitSuccess.assignedOfficer} &amp; Command Admins
                  </span>
                </div>
                {submitSuccess.evidenceHash && (
                  <div className="flex flex-col gap-1 pt-2 border-t border-slate-800">
                    <span className="text-slate-400">Evidence SHA-256:</span>
                    <span className="text-slate-300 text-[10px] break-all bg-slate-900 p-1.5 rounded border border-slate-800">
                      {submitSuccess.evidenceHash}
                    </span>
                    <span className="text-emerald-400 text-[10px] flex items-center gap-1 mt-0.5">
                      <Lock className="w-3 h-3" /> Sealed with AES-256-GCM
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-center gap-4 flex-wrap">
                <button
                  onClick={() => onSelectCase(submitSuccess.caseId)}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-sm transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" /> View Case Dossier
                </button>
                <button
                  onClick={() => { setSubmitSuccess(null); resetConversation(); }}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-sm transition-all"
                >
                  File Another Complaint
                </button>
                <button
                  onClick={() => { setSubmitSuccess(null); setActiveTab("my-cases"); }}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-sm transition-all"
                >
                  Back to My Grievances
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* ── Conversational Voice Card ────────────────────────────── */}
              <div className="bg-slate-900/85 rounded-2xl border border-cyan-500/30 shadow-[0_0_32px_rgba(6,182,212,0.12)] overflow-hidden">

                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-cyan-950/60 to-slate-950/90 border-b border-cyan-500/20">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="text-sm font-semibold text-white">CyberShield.Ai — Voice Intake Agent</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-900/70 border border-cyan-700 text-cyan-300">
                      VAD AUTO-DETECT
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 bg-slate-900/80 border border-slate-700 rounded-lg px-2 py-1">
                      <Languages className="w-3.5 h-3.5 text-cyan-400" />
                      <select
                        value={voiceLang}
                        onChange={(e) => setVoiceLang(e.target.value)}
                        disabled={orbState !== ORB_STATE.IDLE}
                        className="bg-transparent text-xs text-slate-200 focus:outline-none"
                      >
                        {VOICE_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code} className="bg-slate-900 text-white">
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={resetConversation}
                      title="Start new conversation"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Chat Transcript */}
                <div
                  className="h-72 overflow-y-auto px-4 py-4 space-y-3 scroll-smooth"
                  style={{ scrollbarWidth: "thin", scrollbarColor: "#4b5563 transparent" }}
                >
                  {chatHistory.map((msg, i) => (
                    <ChatBubble key={i} role={msg.role} text={msg.text} timestamp={msg.timestamp} />
                  ))}
                  {orbState === ORB_STATE.LISTENING && liveTranscript && (
                    <div className="flex items-end gap-2.5 flex-row-reverse">
                      <div className="w-7 h-7 rounded-full bg-purple-700 border border-purple-400/60 flex items-center justify-center text-xs font-bold text-white">U</div>
                      <div className="max-w-[82%] rounded-2xl rounded-br-sm px-4 py-2.5 text-sm bg-purple-800/20 border border-purple-500/25 text-purple-200/80 italic">
                        {liveTranscript}
                        <span className="animate-pulse">▋</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Interactive Voice Orb */}
                <div className="flex flex-col items-center gap-3 py-5 bg-gradient-to-b from-slate-900/0 to-slate-950/70 border-t border-slate-800/60">
                  <VoiceOrb
                    state={orbState}
                    onClick={handleOrbClick}
                    disabled={submitting}
                  />
                  <p className="text-xs font-mono text-slate-400 text-center max-w-sm px-4">
                    {orbState === ORB_STATE.IDLE      && "Tap the orb and speak — auto-processes after a 2.5s pause"}
                    {orbState === ORB_STATE.LISTENING && "🔴 Listening… pause for 2.5 seconds when finished"}
                    {orbState === ORB_STATE.THINKING  && "⏳ CyberShield.Ai is analysing your statement…"}
                    {orbState === ORB_STATE.SPEAKING  && "🔊 CyberShield.Ai is speaking (tap orb to interrupt)"}
                  </p>
                </div>

                {/* Optional Keyboard Input */}
                <div className="px-4 pb-4 space-y-2">
                  {voiceError && (
                    <div className="text-xs text-amber-300 bg-amber-950/50 border border-amber-800/50 rounded-lg px-3 py-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {voiceError}
                    </div>
                  )}
                  <form onSubmit={handleTypedSend} className="flex gap-2">
                    <input
                      type="text"
                      value={typedInput}
                      onChange={(e) => setTypedInput(e.target.value)}
                      placeholder={
                        awaitingConfirm
                          ? "Say or type 'Yes' to confirm & dispatch your case..."
                          : "Or type your message here in any language..."
                      }
                      className={`flex-1 bg-slate-950 border rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors ${
                        awaitingConfirm ? "border-emerald-600 focus:border-emerald-400" : "border-slate-700 focus:border-cyan-500"
                      }`}
                      disabled={submitting}
                    />
                    <button
                      type="submit"
                      disabled={!typedInput.trim() || submitting || orbState === ORB_STATE.THINKING}
                      className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-40 transition-all flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>

              {/* ── Autonomous Case Confirmation Banner ──────────────────── */}
              {awaitingConfirm && extractedData && (
                <div className="rounded-2xl border border-emerald-500/50 bg-gradient-to-r from-emerald-950/50 to-cyan-950/40 p-5 space-y-3 shadow-[0_0_20px_rgba(16,185,129,0.15)]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span className="text-sm font-bold text-emerald-300">
                      Incident Report Synthesized — Ready to File &amp; Dispatch
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                    {[
                      ["Category", extractedData.category?.replace(/_/g, " ")],
                      ["Financial Loss", extractedData.financial_loss ? `₹${extractedData.financial_loss}` : "Not specified"],
                      ["Incident Date", extractedData.incident_date || "Today"],
                      ["Suspect / IOCs", extractedData.suspect_details || "—"],
                    ].map(([k, v]) => (
                      <div key={k} className="bg-slate-900/70 rounded-xl px-3 py-2 border border-slate-800">
                        <p className="text-slate-500 text-[10px] uppercase mb-0.5">{k}</p>
                        <p className="text-slate-200 capitalize">{v || "—"}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400">
                    Summary: <span className="text-slate-200">{extractedData.title}</span>
                  </p>

                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setShowEvidenceUploader((s) => !s)}
                      className="text-xs flex items-center gap-1.5 text-cyan-400 hover:text-cyan-200 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {evidenceFile ? `📎 ${evidenceFile.name}` : "Attach evidence exhibit (optional)"}
                    </button>
                    {showEvidenceUploader && (
                      <label className="cursor-pointer">
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            setEvidenceFile(e.target.files?.[0] || null);
                            setShowEvidenceUploader(false);
                          }}
                        />
                        <span className="text-[11px] bg-slate-800 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors">
                          Browse file...
                        </span>
                      </label>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => fileCase(extractedData)}
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold text-sm transition-all shadow-[0_0_20px_rgba(16,185,129,0.4)] disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Encrypting &amp; Dispatching...</>
                    ) : (
                      <><Zap className="w-4 h-4" /> Confirm &amp; Dispatch to Cyber Crime Officers</>
                    )}
                  </button>
                </div>
              )}

              {/* ── Security Footer ──────────────────────────────────────── */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-cyan-950/40 to-blue-950/40 border border-cyan-800/50 flex items-start gap-3">
                <Lock className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <p className="font-semibold text-cyan-300 mb-0.5">End-to-End Encrypted Grievance Pipeline</p>
                  <p className="text-slate-400">
                    All narratives, exhibits, and suspect indicators are encrypted at rest with AES-256 and verified with SHA-256 before Officer and Administrator dispatch.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
