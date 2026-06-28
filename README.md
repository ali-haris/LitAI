# LitAI 🧪

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini%20AI-8E75C2?style=for-the-badge&logo=google-gemini&logoColor=white)](https://ai.google.dev/)

LitAI is an advanced, AI-native educational platform designed to bridge the gap between classroom theory and real-world AI applications. It empowers educators with automated, scenario-based quiz generation and comprehensive student analytics, while providing students with a focused, gamified learning path and a prompt-engineering sandbox.

---

## 📖 Overview

In the rapidly evolving landscape of artificial intelligence, understanding foundational concepts like **hallucinations, bias, security, ethics, and privacy** is crucial. LitAI solves this by providing a unified, secure ecosystem:

1. **For Teachers**: An administrative control center to instantly spawn contextual AI assessments powered by **Google Gemini**, track class performance using multi-axis spider radar analytics, and compile custom recovery pathways.
2. **For Students**: A distraction-free learning hub featuring timed test windows, detailed results explanations, visual competency graphs, and the **Prompt Lab**—an interactive sandbox to hone prompt engineering skills.

---

## ✨ Features

### 👨‍🏫 Teacher Administration
- **AI-Powered Assessment Generator**: Generate scenario-based multiple-choice questions instantly from custom topics, targeting specific difficulty tiers, education levels, and formats.
- **Multidimensional Class Analytics**: Inspect cohort metrics through **Class Average Radar Charts** (mapping performance across AI subtopics) and student mark distribution bar graphs.
- **Roster & Status Controls**: Manage enrollment statuses (Pending, Approved, Rejected) and track individual metrics.
- **Generative Study Paths**: Instantly compile a personalized, actionable learning guide for any student based on recent evaluation performance.
- **Grade Sheet CSV Export**: Export comprehensive student records (Student Name, Email, Total Score, and subtopic percentages) in a clean CSV file.

### 🎓 Student Learning Hub
- **Immersive Quiz Viewport**: Safe, fullscreen timed test window with progress trackers and auto-submission thresholds to build test-taking confidence.
- **Personalized Competency Radar**: Track overall growth and pinpoint exact strengths/weaknesses across subtopics (e.g. *Bias*, *Hallucinations*, *Privacy*, *Safety*) in a custom spider chart.
- **Prompt Engineering Sandbox (Prompt Lab)**: Test prompt strategies and receive real-time, 5-axis criteria evaluations (clarity, specificity, context, safety, and formatting) along with generative improvement tips.
- **Historical Progress Charts**: View attempt timelines, scores history, and complete answer keys with explanations for past assessments.

---

## 📸 Interface Gallery

Here is a visual showcase of the LitAI application. Click to view the interactive gallery:
👉 **[App Screenshots Walkthrough](frontend/public/screenshots/README.md)**

| Login Page | Teacher Analytics Dashboard |
| :---: | :---: |
| ![Login Page](frontend/public/screenshots/login_page.png) | ![Teacher Dashboard](frontend/public/screenshots/teacher_quiz_analytics_custom.png) |

| Immersive Quiz Window | Student Radar Progress |
| :---: | :---: |
| ![Quiz Window](frontend/public/screenshots/student_quiz_take.png) | ![Student Progress](frontend/public/screenshots/student_progress.png) |

| Prompt Engineering Sandbox | Student Dashboard |
| :---: | :---: |
| ![Prompt Lab](frontend/public/screenshots/student_prompt_lab.png) | ![Student Dashboard](frontend/public/screenshots/student_dashboard.png) |

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 18, Vite
- **Language**: TypeScript
- **Styling**: Vanilla CSS, Tailwind CSS (for core utility components)
- **Animation**: Framer Motion (premium 3D carousel, liquid landing animations, spring-loaded deck transitions)
- **Charts**: Recharts (for responsive SVG radar/spider charts and bar graphs)

### Backend
- **Framework**: FastAPI (Python 3.10+)
- **WSGI Server**: Uvicorn
- **Object Schemas**: Pydantic v2
- **AI Core**: Google GenAI SDK (`gemini-1.5-flash` model)

### Database & Security
- **Platform**: Supabase
- **Database**: PostgreSQL (relational structure with constraints checks)
- **Security**: PostgreSQL Row Level Security (RLS) policies, JSON Web Token (JWT) authenticated endpoints

---

## 📁 Project Structure

```text
LitAI/
├── backend/                  # FastAPI Application
│   ├── core/                 # Auth middleware & Gemini AI integration
│   ├── models/               # Pydantic schemas
│   ├── routers/              # API endpoints (topics, quizzes, prompt lab, users)
│   ├── main.py               # Entrypoint
│   └── requirements.txt      # Python dependencies
│
├── frontend/                 # React Application (Vite + TypeScript)
│   ├── public/               # Static assets & screenshots gallery
│   ├── src/
│   │   ├── components/       # Reusable UI widgets & layouts
│   │   ├── lib/              # Supabase auth integrations
│   │   ├── pages/            # Views (Landing, Login, Dashboard, PromptLab, Progress)
│   │   ├── App.tsx           # Route paths definitions
│   │   └── index.css         # Core CSS variables and styles
│   └── package.json          # Node dependencies
│
└── supabase/
    └── schema.sql            # DB migrations, tables, triggers, and RLS policies
```

---

## 🚀 Setup & Installation

### Prerequisite Accounts
1. **Supabase**: Create a free PostgreSQL instance.
2. **Google AI Studio**: Retrieve a free API key for the Google Gemini API.

---

### Step 1: Database Initialization
1. Create a project in your **Supabase Dashboard**.
2. Navigate to the **SQL Editor** tab.
3. Copy the contents of `supabase/schema.sql` and run the script. This initializes the schema, binds RLS policies, and sets up auth profile triggers.

---

### Step 2: Backend Configuration (FastAPI)
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Set up a python virtual environment:
   ```bash
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file in the `backend/` directory and populate it:
   ```env
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_KEY=your-supabase-service-role-key
   GEMINI_API_KEY=your-gemini-api-key
   ```
5. Spin up the server:
   ```bash
   uvicorn main:app --reload
   ```
   The API documentation will be available at `http://127.0.0.1:8000/docs`.

---

### Step 3: Frontend Configuration (React)
1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `frontend/` directory and populate it:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   VITE_API_URL=http://127.0.0.1:8000
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/` in your browser.

---

## 🧪 Verification & Checks
- Run frontend type check and bundle compilation to verify code integrity:
  ```bash
  npm run build
  ```
- Run the API integration check suite:
  ```bash
  python backend/venv/Scripts/python.exe C:\Users\HA_ris\.gemini\antigravity\brain\2d9dc776-5e79-4f54-8bf4-a4c5863c77c8\scratch\integration_test.py
  ```

---

## 🤝 Contributing
Contributions are welcome! Please follow these steps:
1. Fork the project.
2. Create a feature branch: `git checkout -b feature/NewFeature`
3. Commit your changes: `git commit -m 'Add NewFeature'`
4. Push to the branch: `git push origin feature/NewFeature`
5. Open a Pull Request.

---

## 📄 License
Distributed under the MIT License. See `LICENSE` for more information.
