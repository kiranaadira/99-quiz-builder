# 99 Group Academy — AI Employee Quiz Builder (`99-quiz-builder`)

An AI-powered employee training and knowledge assessment generator built for **99 Group (Rumah123 • 99.co)**. Designed for Learning & Development (L&D), Onboarding, and Sales/KPR Advisory teams, this application transforms PropTech topics or internal SOP briefs into interactive, scenario-based multiple-choice quizzes with instant scoring, rationales, and source citations.

## Key Features

- **Dual-Mode Quiz Generation:**
  - **Topic-Based Mode:** Generates realistic workplace scenarios and policy checks grounded in 99 Group / Rumah123 PropTech domain standards (2026).
  - **Knowledge-Grounded (RAG) Mode:** Generates questions strictly from pasted internal SOPs, market reports, or training briefs—eliminating hallucinations and attaching exact `Source Grounding` citations to every question. Includes a **1-Click Sample 99 Group Brief** loader for rapid testing.
- **Structured JSON Schema Enforcement:** Uses Gemini's native `responseSchema` (`application/json`) to guarantee deterministic output structure (question stem, 4 plausible options, randomized `correctAnswerIndex`, actionable explanation, competency tag, and source citation).
- **Resilient Serverless AI Pipeline:** Powered by **`gemini-3.5-flash-lite`** as the primary model (optimized for low latency and high free-tier throughput) with automatic fallback to **`gemini-3.6-flash`**.
- **Interactive Assessment & Scoring UI:** Employees can answer questions interactively, submit responses, review accuracy scores, and inspect detailed explanations for every distractor.
- **Zero-Exposure API Security:** All Gemini API calls run through a server-side Vercel Serverless Function (`/api/generate-quiz`), keeping `GEMINI_API_KEY` completely hidden from the browser.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend / Serverless:** Vercel Serverless Functions (`api/generate-quiz.ts`)
- **AI Model:** Google Gemini API (`gemini-3.5-flash-lite` with `gemini-3.6-flash` fallback) via REST `generateContent` + Structured Outputs

## Project Structure

```text
99-quiz-builder/
├── api/
│   └── generate-quiz.ts      # Vercel Serverless Function (Gemini API + JSON Schema validation)
├── src/
│   ├── App.tsx               # Main UI, Dual-Mode controls, interactive quiz & scoring view
│   ├── main.tsx              # React entry point
│   └── index.css             # Tailwind CSS styles
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts