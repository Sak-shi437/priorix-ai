import React, { useState } from "react";
import { Sparkles, AlertTriangle, Calendar, Award, ChevronRight, Loader2, Lightbulb, CheckSquare } from "lucide-react";
import { Task, AIPrioritizedSchedule } from "../types";

interface SchedulePanelProps {
  tasks: Task[];
  onTriggerPrioritize: () => Promise<void>;
  aiSchedule: AIPrioritizedSchedule | null;
  isPrioritizing: boolean;
  onSetFocusTask: (task: Task) => void;
}

export default function SchedulePanel({ 
  tasks, 
  onTriggerPrioritize, 
  aiSchedule, 
  isPrioritizing,
  onSetFocusTask
}: SchedulePanelProps) {
  
  // Lookup helper to match AI suggestions to tasks
  const getTaskById = (id: string) => {
    return tasks.find((t) => t.id === id) || null;
  };

  return (
    <div className="p-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400 fill-amber-400/20" />
          Proactive AI Schedule
        </h2>
        
        <button
          onClick={onTriggerPrioritize}
          disabled={isPrioritizing || tasks.length === 0}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-2xl text-amber-400 bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 transition-all shadow-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPrioritizing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              Prioritizing...
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20" />
              Optimize
            </>
          )}
        </button>
      </div>

      {tasks.length === 0 ? (
        <div className="text-center py-10 px-4 bg-white/[0.02] rounded-2xl border border-dashed border-white/10 my-auto">
          <Calendar className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-300 mb-1">No tasks to schedule</h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
            Create tasks with deadlines first, then ask Gemini to prioritize your agenda.
          </p>
        </div>
      ) : !aiSchedule ? (
        <div className="text-center py-10 px-4 bg-white/[0.02] rounded-2xl border border-white/10 my-auto flex flex-col items-center">
          <Sparkles className="w-8 h-8 text-amber-400/60 animate-pulse mb-3" />
          <h3 className="text-sm font-bold text-slate-250 mb-1">Ready for Proactive Analysis</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto mb-4 leading-relaxed">
            Gemini will scan your upcoming deadlines, estimate workload, flag high-risk tasks, and structure an hourly action timeline.
          </p>
          <button
            onClick={onTriggerPrioritize}
            disabled={isPrioritizing}
            className="px-6 py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-2xl transition-all shadow-lg shadow-amber-600/25 cursor-pointer"
          >
            Run Initial Prioritization
          </button>
        </div>
      ) : (
        <div className="space-y-6 flex-1 overflow-y-auto max-h-[620px] pr-1">
          {/* At Risk Alert Panel */}
          {aiSchedule.atRiskTasks && aiSchedule.atRiskTasks.length > 0 ? (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-rose-400 uppercase tracking-widest flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Deadlines At Risk ({aiSchedule.atRiskTasks.length})
              </h3>
              
              <div className="space-y-2">
                {aiSchedule.atRiskTasks.map((atRisk, index) => {
                  const correlatedTask = getTaskById(atRisk.taskId);
                  if (correlatedTask?.completed) return null; // Skip if done already
                  
                  return (
                    <div 
                      key={`${atRisk.taskId}-${index}`}
                      className="bg-rose-500/10 border border-rose-500/20 hover-card rounded-2xl p-4 flex flex-col gap-1.5"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-xs font-bold text-rose-300 leading-tight">
                          {correlatedTask ? correlatedTask.title : "Unlinked Task"}
                        </span>
                        <span className="text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-lg bg-rose-950/80 text-rose-400 border border-rose-500/30">
                          {atRisk.riskLevel} risk
                        </span>
                      </div>
                      
                      <p className="text-xs text-slate-300 leading-relaxed">
                        <span className="text-slate-500 font-medium">Risk Cause:</span> {atRisk.reason}
                      </p>
                      
                      <div className="bg-white/5 p-3 rounded-xl border border-rose-500/20 mt-0.5 text-xs text-rose-200/90 leading-relaxed">
                        <span className="font-semibold text-rose-400">Recommendation:</span> {atRisk.recommendation}
                      </div>

                      {correlatedTask && (
                        <button
                          onClick={() => onSetFocusTask(correlatedTask)}
                          className="text-left text-[11px] font-bold text-rose-400 hover:text-rose-300 mt-1 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          Focus on saving this task now <ChevronRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-500/10 border border-emerald-500/20 hover-card rounded-2xl p-4 flex items-center gap-2.5">
              <Award className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-emerald-400">All clear!</span> Gemini evaluated your current deadlines and didn't find any immediate bottleneck risks. Excellent pacing!
              </div>
            </div>
          )}

          {/* Chronological focus schedule */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-slate-500" />
              Suggested Focus Schedule
            </h3>

            <div className="space-y-3 border-l border-white/10 ml-2.5 pl-4">
              {aiSchedule.suggestedSchedule && aiSchedule.suggestedSchedule.map((slot, idx) => {
                const targetTask = getTaskById(slot.taskId);
                const isCompleted = targetTask?.completed;

                return (
                  <div key={`${slot.taskId}-${idx}`} className="relative group">
                    {/* Bullet marker */}
                    <div className={`absolute -left-[21.5px] top-2 w-2.5 h-2.5 rounded-full border-2 transition-all ${
                      isCompleted 
                        ? "bg-emerald-500 border-emerald-500" 
                        : "bg-slate-950 border-indigo-400 group-hover:scale-125"
                    }`} />

                    <div className={`bg-white/5 rounded-2xl hover-card p-4 border border-white/10 hover:border-white/20 hover:bg-white/[0.07] transition-all duration-200 ${
                      isCompleted 
                        ? "opacity-50" 
                        : ""
                    }`}>
                      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                        <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-lg border border-indigo-500/15">
                          {slot.timeSlot}
                        </span>
                        
                        {targetTask && (
                          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-lg border ${
                            targetTask.priority === 'high' 
                              ? "bg-rose-500/10 text-rose-400 border-rose-500/20" 
                              : targetTask.priority === 'medium' 
                              ? "bg-amber-500/10 text-amber-400 border-amber-500/20" 
                              : "bg-white/5 text-slate-400 border-white/10"
                          }`}>
                            {targetTask.priority} priority
                          </span>
                        )}
                      </div>

                      <div className="text-xs font-bold text-white mb-1.5 flex items-center gap-1.5">
                        {targetTask ? targetTask.title : "Unlinked Focus Slot"}
                        {isCompleted && <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.2 rounded-lg border border-emerald-500/15">Completed</span>}
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed mb-1.5">
                        <span className="text-slate-500 font-semibold">Action:</span> {slot.action}
                      </p>

                      <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 px-3 py-2 rounded-xl flex items-start gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{slot.focusTip}</span>
                      </div>

                      {targetTask && !isCompleted && (
                        <button
                          onClick={() => onSetFocusTask(targetTask)}
                          className="mt-2 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider cursor-pointer flex items-center gap-1 hover:underline"
                        >
                          Select as Active Focus Task &rarr;
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Proactive habit tips */}
          {aiSchedule.proactiveTips && aiSchedule.proactiveTips.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-slate-500" />
                Planning Advice & Coaching
              </h3>
              <div className="space-y-2">
                {aiSchedule.proactiveTips.map((tip, index) => (
                  <div 
                    key={index} 
                    className="bg-white/5 border border-white/10 hover-card p-3.5 rounded-2xl flex items-start gap-2 text-xs text-slate-300 leading-relaxed"
                  >
                    <span className="text-indigo-400 font-bold mt-0.5">#{index + 1}</span>
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
