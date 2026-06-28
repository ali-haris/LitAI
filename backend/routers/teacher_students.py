from fastapi import APIRouter, Depends, HTTPException
from backend.core.auth import require_teacher, supabase
from backend.core.ai import generate_learning_path
from pydantic import BaseModel

router = APIRouter(prefix="/teacher/students", tags=["teacher_students"])

@router.get("")
def get_students(profile=Depends(require_teacher)):
    if not supabase: return []
    # Students are users with role='student' assigned to this teacher
    res = supabase.table("profiles").select("*").eq("role", "student").eq("teacher_id", profile["id"]).execute()
    students = res.data

    # Let's enrich with basic stats (total attempts, average score)
    student_ids = [s["id"] for s in students]
    if student_ids:
        attempts_res = supabase.table("quiz_attempts").select("student_id, score").in_("student_id", student_ids).execute()
        attempts = attempts_res.data
        
        for s in students:
            s_attempts = [a for a in attempts if a["student_id"] == s["id"]]
            s["total_attempts"] = len(s_attempts)
            if s_attempts:
                s["average_score"] = int(sum(a["score"] for a in s_attempts) / len(s_attempts))
            else:
                s["average_score"] = 0

    return students

@router.get("/stats")
def get_teacher_stats(profile=Depends(require_teacher)):
    if not supabase: 
        return {
            "total_students": 0, 
            "pending_approvals": 0, 
            "total_topics": 0, 
            "quizzes_published": 0, 
            "recent_attempts": []
        }
    
    # 1. Fetch students assigned to this teacher
    students_res = supabase.table("profiles").select("id, status").eq("role", "student").eq("teacher_id", profile["id"]).execute()
    students = students_res.data
    total_students = len(students)
    pending_approvals = sum(1 for s in students if s["status"] == "pending")
    
    # 2. Fetch topics
    topics_res = supabase.table("topics").select("id").eq("teacher_id", profile["id"]).execute()
    topic_ids = [t["id"] for t in topics_res.data]
    total_topics = len(topic_ids)
    
    # 3. Fetch quizzes
    quizzes_published = 0
    recent_attempts = []
    if topic_ids:
        quizzes_res = supabase.table("quizzes").select("id, status").in_("topic_id", topic_ids).execute()
        quizzes_published = sum(1 for q in quizzes_res.data if q["status"] == "published")
        quiz_ids = [q["id"] for q in quizzes_res.data]
        
        # 4. Fetch recent quiz attempts
        if quiz_ids:
            attempts_res = supabase.table("quiz_attempts").select("*, profiles(name), quizzes(title)").in_("quiz_id", quiz_ids).order("submitted_at", desc=True).limit(50).execute()
            recent_attempts = [a for a in (attempts_res.data or []) if a.get("profiles") is not None][:5]
            
    return {
        "total_students": total_students,
        "pending_approvals": pending_approvals,
        "total_topics": total_topics,
        "quizzes_published": quizzes_published,
        "recent_attempts": recent_attempts
    }

@router.get("/{student_id}")
def get_student_details(student_id: str, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    student_res = supabase.table("profiles").select("*").eq("id", student_id).eq("teacher_id", profile["id"]).single().execute()
    if not student_res.data:
        raise HTTPException(status_code=404, detail="Student not found")
        
    student = student_res.data
    
    # Get all attempts
    attempts_res = supabase.table("quiz_attempts").select("*, quizzes(title, topic_id, topics(name))").eq("student_id", student_id).order("submitted_at", desc=True).execute()
    attempts = attempts_res.data
    
    total_attempts = len(attempts)
    avg_score = int(sum(a["score"] for a in attempts) / total_attempts) if total_attempts > 0 else 0
    
    return {
        "student": student,
        "stats": {
            "total_attempts": total_attempts,
            "average_score": avg_score
        },
        "recent_activity": attempts[:10] # send the 10 most recent
    }

@router.post("/{student_id}/learning-path")
def generate_student_learning_path(student_id: str, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    # 1. Fetch Student Name (must belong to this teacher)
    student_res = supabase.table("profiles").select("name").eq("id", student_id).eq("teacher_id", profile["id"]).single().execute()
    if not student_res.data:
        raise HTTPException(status_code=404, detail="Student not found")
    student_name = student_res.data["name"]
    
    # 2. Fetch recent performance data
    attempts_res = supabase.table("quiz_attempts").select("score, quizzes(title, topics(name))").eq("student_id", student_id).order("submitted_at", desc=True).limit(10).execute()
    
    if not attempts_res.data:
        raise HTTPException(status_code=400, detail="Not enough data to generate learning path")
        
    # Clean up the data shape for Gemini
    performance_data = []
    for a in attempts_res.data:
        performance_data.append({
            "quiz_title": a["quizzes"]["title"],
            "topic": a["quizzes"]["topics"]["name"] if a["quizzes"].get("topics") else "Unknown",
            "score": a["score"]
        })
        
    # 3. Call Gemini
    try:
        learning_path = generate_learning_path(student_name, performance_data)
        # Save generated learning path to draft
        supabase.table("profiles").update({"learning_path_draft": learning_path}).eq("id", student_id).eq("teacher_id", profile["id"]).execute()
        return {"learning_path_markdown": learning_path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class LearningPathUpdateRequest(BaseModel):
    learning_path_markdown: str

@router.patch("/{student_id}/learning-path")
def update_student_learning_path(student_id: str, req: LearningPathUpdateRequest, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    res = supabase.table("profiles").update({"learning_path_draft": req.learning_path_markdown}).eq("id", student_id).eq("teacher_id", profile["id"]).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"status": "updated"}

@router.post("/{student_id}/learning-path/approve")
def approve_student_learning_path(student_id: str, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    # Fetch the draft
    student_res = supabase.table("profiles").select("learning_path_draft").eq("id", student_id).eq("teacher_id", profile["id"]).single().execute()
    if not student_res.data or not student_res.data.get("learning_path_draft"):
        raise HTTPException(status_code=400, detail="No draft learning path to approve")
        
    draft = student_res.data["learning_path_draft"]
    
    # Save draft into the active learning_path column
    res = supabase.table("profiles").update({"learning_path": draft}).eq("id", student_id).eq("teacher_id", profile["id"]).execute()
    return {"status": "approved", "learning_path": draft}

@router.post("/{student_id}/approve")
@router.post("/{student_id}/approved")
def approve_student(student_id: str, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    res = supabase.table("profiles").update({"status": "approved"}).eq("id", student_id).eq("teacher_id", profile["id"]).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"status": "approved"}

@router.post("/{student_id}/reject")
@router.post("/{student_id}/rejected")
def reject_student(student_id: str, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    res = supabase.table("profiles").update({"status": "rejected"}).eq("id", student_id).eq("teacher_id", profile["id"]).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"status": "rejected"}

@router.post("/{student_id}/remove")
def remove_student(student_id: str, profile=Depends(require_teacher)):
    """Remove student by clearing their teacher_id assignment."""
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    # We clear the teacher_id and reset status to pending to disassociate the student
    res = supabase.table("profiles").update({"teacher_id": None, "status": "pending"}).eq("id", student_id).eq("teacher_id", profile["id"]).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Student not found or not assigned to you")
    return {"status": "removed"}


