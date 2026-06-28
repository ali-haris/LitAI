from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from uuid import UUID

class ProfileCreate(BaseModel):
    name: str
    role: str
    institution: Optional[str] = None
    teacher_id: Optional[UUID] = None
    status: str

class ProfileResponse(BaseModel):
    id: UUID
    name: str
    role: str
    institution: Optional[str] = None
    status: str
    teacher_id: Optional[UUID] = None
    default_q_count: int
    learning_path: Optional[str] = None
    created_at: datetime
