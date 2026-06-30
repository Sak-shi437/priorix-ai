import React, { useState, useEffect } from "react";
import { Plus, Check, Clock, Calendar, AlertTriangle, Briefcase, User, GraduationCap, Heart, FolderPlus } from "lucide-react";
import { Task } from "../types";

interface TaskFormProps {
  onSaveTask: (task: Omit<Task, "createdAt" | "subtasks" | "completed">) => void;
  onCancel: () => void;
  editingTask?: Task | null;
}

const CATEGORIES = [
  { value: "Work", icon: Briefcase, color: "text-blue-400 bg-blue-400/10 border-blue-400/20" },
  { value: "Personal", icon: User, color: "text-amber-400 bg-amber-400/10 border-amber-400/20" },
  { value: "Education", icon: GraduationCap, color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20" },
  { value: "Health", icon: Heart, color: "text-rose-400 bg-rose-400/10 border-rose-400/20" },
  { value: "Other", icon: FolderPlus, color: "text-slate-400 bg-slate-400/10 border-slate-400/20" },
];

export default function TaskForm({ onSaveTask, onCancel, editingTask }: TaskFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [category, setCategory] = useState("Work");
  const [dueDate, setDueDate] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState(60);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description || "");
      setPriority(editingTask.priority);
      setCategory(editingTask.category || "Work");
      setDueDate(editingTask.dueDate);
      setEstimatedMinutes(editingTask.estimatedMinutes);
    } else {
      // Set default date to today + 1 day
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(17, 0, 0, 0); // 5 PM tomorrow
      
      // format YYYY-MM-DDTHH:mm
      const tzOffset = tomorrow.getTimezoneOffset() * 60000;
      const localISOTime = (new Date(tomorrow.getTime() - tzOffset)).toISOString().slice(0, 16);
      setDueDate(localISOTime);
    }
  }, [editingTask]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSaveTask({
      id: editingTask?.id || Math.random().toString(36).substring(2, 9),
      title: title.trim(),
      description: description.trim(),
      priority,
      category,
      dueDate,
      estimatedMinutes: Number(estimatedMinutes) || 30,
    });
  };

  return (
    <div className="glass-panel rounded-3xl hover-card p-6 shadow-2xl w-full">
      <h2 className="text-lg font-bold text-white mb-4">
        {editingTask ? "📝 Edit Task Details" : "🎯 Plan New Task"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Task Name *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Complete math assignment, review slides"
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add context, specifications, or subtask notes..."
            rows={3}
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Duration (mins)
            </label>
            <input
              type="number"
              min="5"
              max="1440"
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-white/20 transition-all font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              Deadline
            </label>
            <input
              type="datetime-local"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-white/20 transition-all font-mono"
            />
          </div>
        </div>

        {/* Priority Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Priority Level
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["low", "medium", "high"] as const).map((p) => {
              const isActive = priority === p;
              const colorClasses = {
                low: isActive ? "bg-white/15 border-white/20 text-slate-100" : "border-white/5 text-slate-400 bg-white/5 hover:border-white/10",
                medium: isActive ? "bg-amber-500/15 border-amber-500/30 text-amber-400" : "border-white/5 text-slate-400 bg-white/5 hover:border-white/10",
                high: isActive ? "bg-rose-500/20 border-rose-500/30 text-rose-400" : "border-white/5 text-slate-400 bg-white/5 hover:border-white/10",
              };
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`border py-2 text-xs font-bold rounded-2xl capitalize transition-all cursor-pointer ${colorClasses[p]}`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Category Tag
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.value;
              const Icon = cat.icon;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? cat.color
                      : "border-white/5 bg-white/5 text-slate-400 hover:border-white/10"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {cat.value}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-400 hover:text-white transition-colors bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-lg shadow-indigo-600/30 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {editingTask ? "Save Edits" : "Schedule Task"}
          </button>
        </div>
      </form>
    </div>
  );
}
