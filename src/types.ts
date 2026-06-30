export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  estimatedMinutes?: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high';
  dueDate: string; // ISO date string (YYYY-MM-DDTHH:mm)
  estimatedMinutes: number; // Estimated completion duration in minutes
  completed: boolean;
  subtasks: SubTask[];
  category?: string; // Work, Personal, Education, Health, etc.
  createdAt: string;
  riskLevel?: 'none' | 'low' | 'medium' | 'high';
  riskReason?: string;
}

export interface AIPrioritizedSchedule {
  atRiskTasks: {
    taskId: string;
    riskLevel: 'low' | 'medium' | 'high';
    reason: string;
    recommendation: string;
  }[];
  suggestedSchedule: {
    timeSlot: string; // e.g., "09:00 - 10:30"
    taskId: string;
    action: string;
    focusTip: string;
  }[];
  proactiveTips: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: string;
}
