from supabase import create_client, Client
from fastapi import Header, HTTPException, Depends
from backend.core.config import settings

if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_KEY:
    # We will instantiate a dummy client if keys are not available during initial dev
    supabase = None
else:
    supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)

def get_auth_user(authorization: str = Header(...)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase client not initialized")
        
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid token header")
        
    token = authorization.replace("Bearer ", "")
    try:
        response = supabase.auth.get_user(token)
        user = response.user
        if not user:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        return user
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid or expired token: {str(e)}")

def get_current_user(authorization: str = Header(...)):
    user = get_auth_user(authorization)
    try:
        # Fetch profile for role + status
        profile_res = supabase.table("profiles").select("*").eq("id", user.id).execute()
        if profile_res.data:
            return profile_res.data[0]
            
        # Fallback: Profile is missing! Let's auto-create it from user metadata.
        meta = user.user_metadata or {}
        new_profile = {
            "id": user.id,
            "name": meta.get("name") or user.email.split("@")[0],
            "role": meta.get("role") or "student",
            "institution": meta.get("institution"),
            "teacher_id": meta.get("teacher_id") if meta.get("teacher_id") else None,
            "status": meta.get("status") or ("approved" if meta.get("role") == "teacher" else "pending")
        }
        res = supabase.table("profiles").insert(new_profile).execute()
        if res.data:
            return res.data[0]
        raise Exception("Could not auto-create profile")
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid or expired token: {str(e)}")

def require_teacher(profile=Depends(get_current_user)):
    if profile.get("role") != "teacher":
        raise HTTPException(status_code=403, detail="Teacher access required")
    return profile

def require_student(profile=Depends(get_current_user)):
    if profile.get("role") != "student":
        raise HTTPException(status_code=403, detail="Student access required")
    if profile.get("status") != "approved":
        raise HTTPException(status_code=403, detail="Account pending approval")
    return profile
