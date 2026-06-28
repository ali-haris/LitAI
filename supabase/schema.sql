-- Run in Supabase SQL Editor

-- PROFILES (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
  institution TEXT,
  status TEXT NOT NULL DEFAULT 'pending' 
         CHECK (status IN ('pending', 'approved', 'rejected')),
  teacher_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  default_q_count INT DEFAULT 20,
  learning_path TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- TOPICS
CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- QUIZZES
CREATE TABLE quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  num_questions INT NOT NULL DEFAULT 20,
  retake_policy TEXT NOT NULL DEFAULT 'unlimited' 
                CHECK (retake_policy IN ('unlimited', 'limited', 'none')),
  max_retakes INT,
  show_answers BOOLEAN NOT NULL DEFAULT TRUE,
  time_limit_mins INTEGER DEFAULT NULL,
  status TEXT NOT NULL DEFAULT 'draft' 
         CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- QUESTIONS
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answer INT NOT NULL,
  explanation TEXT,
  subtopic TEXT DEFAULT 'General',
  order_index INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- QUIZ ATTEMPTS
CREATE TABLE quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  score INT NOT NULL,
  time_seconds INT NOT NULL,
  attempt_number INT NOT NULL DEFAULT 1,
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

-- LEARNING PATHS
CREATE TABLE learning_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  lessons JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (student_id, topic_id)
);

-- LESSON COMPLETIONS
CREATE TABLE lesson_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id UUID NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  lesson_index INT NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (learning_path_id, lesson_index)
);

-- PROMPT ATTEMPTS
CREATE TABLE prompt_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  prompt_text TEXT NOT NULL,
  clarity INT NOT NULL CHECK (clarity BETWEEN 0 AND 100),
  specificity INT NOT NULL CHECK (specificity BETWEEN 0 AND 100),
  context INT NOT NULL CHECK (context BETWEEN 0 AND 100),
  safety_awareness INT NOT NULL CHECK (safety_awareness BETWEEN 0 AND 100),
  format_instruction INT NOT NULL CHECK (format_instruction BETWEEN 0 AND 100),
  overall_score INT NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  improved_prompt TEXT,
  what_worked JSONB,
  needs_improvement JSONB,
  improvement_explanation TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- ROW LEVEL SECURITY POLICIES

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_attempts ENABLE ROW LEVEL SECURITY;

-- Profiles: User reads/updates own row. Teacher reads students where teacher_id = auth.uid()
CREATE POLICY "Users can read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
-- Note: A user who is a teacher can read profiles of students who belong to them.
CREATE POLICY "Teachers can read their students" ON profiles FOR SELECT USING (
    teacher_id = auth.uid()
);
CREATE POLICY "Allow public read for teachers dropdown" ON profiles FOR SELECT USING (role = 'teacher');


-- Topics: Teacher CRUDs own. Student reads topics where teacher_id matches their teacher_id
CREATE POLICY "Teachers CRUD own topics" ON topics FOR ALL USING (teacher_id = auth.uid());
CREATE POLICY "Students read assigned topics" ON topics FOR SELECT USING (
    teacher_id = (SELECT teacher_id FROM profiles WHERE id = auth.uid() AND role = 'student')
);

-- Quizzes: Teacher CRUDs own. Student reads published quizzes under their teacher's topics
CREATE POLICY "Teachers CRUD own quizzes" ON quizzes FOR ALL USING (
    topic_id IN (SELECT id FROM topics WHERE teacher_id = auth.uid())
);
CREATE POLICY "Students read published quizzes" ON quizzes FOR SELECT USING (
    status = 'published' AND topic_id IN (
        SELECT id FROM topics WHERE teacher_id = (SELECT teacher_id FROM profiles WHERE id = auth.uid() AND role = 'student')
    )
);

-- Questions: Follows quiz ownership
CREATE POLICY "Teachers CRUD own questions" ON questions FOR ALL USING (
    quiz_id IN (SELECT id FROM quizzes WHERE topic_id IN (SELECT id FROM topics WHERE teacher_id = auth.uid()))
);
CREATE POLICY "Students read questions for published quizzes" ON questions FOR SELECT USING (
    quiz_id IN (
        SELECT id FROM quizzes WHERE status = 'published' AND topic_id IN (
            SELECT id FROM topics WHERE teacher_id = (SELECT teacher_id FROM profiles WHERE id = auth.uid() AND role = 'student')
        )
    )
);

-- Quiz Attempts: Student inserts/reads own. Teacher reads attempts on their quizzes
CREATE POLICY "Students manage own attempts" ON quiz_attempts FOR ALL USING (student_id = auth.uid());
CREATE POLICY "Teachers read attempts on their quizzes" ON quiz_attempts FOR SELECT USING (
    quiz_id IN (SELECT id FROM quizzes WHERE topic_id IN (SELECT id FROM topics WHERE teacher_id = auth.uid()))
);

-- Learning Paths: Student reads/updates own only
CREATE POLICY "Students manage own learning paths" ON learning_paths FOR ALL USING (student_id = auth.uid());

-- Lesson Completions: Student inserts/reads own only
CREATE POLICY "Students manage own lesson completions" ON lesson_completions FOR ALL USING (
    learning_path_id IN (SELECT id FROM learning_paths WHERE student_id = auth.uid())
);

-- Prompt Attempts: Student inserts/reads own only
CREATE POLICY "Students manage own prompt attempts" ON prompt_attempts FOR ALL USING (student_id = auth.uid());
