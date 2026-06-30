import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Sparkles, Brain, Loader2, Bot, HelpCircle } from "lucide-react";
import { Task, ChatMessage } from "../types";

interface CompanionCoachingProps {
  tasks: Task[];
  activeTask: Task | null;
  currentLocalTime: string;
}

const PRESET_CHIPS = [
  "How should I start?",
  "Beat procrastination",
  "Break down focus task",
  "Cognitive load review",
];

export default function CompanionCoaching({ tasks, activeTask, currentLocalTime }: CompanionCoachingProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Load and inject initial greeting
  useEffect(() => {
    const savedChat = localStorage.getItem("productivity_companion_chat");
    if (savedChat) {
      try {
        setMessages(JSON.parse(savedChat));
      } catch {
        // Fallback to default
        loadDefaultGreeting();
      }
    } else {
      loadDefaultGreeting();
    }
  }, []);

  const loadDefaultGreeting = () => {
    const greeting: ChatMessage = {
      id: "initial-msg",
      role: "model",
      text: "👋 Hi! I'm your Priorix AI coach. I track your workloads, assess deadline risk, and offer step-by-step coaching.\n\nHow is your current focus? If you're feeling overwhelmed or don't know where to start, click one of the quick options below or type your struggle!",
      createdAt: new Date().toISOString(),
    };
    setMessages([greeting]);
  };

  // Scroll to bottom whenever messages list grows
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    if (messages.length > 0) {
      localStorage.setItem("productivity_companion_chat", JSON.stringify(messages));
    }
  }, [messages]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isSending) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(2, 9),
      role: "user",
      text: textToSend,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsSending(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({ role: m.role, text: m.text })),
          currentTasks: tasks,
          focusTaskId: activeTask?.id || null,
          currentLocalTime: currentLocalTime,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to reach Gemini coaching service");
      }

      const data = await response.json();
      const modelMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: data.text || "I was unable to formulate a response. Let's try that again.",
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, modelMsg]);
    } catch (error: any) {
      console.error("Coaching chat error:", error);
      const errorMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: "⚠️ I had trouble connecting to my cognitive planning center. Please verify that your GEMINI_API_KEY is configured correctly under Settings > Secrets.",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm("Are you sure you want to reset your coaching chat history?")) {
      localStorage.removeItem("productivity_companion_chat");
      loadDefaultGreeting();
    }
  };

  return (
    <div className="p-6 flex flex-col h-[520px]">
      <div className="flex justify-between items-center mb-4 pb-3 border-b border-white/10">
        <h2 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wider">
          <Bot className="w-5 h-5 text-indigo-400" />
          Coaching Companion
        </h2>
        <button
          onClick={handleClearChat}
          className="text-[10px] font-extrabold text-slate-400 hover:text-rose-400 transition-colors uppercase tracking-widest cursor-pointer"
        >
          Reset Chat
        </button>
      </div>

      {/* Chat Scroller */}
      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 mb-3">
        {messages.map((m) => {
          const isModel = m.role === "model";
          return (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${isModel ? "justify-start" : "justify-end"}`}
            >
              {isModel && (
                <div className="w-6 h-6 rounded-full bg-indigo-500/15 border border-indigo-400/20 flex items-center justify-center shrink-0">
                  <Brain className="w-3.5 h-3.5 text-indigo-400" />
                </div>
              )}
              
              <div
                className={`text-xs px-3.5 py-2.5 rounded-2xl max-w-[85%] leading-relaxed ${
                  isModel
                    ? "bg-white/5 text-slate-200 rounded-tl-none border border-white/10"
                    : "bg-indigo-600 text-white rounded-tr-none shadow-lg shadow-indigo-600/10"
                }`}
              >
                {/* Parse spacing safely */}
                <p className="whitespace-pre-wrap">{m.text}</p>
              </div>
            </div>
          );
        })}
        {isSending && (
          <div className="flex items-start gap-2.5 justify-start">
            <div className="w-6 h-6 rounded-full bg-indigo-500/15 border border-indigo-400/20 flex items-center justify-center shrink-0">
              <Brain className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            </div>
            <div className="bg-white/5 text-slate-400 text-xs px-3.5 py-2.5 rounded-2xl rounded-tl-none border border-white/10 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              Thinking in focus context...
            </div>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Quick Action Chips */}
      {!isSending && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {PRESET_CHIPS.map((chip) => (
            <button
              key={chip}
              onClick={() => handleSendMessage(chip)}
              className="text-[10px] font-bold bg-white/5 border border-white/10 hover:border-indigo-500/30 text-slate-300 hover:text-indigo-300 transition-all px-2.5 py-1.5 rounded-xl cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Inputs Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={activeTask ? `Struggling with "${activeTask.title}"?` : "Ask for schedule, help planning..."}
          className="flex-1 bg-white/5 border border-white/10 focus:border-white/20 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-white/10 transition-all"
        />
        <button
          type="submit"
          disabled={!input.trim() || isSending}
          className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
