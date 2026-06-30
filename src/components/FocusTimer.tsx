import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Award, Flame, Brain, CheckCircle2 } from "lucide-react";
import { Task } from "../types";

interface FocusTimerProps {
  activeTask: Task | null;
  onCompleteTask: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
}

export default function FocusTimer({ activeTask, onCompleteTask, onToggleSubtask }: FocusTimerProps) {
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes
  const [isRunning, setIsRunning] = useState(false);
  const [sessionType, setSessionType] = useState<"work" | "break">("work");
  const [completedSessions, setCompletedSessions] = useState(0);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load timer state from localStorage or defaults
  useEffect(() => {
    const savedSessions = localStorage.getItem("productivity_focus_sessions");
    if (savedSessions) {
      setCompletedSessions(parseInt(savedSessions, 10));
    }
  }, []);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleSessionEnd();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, sessionType]);

  const handleSessionEnd = () => {
    setIsRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);

    if (sessionType === "work") {
      const nextCount = completedSessions + 1;
      setCompletedSessions(nextCount);
      localStorage.setItem("productivity_focus_sessions", nextCount.toString());
      alert("🎉 Focus session completed! Time for a short break.");
      // Auto-switch to break
      setSessionType("break");
      setTimeLeft(5 * 60); // 5 min break
    } else {
      alert("💪 Break is over! Let's get back to focus.");
      setSessionType("work");
      setTimeLeft(25 * 60);
    }
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setTimeLeft(sessionType === "work" ? 25 * 60 : 5 * 60);
  };

  const setTimerPreset = (type: "work" | "break", minutes: number) => {
    setIsRunning(false);
    setSessionType(type);
    setTimeLeft(minutes * 60);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const progressPercentage = ((sessionType === "work" ? 25 * 60 : 5 * 60) - timeLeft) / (sessionType === "work" ? 25 * 60 : 5 * 60) * 100;

  return (
    <div className="glass-panel rounded-3xl hover-card p-6 shadow-2xl flex flex-col items-center">
      <div className="w-full flex justify-between items-center mb-6">
        <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
          <Brain className="w-5 h-5 text-indigo-400" />
          Focus Engine
        </h2>
        <div className="flex gap-1.5 bg-white/5 p-1 rounded-2xl border border-white/10">
          <button
            onClick={() => setTimerPreset("work", 25)}
            className={`px-3 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              sessionType === "work"
                ? "bg-white/10 text-white shadow border border-white/5"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Focus
          </button>
          <button
            onClick={() => setTimerPreset("break", 5)}
            className={`px-3 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              sessionType === "break"
                ? "bg-white/10 text-white shadow border border-white/5"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Break
          </button>
        </div>
      </div>

      {/* Main Timer Display */}
      <div className="relative w-44 h-44 flex items-center justify-center mb-6">
        {/* Progress Circle Background */}
        <svg className="absolute inset-0 w-full h-full transform -rotate-90">
          <circle
            cx="88"
            cy="88"
            r="80"
            className="stroke-white/5"
            strokeWidth="8"
            fill="transparent"
          />
          <circle
            cx="88"
            cy="88"
            r="80"
            className={`transition-all duration-1000 ${
              sessionType === "work" ? "stroke-indigo-400" : "stroke-cyan-400"
            }`}
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={2 * Math.PI * 80}
            strokeDashoffset={2 * Math.PI * 80 * (1 - progressPercentage / 100)}
            strokeLinecap="round"
          />
        </svg>

        {/* Text Timer */}
        <div className="text-center z-10">
          <div className="font-mono text-4xl font-bold tracking-tight text-white">
            {formatTime(timeLeft)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-bold">
            {sessionType === "work" ? "Get to work" : "Short Break"}
          </div>
        </div>
      </div>

      {/* Timer Controls */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={toggleTimer}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl font-bold transition-all shadow-lg cursor-pointer ${
            isRunning
              ? "bg-amber-600 hover:bg-amber-500 text-white shadow-amber-600/20"
              : sessionType === "work"
              ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30"
              : "bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/30"
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" /> Pause
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" /> Start
            </>
          )}
        </button>
        <button
          onClick={resetTimer}
          className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-all cursor-pointer"
          title="Reset Timer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Daily Stats */}
      <div className="w-full grid grid-cols-2 border-t border-white/10 pt-4 mb-4 text-center gap-1">
        <div>
          <span className="text-[11px] text-slate-400 block mb-0.5">Focus Sessions</span>
          <div className="flex items-center justify-center gap-1.5 font-bold text-indigo-300 text-xs">
            <Flame className="w-4 h-4 text-orange-400 fill-orange-400" />
            {completedSessions} today
          </div>
        </div>
        <div className="border-l border-white/10">
          <span className="text-[11px] text-slate-400 block mb-0.5">Completed Work</span>
          <div className="flex items-center justify-center gap-1.5 font-bold text-cyan-300 text-xs">
            {completedSessions * 25} min
          </div>
        </div>
      </div>

      {/* Active Task focus summary */}
      <div className="w-full mt-2">
        {activeTask ? (
          <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
            <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-1">
              Currently Focusing On:
            </div>
            <h3 className="text-sm font-bold text-white mb-2 line-clamp-1">
              {activeTask.title}
            </h3>
            {activeTask.description && (
              <p className="text-xs text-slate-400 line-clamp-2 mb-3 leading-relaxed">
                {activeTask.description}
              </p>
            )}

            {/* Subtask microlist */}
            {activeTask.subtasks && activeTask.subtasks.length > 0 ? (
              <div className="space-y-2 max-h-32 overflow-y-auto mb-3">
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  Active Steps ({activeTask.subtasks.filter((s) => s.completed).length}/{activeTask.subtasks.length})
                </div>
                {activeTask.subtasks.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => onToggleSubtask(activeTask.id, st.id)}
                    className="w-full flex items-start gap-2 text-left hover:bg-white/5 p-1.5 rounded-xl transition-all group cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={st.completed}
                      readOnly
                      className="mt-0.5 rounded border-white/10 bg-white/5 text-indigo-600 focus:ring-0 cursor-pointer h-3.5 w-3.5"
                    />
                    <span
                      className={`text-xs select-none transition-all ${
                        st.completed
                          ? "line-through text-slate-500"
                          : "text-slate-300 group-hover:text-white font-medium"
                      }`}
                    >
                      {st.title}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic mb-3">No steps created yet. Ask Gemini below to break it down!</p>
            )}

            <button
              onClick={() => onCompleteTask(activeTask.id)}
              disabled={activeTask.completed}
              className={`w-full flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTask.completed
                  ? "bg-white/5 text-slate-500 cursor-not-allowed border border-white/5"
                  : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20"
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              {activeTask.completed ? "Task Completed!" : "Complete Focus Task"}
            </button>
          </div>
        ) : (
          <div className="text-center p-4 bg-white/[0.02] rounded-2xl border border-dashed border-white/10">
            <p className="text-xs text-slate-400 leading-relaxed">
              No active task is chosen. Select "Focus" on any task to align your countdown.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
