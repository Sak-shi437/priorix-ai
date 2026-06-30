# Priorix AI

### Intelligent Priority & Deadline Safeguard

An AI-powered productivity workspace designed to protect your schedule, breakdown complex workflows, and keep you focused.

Live Link: [https://priorix-ai-168950666928.us-central1.run.app](https://priorix-ai-168950666928.us-central1.run.app)

---

## 📖 Overview

**Priorix AI** is a modern task and project management companion built to help users manage cognitive load and defeat procrastination. Leveraging the power of **Google Gemini 3.5 Flash**, the system analyzes deadlines, identifies at-risk tasks, structures complex goals into manageable steps, and offers real-time conversational coaching.

The application features a beautifully polished dark-mode interface with a mesh-gradient background, smooth micro-animations, and full-screen responsiveness. 

---

## ✨ Key Features

### 1. 🧠 AI Task Breakdown
*   **Actionable Steps:** Instantly decompose any complex task into 3-6 logical steps.
*   **Time Allocation:** Automatically assigns a realistic time estimate (in minutes) to each step.
*   **Structured Outputs:** Uses Gemini's strict JSON schema mode to ensure reliable formatting directly into your task database.

### 2. ⚖️ AI Prioritization & Risk Assessment
*   **At-Risk Alerts:** Scans all active tasks and highlights items at risk due to tight deadlines, large workloads, or low activity.
*   **Chronological Focus Schedule:** Generates a personalized hourly agenda block (e.g., `09:00 - 10:15`) optimizing for maximum impact.
*   **Proactive Tips:** Yields contextual, procrastination-busting tips tailored directly to your current schedule.

### 3. ⏱️ Active Focus Companion & Timer
*   **Pomodoro Integration:** Focus on a single task with an interactive countdown timer.
*   **Subtask Checklist:** Check off subtasks in real-time directly inside the focus panel.
*   **Focus Tips:** Displays actionable tips to prevent distractions during work intervals.

### 4. ⚠️ Deadline Warnings Panel
*   **Real-time Alerts:** Automatically detects and bubbles up overdue, urgent (≤ 30 mins), and upcoming (≤ 120 mins) tasks.
*   **Sound & Visual Safeguards:** Keeps critical deadlines at the top of your layout, ensuring they cannot be ignored.

### 5. 💬 Context-Aware Productivity Coach
*   **Task-Aware Chat:** Connect with an empathetic AI coach that reads your active task list and focus state.
*   **Friction Reduction:** Helps you find the easiest starting point for difficult tasks to break past mental blocks.

---

## 🛠️ Technical Stack

*   **Frontend Framework:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
*   **Styling & Motion:** [Tailwind CSS v4](https://tailwindcss.com/) + [Motion](https://motion.dev/) (formerly Framer Motion)
*   **Icons:** [Lucide React](https://lucide.dev/)
*   **Backend Server:** [Express.js](https://expressjs.com/) (Node.js)
*   **Server Runtime:** [tsx](https://github.com/privatenumber/tsx) (TypeScript execution)
*   **Build Bundler:** [Vite 6](https://vite.dev/) (Frontend) + [Esbuild](https://esbuild.github.io/) (Backend compilation)
*   **AI SDK:** [@google/genai](https://www.npmjs.com/package/@google/genai) (Google Gen AI SDK)
*   **Model:** `gemini-3.5-flash`

---

## 📂 Project Structure

```text
priorix-ai/
├── .env.example            # Template for environment configuration
├── package.json            # Node.js project manifests & scripts
├── server.ts               # Express.js backend & Gemini AI endpoints
├── tasks.json              # Persistent local database (generated at runtime)
├── tsconfig.json           # TypeScript configuration
├── vite.config.ts          # Vite configuration with Tailwind CSS integration
├── index.html              # Main HTML entry point
│
├── src/                    # React frontend application code
│   ├── App.tsx             # Main dashboard layout, state, and coordinator
│   ├── main.tsx            # Frontend entry point
│   ├── index.css           # Global styles and Tailwind directives
│   ├── types.ts            # TypeScript interface definitions (Task, SubTask, etc.)
│   │
│   └── components/         # Modular user interface components
│       ├── CompanionCoaching.tsx   # Sidebar chat UI with the AI coach
│       ├── FocusTimer.tsx          # Timer & active focus subtask checklist
│       ├── SchedulePanel.tsx       # AI suggested hourly agenda & risk display
│       ├── TaskForm.tsx            # Modal for adding and editing tasks
│       └── TaskItem.tsx            # Grid card representing a single task
```

---

## 🚀 Getting Started

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
*   A Google Gemini API Key (obtainable from [Google AI Studio](https://aistudio.google.com/))

### 1. Installation
Clone the project repository and install the dependencies:
```bash
npm install
```

### 2. Environment Configuration
Create a `.env` file in the root directory (you can copy the example configuration):
```bash
cp .env.example .env
```
Open the `.env` file and configure your credentials:
```env
# Your Google Gemini API Key
GEMINI_API_KEY="your_api_key_here"

# Optional: Host URL and Port
PORT=8080
```
> **Note:** If running inside Google AI Studio, the `GEMINI_API_KEY` is automatically injected into the server environment at runtime.

### 3. Run the Development Server
Launch the combined Express backend and Vite frontend development server:
```bash
npm run dev
```
Once started, open your browser and navigate to:
**[http://localhost:8080](http://localhost:8080)**

---

## 💾 Data Persistence

Priorix AI features dual-layer persistence:
1.  **Backend JSON Store:** The Express server automatically saves and reads task state to a file called `tasks.json` in the root of the project.
2.  **Client-Side Fallback:** If the Express backend is unreachable (e.g., in standalone client environments), the React application seamlessly falls back to client-side `localStorage`, ensuring zero data loss.

---

## 💻 Available Scripts

*   `npm run dev` – Starts the Express server with Vite's middleware in development mode (`tsx server.ts`).
*   `npm run build` – Builds the production frontend assets and bundles the Express backend server into `dist/server.cjs` using Esbuild.
*   `npm run start` – Runs the production-built Express server (`node dist/server.cjs`).
*   `npm run clean` – Deletes all built files (`dist/`).
*   `npm run lint` – Run type checking on TypeScript source code.
