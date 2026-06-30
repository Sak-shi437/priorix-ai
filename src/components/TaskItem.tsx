import React, { useState } from "react";
import { 
  ChevronDown, ChevronUp, Trash2, Edit2, Play, CheckCircle2, 
  Sparkles, Plus, AlertTriangle, Calendar, Clock, Loader2, X 
} from "lucide-react";
import { Task, SubTask } from "../types";

interface TaskItemProps {
  key?: string;
  task: Task;
  onToggleComplete: (taskId: string) => void;
  onFocusTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onUpdateTask: (task: Task) => void;
  isActiveFocus: boolean;
}

export default function TaskItem({ 
  task, 
  onToggleComplete, 
  onFocusTask, 
  onEditTask, 
  onDeleteTask, 
  onUpdateTask,
  isActiveFocus 
}: TaskItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [isBreakingDown, setIsBreakingDown] = useState(false);

  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const totalSubtasks = task.subtasks.length;
  const progressPercent = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

  // Format date helper
  const formatDueDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  // Check if task is overdue
  const isOverdue = !task.completed && new Date(task.dueDate) < new Date();

  // Check if deadline is near (within 24 hours)
  const isNearDeadline = !task.completed && task.dueDate && (() => {
    const now = new Date();
    const dueDate = new Date(task.dueDate);
    const diffMs = dueDate.getTime() - now.getTime();
    const diffHrs = diffMs / (1000 * 60 * 60);
    return diffHrs <= 24;
  })();

  // Color classes for Priority badges
  const priorityColors = {
    low: "bg-white/5 text-slate-300 border-white/10",
    medium: "bg-amber-500/10 text-amber-300 border-amber-500/20",
    high: "bg-rose-500/15 text-rose-300 border-rose-500/25 shadow-[0_0_12px_rgba(244,63,94,0.3)]",
  };

  // AI Breakdown call
  const handleAIBreakdown = async () => {
    setIsBreakingDown(true);
    try {
      const response = await fetch("/api/ai/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: task.title, description: task.description }),
      });

      if (!response.ok) {
        throw new Error("Breakdown failed");
      }

      const rawSubtasks = await response.json();
      const generatedSubtasks: SubTask[] = rawSubtasks.map((st: any, idx: number) => ({
        id: `st-${Math.random().toString(36).substring(2, 9)}-${idx}`,
        title: st.title,
        completed: false,
        estimatedMinutes: st.estimatedMinutes,
      }));

      // Update task with newly generated subtasks
      const updatedTask: Task = {
        ...task,
        subtasks: [...task.subtasks, ...generatedSubtasks],
      };
      onUpdateTask(updatedTask);
    } catch (error) {
      console.error("AI breakdown error:", error);
      alert("⚠️ Unable to break down task. Please check your Gemini connection or try again.");
    } finally {
      setIsBreakingDown(false);
    }
  };

  // Toggle single subtask checkbox
  const toggleSubtask = (subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map((st) => {
      if (st.id === subtaskId) {
        return { ...st, completed: !st.completed };
      }
      return st;
    });

    const updatedTask: Task = {
      ...task,
      subtasks: updatedSubtasks,
    };
    onUpdateTask(updatedTask);
  };

  // Add custom manual subtask
  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;

    const newSt: SubTask = {
      id: `st-${Math.random().toString(36).substring(2, 9)}`,
      title: newSubtaskTitle.trim(),
      completed: false,
    };

    const updatedTask: Task = {
      ...task,
      subtasks: [...task.subtasks, newSt],
    };

    onUpdateTask(updatedTask);
    setNewSubtaskTitle("");
  };

  // Delete subtask
  const handleDeleteSubtask = (subtaskId: string) => {
    const updatedTask: Task = {
      ...task,
      subtasks: task.subtasks.filter((st) => st.id !== subtaskId),
    };
    onUpdateTask(updatedTask);
  };

  return (
    <div 
      className={`glass-panel rounded-3xl hover-card transition-all duration-300 overflow-hidden ${
        isActiveFocus 
          ? "border-indigo-400/50 bg-white/10 shadow-2xl shadow-indigo-500/10 ring-1 ring-indigo-400/20" 
          : "shadow-xl"
      } ${task.completed ? "opacity-65" : ""}`}
    >
      {/* Task Item Summary Row */}
      <div className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {/* Complete Checkbox */}
          <button
            onClick={() => onToggleComplete(task.id)}
            className={`mt-1 h-5.5 w-5.5 rounded-full flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
              task.completed 
                ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" 
                : "border-white/15 hover:border-white/30 hover:bg-white/5"
            }`}
          >
            {task.completed && <CheckCircle2 className="w-4 h-4 fill-emerald-500/20" />}
          </button>

          {/* Title & Badge Details */}
          <div className="min-w-0 flex-1 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
            <h3 className={`text-sm font-bold text-white leading-tight mb-2 break-words select-none pr-2 ${task.completed ? "line-through text-slate-500" : ""}`}>
              {task.title}
            </h3>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-400 font-medium">
              {task.category && (
                <span className="text-[10px] px-2 py-0.5 rounded-lg font-bold bg-white/5 border border-white/10 text-slate-300">
                  {task.category}
                </span>
              )}
              <span className={`text-[10px] px-2 py-0.5 rounded-lg border font-bold uppercase tracking-wider ${priorityColors[task.priority]}`}>
                {task.priority}
              </span>
              {isActiveFocus && (
                <span className="text-[10px] px-2 py-0.5 rounded-lg bg-indigo-500 text-white font-bold flex items-center gap-1 whitespace-nowrap">
                  <Play className="w-2.5 h-2.5 fill-white" /> Focus Active
                </span>
              )}
              <span className={`flex items-center gap-1.5 whitespace-nowrap ${isOverdue ? "text-rose-400 font-semibold" : ""}`}>
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                {isOverdue ? "Overdue: " : "Due: "}{formatDueDate(task.dueDate)}
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                {task.estimatedMinutes}m
              </span>
              {totalSubtasks > 0 && (
                <span className="text-slate-500 whitespace-nowrap">
                  ({completedSubtasks}/{totalSubtasks} steps)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Quick action buttons / Chevron */}
        <div className="flex items-center justify-end gap-2 shrink-0 w-full sm:w-auto pt-3 sm:pt-0 border-t border-white/5 sm:border-t-0">
          {!task.completed && (
            <button
              onClick={() => onFocusTask(task)}
              disabled={isActiveFocus}
              className={`flex items-center gap-1 px-3.5 py-2 text-xs font-bold rounded-2xl transition-all cursor-pointer ${
                isActiveFocus 
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 cursor-default" 
                  : "bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 shadow-sm"
              }`}
              title="Focus in Pomodoro Timer"
            >
              <Play className="w-3 h-3 fill-current" />
              Focus
            </button>
          )}

          <button
            onClick={() => onEditTask(task)}
            className="p-2 hover:bg-white/5 rounded-2xl text-slate-400 hover:text-white transition-all border border-transparent hover:border-white/10 cursor-pointer"
            title="Edit Task"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onDeleteTask(task.id)}
            className="p-2 hover:bg-rose-500/10 rounded-2xl text-slate-400 hover:text-rose-400 transition-all border border-transparent hover:border-rose-500/20 cursor-pointer"
            title="Delete Task"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 hover:bg-white/5 rounded-2xl text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Progress Bar (Visible if there are subtasks) */}
      {totalSubtasks > 0 && (
        <div className="w-full h-1 bg-slate-950">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-500" 
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}

      {/* Proactive Risk warning from AI analysis or local deadline proximity */}
      {!task.completed && (task.riskLevel && task.riskLevel !== "none" ? (
        <div className="bg-rose-500/5 px-4 py-2 border-t border-b border-rose-950/40 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-semibold text-rose-300 capitalize">AI Alert ({task.riskLevel} risk):</span>{" "}
            <span className="text-slate-300">{task.riskReason}</span>
          </div>
        </div>
      ) : isNearDeadline ? (
        <div className="bg-rose-500/5 px-4 py-2 border-t border-b border-rose-950/40 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-semibold text-rose-300 capitalize">Deadline Alert (High Risk):</span>{" "}
            <span className="text-slate-300">
              {isOverdue 
                ? "This task is past its due date! Immediate action required to prevent backlog." 
                : "This task is due in less than 24 hours! Complete this step before deadlines are missed."}
            </span>
          </div>
        </div>
      ) : null)}

      {/* Expanded Subtask & Description Section */}
      {isExpanded && (
        <div className="px-5 pb-5 pt-3 bg-white/[0.02] border-t border-white/10 space-y-4">
          {task.description && (
            <div>
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                Description & Notes
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed bg-white/5 p-3.5 rounded-2xl border border-white/10">
                {task.description}
              </p>
            </div>
          )}

          {/* Subtask Module */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Actionable Steps Checklist
              </h4>
              
              {!task.completed && (
                <button
                  onClick={handleAIBreakdown}
                  disabled={isBreakingDown}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-300 hover:text-white transition-colors bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-xl cursor-pointer"
                >
                  {isBreakingDown ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Decomposing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 text-indigo-400 fill-indigo-400/25" />
                      Break Down with Gemini AI
                    </>
                  )}
                </button>
              )}
            </div>

            {/* List of subtasks */}
            {task.subtasks.length > 0 ? (
              <div className="space-y-1.5 bg-white/5 p-3.5 rounded-2xl border border-white/10 max-h-56 overflow-y-auto">
                {task.subtasks.map((st) => (
                  <div 
                    key={st.id} 
                    className="flex items-center justify-between group py-1.5 border-b border-white/5 last:border-b-0"
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={() => toggleSubtask(st.id)}
                        className="rounded border-white/10 bg-white/5 text-indigo-600 focus:ring-0 cursor-pointer h-4 w-4 shrink-0"
                      />
                      <span className={`text-xs select-none min-w-0 flex-1 truncate ${st.completed ? "line-through text-slate-500" : "text-slate-300 font-medium"}`}>
                        {st.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {st.estimatedMinutes && (
                        <span className="text-[10px] font-bold text-slate-400 bg-white/5 px-2 py-0.5 rounded-lg border border-white/5">
                          {st.estimatedMinutes}m
                        </span>
                      )}
                      <button
                        onClick={() => handleDeleteSubtask(st.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all rounded cursor-pointer"
                        title="Delete Step"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic py-1 pl-1">
                No breakdown steps established yet. Use the Gemini button above to generate a smart plan.
              </p>
            )}

            {/* Manual Subtask Addition Form */}
            {!task.completed && (
              <form onSubmit={handleAddSubtask} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add manual checklist step..."
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  className="flex-1 bg-white/5 border border-white/10 focus:border-white/20 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none placeholder-slate-600 transition-all"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 transition-colors border border-white/10 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
