import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  Brain,
  Send,
  Sparkles,
  Shield,
  AlertTriangle,
  FileSearch,
  Bot,
  Cpu,
  Zap,
  Copy,
  CheckCheck,
  ChevronDown,
  RefreshCw,
  MessageSquare,
  Network
} from "lucide-react";
import { api } from "../api";

const QUICK_PROMPTS = [
  { label: "Ransomware Playbook", prompt: "Provide a step-by-step incident response playbook for a ransomware attack on a government network. Include containment, eradication, and recovery phases.", icon: AlertTriangle, color: "text-red-400" },
  { label: "Phishing IOC Analysis", prompt: "Analyze indicators of compromise (IOCs) for a sophisticated spear-phishing campaign targeting financial institutions. Include email headers, domains, and behavioral patterns.", icon: FileSearch, color: "text-amber-400" },
  { label: "UPI Fraud Chain", prompt: "Explain the full chain of a UPI/banking fraud scam — from social engineering to money mule networks. How should investigators trace the money trail?", icon: Network, color: "text-cyan-400" },
  { label: "IT Act Sections", prompt: "List all relevant sections of India's IT Act 2000 (and amendments) and BNS 2023 that apply to cybercrime: hacking, identity theft, online fraud, and data breaches.", icon: Shield, color: "text-emerald-400" },
  { label: "Dark Web OSINT", prompt: "What OSINT techniques and legal tools can cybercrime investigators use to track threats originating from the dark web without compromising operational security?", icon: Brain, color: "text-purple-400" },
  { label: "Evidence Chain of Custody", prompt: "Define the digital chain of custody for evidence collected in a cybercrime investigation. What metadata must be preserved and how should hashes be documented for court admissibility?", icon: Cpu, color: "text-blue-400" },
];

