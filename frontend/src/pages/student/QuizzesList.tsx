import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { ChevronRight, ChevronLeft, Clock } from 'lucide-react';

export const QuizzesList: React.FC = () => {
  const [groupedQuizzes, setGroupedQuizzes] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchQuizzes = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const res = await fetch(`${import.meta.env.VITE_API_URL}/student/quizzes`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) setGroupedQuizzes(await res.json());
    };
    fetchQuizzes();
  }, []);

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto pb-24">
      <button onClick={() => navigate('/student/dashboard')} className="flex items-center text-[var(--accent)] mb-4 self-start">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Dashboard</span>
      </button>

      <h1 className="text-[34px] font-bold mb-6">Quizzes</h1>
      
      {groupedQuizzes.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-secondary)]">
          No quizzes available yet. Your teacher hasn't published any quizzes.
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {groupedQuizzes.map((group, idx) => (
            <div key={idx}>
              <h2 className="text-[17px] font-semibold mb-2 ml-4 text-[var(--text-secondary)] uppercase tracking-wider">
                {group.topic.name}
              </h2>
              <div className="bg-[var(--bg-secondary)] rounded-[16px] overflow-hidden">
                {group.quizzes.map((quiz: any, qIdx: number) => (
                  <div key={quiz.id} 
                       className={`p-4 flex justify-between items-center bg-[var(--bg-secondary)] active:bg-[var(--fill-tertiary)] cursor-pointer transition-colors
                                   ${qIdx !== group.quizzes.length - 1 ? 'border-b border-[var(--separator)]' : ''}`}
                       onClick={() => navigate(`/student/quiz/${quiz.id}/start`)}
                  >
                    <div>
                      <h3 className="text-[17px] font-semibold mb-1">{quiz.title}</h3>
                      <div className="flex items-center gap-2">
                        {quiz.student_status === 'Completed' ? (
                          <span className="text-[12px] px-2 py-0.5 rounded-full bg-[var(--accent-green)]/15 text-[var(--accent-green)] font-medium">
                            Completed: {quiz.best_score}%
                          </span>
                        ) : (
                          <span className="text-[12px] px-2 py-0.5 rounded-full bg-[var(--fill-tertiary)] text-[var(--text-secondary)] font-medium">
                            Not Started
                          </span>
                        )}
                        <span className="text-[13px] text-[var(--text-secondary)]">
                          {quiz.num_questions} Qs
                        </span>
                        <span className="text-[13px] text-[var(--text-secondary)] flex items-center gap-1">
                          <Clock size={12} />
                          {quiz.time_limit_mins ? `${quiz.time_limit_mins} min` : 'Untimed'}
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={20} className="text-[var(--text-quaternary)]" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
