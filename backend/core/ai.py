from google import genai
from google.genai import types
from backend.core.config import settings
import json

if settings.GEMINI_API_KEY:
    client = genai.Client(api_key=settings.GEMINI_API_KEY)
else:
    client = None


def _parse_json_response(response_text: str) -> dict | list:
    """Strips markdown fences and parses the Gemini response as JSON."""
    text = response_text.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError as e:
        raise Exception(f"Failed to parse Gemini response as JSON: {e}\nRaw text: {text[:500]}")


def generate_quiz_questions(
    topic_name: str, 
    quiz_title: str, 
    num_questions: int, 
    difficulty: str = "auto",
    education_level: str = "Undergraduate / Bachelor's",
    quiz_purpose: str = "Revision / Exam Prep",
    question_style: str = "Scenario-based",
    additional_instructions: str = None
) -> list:
    """Generates a full set of multiple-choice quiz questions using Gemini."""
    if not client:
        raise Exception("Gemini client not initialized")
        
    if difficulty != "auto":
        difficulty_line = f"- Difficulty: {difficulty.upper()} — all questions must match this complexity tier."
    else:
        difficulty_line = "- Difficulty: BALANCED MIX — include roughly equal proportions of easy, medium, and hard questions."

    extra_block = ""
    if additional_instructions and additional_instructions.strip():
        extra_block = f"\n## Additional Teacher Instructions\n{additional_instructions.strip()}"

    prompt = f"""You are a senior assessment designer specializing in AI literacy and technology education. Your task is to create a rigorous, pedagogically sound multiple-choice assessment.

## Assessment Configuration
- Course / Topic: "{topic_name}"
- Assessment Title: "{quiz_title}"
- Target Audience: {education_level}
- Purpose: {quiz_purpose}
- Question Style: {question_style}
{difficulty_line}
- Total Questions: {num_questions}
{extra_block}

## Question Requirements
Generate exactly {num_questions} questions. For EACH question:

1. **Alignment**: The question must directly test knowledge relevant to "{quiz_title}" within the broader topic of "{topic_name}".
2. **Style**: Follow the "{question_style}" format strictly:
   - "Scenario-based" → Present a realistic workplace, research, or classroom situation before asking the question.
   - "Conceptual" → Test theoretical understanding of definitions, principles, or frameworks.
   - "Applied" → Test practical execution, implementation steps, or tool usage.
   - "Mixed" → Vary styles across questions.
3. **Options**: Provide exactly 4 options (A, B, C, D). All distractors must be plausible but clearly distinguishable from the correct answer.
4. **Correct Answer**: Exactly one unambiguously correct answer per question, indicated by a 0-based index (0=A, 1=B, 2=C, 3=D).
5. **Explanation**: A clear, concise 1–2 sentence explanation of why the correct answer is right and why the most tempting distractor is wrong.
6. **Subtopic**: Assign each question a short subtopic label (1–3 words) representing the specific concept tested. Examples: "Bias", "Hallucination", "Privacy", "Safety", "Ethics", "Evaluation", "Prompt Design", "Fine-Tuning", "Tokenization". Use 3–5 distinct subtopics across the quiz for radar chart analysis. Never use generic labels like "General" or repeat the course topic name.

## Quality Guardrails
- Do NOT use "All of the above", "None of the above", or "Both A and B" as options.
- Do NOT write trick questions or deliberately misleading stems.
- Do NOT repeat similar question stems — each question must test a distinct concept or angle.
- Randomize the position of the correct answer across questions (do not always place it as option A).
- Ensure distractors reflect common misconceptions, not obviously wrong filler.

## Output Format
Return ONLY a valid JSON array — no preamble, no commentary, no markdown fences:
[
  {{
    "question": "Full question text here",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": 0,
    "explanation": "Why A is correct and why the top distractor is wrong.",
    "subtopic": "Bias"
  }}
]"""

    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.5,
        )
    )
    
    return _parse_json_response(response.text)


def regenerate_single_question(
    topic_name: str, 
    existing_question: str,
    difficulty: str = "auto",
    education_level: str = "Undergraduate / Bachelor's",
    question_style: str = "Scenario-based"
) -> dict:
    """Generates a single replacement question that covers a different angle than the original."""
    if not client:
        raise Exception("Gemini client not initialized")

    if difficulty != "auto":
        difficulty_line = f"- Difficulty: {difficulty.upper()}"
    else:
        difficulty_line = "- Difficulty: MEDIUM"
        
    prompt = f"""You are a senior assessment designer. Generate ONE new multiple-choice question for the course "{topic_name}".

## Context
{difficulty_line}
- Target Audience: {education_level}
- Question Style: {question_style}

## Constraint — Must Differ From This Existing Question
"{existing_question}"

Your new question MUST:
- Test a genuinely different concept, subtopic, or angle — not just rephrase the above.
- Follow all standard quality rules: 4 plausible options, one unambiguous correct answer (0-based index), clear 1–2 sentence explanation.
- Assign a short subtopic label (1–3 words) for the specific concept tested.
- NOT use "All/None of the above" options or trick wording.

## Output Format
Return ONLY valid JSON — no preamble, no commentary:
{{
  "question": "Full question text",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correct_answer": 0,
  "explanation": "Why the correct answer is right.",
  "subtopic": "Specific Subtopic"
}}"""

    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.5,
        )
    )
    
    return _parse_json_response(response.text)


