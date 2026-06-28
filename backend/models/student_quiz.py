from pydantic import BaseModel
from typing import List, Dict
from uuid import UUID

class QuizAttemptCreate(BaseModel):
    answers: Dict[str, int] # question_index or question_id string mapped to selected option index
    time_seconds: int

class QuizAttemptResponse(BaseModel):
    id: UUID
    quiz_id: UUID
    student_id: UUID
    answers: Dict[str, int]
    score: int
    time_seconds: int
    attempt_number: int
