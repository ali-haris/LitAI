from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from backend.core.config import settings
from backend.core.auth import get_current_user
from backend.routers import users, topics, quizzes, student_quizzes, teacher_students, prompt_lab

app = FastAPI(title="LitAI API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.get("/users/me")
def get_me(profile=Depends(get_current_user)):
    return profile

app.include_router(users.router)
app.include_router(topics.router)
app.include_router(quizzes.router)
app.include_router(student_quizzes.router)
app.include_router(teacher_students.router)
app.include_router(prompt_lab.router)
