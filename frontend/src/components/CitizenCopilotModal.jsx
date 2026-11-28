import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, Send, ShieldAlert, Sparkles, X, AlertCircle } from "lucide-react";
import { api } from "../api";

export default function CitizenCopilotModal({ isOpen, onClose }) {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hello! I am your CyberShield AI Investigation Copilot. If you are experiencing an ongoing cyberattack, financial fraud, or extortion, ask me anything or click one of the quick assistance prompts below."
    }
  ]);
  const [inputMsg, setInputMsg] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const quickPrompts = [
    "I was scammed via UPI / Bank transfer",
    "My computer files are encrypted with ransomware",
    "Someone is blackmailing me with photos",
    "How is my uploaded evidence protected?"
  ];

  const handleSendMessage = async (textToSend) => {
    const msg = textToSend || inputMsg;
    if (!msg.trim()) return;

    const userMessage = { sender: "user", text: msg };
    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInputMsg("");
    setLoading(true);

    try {
      const res = await api.citizenCopilotChat(msg);
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: res.reply,
          actions: res.recommended_actions
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "⚠️ Sorry, I could not connect to the triage engine. Please call the emergency cyber helpline at 1930 immediately."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-2xl border border-cyan-500/50 max-w-xl w-full h-[600px] flex flex-col cyber-card cyber-glow">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-700 overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/LOGO.jpeg"
                alt="CyberShield.Ai Copilot Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Cyber Victim AI Copilot</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800">
                  REAL-TIME ADVISOR
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">Emergency Triage & Digital Evidence Preservation</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                  m.sender === "user"
                    ? "bg-cyan-600 text-white rounded-br-none"
                    : "bg-slate-950 text-slate-200 border border-slate-800 rounded-bl-none font-sans"
                }`}
              >
                {m.sender === "user" ? (
                  <div className="whitespace-pre-wrap">{m.text}</div>
                ) : (
                  <div className="space-y-1.5 leading-relaxed">
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className="my-1">{children}</p>,
                        strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
                        em: ({ children }) => <em className="italic text-cyan-200">{children}</em>,
                        ul: ({ children }) => <ul className="list-disc list-inside space-y-1 my-1.5 text-slate-200">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 my-1.5 text-slate-200">{children}</ol>,
                        li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                        h1: ({ children }) => <h1 className="text-base font-bold text-white mt-2 mb-1">{children}</h1>,
                        h2: ({ children }) => <h2 className="text-sm font-bold text-cyan-300 mt-2 mb-1">{children}</h2>,
                        h3: ({ children }) => <h3 className="text-xs font-semibold text-cyan-200 mt-1.5 mb-0.5">{children}</h3>,
                        code: ({ children }) => <code className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-mono text-[11px]">{children}</code>,
                        a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer" className="text-cyan-400 underline hover:text-cyan-300">{children}</a>,
                      }}
                    >
                      {m.text}
                    </ReactMarkdown>
                  </div>
                )}

                {m.actions && m.actions.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800 text-xs font-mono text-cyan-400">
                    <span className="font-semibold block mb-1">Recommended Immediate Steps:</span>
                    <ul className="list-disc list-inside space-y-1 text-slate-300 text-[11px]">
                      {m.actions.map((act, idx) => (
                        <li key={idx}>{act}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono">
              <div className="w-3 h-3 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
              <span>Formulating emergency containment advice...</span>
            </div>
          )}
        </div>

        {/* Quick Prompts */}
        <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-950/60 flex items-center gap-2 overflow-x-auto">
          {quickPrompts.map((qp, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(qp)}
              className="text-[11px] text-slate-400 hover:text-cyan-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 hover:border-cyan-800 whitespace-nowrap transition-all"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-slate-800 bg-slate-950 rounded-b-2xl flex items-center gap-2">
          <input
            type="text"
            placeholder="Type your situation or question (e.g. money debited via UPI)..."
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={loading || !inputMsg.trim()}
            className="p-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-all shadow-[0_0_10px_rgba(6,182,212,0.3)]"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
