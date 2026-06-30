import React, { useState, useEffect } from "react";
import { 
  Sparkles, Plus, Search, Calendar, ClipboardList, Clock, 
  CheckSquare, Activity, AlertTriangle, Lightbulb, RefreshCw, Layers, CheckCircle,
  Bell, X
} from "lucide-react";
import { Task, AIPrioritizedSchedule } from "./types";
import FocusTimer from "./components/FocusTimer";
import TaskForm from "./components/TaskForm";
import TaskItem from "./components/TaskItem";
import SchedulePanel from "./components/SchedulePanel";
import CompanionCoaching from "./components/CompanionCoaching";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeFocusTask, setActiveFocusTask] = useState<Task | null>(null);
  
  // Filtering & Sorting State
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [statusTab, setStatusTab] = useState<"active" | "completed">("active");

  // AI & Sidebar States
  const [aiSchedule, setAiSchedule] = useState<AIPrioritizedSchedule | null>(null);
  const [isPrioritizing, setIsPrioritizing] = useState(false);
  const [rightSidebarTab, setRightSidebarTab] = useState<"chat" | "agenda">("agenda");

  // Form states
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  
  // Time and status variables
  const [currentISTTime, setCurrentISTTime] = useState("");
  const [isFetchingTasks, setIsFetchingTasks] = useState(true);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);

  // Initialize and synchronize system time
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentISTTime(
        now.toLocaleTimeString("en-US", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);

    // Initial fetch of tasks
    fetchTasks();

    // Check localStorage for active schedule or focus
    const savedSchedule = localStorage.getItem("productivity_ai_schedule");
    if (savedSchedule) {
      try {
        setAiSchedule(JSON.parse(savedSchedule));
      } catch (e) {
        console.error("Failed to load saved AI schedule:", e);
      }
    }

    const savedFocusId = localStorage.getItem("productivity_active_focus_id");
    if (savedFocusId) {
      // We will match it once tasks are fetched
    }

    return () => clearInterval(timer);
  }, []);

  // Fetch all tasks from server
  const fetchTasks = async () => {
    setIsFetchingTasks(true);
    try {
      const res = await fetch("/api/tasks");
      if (res.ok) {
        const data = (await res.json()) as Task[];
        setTasks(data);
        
        // Sync active focus task
        const savedFocusId = localStorage.getItem("productivity_active_focus_id");
        if (savedFocusId) {
          const matched = data.find((t) => t.id === savedFocusId);
          if (matched && !matched.completed) {
            setActiveFocusTask(matched);
          }
        }
      } else {
        throw new Error("Failed to load tasks from server");
      }
    } catch (err) {
      console.warn("Server unavailable, reading from local fallback storage:", err);
      // Failover to client localStorage
      const localSaved = localStorage.getItem("productivity_companion_tasks");
      if (localSaved) {
        setTasks(JSON.parse(localSaved));
      }
    } finally {
      setIsFetchingTasks(false);
    }
  };

  // Helper to save task array to storage (Server + localstorage fallback)
  const saveTaskToServer = async (task: Task) => {
    // 1. Update React local state immediately for snappy UI
    const updatedTasks = [...tasks];
    const existingIdx = updatedTasks.findIndex((t) => t.id === task.id);
    if (existingIdx > -1) {
      updatedTasks[existingIdx] = task;
    } else {
      updatedTasks.push(task);
    }
    setTasks(updatedTasks);
    localStorage.setItem("productivity_companion_tasks", JSON.stringify(updatedTasks));

    // 2. Persist to Express backend
    try {
      await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(task),
      });
    } catch (e) {
      console.error("Network error saving task to server, local cache preserved:", e);
    }
  };

  const deleteTaskFromServer = async (taskId: string) => {
    // 1. Update React State
    const updated = tasks.filter((t) => t.id !== taskId);
    setTasks(updated);
    localStorage.setItem("productivity_companion_tasks", JSON.stringify(updated));

    if (activeFocusTask?.id === taskId) {
      setActiveFocusTask(null);
      localStorage.removeItem("productivity_active_focus_id");
    }

    // 2. Server Delete
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE",
      });
    } catch (e) {
      console.error("Network error deleting task:", e);
    }
  };

  // Handle saving task from form
  const handleSaveTask = async (taskData: Omit<Task, "createdAt" | "subtasks" | "completed">) => {
    const existingTask = tasks.find((t) => t.id === taskData.id);
    
    const finalTask: Task = {
      ...taskData,
      completed: existingTask ? existingTask.completed : false,
      subtasks: existingTask ? existingTask.subtasks : [],
      createdAt: existingTask ? existingTask.createdAt : new Date().toISOString(),
    };

    await saveTaskToServer(finalTask);
    setShowTaskForm(false);
    setEditingTask(null);
  };

  // Toggle Complete
  const handleToggleComplete = async (taskId: string) => {
    const matched = tasks.find((t) => t.id === taskId);
    if (!matched) return;

    const updatedTask: Task = {
      ...matched,
      completed: !matched.completed,
    };

    // If completing the task, clear from active focus
    if (updatedTask.completed && activeFocusTask?.id === taskId) {
      setActiveFocusTask(null);
      localStorage.removeItem("productivity_active_focus_id");
    }

    await saveTaskToServer(updatedTask);
  };

  // Trigger Gemini Prioritize Model
  const handlePrioritizeAgenda = async () => {
    setIsPrioritizing(true);
    try {
      const response = await fetch("/api/ai/prioritize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentLocalTime: new Date("2026-06-30T07:03:24-07:00").toISOString(),
          tasks: tasks,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to prioritize schedule");
      }

      const scheduleData = (await response.json()) as AIPrioritizedSchedule;
      setAiSchedule(scheduleData);
      localStorage.setItem("productivity_ai_schedule", JSON.stringify(scheduleData));

      // Inject risk levels back into tasks dynamically if relevant
      if (scheduleData.atRiskTasks && scheduleData.atRiskTasks.length > 0) {
        const updatedTasks = tasks.map((t) => {
          const riskMatch = scheduleData.atRiskTasks.find((r) => r.taskId === t.id);
          if (riskMatch) {
            return {
              ...t,
              riskLevel: riskMatch.riskLevel,
              riskReason: riskMatch.reason,
            };
          }
          return { ...t, riskLevel: "none" as const, riskReason: undefined };
        });
        setTasks(updatedTasks);
        localStorage.setItem("productivity_companion_tasks", JSON.stringify(updatedTasks));
      }
    } catch (err) {
      console.error("Prioritization scheduling error:", err);
      alert("⚠️ Prioritization failed. Please ensure GEMINI_API_KEY is properly set in AI Studio secrets.");
    } finally {
      setIsPrioritizing(false);
    }
  };

  // Set Focus Task from Item/Schedule trigger
  const handleSetFocusTask = (task: Task) => {
    setActiveFocusTask(task);
    localStorage.setItem("productivity_active_focus_id", task.id);
    setRightSidebarTab("agenda"); // Auto-switch to timer/agenda sidebar view
  };

  // Complete Focus Task trigger from timer
  const handleCompleteFocusTask = async (taskId: string) => {
    await handleToggleComplete(taskId);
  };

  // Toggle subtask step from timer
  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const taskMatch = tasks.find((t) => t.id === taskId);
    if (!taskMatch) return;

    const updatedSubtasks = taskMatch.subtasks.map((st) => {
      if (st.id === subtaskId) {
        return { ...st, completed: !st.completed };
      }
      return st;
    });

    const updatedTask = {
      ...taskMatch,
      subtasks: updatedSubtasks,
    };

    await saveTaskToServer(updatedTask);
    
    // Sync focus state
    if (activeFocusTask?.id === taskId) {
      setActiveFocusTask(updatedTask);
    }
  };

  // Filter Tasks computation
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (t.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "All" || t.category === categoryFilter;
    const matchesPriority = priorityFilter === "All" || t.priority === priorityFilter;
    const matchesStatus = statusTab === "active" ? !t.completed : t.completed;

    return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
  });

  // Calculate task statistics
  const activeCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const atRiskCount = tasks.filter((t) => {
    if (t.completed) return false;
    // AI assessed risk is active
    if (t.riskLevel && t.riskLevel !== "none") return true;
    // Local calculation: if due date is near (within 24 hours or past)
    if (t.dueDate) {
      const now = new Date();
      const dueDate = new Date(t.dueDate);
      const diffMs = dueDate.getTime() - now.getTime();
      const diffHrs = diffMs / (1000 * 60 * 60);
      if (diffHrs <= 24) {
        return true;
      }
    }
    return false;
  }).length;

  // Calculate active deadline alerts (overdue, urgent in <= 30m, upcoming in <= 120m)
  const activeAlerts = tasks
    .filter((task) => {
      if (task.completed) return false;
      if (!task.dueDate) return false;
      if (dismissedAlerts.includes(task.id)) return false;
      return true;
    })
    .map((task) => {
      const now = new Date();
      const dueDate = new Date(task.dueDate);
      const diffMs = dueDate.getTime() - now.getTime();
      const diffMins = Math.ceil(diffMs / 60000);
      
      let alertType: 'overdue' | 'urgent' | 'upcoming' | null = null;
      if (diffMins < 0) {
        alertType = 'overdue';
      } else if (diffMins <= 30) {
        alertType = 'urgent';
      } else if (diffMins <= 120) {
        alertType = 'upcoming';
      }

      return {
        task,
        alertType,
        minutesRemaining: diffMins,
      };
    })
    .filter((item) => item.alertType !== null) as {
      task: Task;
      alertType: 'overdue' | 'urgent' | 'upcoming';
      minutesRemaining: number;
    }[];

  return (
    <div className="flex-1 w-full bg-slate-950 text-slate-100 flex flex-col font-sans relative overflow-x-hidden">
      {/* Mesh Gradient Background Overlays */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-cyan-600/15 rounded-full blur-[120px]"></div>
      </div>

      {/* Visual Header */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-xl sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2.5 uppercase">
                <span>Priorix AI</span>
                {atRiskCount > 0 && (
                  <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-400 tracking-wider animate-pulse flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                    At Risk
                  </span>
                )}
              </h1>
              <p className="text-xs text-slate-400 font-medium tracking-wide">Intelligent Priority & Deadline Safeguard</p>
            </div>
          </div>

          {/* Realtime IST Clock */}
          <div className="flex items-center gap-2 text-white text-base font-medium">
            <Clock className="w-4 h-4 text-white/80 animate-pulse" />
            <span>{currentISTTime || "12:00:00 PM"}</span>
            <span className="text-white/60 text-xs font-mono font-bold tracking-wider">IST</span>
          </div>
        </div>
      </header>

      {/* Main Grid Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 z-10">
        {/* Deadline Alerts Panel */}
        {activeAlerts.length > 0 && (
          <div id="deadline-alerts-panel" className="mb-8 glass-panel rounded-3xl hover-card border border-white/10 overflow-hidden shadow-2xl relative transition-all duration-300">
            <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-500"></div>
            <div className="px-6 py-4 border-b border-white/10 bg-white/5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400">
                  <Bell className="w-4 h-4 animate-bounce" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white tracking-wide uppercase">Deadline Warnings</h2>
                  <p className="text-xs text-slate-400">Action required for {activeAlerts.length} task{activeAlerts.length > 1 ? 's' : ''}</p>
                </div>
              </div>
              <button 
                onClick={() => setDismissedAlerts(tasks.map((t) => t.id))}
                className="text-[10px] font-bold text-slate-400 hover:text-white uppercase tracking-wider px-3 py-1.5 rounded-xl hover:bg-white/5 border border-white/5 transition"
              >
                Mute All Alerts
              </button>
            </div>
            
            <div className="divide-y divide-white/5 max-h-[280px] overflow-y-auto">
              {activeAlerts.map(({ task, alertType, minutesRemaining }) => {
                let badgeColor = "bg-rose-500/10 border-rose-500/20 text-rose-400";
                let titleLabel = "Overdue";
                let timeLabel = "";
                
                if (alertType === "overdue") {
                  const absMins = Math.abs(minutesRemaining);
                  const hours = Math.floor(absMins / 60);
                  const mins = absMins % 60;
                  timeLabel = hours > 0 ? `${hours}h ${mins}m ago` : `${mins}m ago`;
                } else {
                  titleLabel = alertType === "urgent" ? "Due soon" : "Upcoming";
                  const hours = Math.floor(minutesRemaining / 60);
                  const mins = minutesRemaining % 60;
                  timeLabel = hours > 0 ? `in ${hours}h ${mins}m` : `in ${mins}m`;
                }

                if (alertType === "urgent") {
                  badgeColor = "bg-amber-500/10 border-amber-500/20 text-amber-400";
                } else if (alertType === "upcoming") {
                  badgeColor = "bg-indigo-500/10 border-indigo-500/20 text-indigo-400";
                }

                return (
                  <div key={task.id} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/5 transition-all">
                    <div className="flex flex-col sm:flex-row items-start gap-3">
                      <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-lg border ${badgeColor} tracking-wider whitespace-nowrap inline-block`}>
                        {titleLabel} {timeLabel}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-white">{task.title}</h4>
                        {task.description && (
                          <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{task.description}</p>
                        )}
                        <p className="text-[10px] font-medium text-slate-500 mt-1 flex items-center gap-2">
                          <span>Category: {task.category || "General"}</span>
                          <span>•</span>
                          <span>Priority: {task.priority}</span>
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 self-end md:self-auto">
                      <button
                        onClick={() => handleSetFocusTask(task)}
                        className="text-xs font-semibold px-3 py-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500 hover:text-white hover:border-cyan-500 transition flex items-center gap-1.5"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Focus</span>
                      </button>
                      <button
                        onClick={() => handleToggleComplete(task.id)}
                        className="text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500 hover:text-white hover:border-emerald-500 transition flex items-center gap-1.5"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>Done</span>
                      </button>
                      <button
                        onClick={() => setDismissedAlerts((prev) => [...prev, task.id])}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-slate-400 hover:text-white transition"
                        title="Dismiss warning"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* KPI Dashboard Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="glass-panel rounded-3xl hover-card p-3.5 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3.5 shadow-2xl min-w-0 w-full">
            <div className="p-2.5 sm:p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-indigo-400 shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0 w-full">
              <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">Active Tasks</span>
              <span className="text-xl sm:text-2xl font-bold text-white font-mono block mt-0.5">{activeCount}</span>
            </div>
          </div>

          <div className="glass-panel rounded-3xl hover-card p-3.5 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3.5 shadow-2xl min-w-0 w-full">
            <div className="p-2.5 sm:p-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0 w-full">
              <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">At Risk</span>
              <span className="text-xl sm:text-2xl font-bold text-rose-400 font-mono block mt-0.5">{atRiskCount}</span>
            </div>
          </div>

          <div className="glass-panel rounded-3xl hover-card p-3.5 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3.5 shadow-2xl min-w-0 w-full">
            <div className="p-2.5 sm:p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 shrink-0">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0 w-full">
              <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">Completed</span>
              <span className="text-xl sm:text-2xl font-bold text-emerald-400 font-mono block mt-0.5">{completedCount}</span>
            </div>
          </div>

          <div className="glass-panel rounded-3xl hover-card p-3.5 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3.5 shadow-2xl min-w-0 w-full">
            <div className="p-2.5 sm:p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl text-cyan-400 shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div className="min-w-0 w-full">
              <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">AI Schedule</span>
              <span className="text-xs sm:text-sm font-semibold text-white block mt-0.5 truncate">
                {aiSchedule ? "Optimized ✨" : "Pending"}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column: Tasks Board */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Task Form Slot */}
            {showTaskForm && (
              <div className="transition-all duration-300">
                <TaskForm 
                  onSaveTask={handleSaveTask} 
                  onCancel={() => { setShowTaskForm(false); setEditingTask(null); }} 
                  editingTask={editingTask}
                />
              </div>
            )}

            {/* Task Filters and Tools */}
            <div className="glass-panel rounded-3xl p-5 shadow-2xl flex flex-col gap-4">
              <div className="flex flex-col md:flex-row items-center justify-between gap-3">
                
                {/* Search Input */}
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tasks, descriptions..."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-white/20 transition-all"
                  />
                </div>

                {/* Main Control Filters */}
                <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
                  
                  {/* Category dropdown */}
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-2xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-white/20 cursor-pointer transition-all"
                  >
                    <option value="All" className="bg-slate-900">All Categories</option>
                    <option value="Work" className="bg-slate-900">Work</option>
                    <option value="Personal" className="bg-slate-900">Personal</option>
                    <option value="Education" className="bg-slate-900">Education</option>
                    <option value="Health" className="bg-slate-900">Health</option>
                    <option value="Other" className="bg-slate-900">Other</option>
                  </select>

                  {/* Priority dropdown */}
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-2xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-white/20 cursor-pointer transition-all"
                  >
                    <option value="All" className="bg-slate-900">All Priorities</option>
                    <option value="low" className="bg-slate-900">Low Priority</option>
                    <option value="medium" className="bg-slate-900">Medium Priority</option>
                    <option value="high" className="bg-slate-900">High Priority</option>
                  </select>

                  {!showTaskForm && (
                    <button
                      onClick={() => { setEditingTask(null); setShowTaskForm(true); }}
                      className="flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-2xl transition-all shadow-lg shadow-indigo-600/30 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> New Task
                    </button>
                  )}
                </div>
              </div>

              {/* Status Tab Row */}
              <div className="flex border-t border-white/10 pt-3">
                <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
                  <button
                    onClick={() => setStatusTab("active")}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                      statusTab === "active"
                        ? "bg-white/10 text-white shadow-md border border-white/15"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Active Tasks ({activeCount})
                  </button>
                  <button
                    onClick={() => setStatusTab("completed")}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                      statusTab === "completed"
                        ? "bg-white/10 text-white shadow-md border border-white/15"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Completed Tasks ({completedCount})
                  </button>
                </div>
              </div>
            </div>

            {/* Task List container */}
            <div className="space-y-4">
              {isFetchingTasks ? (
                <div className="text-center py-16 glass-panel rounded-3xl flex flex-col items-center justify-center">
                  <RefreshCw className="w-8 h-8 animate-spin text-cyan-400 mb-2" />
                  <p className="text-xs text-slate-400">Synchronizing planner tasks...</p>
                </div>
              ) : filteredTasks.length > 0 ? (
                filteredTasks.map((task) => (
                  <TaskItem 
                    key={task.id}
                    task={task}
                    onToggleComplete={handleToggleComplete}
                    onFocusTask={handleSetFocusTask}
                    onEditTask={(t) => { setEditingTask(t); setShowTaskForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    onDeleteTask={deleteTaskFromServer}
                    onUpdateTask={saveTaskToServer}
                    isActiveFocus={activeFocusTask?.id === task.id}
                  />
                ))
              ) : (
                <div className="text-center py-20 glass-panel rounded-3xl flex flex-col items-center justify-center p-6 border-dashed border-white/10">
                  <ClipboardList className="w-10 h-10 text-slate-600 mb-3" />
                  <h3 className="text-sm font-semibold text-slate-300 mb-1">No tasks matches the criteria</h3>
                  <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                    {searchQuery || categoryFilter !== "All" || priorityFilter !== "All"
                      ? "Try tweaking your filter values or search query to find relevant tasks."
                      : "Your agenda is completely clean! Celebrate by creating a task or taking a break."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: AI Co-Pilot, Timer, Coaching */}
          <div className="space-y-6">
            
            {/* Focus Engine card always on top */}
            <FocusTimer 
              activeTask={activeFocusTask} 
              onCompleteTask={handleCompleteFocusTask}
              onToggleSubtask={handleToggleSubtask}
            />

            {/* Bottom Card tabs between Coaching and Schedule */}
            <div className="glass-panel rounded-3xl hover-card shadow-2xl overflow-hidden flex flex-col">
              <div className="grid grid-cols-2 bg-white/5 p-1.5 border-b border-white/10">
                <button
                  onClick={() => setRightSidebarTab("agenda")}
                  className={`py-2.5 text-xs font-semibold rounded-2xl flex items-center justify-center gap-1.5 transition-all ${
                    rightSidebarTab === "agenda"
                      ? "bg-white/10 text-white border border-white/10 shadow-lg"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Layers className="w-4 h-4 text-cyan-400" />
                  Smart Schedule
                </button>
                <button
                  onClick={() => setRightSidebarTab("chat")}
                  className={`py-2.5 text-xs font-semibold rounded-2xl flex items-center justify-center gap-1.5 transition-all ${
                    rightSidebarTab === "chat"
                      ? "bg-white/10 text-white border border-white/10 shadow-lg"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  AI Coach Chat
                </button>
              </div>

              <div>
                {rightSidebarTab === "agenda" ? (
                  <SchedulePanel 
                    tasks={tasks}
                    onTriggerPrioritize={handlePrioritizeAgenda}
                    aiSchedule={aiSchedule}
                    isPrioritizing={isPrioritizing}
                    onSetFocusTask={handleSetFocusTask}
                  />
                ) : (
                  <CompanionCoaching 
                    tasks={tasks}
                    activeTask={activeFocusTask}
                    currentLocalTime={new Date("2026-06-30T07:03:24-07:00").toISOString()}
                  />
                )}
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Frosted Glass Footer */}
      <footer className="border-t border-white/10 bg-white/5 backdrop-blur-xl mt-auto py-6 px-6 z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300 tracking-wide uppercase">Priorix AI</span>
            <span className="text-white/10">|</span>
            <span>Intelligent Focus & Pacing System</span>
          </div>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Secure Offline Cache
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
