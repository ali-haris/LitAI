from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from uuid import UUID

class TopicCreate(BaseModel):
    name: str
    description: Optional[str] = None

class TopicUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class TopicResponse(BaseModel):
    id: UUID
    teacher_id: UUID
    name: str
    description: Optional[str] = None
    created_at: datetime
