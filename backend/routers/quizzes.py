from fastapi import APIRouter, Depends, HTTPException
from backend.core.auth import get_current_user, require_teacher, require_student, supabase
from backend.models.quiz import QuizCreate, QuizUpdate, QuizResponse, QuestionRegenerateRequest
from backend.core.ai import generate_quiz_questions, regenerate_single_question
from pydantic import BaseModel
from typing import Optional

router = APIRouter(tags=["quizzes"])

class QuizGenerationRequest(BaseModel):
    quiz_title: str
    num_questions: int
    difficulty: str = "auto"
    education_level: str = "Undergraduate / Bachelor's"
    quiz_purpose: str = "Revision / Exam Prep"
    question_style: str = "Scenario-based"
    additional_instructions: Optional[str] = None

# Teacher endpoints
@router.get("/topics/{topic_id}/quizzes", response_model=list[QuizResponse])
def get_quizzes(topic_id: str, profile=Depends(require_teacher)):
    if not supabase: return []
    res = supabase.table("quizzes").select("*").eq("topic_id", topic_id).execute()
    return res.data

@router.post("/topics/{topic_id}/quizzes", response_model=QuizResponse)
def create_quiz(topic_id: str, quiz: QuizCreate, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    new_quiz = {
        "topic_id": topic_id,
        "title": quiz.title,
        "num_questions": quiz.num_questions,
        "retake_policy": quiz.retake_policy,
        "max_retakes": quiz.max_retakes,
        "show_answers": quiz.show_answers,
        "time_limit_mins": quiz.time_limit_mins,
        "status": "draft"
    }
    res = supabase.table("quizzes").insert(new_quiz).execute()
    return res.data[0]

@router.post("/topics/{topic_id}/quizzes/generate")
def generate_questions_for_topic(topic_id: str, req: QuizGenerationRequest, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    # 1. Fetch topic name
    topic_res = supabase.table("topics").select("name").eq("id", topic_id).eq("teacher_id", profile["id"]).single().execute()
    if not topic_res.data:
        raise HTTPException(status_code=404, detail="Topic not found")
        
    topic_name = topic_res.data["name"]
    
    # 2. Call Gemini
    try:
        questions = generate_quiz_questions(
            topic_name=topic_name,
            quiz_title=req.quiz_title,
            num_questions=req.num_questions,
            difficulty=req.difficulty,
            education_level=req.education_level,
            quiz_purpose=req.quiz_purpose,
            question_style=req.question_style,
            additional_instructions=req.additional_instructions
        )
        return questions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/quizzes/{quiz_id}/regenerate-question")
def regenerate_question(quiz_id: str, req: QuestionRegenerateRequest, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    # 1. Get quiz and topic
    quiz_res = supabase.table("quizzes").select("topic_id").eq("id", quiz_id).single().execute()
    if not quiz_res.data:
        raise HTTPException(status_code=404, detail="Quiz not found")
        
    topic_res = supabase.table("topics").select("name").eq("id", quiz_res.data["topic_id"]).single().execute()
    topic_name = topic_res.data["name"]
    
    # 2. Call Gemini with quiz context
    try:
        new_q = regenerate_single_question(
            topic_name=topic_name, 
            existing_question=req.existing_question,
            difficulty=getattr(req, 'difficulty', 'auto'),
            education_level=getattr(req, 'education_level', "Undergraduate / Bachelor's"),
            question_style=getattr(req, 'question_style', 'Scenario-based')
        )
        return new_q
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/quizzes/{quiz_id}/questions")
def save_questions(quiz_id: str, questions: list[dict], profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    records = []
    for i, q in enumerate(questions):
        records.append({
            "quiz_id": quiz_id,
            "question_text": q["question"],
            "options": q["options"],
            "correct_answer": q["correct_answer"],
            "explanation": q.get("explanation"),
            "subtopic": q.get("subtopic", "General"),
            "order_index": i
        })
        
    res = supabase.table("questions").insert(records).execute()
    return {"status": "ok", "count": len(res.data)}

@router.patch("/quizzes/{quiz_id}/publish")
def publish_quiz(quiz_id: str, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    res = supabase.table("quizzes").update({"status": "published"}).eq("id", quiz_id).execute()
    return res.data[0]

@router.delete("/quizzes/{quiz_id}")
def delete_quiz(quiz_id: str, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    res = supabase.table("quizzes").delete().eq("id", quiz_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return {"status": "deleted"}

@router.get("/quizzes/{quiz_id}/analytics")
def get_quiz_analytics(quiz_id: str, profile=Depends(require_teacher)):
    if not supabase: raise HTTPException(status_code=500, detail="Supabase error")
    
    # 1. Fetch questions to map subtopics
    questions_res = supabase.table("questions").select("id, correct_answer, subtopic").eq("quiz_id", quiz_id).execute()
    questions = questions_res.data or []
    
    # 2. Fetch attempts (filtering out attempts from deleted students)
    attempts_res = supabase.table("quiz_attempts").select("student_id, answers, score, submitted_at, profiles(name)").eq("quiz_id", quiz_id).execute()
    attempts = [a for a in (attempts_res.data or []) if a.get("profiles") is not None]
    
    if not questions or not attempts:
        return {
            "radar_data": [],
            "bar_data": [],
            "student_breakdown": []
        }
        
    # Map questions by ID
    q_map = {
        str(q["id"]): {
            "correct": q["correct_answer"],
            "subtopic": q.get("subtopic") or "General"
        } for q in questions
    }
    
    # Get all unique subtopics in the quiz
    all_subtopics = sorted(list(set(q_map[qid]["subtopic"] for qid in q_map)))
    
    # Calculate subtopic performance across all attempts (class average)
    subtopic_stats = {}
    for a in attempts:
        answers = a.get("answers") or {}
        for q_id, q_info in q_map.items():
            subt = q_info["subtopic"]
            if subt not in subtopic_stats:
                subtopic_stats[subt] = {"correct": 0, "total": 0}
            subtopic_stats[subt]["total"] += 1
            if q_id in answers and answers[q_id] == q_info["correct"]:
                subtopic_stats[subt]["correct"] += 1
                
    radar_data = []
    for subt, stats in subtopic_stats.items():
        avg_pct = int((stats["correct"] / stats["total"]) * 100) if stats["total"] > 0 else 0
        radar_data.append({
            "subtopic": subt,
            "score": avg_pct
        })
        
    # Student scores for bar graph & CSV breakdown (best score per student)
    # First, load user emails from auth admin
    email_map = {}
    try:
        auth_users = supabase.auth.admin.list_users()
        email_map = {u.id: u.email for u in auth_users}
    except Exception as e:
        print("Failed to fetch auth emails:", e)
        
    student_best_attempts = {}
    for a in attempts:
        student_id = a["student_id"]
        score = a["score"]
        if student_id not in student_best_attempts or score > student_best_attempts[student_id]["score"]:
            student_best_attempts[student_id] = a
            
    bar_data = []
    student_breakdown = []
    
    for student_id, best_attempt in student_best_attempts.items():
        s_name = best_attempt["profiles"]["name"] if best_attempt.get("profiles") else "Student"
        total_score = best_attempt["score"]
        email = email_map.get(student_id) or "N/A"
        
        # Calculate subtopic breakdown for this student's best attempt
        student_answers = best_attempt.get("answers") or {}
        student_subtopic_counts = {subt: {"correct": 0, "total": 0} for subt in all_subtopics}
        
        for q_id, q_info in q_map.items():
            subt = q_info["subtopic"]
            student_subtopic_counts[subt]["total"] += 1
            if q_id in student_answers and student_answers[q_id] == q_info["correct"]:
                student_subtopic_counts[subt]["correct"] += 1
                
        subtopic_scores = {}
        for subt in all_subtopics:
            stats = student_subtopic_counts[subt]
            subtopic_scores[subt] = int((stats["correct"] / stats["total"]) * 100) if stats["total"] > 0 else 0
            
        bar_data.append({
            "student_name": s_name,
            "score": total_score
        })
        
        student_breakdown.append({
            "student_name": s_name,
            "student_email": email,
            "total_score": total_score,
            "subtopic_scores": subtopic_scores
        })
        
    return {
        "radar_data": radar_data,
        "bar_data": bar_data,
        "student_breakdown": student_breakdown
    }

