from fastapi import APIRouter, Depends, HTTPException
from backend.core.auth import get_current_user, require_student, supabase
from backend.models.student_quiz import QuizAttemptCreate, QuizAttemptResponse
from typing import List

router = APIRouter(prefix="/student", tags=["student_quizzes"])

@router.get("/quizzes")
def get_student_quizzes(profile=Depends(require_student)):
    """All published quizzes from the student's teacher, grouped by topic."""
    if not supabase: return []
    
    # Check if student has a teacher assigned
    if not profile.get("teacher_id"):
        return []
        
    # Get topics assigned to this student (via their teacher_id)
    topics_res = supabase.table("topics").select("*").eq("teacher_id", profile["teacher_id"]).execute()
    topics = topics_res.data
    
    if not topics: return []
    
    topic_ids = [t["id"] for t in topics]
    
    # Get published quizzes for these topics
    quizzes_res = supabase.table("quizzes").select("*").in_("topic_id", topic_ids).eq("status", "published").execute()
    quizzes = quizzes_res.data
    
    # Also fetch the student's attempts to know status (Not Started, Completed, In Progress)
    attempts_res = supabase.table("quiz_attempts").select("quiz_id, score").eq("student_id", profile["id"]).execute()
    attempts = attempts_res.data
    
    # Group quizzes by topic
    grouped = []
    for t in topics:
        topic_quizzes = [q for q in quizzes if q["topic_id"] == t["id"]]
        if not topic_quizzes: continue
        
        # Attach status to quizzes
        for q in topic_quizzes:
            q_attempts = [a for a in attempts if a["quiz_id"] == q["id"]]
            if not q_attempts:
                q["student_status"] = "Not Started"
                q["best_score"] = None
            else:
                q["student_status"] = "Completed"
                q["best_score"] = max([a["score"] for a in q_attempts])
                
        grouped.append({
            "topic": t,
            "quizzes": topic_quizzes
        })
        
    return grouped

@router.get("/quizzes/{quiz_id}")
def get_quiz_detail(quiz_id: str, profile=Depends(require_student)):
    """Get quiz details and its questions for taking."""
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    quiz_res = supabase.table("quizzes").select("*").eq("id", quiz_id).single().execute()
    if not quiz_res.data:
        raise HTTPException(status_code=404, detail="Quiz not found")
        
    questions_res = supabase.table("questions").select("*").eq("quiz_id", quiz_id).order("order_index").execute()
    
    # Depending on settings, we might hide the correct_answer until submission,
    # but since validation happens on the backend, it's safer to strip it from the payload
    # sent to the student so they can't cheat by inspecting network traffic.
    clean_questions = []
    for q in questions_res.data:
        q_clean = {k: v for k, v in q.items() if k not in ("correct_answer", "explanation")}
        clean_questions.append(q_clean)
        
    return {
        "quiz": quiz_res.data,
        "questions": clean_questions
    }

@router.post("/quizzes/{quiz_id}/attempt", response_model=QuizAttemptResponse)
def submit_quiz_attempt(quiz_id: str, attempt: QuizAttemptCreate, profile=Depends(require_student)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    # 1. Fetch questions to score
    questions_res = supabase.table("questions").select("id, correct_answer").eq("quiz_id", quiz_id).execute()
    questions = questions_res.data
    
    if not questions:
        raise HTTPException(status_code=400, detail="Quiz has no questions")
        
    # 2. Calculate score
    correct_count = 0
    total = len(questions)
    
    for q in questions:
        q_id_str = str(q["id"])
        if q_id_str in attempt.answers:
            if attempt.answers[q_id_str] == q["correct_answer"]:
                correct_count += 1
                
    score_percentage = int((correct_count / total) * 100)
    
    # 3. Determine attempt number
    past_attempts_res = supabase.table("quiz_attempts").select("id").eq("quiz_id", quiz_id).eq("student_id", profile["id"]).execute()
    attempt_number = len(past_attempts_res.data) + 1
    
    # 4. Save attempt
    new_attempt = {
        "quiz_id": quiz_id,
        "student_id": profile["id"],
        "answers": attempt.answers,
        "score": score_percentage,
        "time_seconds": attempt.time_seconds,
        "attempt_number": attempt_number
    }
    
    res = supabase.table("quiz_attempts").insert(new_attempt).execute()
    return res.data[0]

@router.get("/quizzes/{quiz_id}/attempts")
def get_quiz_attempts(quiz_id: str, profile=Depends(require_student)):
    if not supabase: return []
    res = supabase.table("quiz_attempts").select("*").eq("quiz_id", quiz_id).eq("student_id", profile["id"]).order("submitted_at", desc=True).execute()
    return res.data

@router.get("/quizzes/{quiz_id}/results")
def get_quiz_results(quiz_id: str, profile=Depends(require_student)):
    """Get quiz details with correct answers and explanations, but only if student has completed at least one attempt."""
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    # 1. Verify student has completed at least one attempt
    attempts_res = supabase.table("quiz_attempts").select("id").eq("quiz_id", quiz_id).eq("student_id", profile["id"]).execute()
    if not attempts_res.data:
        raise HTTPException(status_code=403, detail="You must attempt the quiz first before viewing results.")
        
    # 2. Fetch the quiz
    quiz_res = supabase.table("quizzes").select("*").eq("id", quiz_id).single().execute()
    if not quiz_res.data:
        raise HTTPException(status_code=404, detail="Quiz not found")
        
    # 3. Fetch questions with correct_answer and explanation
    questions_res = supabase.table("questions").select("*").eq("quiz_id", quiz_id).order("order_index").execute()
    
    return {
        "quiz": quiz_res.data,
        "questions": questions_res.data
    }

@router.get("/stats")
def get_student_dashboard_stats(profile=Depends(require_student)):
    if not supabase: return {"total_attempts": 0, "average_score": 0, "total_prompts": 0, "recent_attempts": []}
    
    # Fetch all attempts
    attempts_res = supabase.table("quiz_attempts").select("*, quizzes(title)").eq("student_id", profile["id"]).order("submitted_at", desc=True).execute()
    attempts = attempts_res.data
    
    total_attempts = len(attempts)
    average_score = int(sum(a["score"] for a in attempts) / total_attempts) if total_attempts > 0 else 0
    
    # Fetch prompt attempts count
    prompts_res = supabase.table("prompt_attempts").select("id").eq("student_id", profile["id"]).execute()
    total_prompts = len(prompts_res.data)
    
    return {
        "total_attempts": total_attempts,
        "average_score": average_score,
        "total_prompts": total_prompts,
        "recent_attempts": attempts[:5]
    }