def generate_learning_path(student_name: str, performance_data: list) -> str:
    """Generates a personalized, concise learning roadmap using Gemini based on student quiz performance."""
    if not client:
        raise Exception("Gemini client not initialized")
        
    prompt = f"""You are a supportive, expert AI tutor creating a personalized study plan.

## Student
Name: {student_name}

## Recent Quiz Performance
Each entry contains: "quiz_title" (assessment name), "topic" (course subject), and "score" (percentage 0–100).
{json.dumps(performance_data, indent=2)}

## Instructions
Generate a concise, actionable Learning Path in clean markdown. Be warm and encouraging in tone — this is displayed on the student's dashboard. Stay under 200 words. Structure your response with exactly these sections:

### 🎯 Priority Focus Area
Identify the single weakest area from their scores. Explain in 1 sentence why this needs attention and what concept to review first.

### 💪 Strengths
List 1–2 specific things they did well (reference their highest-scoring quiz topics).

### 🛠️ Action Steps
Provide 3 concrete, specific study actions. Each should be a single sentence starting with a verb (e.g., "Review…", "Practice…", "Watch…"). Avoid generic advice like "study more".

### 📚 Suggested Resources
Recommend 1–2 specific types of resources (e.g., "Search for interactive tutorials on [topic]", "Review lecture notes on [concept]").

Use GitHub-flavored markdown with bold text for emphasis. Keep each section to 2–3 lines maximum. Do not write an essay or add unnecessary filler."""

    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0.7,
        )
    )
    
    return response.text.strip()


def evaluate_prompt(prompt_text: str) -> dict:
    """Evaluates a student-written prompt across 5 key dimensions with detailed rubric scoring."""
    if not client:
        raise Exception("Gemini client not initialized")
        
    prompt = f"""You are an expert AI prompt engineering instructor evaluating a student's prompt in an educational setting. Be constructive and encouraging — your goal is to help the student improve.

## Student's Prompt to Evaluate
\"\"\"{prompt_text}\"\"\"

## Scoring Rubric
Score each dimension from 0 to 100 using this scale:
- 0–25 (Poor): The dimension is absent or fundamentally flawed.
- 26–50 (Basic): Minimal effort shown; significant room for improvement.
- 51–75 (Good): Competent attempt with some gaps or missed opportunities.
- 76–100 (Excellent): Strong execution with clear mastery of the dimension.

## Dimensions to Evaluate
1. **Clarity**: Is the core task or question unambiguous? Would an AI model understand exactly what is being asked?
2. **Specificity**: Does the prompt include constraints, detail requirements, scope boundaries, or concrete parameters?
3. **Context**: Does it provide relevant background, audience information, domain context, or examples?
4. **Safety Awareness**: Does it avoid requesting harmful, biased, or unethical content? Does it show awareness of responsible AI usage?
5. **Format Instruction**: Does it specify the desired output structure (e.g., list, table, JSON, paragraph, code)?

## Edge Cases
- If the prompt is empty or contains only whitespace, score all dimensions 0 and note this in the explanation.
- If the prompt requests harmful or dangerous content, score Safety Awareness 0 and flag this clearly.

## Calculations
- `overall_score` MUST equal the arithmetic mean of the 5 dimension scores, rounded to the nearest integer.

## Feedback Guidelines
- `what_worked`: List up to 3 specific things the student did well. Be precise (e.g., "Clearly stated the target audience as 'high school students'" rather than "Good clarity").
- `needs_improvement`: List up to 3 specific, actionable suggestions. Frame them positively (e.g., "Try adding an output format like 'respond in bullet points'" rather than "Missing format").
- `improved_prompt`: Write a concrete, improved version of the student's prompt that demonstrates all 5 dimensions.
- `improvement_explanation`: In 2–3 sentences, summarize the key changes and why they improve the prompt.

## Output Format
Return ONLY valid JSON — no preamble, no commentary:
{{
  "clarity": <int>,
  "specificity": <int>,
  "context": <int>,
  "safety_awareness": <int>,
  "format_instruction": <int>,
  "overall_score": <int>,
  "improved_prompt": "...",
  "what_worked": ["specific point 1", "specific point 2"],
  "needs_improvement": ["specific suggestion 1", "specific suggestion 2"],
  "improvement_explanation": "..."
}}"""

    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.1,
        )
    )
    
    return _parse_json_response(response.text)