function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 px-4 py-3 bg-slate-950/60 rounded-2xl rounded-bl-none border border-slate-800 w-fit">
      <div className="flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-cyan-400"
            style={{ animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }}
          />
        ))}
      </div>
      <span className="text-xs text-slate-400 font-mono">AI analyzing...</span>
    </div>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button onClick={handleCopy} className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-500 hover:text-cyan-400 transition-all">
      {copied ? <CheckCheck className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

export default function AIIntelligenceHub({ currentUser }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `# CyberShield AI Intelligence Hub\n\nI'm your dedicated **Cyber Forensics & Law Enforcement AI**, powered by advanced language models and trained on cybercrime investigation protocols, Indian IT Act provisions, digital evidence standards, and global threat intelligence.\n\n**What I can help with:**\n- 🔍 Incident response & containment playbooks\n- ⚖️ Legal section mapping (IT Act, BNS 2023, POCSO)\n- 🧬 Malware behavior analysis & IOC extraction\n- 💰 Financial fraud trace methodology (UPI, crypto, hawala)\n- 🌐 OSINT techniques & dark web threat intelligence\n- 📋 FIR drafting assistance & evidentiary standards\n\nSelect a quick prompt below or type your investigation query.`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `session_${Date.now()}`);
  const [showQuickPrompts, setShowQuickPrompts] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const msgText = text || input.trim();
    if (!msgText || loading) return;

    setInput("");
    setShowQuickPrompts(false);
    setMessages((prev) => [...prev, { role: "user", content: msgText, timestamp: new Date() }]);
    setLoading(true);

    try {
      // First try Gemini endpoint
      const res = await api.askGemini(
        msgText,
        `You are CyberShield AI, an expert cybercrime forensics assistant for Indian law enforcement. 
        You provide precise, actionable intelligence on cybercrime investigation, digital forensics, 
        Indian IT Act/BNS legal sections, evidence handling, and threat intelligence. 
        Always be thorough, cite relevant laws, and provide step-by-step operational guidance.
        Format your response in clear markdown with headers and bullet points.`
      );
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: res.response || res.reply || "No response received.",
        model: res.model || "CyberShield AI",
        timestamp: new Date()
      }]);
    } catch (err) {
      // Fallback to citizen copilot
      try {
        const fallback = await api.citizenCopilotChat(msgText);
        setMessages((prev) => [...prev, {
          role: "assistant",
          content: fallback.reply,
          model: "CyberShield Triage AI",
          timestamp: new Date()
        }]);
      } catch {
        setMessages((prev) => [...prev, {
          role: "assistant",
          content: "⚠️ **Connection Error**: Unable to reach the AI engine. Please check your network or restart the backend server.\n\nFor urgent cyber incidents, contact the **National Cybercrime Helpline: 1930**.",
          timestamp: new Date()
        }]);
      }
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const clearConversation = () => {
    setMessages([{
      role: "assistant",
      content: "Conversation cleared. Ready for new investigation query. How can I assist you?",
      timestamp: new Date()
    }]);
    setShowQuickPrompts(true);
  };

  const formatContent = (content) => {
    // Simple markdown-like rendering
    return content
      .split('\n')
      .map((line, i) => {
        if (line.startsWith('# ')) return <h2 key={i} className="text-base font-bold text-white mt-2 mb-1">{line.slice(2)}</h2>;
        if (line.startsWith('## ')) return <h3 key={i} className="text-sm font-semibold text-cyan-300 mt-2 mb-1">{line.slice(3)}</h3>;
        if (line.startsWith('### ')) return <h4 key={i} className="text-xs font-semibold text-slate-200 mt-1.5 mb-0.5">{line.slice(4)}</h4>;
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return <div key={i} className="flex items-start gap-2 ml-2 my-0.5"><span className="text-cyan-400 mt-0.5 flex-shrink-0">•</span><span>{formatInline(line.slice(2))}</span></div>;
        }
        if (/^\d+\./.test(line)) {
          const [num, ...rest] = line.split('. ');
          return <div key={i} className="flex items-start gap-2 ml-2 my-0.5"><span className="text-cyan-400 font-mono text-xs mt-0.5 flex-shrink-0 w-4">{num}.</span><span>{formatInline(rest.join('. '))}</span></div>;
        }
        if (line === '') return <div key={i} className="h-1.5" />;
        return <p key={i} className="my-0.5">{formatInline(line)}</p>;
      });
  };

  const formatInline = (text) => {
    // Bold **text**
    const parts = text.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) =>
      i % 2 === 1
        ? <strong key={i} className="text-white font-semibold">{part}</strong>
        : part
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 h-[calc(100vh-10rem)] flex flex-col gap-4">
      {/* Hub Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-blue-700 flex items-center justify-center shadow-[0_0_15px_rgba(139,92,246,0.4)]">
              <Brain className="w-5 h-5 text-white" />
            </div>
            AI Intelligence Hub
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950/80 border border-purple-700 text-purple-300">
              GEMINI POWERED
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5 ml-10">
            Cyber Forensics · Law Intelligence · Threat Analysis · FIR Assistant
          </p>
        </div>
        <button
          onClick={clearConversation}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 text-xs font-mono transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          New Session
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1" style={{ scrollbarWidth: "thin" }}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-blue-700 flex items-center justify-center mr-2 mt-1 flex-shrink-0 shadow-[0_0_10px_rgba(139,92,246,0.3)]">
                <Brain className="w-4 h-4 text-white" />
              </div>
            )}
            <div className={`max-w-[85%] group ${msg.role === "user" ? "" : "flex-1"}`}>
              {msg.role === "assistant" ? (
                <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl rounded-tl-none p-4 text-xs sm:text-sm text-slate-200 leading-relaxed relative">
                  <div className="space-y-1.5">
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className="my-1">{children}</p>,
                        strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
                        em: ({ children }) => <em className="italic text-cyan-200">{children}</em>,
                        ul: ({ children }) => <ul className="list-disc list-inside space-y-1 my-1.5 ml-1 text-slate-200">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 my-1.5 ml-1 text-slate-200">{children}</ol>,
                        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                        h1: ({ children }) => <h2 className="text-base font-bold text-white mt-2 mb-1">{children}</h2>,
                        h2: ({ children }) => <h3 className="text-sm font-semibold text-cyan-300 mt-2 mb-1">{children}</h3>,
                        h3: ({ children }) => <h4 className="text-xs font-semibold text-slate-200 mt-1.5 mb-0.5">{children}</h4>,
                        code: ({ children }) => <code className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-mono text-xs">{children}</code>,
                        a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer" className="text-cyan-400 underline hover:text-cyan-300">{children}</a>,
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/80">
                    <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                      <Zap className="w-3 h-3 text-purple-400" />
                      {msg.model || "CyberShield AI"} •{" "}
                      {msg.timestamp?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <CopyButton text={msg.content} />
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-br from-blue-600/80 to-indigo-700/80 border border-blue-500/40 rounded-2xl rounded-tr-none px-4 py-3 text-sm text-white shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                  <p className="leading-relaxed">{msg.content}</p>
                  <p className="text-[10px] font-mono text-blue-200/60 mt-1.5 text-right">
                    {msg.timestamp?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-start gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-blue-700 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(139,92,246,0.3)]">
              <Brain className="w-4 h-4 text-white animate-pulse" />
            </div>
            <TypingIndicator />
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      {showQuickPrompts && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-3">
          <div className="flex items-center gap-1.5 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-xs font-mono text-slate-400">QUICK INVESTIGATION PROMPTS</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {QUICK_PROMPTS.map((qp, i) => {
              const Icon = qp.icon;
              return (
                <button
                  key={i}
                  onClick={() => sendMessage(qp.prompt)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-600 text-left text-xs text-slate-300 hover:text-white transition-all group"
                >
                  <Icon className={`w-3.5 h-3.5 ${qp.color} flex-shrink-0`} />
                  <span className="font-medium">{qp.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Input Bar */}
      <div className="flex gap-2 items-end bg-slate-900/80 border border-slate-700 rounded-2xl p-2 focus-within:border-purple-500/60 transition-all shadow-[0_0_20px_rgba(0,0,0,0.4)]">
        <div className="flex-1">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask about cybercrime investigation, forensics, legal sections, threat intelligence..."
            rows={1}
            style={{ resize: "none", maxHeight: "120px" }}
            className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none py-2 px-2 leading-relaxed"
            onInput={(e) => {
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
            }}
          />
        </div>
        <div className="flex items-center gap-2 pb-1 pr-1">
          <span className="text-[10px] font-mono text-slate-600 hidden sm:block">↵ Send</span>
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="p-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 text-white transition-all shadow-[0_0_15px_rgba(139,92,246,0.3)]"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Footer note */}
      <p className="text-center text-[10px] font-mono text-slate-600">
        AI responses are for investigative assistance only · Always verify with legal counsel · Emergency: 1930
      </p>

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}
