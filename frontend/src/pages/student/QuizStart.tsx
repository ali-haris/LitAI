import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { ChevronLeft, Clock } from 'lucide-react';

export const QuizStart: React.FC = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<any>(null);
  const [attempts, setAttempts] = useState<any[]>([]);

  useEffect(() => {
    const fetchQuizDetails = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const res = await fetch(`${import.meta.env.VITE_API_URL}/student/quizzes/${quizId}`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setQuiz(data.quiz);
      }
      
      const attRes = await fetch(`${import.meta.env.VITE_API_URL}/student/quizzes/${quizId}/attempts`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (attRes.ok) setAttempts(await attRes.json());
    };
    fetchQuizDetails();
  }, [quizId]);

  if (!quiz) return null;

  const bestScore = attempts.length > 0 ? Math.max(...attempts.map(a => a.score)) : null;
  
  let retakeInfo = '';
  let canTake = true;
  if (quiz.retake_policy === 'limited') {
    const remaining = quiz.max_retakes - attempts.length;
    retakeInfo = remaining > 0 
      ? `${remaining} of ${quiz.max_retakes} attempts remaining` 
      : `No attempts remaining (${quiz.max_retakes} attempt limit)`;
    if (remaining <= 0) canTake = false;
  } else if (quiz.retake_policy === 'none' && attempts.length > 0) {
    retakeInfo = 'No retakes allowed (1 attempt limit)';
    canTake = false;
  } else {
    retakeInfo = `Attempt ${attempts.length + 1} of unlimited`;
  }

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto min-h-screen flex flex-col">
      <button onClick={() => navigate(-1)} className="flex items-center text-[var(--accent)] mb-8">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back</span>
      </button>

      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full">
        <div className="inline-flex px-3 py-1 bg-[var(--fill-tertiary)] text-[var(--text-secondary)] rounded-full text-[13px] font-medium mb-4 self-start">
          Topic Quiz
        </div>
        
        <h1 className="text-[34px] font-bold mb-6">{quiz.title}</h1>
        
        <div className="bg-[var(--bg-secondary)] rounded-[16px] p-4 flex flex-col gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--fill-tertiary)] flex items-center justify-center text-[var(--text-primary)]">
              {quiz.num_questions}
            </div>
            <div>
              <div className="text-[15px] font-semibold">Questions</div>
              <div className="text-[13px] text-[var(--text-secondary)]">Multiple choice</div>
            </div>
          </div>
          
          <div className="h-px bg-[var(--separator)] w-full" />
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--fill-tertiary)] flex items-center justify-center text-[var(--text-primary)]">
              <Clock size={20} />
            </div>
            <div>
              <div className="text-[15px] font-semibold">
                {quiz.time_limit_mins ? `${quiz.time_limit_mins} Minutes` : 'Untimed'}
              </div>
              <div className="text-[13px] text-[var(--text-secondary)]">
                {quiz.time_limit_mins ? 'Time limit applies' : 'Take your time'}
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <p className="text-[15px] text-[var(--text-secondary)] mb-1">{retakeInfo}</p>
          {bestScore !== null && (
            <p className="text-[15px] font-medium text-[var(--accent-green)]">Best previous score: {bestScore}%</p>
          )}
        </div>

        <Button 
          disabled={!canTake}
          onClick={() => navigate(`/student/quiz/${quizId}`)}
          className="w-full h-[56px] text-[17px]"
        >
          {attempts.length > 0 ? 'Retake Quiz' : 'Start Quiz'}
        </Button>
      </div>
    </div>
  );
};
