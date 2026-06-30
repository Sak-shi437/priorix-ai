import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { Task } from "./src/types.js"; // Use tsx resolution or standard imports

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());

// Path for task data persistence
const TASKS_FILE_PATH = path.join(process.cwd(), "tasks.json");

// Helper to safely read tasks
function readTasksFromFile(): Task[] {
  try {
    if (fs.existsSync(TASKS_FILE_PATH)) {
      const data = fs.readFileSync(TASKS_FILE_PATH, "utf-8");
      return JSON.parse(data) as Task[];
    }
  } catch (error) {
    console.error("Error reading tasks file, returning empty array:", error);
  }
  return [];
}

// Helper to safely write tasks
function writeTasksToFile(tasks: Task[]) {
  try {
    fs.writeFileSync(TASKS_FILE_PATH, JSON.stringify(tasks, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing tasks file:", error);
  }
}

// In-memory cache synced with file
let localTasks: Task[] = readTasksFromFile();

// Lazy initialization of Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// --- API Endpoints ---

// 1. Get all tasks
app.get("/api/tasks", (req, res) => {
  res.json(localTasks);
});

// 2. Add or update task
app.post("/api/tasks", (req, res) => {
  const incomingTask = req.body as Task;
  if (!incomingTask || !incomingTask.id || !incomingTask.title) {
    res.status(400).json({ error: "Invalid task data" });
    return;
  }

  const existingIdx = localTasks.findIndex((t) => t.id === incomingTask.id);
  if (existingIdx > -1) {
    localTasks[existingIdx] = incomingTask;
  } else {
    localTasks.push(incomingTask);
  }

  writeTasksToFile(localTasks);
  res.json({ success: true, task: incomingTask });
});

// 3. Delete task
app.delete("/api/tasks/:id", (req, res) => {
  const { id } = req.params;
  localTasks = localTasks.filter((t) => t.id !== id);
  writeTasksToFile(localTasks);
  res.json({ success: true });
});

// 4. Ask Gemini to break down a complex task into concrete subtasks
app.post("/api/ai/breakdown", async (req, res) => {
  const { title, description } = req.body;
  if (!title) {
    res.status(400).json({ error: "Task title is required" });
    return;
  }

  try {
    const ai = getGeminiClient();
    const prompt = `Break down the following task into clear, actionable subtasks/steps with estimated durations in minutes:
Task Title: "${title}"
Description: "${description || 'None'}"

Provide 3 to 6 logical steps. Ensure the step titles are specific, actionable, and that each step has a realistic duration estimate.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert project manager and productivity coach. Break down complex tasks into high-quality, practical, concrete steps that prevent procrastination. Return strict JSON array.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "Actionable concrete step title (e.g. 'Gather research sources', 'Draft introduction outline')",
              },
              estimatedMinutes: {
                type: Type.INTEGER,
                description: "Estimated completion time in minutes",
              },
            },
            required: ["title", "estimatedMinutes"],
          },
        },
      },
    });

    const resultText = response.text || "[]";
    const subtasks = JSON.parse(resultText.trim());
    res.json(subtasks);
  } catch (error: any) {
    console.error("Gemini breakdown error:", error);
    res.status(500).json({ error: error.message || "Failed to generate task breakdown" });
  }
});

// 5. Ask Gemini to analyze upcoming deadlines, identify at-risk tasks, suggest schedule and tips
app.post("/api/ai/prioritize", async (req, res) => {
  const { currentLocalTime, tasks } = req.body;
  const listToAnalyze = tasks || localTasks;

  try {
    const ai = getGeminiClient();
    const prompt = `Review this task list and assess our scheduling and deadlines.
Current Local Time: ${currentLocalTime || new Date().toISOString()}

Tasks List:
${JSON.stringify(
  listToAnalyze.map((t: Task) => ({
    id: t.id,
    title: t.title,
    description: t.description || "",
    priority: t.priority,
    dueDate: t.dueDate,
    estimatedMinutes: t.estimatedMinutes,
    completed: t.completed,
    subtasksCount: t.subtasks.length,
    completedSubtasksCount: t.subtasks.filter((s) => s.completed).length,
  })),
  null,
  2
)}

Analysis Directives:
1. Identify "At-Risk Tasks". A task is at risk if:
   - Its deadline is extremely close (e.g., today or tomorrow).
   - Its estimated remaining time to complete exceeds the available time before the deadline.
   - It is high priority and progress hasn't started.
2. Formulate a Suggested Focus Schedule for the remaining of today or tomorrow, allocating distinct timeslots (e.g., '09:00 - 10:15') for the highest-impact work.
3. Provide 2-3 highly motivating, proactive productivity tips based on this workload.

Return the result as a strict JSON object matches the schema. Do not output anything else.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: `You are an elite AI productivity advisor who specializes in avoiding missed deadlines and managing cognitive load.
You provide concrete risk analysis, practical hourly scheduling, and bite-sized proactive tips.
Be extremely realistic about task times. Ensure suggested timeslots make logical sense for the current time.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            atRiskTasks: {
              type: Type.ARRAY,
              description: "List of tasks currently at risk of missing deadlines",
              items: {
                type: Type.OBJECT,
                properties: {
                  taskId: { type: Type.STRING, description: "ID of the at-risk task" },
                  riskLevel: { type: Type.STRING, description: "Must be 'low', 'medium', or 'high'" },
                  reason: { type: Type.STRING, description: "Why is it at risk (e.g. 'Due in 3 hours with 2 hours of estimated work remaining')" },
                  recommendation: { type: Type.STRING, description: "What the user should do immediately to save it" },
                },
                required: ["taskId", "riskLevel", "reason", "recommendation"],
              },
            },
            suggestedSchedule: {
              type: Type.ARRAY,
              description: "A chronological focus schedule for today or tomorrow",
              items: {
                type: Type.OBJECT,
                properties: {
                  timeSlot: { type: Type.STRING, description: "e.g., '09:00 - 10:30' or '14:00 - 15:00'" },
                  taskId: { type: Type.STRING, description: "The ID of the task to focus on" },
                  action: { type: Type.STRING, description: "Specific action to perform during this slot" },
                  focusTip: { type: Type.STRING, description: "Procrastination-busting tip for this slot" },
                },
                required: ["timeSlot", "taskId", "action", "focusTip"],
              },
            },
            proactiveTips: {
              type: Type.ARRAY,
              description: "General high-value proactive planning tips",
              items: { type: Type.STRING },
            },
          },
          required: ["atRiskTasks", "suggestedSchedule", "proactiveTips"],
        },
      },
    });

    const resultText = response.text || "{}";
    const prioritizedAnalysis = JSON.parse(resultText.trim());
    res.json(prioritizedAnalysis);
  } catch (error: any) {
    console.error("Gemini prioritize error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze schedule" });
  }
});

// 6. Proactive coaching chat
app.post("/api/ai/chat", async (req, res) => {
  const { messages, currentTasks, focusTaskId, currentLocalTime } = req.body;

  try {
    const ai = getGeminiClient();
    
    // Construct rich context
    const activeTasksStr = currentTasks && currentTasks.length > 0
      ? currentTasks.map((t: Task) => `- [${t.completed ? 'COMPLETED' : 'PENDING'}] ${t.title} (${t.priority} priority, due: ${t.dueDate}, est: ${t.estimatedMinutes}m)`).join("\n")
      : "No active tasks.";
      
    const focusTask = focusTaskId && currentTasks 
      ? currentTasks.find((t: Task) => t.id === focusTaskId)
      : null;
      
    const focusContextStr = focusTask 
      ? `The user is currently focusing on: "${focusTask.title}" (${focusTask.description || 'no description'}). It is due at ${focusTask.dueDate} and they estimated ${focusTask.estimatedMinutes} minutes.`
      : "No specific task is currently set as the active focus.";

    const systemPrompt = `You are a motivating, direct, and empathetic Priorix AI productivity coach.
Your goal is to proactively assist users in planning, prioritizing, and completing tasks before deadlines are missed.
Do not be overly flowery or output excessive paragraphs. Be concise, highly actionable, and friendly.

Context:
- Current Local Time: ${currentLocalTime || new Date().toISOString()}
- User's Current Task Workload:
${activeTasksStr}

- Focus Context:
${focusContextStr}

Instructions:
1. Help the user prioritize, breakdown tasks, avoid distraction, or get started.
2. If the user is struggling with a deadline, give them a highly specific strategy.
3. Be supportive but focused on action. Ask them to take one small concrete step.`;

    // Map message history
    const geminiContents = messages.map((m: any) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: geminiContents,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini chat error:", error);
    res.status(500).json({ error: error.message || "Failed to get companion coaching response" });
  }
});

// --- Vite & SPA setup ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer();
