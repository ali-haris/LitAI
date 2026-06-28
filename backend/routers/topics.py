from fastapi import APIRouter, Depends, HTTPException
from backend.core.auth import get_current_user, require_teacher, supabase
from backend.models.topic import TopicCreate, TopicUpdate, TopicResponse
from typing import List

router = APIRouter(prefix="/topics", tags=["topics"])

@router.get("", response_model=List[TopicResponse])
def get_topics(profile=Depends(require_teacher)):
    if not supabase:
        return []
    res = supabase.table("topics").select("*").eq("teacher_id", profile["id"]).execute()
    return res.data

@router.post("", response_model=TopicResponse)
def create_topic(topic: TopicCreate, profile=Depends(require_teacher)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    
    new_topic = {
        "teacher_id": profile["id"],
        "name": topic.name,
        "description": topic.description
    }
    res = supabase.table("topics").insert(new_topic).execute()
    return res.data[0]

@router.patch("/{topic_id}", response_model=TopicResponse)
def update_topic(topic_id: str, topic: TopicUpdate, profile=Depends(require_teacher)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
        
    update_data = {k: v for k, v in topic.model_dump().items() if v is not None}
    res = supabase.table("topics").update(update_data).eq("id", topic_id).eq("teacher_id", profile["id"]).execute()
    
    if not res.data:
        raise HTTPException(status_code=404, detail="Topic not found or unauthorized")
    return res.data[0]

@router.delete("/{topic_id}")
def delete_topic(topic_id: str, profile=Depends(require_teacher)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
        
    # 1. Fetch all quizzes for this topic
    quizzes_res = supabase.table("quizzes").select("id").eq("topic_id", topic_id).execute()
    quizzes = quizzes_res.data
    
    if quizzes:
        quiz_ids = [q["id"] for q in quizzes]
        
        # 2. Bulk delete quiz attempts for these quizzes
        supabase.table("quiz_attempts").delete().in_("quiz_id", quiz_ids).execute()
        
        # 3. Bulk delete questions for these quizzes
        supabase.table("questions").delete().in_("quiz_id", quiz_ids).execute()
        
        # 4. Bulk delete quizzes for this topic
        supabase.table("quizzes").delete().eq("topic_id", topic_id).execute()
        
    # 5. Delete the topic itself
    res = supabase.table("topics").delete().eq("id", topic_id).eq("teacher_id", profile["id"]).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Topic not found or unauthorized")
    return {"status": "deleted"}

