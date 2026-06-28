# LitAI Technical & Architectural Documentation 🧪

Welcome to the official technical documentation for **LitAI**—an AI-native educational platform designed to bridge the gap between classroom theory and real-world AI applications. This document outlines the architecture, database schema, timed assessment logic, optimized generative prompt configurations, security models, and setup procedures.

---

## 🧭 Table of Contents
1. [System Architecture](#1-system-architecture)
2. [Database Schema & Relational Design](#2-database-schema--relational-design)
3. [Timed Assessment & Auto-Submit Engine](#3-timed-assessment--auto-submit-engine)
4. [Optimized Gemini Prompt Registry](#4-optimized-gemini-prompt-registry)
5. [Security & Row Level Security (RLS) Rules](#5-security--row-level-security-rls-rules)
6. [Frontend UI System & Visual Showcase](#6-frontend-ui-system--visual-showcase)
7. [Installation & Deployment Guide](#7-installation--deployment-guide)

---

## 1. System Architecture

LitAI is built on a modern, decoupled stack that separates client-side rendering from administrative API handlers:

```text
    +---------------------------------------+
    | Client Web App: React 18 + Vite (TS)  |
    +---------------------------------------+
        |                               |
        | HTTPS API Requests            | Auth State / JWT
        v                               v
    +-------------------+       +-----------------------+
    | Backend: FastAPI  |------>| Database & Auth       |
    | (Python 3.10+)    |       | Services: Supabase    |
    +-------------------+       +-----------------------+
        | (google-genai SDK)
        v
    +-----------------------+
    | Google Gemini API     |
    | (gemini-2.5-flash)    |
    +-----------------------+
```

- **Frontend Core**: A single-page application (SPA) built using **React 18**, **TypeScript**, **Vite**, and styled with custom glassmorphic Vanilla CSS. Animations are driven by **Framer Motion**, and interactive visualizations (radar and bar charts) are powered by **Recharts**.
- **Backend Core**: Built on **FastAPI (Python)**, leveraging **Pydantic v2** for type safety and request validation. Uvicorn acts as the asynchronous server gateway.
- **Database & Identity**: **Supabase** provides user authentication (JWT-based), relational storage (PostgreSQL), and real-time triggers.
- **AI Core**: Connects directly to the **Google Gemini API** using the modern `google-genai` SDK, utilizing `gemini-2.5-flash` for high-speed, cost-effective generation tasks.

---

## 2. Database Schema & Relational Design

The Postgres database structure guarantees relational integrity with cascade deletes and default parameters. It is divided into six tables:

```text
  +------------------+         +------------------+
  |     profiles     |         |      topics      |
  +------------------+         +------------------+
  | id (PK, UUID)    |         | id (PK, UUID)    |
  | name             |         | name             |
  | role             |<----+   | institution      |
  | status           |     |   +------------------+
  | institution      |     |            |
  | learning_path    |     |            | (foreign key)
  +------------------+     |            v
           |               |   +------------------+
           |               |   |     quizzes      |
           |               |   +------------------+
           | (foreign key) |   | id (PK, UUID)    |
           v               |   | topic_id (FK)    |
  +------------------+     |   | title            |
  |  quiz_attempts   |     |   | time_limit_mins  |
  +------------------+     |   | status           |
  | id (PK, UUID)    |     |   +------------------+
  | quiz_id (FK)     |-----+            |
  | student_id (FK)  |                  | (foreign key)
  | answers (JSONB)  |                  v
  | score            |         +------------------+
  | time_seconds     |         |    questions     |
  +------------------+         +------------------+
                               | id (PK, UUID)    |
                               | quiz_id (FK)     |
                               | question_text    |
                               | options (JSONB)  |
                               | correct_answer   |
                               | subtopic         |
                               +------------------+
```

### Table 1: `profiles`
Holds unified metadata for both student and teacher roles.
- `id` (UUID, Primary Key): Binds directly to the Supabase authentication user ID.
- `name` (TEXT): Full name of the user.
- `role` (TEXT): Must be either `'teacher'` or `'student'`.
- `institution` (TEXT): The classroom/school namespace. Used to group students under teachers.
- `status` (TEXT): Account authorization status (`'pending'`, `'approved'`, `'rejected'`). Default is `'approved'` for teachers, and `'pending'` for students.
- `learning_path` (TEXT, Nullable): The student's active markdown learning roadmap.
- `learning_path_draft` (TEXT, Nullable): An offline draft edited by the teacher before publishing.

### Table 2: `topics`
Organizing category modules created by teachers.
- `id` (UUID, Primary Key)
- `name` (TEXT): Name of the topic (e.g. "AI Ethics").
- `institution` (TEXT): Restricts topic visibility to users within the same institution.

### Table 3: `quizzes`
- `id` (UUID, Primary Key)
- `topic_id` (UUID, Foreign Key): Cascades on delete of its parent topic.
- `title` (TEXT)
- `num_questions` (INT): Default is `20`.
- `retake_policy` (TEXT): Constraints (`'unlimited'`, `'limited'`, `'none'`).
- `max_retakes` (INT, Nullable)
- `show_answers` (BOOLEAN): Dictates whether students see correct answer keys after submission.
- `time_limit_mins` (INT, Nullable): The countdown duration in minutes. `NULL` denotes an untimed quiz.
- `status` (TEXT): Drafting state (`'draft'`, `'published'`).

### Table 4: `questions`
- `id` (UUID, Primary Key)
- `quiz_id` (UUID, Foreign Key): Cascades on delete of the quiz.
- `question_text` (TEXT)
- `options` (JSONB): A structured string array containing exactly 4 strings (options A, B, C, D).
- `correct_answer` (INT): 0-based index representation (0=A, 1=B, 2=C, 3=D).
- `explanation` (TEXT): AI-generated rationale text.
- `subtopic` (TEXT): Subtopic category (e.g., "Hallucination") for radar chart plotting.

### Table 5: `quiz_attempts`
- `id` (UUID, Primary Key)
- `quiz_id` (UUID, Foreign Key): Cascades on delete.
- `student_id` (UUID, Foreign Key): References `profiles(id)`.
- `answers` (JSONB): Map of question UUIDs to chosen index answers.
- `score` (INT): Percentage of correct answers (0–100).
- `time_seconds` (INT): Time taken to complete the quiz in seconds.
- `attempt_number` (INT): Tracks limits.
- `submitted_at` (TIMESTAMPTZ)

### Table 6: `prompt_attempts`
- `id` (UUID, Primary Key)
- `student_id` (UUID, Foreign Key): References `profiles(id)`.
- `prompt_text` (TEXT): Student prompt input.
- `clarity` (INT), `specificity` (INT), `context` (INT), `safety_awareness` (INT), `format_instruction` (INT): Individual scores (0–100).
- `overall_score` (INT): Average of the five dimension scores.
- `improved_prompt` (TEXT): Gemini-designed replacement prompt.
- `what_worked` (JSONB), `needs_improvement` (JSONB): feedback bullets lists.
- `improvement_explanation` (TEXT)

---

## 3. Timed Assessment & Auto-Submit Engine

The LitAI countdown timer operates via client-side state machine synchronization and auto-submits once the elapsed time reaches the limit:

```text
   [*] ---> [ Load Quiz Data ]
                   |
                   v
           [ Check time_limit_mins ]
            /                     \
           /                       \
   (Limit is NOT Null)         (Limit is Null)
         /                           \
        v                             v
  [ Countdown Mode ]            [ Count-Up Mode ]
  - Tick-down timer             - Tick-up stopwatch
  - Urgent Pulse warning        - Standard elapsed tracking
  - Auto-submits on 0s          - Manual submission only
        \                             /
         \                           /
          v                         v
       [ Submit Payload to /attempts Endpoint ]
                   |
                   v
           [ Show Results Page ]
```

1. **Timer Initialization** (`QuizWindow.tsx`):
   Upon quiz loading, the component checks `time_limit_mins`. If active, it calculates `totalSeconds = limit * 60` and mounts a interval hook.
2. **Dual Tracking Mode**:
   - **Timed Quiz**: Decrements `timeSeconds`. When `timeSeconds < 60`, the CSS turns the counter text into a pulsing warning state (`animate-pulse text-[var(--accent-red)]`).
   - **Untimed Quiz**: Increments `timeSeconds` from 0, acting as an elapsed time stopwatch.
3. **Auto-Submit on Timeout**:
   If the timer hits zero, the component invokes `triggerAutoSubmit()`. It reads the latest answer configuration from a React `useRef` wrapper (`answersRef.current`) to bypass React state stale closures, packages the payload, and sends it to the API.
4. **Duration Calculation**:
   - **Countdown**: `elapsed = (limit * 60) - timeRemaining`
   - **Stopwatch**: `elapsed = timeSeconds`

---

## 4. Optimized Gemini Prompt Registry

LitAI centralizes its AI calls within `backend/core/ai.py`. The prompts are structured as follows:

### Prompt 1: `generate_quiz_questions` (Assessment Designer)
- **Role**: Senior Assessment Designer in AI Literacy.
- **Model**: `gemini-2.5-flash` | **Temperature**: `0.5` (Low-medium for structured schema compliance).
- **Core Strategy**: Consolidates context variables into a structured configuration block, and uses explicit negative guardrails to avoid trick questions or filler options.
- **Prompt Structure**:
  ```text
  You are a senior assessment designer specializing in AI literacy and technology education. 
  Generate exactly {num_questions} questions for "{topic_name}".
  ...
  - Ensure distractors reflect common misconceptions.
  - Return ONLY valid JSON matching the schema representation:
  [{"question": "...", "options": ["A", "B", "C", "D"], "correct_answer": 0, "explanation": "..."}]
  ```

### Prompt 2: `regenerate_single_question` (Single Question Replacer)
- **Role**: Single-Question Assessor.
- **Model**: `gemini-2.5-flash` | **Temperature**: `0.5`.
- **Core Strategy**: Passes the original quiz parameters (style, difficulty) and instructs the model to cover a different subtopic or educational angle than the original question to avoid duplication.

### Prompt 3: `generate_learning_path` (Personal Tutor)
- **Role**: Warm, supportive tutor.
- **Model**: `gemini-2.5-flash` | **Temperature**: `0.7`.
- **Core Strategy**: Explains the student's JSON performance parameters. Constrains output to exactly 4 markdown sections (Focus, Strengths, Action Steps, Suggested Resources) with a strict word limit of under 200 words.

### Prompt 4: `evaluate_prompt` (Prompt Engineer Evaluator)
- **Role**: Expert Prompt Engineering Scorer.
- **Model**: `gemini-2.5-flash` | **Temperature**: `0.1` (Low temperature to ensure grading consistency).
- **Core Strategy**: Implements a 4-tier grading rubric (0–25 Poor, 26–50 Basic, 51–75 Good, 76–100 Excellent) across 5 dimensions: Clarity, Specificity, Context, Safety, and Format. Uses placeholder values to prevent example scoring bias.

---

## 5. Security & Row Level Security (RLS) Rules

Data security is enforced in the PostgreSQL database layer using Supabase Row Level Security (RLS). A user can read/write data only if they satisfy the security policy conditions:

```sql
-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_attempts ENABLE ROW LEVEL SECURITY;
```

### Core Security Policies:
1. **Profiles**:
   - Users can read all profiles belonging to the same institution.
   - Users can only modify their own profile data.
2. **Topics & Quizzes**:
   - Students can view published quizzes within their own institution.
   - Teachers can view, create, edit, or delete topics and quizzes within their own institution.
3. **Questions**:
   - Decoupled from direct student queries. Students fetch questions for taking quizzes only via authenticated backend endpoints to prevent correct answers from leaking.
4. **Attempts**:
   - Students can read and insert their own attempts.
   - Teachers can view all attempts made by students from their institution.

---

## 6. Frontend UI System & Visual Showcase

The interface is built using a dark glassmorphic design system:

- **Liquid Backgrounds**: Rendered using animated SVG blobs that drift slowly behind the pages, giving the application a modern look.
- **Showcase Carousel** (`Landing.tsx`): An interactive carousel utilizing Framer Motion. Uses 3D-perspective translations (`x` offsets, `scale` steps, and `opacity` fades) along with cubic-bezier transition parameters to display responsive screenshots of the application.
- **Radar Charts** (`QuizResult.tsx` & `QuizDetail.tsx`): Built with Recharts. Optimized to prevent text clipping by scaling `outerRadius` to `60%` and adding balanced margins on both sides.

---

## 7. Installation & Deployment Guide

### Prerequisites
- Python 3.10+
- Node.js 18+
- Supabase Project

### 1. Database Initialization
Copy the contents of `supabase/schema.sql` and run the script in your Supabase SQL Editor. This sets up all tables, triggers, and security policies.

### 2. Backend Installation (FastAPI)
```bash
cd backend
python -m venv venv
# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in the `backend/` directory:
```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
GEMINI_API_KEY=your-google-gemini-api-key
```

Run the backend:
```bash
uvicorn main:app --reload
```

### 3. Frontend Installation (Vite + React)
```bash
cd ../frontend
npm install
```

Create a `.env` file in the `frontend/` directory:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:
```bash
npm run dev
```
Navigate to `http://localhost:5173/` in your browser.
