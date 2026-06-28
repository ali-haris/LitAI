from fastapi import APIRouter, Depends, HTTPException
from backend.core.auth import get_current_user, get_auth_user, supabase, require_teacher
from backend.models.user import ProfileCreate, ProfileResponse
from typing import List
from uuid import UUID
from pydantic import BaseModel

router = APIRouter(prefix="/users", tags=["users"])

class UpdateTeacherRequest(BaseModel):
    teacher_id: UUID

@router.post("/profile")
def create_profile(profile_data: ProfileCreate, current_auth_user=Depends(get_auth_user)):
    """
    Called by React immediately after Supabase auth.signUp
    We expect the token of the newly created user in the header.
    """
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")

    try:
        # Create profile record using the authenticated user's ID
        new_profile = {
            "id": current_auth_user.id,
            "name": profile_data.name,
            "role": profile_data.role,
            "institution": profile_data.institution,
            "teacher_id": str(profile_data.teacher_id) if profile_data.teacher_id else None,
            "status": profile_data.status
        }
        res = supabase.table("profiles").upsert(new_profile).execute()
        return res.data[0] if res.data else {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error creating profile: {str(e)}")

@router.get("/me", response_model=ProfileResponse)
def get_me(profile=Depends(get_current_user)):
    return profile

@router.get("/teachers", response_model=List[ProfileResponse])
def get_teachers():
    if not supabase:
        return []
    res = supabase.table("profiles").select("*").eq("role", "teacher").execute()
    return res.data

@router.patch("/student/teacher")
def update_student_teacher(req: UpdateTeacherRequest, current_user=Depends(get_current_user)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    if current_user.get("role") != "student":
        raise HTTPException(status_code=403, detail="Only students can update their teacher")
    
    try:
        res = supabase.table("profiles").update({
            "teacher_id": str(req.teacher_id),
            "status": "pending"  # reset status to pending for approval
        }).eq("id", current_user["id"]).execute()
        
        if not res.data:
            raise HTTPException(status_code=404, detail="Student profile not found")
        return res.data[0]
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error updating teacher: {str(e)}")

