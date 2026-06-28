from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from uuid import UUID

class QuizCreate(BaseModel):
    title: str
    num_questions: int = 20
    retake_policy: str = 'unlimited'
    max_retakes: Optional[int] = None
    show_answers: bool = True
    time_limit_mins: Optional[int] = None

class QuizUpdate(BaseModel):
    title: Optional[str] = None
    num_questions: Optional[int] = None
    retake_policy: Optional[str] = None
    max_retakes: Optional[int] = None
    show_answers: Optional[bool] = None
    time_limit_mins: Optional[int] = None

class QuizResponse(BaseModel):
    id: UUID
    topic_id: UUID
    title: str
    num_questions: int
    retake_policy: str
    max_retakes: Optional[int] = None
    show_answers: bool
    status: str
    time_limit_mins: Optional[int] = None
    created_at: datetime

class QuestionGenerateRequest(BaseModel):
    pass # Generation config uses quiz settings directly

class QuestionRegenerateRequest(BaseModel):
    existing_question: str

class QuestionResponse(BaseModel):
    id: UUID
    quiz_id: UUID
    question_text: str
    options: List[str]
    correct_answer: int
    explanation: Optional[str] = None
    subtopic: Optional[str] = 'General'
    order_index: int
    created_at: datetime

