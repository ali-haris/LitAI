from fastapi import APIRouter, Depends, HTTPException
from backend.core.auth import require_student, supabase
from backend.core.ai import evaluate_prompt
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/student/prompt-lab", tags=["prompt_lab"])

class PromptEvaluateRequest(BaseModel):
    prompt_text: str

@router.post("/evaluate")
def evaluate_student_prompt(req: PromptEvaluateRequest, profile=Depends(require_student)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
        
    if not req.prompt_text.strip():
        raise HTTPException(status_code=400, detail="Prompt text cannot be empty")
        
    try:
        # Call Gemini to evaluate prompt
        eval_res = evaluate_prompt(req.prompt_text)
        
        # Save evaluation to prompt_attempts table
        attempt_record = {
            "student_id": profile["id"],
            "prompt_text": req.prompt_text,
            "clarity": eval_res.get("clarity", 0),
            "specificity": eval_res.get("specificity", 0),
            "context": eval_res.get("context", 0),
            "safety_awareness": eval_res.get("safety_awareness", 0),
            "format_instruction": eval_res.get("format_instruction", 0),
            "overall_score": eval_res.get("overall_score", 0),
            "improved_prompt": eval_res.get("improved_prompt", ""),
            "what_worked": eval_res.get("what_worked", []),
            "needs_improvement": eval_res.get("needs_improvement", []),
            "improvement_explanation": eval_res.get("improvement_explanation", "")
        }
        
        res = supabase.table("prompt_attempts").insert(attempt_record).execute()
        return res.data[0] if res.data else eval_res
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error evaluating prompt: {str(e)}")

@router.get("/history")
def get_prompt_history(profile=Depends(require_student)):
    if not supabase:
        return []
    res = supabase.table("prompt_attempts").select("*").eq("student_id", profile["id"]).order("created_at", desc=True).execute()
    return res.data
